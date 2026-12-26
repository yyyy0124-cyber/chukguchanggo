"""Regression coverage for static match pages and Korean player trends."""
import re,sys,unittest,json
from pathlib import Path
from xml.etree import ElementTree

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'_editorial'))
import records99 as book
from records132 import career_section,per_game,duel_section

class RecordBook(unittest.TestCase):
    def test_one_row_per_korean_day_prefer_verified_form(self):
        prior=[dict(date=f'2025-12-{i:02}',minutes=30) for i in range(1,13)]
        latest={'form':{'games':[dict(date='2025-12-12',minutes=90),dict(date='2999-01-01',minutes=88)]}}
        rows=book.recent(latest,prior)
        self.assertEqual(len(rows),10)
        self.assertEqual(rows[0]['minutes'],90)
        self.assertEqual(rows[-1]['date'],'2025-12-03')
        self.assertEqual(len(book.recent({},prior[:3])),3)

    def test_career_sums_clubs_without_filling_unknown_totals(self):
        data=[['2026','A',8,1,None],['2026','B',7,3,1],['2025','A',3,0,0]]
        self.assertEqual(list(book.seasons(data)),[('2026','A · B',[15,4,None]),('2025','A',[3,0,0])])

    def test_no_invented_rates_and_individual_clubs_on_transfer(self):
        for values in ([0,0,0],[None,1,2],[1,None,1],[2,3,None],[5,-1,1]):
            self.assertIsNone(per_game(values))
        self.assertEqual(per_game([8,2,1]),'0.38')
        career={'rows':[['2026/2027','A',8,1,None],['2026/2027','B',7,3,1]],'day':'2026-12-01'}
        table=career_section(career,list(book.seasons(career['rows'])))
        self.assertEqual(table.count('class="split132"'),2)
        self.assertIn('<td>15</td><td>4</td><td>–</td><td>–</td>',table)
        self.assertIn('id="season-2026-2027"',table)

    def test_all_seasons_are_navigable_and_appear_once(self):
        for key,career in book.read(root/'teams/data41/season47/careers.json').items():
            markup=(root/'records/players'/key/'index.html').read_text(encoding='utf8')
            years={row[0].replace('/','-') for row in career['rows']}
            self.assertEqual(len(years),markup.count('<tbody id="season-'))
            for year in years:
                self.assertIn(f'id="season-{year}"',markup)
                if len(years)>3:self.assertIn(f'href="#season-{year}"',markup)

    def test_home_away_totals_follow_one_team(self):
        games=[('2026-01-01',['a',1,3]),('2026-01-02',['b',0,2]),('2026-01-03',['b',1,1])]
        table=duel_section(games,'a','A')
        self.assertIn('전체</th><td>1</td><td>1</td><td>1</td><td>4</td><td>4</td>',table)
        self.assertIn('원정</th><td>1</td><td>1</td><td>0</td><td>3</td><td>1</td>',table)

    def test_established_meetings_and_sparse_pages(self):
        answers=book.read(root/'records/finder105.json')
        for key,meeting in answers['meetings'].items():
            n=sum(meeting[4:7])
            if n>=5:self.assertIn(key,answers['duels'])
            if key not in answers['duels']:continue
            self.assertIsNone(meeting[7])
            markup=(root/'records/duels'/key/'index.html').read_text(encoding='utf8')
            self.assertEqual('noindex,follow' in markup,n<3,key)
            self.assertIn('전체</th>'+''.join(f'<td>{v}</td>' for v in meeting[4:7]),markup)
            self.assertEqual(markup.count('class="row104"'),n)

    def test_unfinished_or_provisional_matches_have_no_public_result(self):
        game={'names':['A','B'],'score':[2,0],'t':'2025-11-01T02:00','state':'post','complete':True}
        self.assertTrue(book.final(game))
        for patch in [dict(score=[1]),dict(score=[None,0]),dict(complete=False),dict(fastSource=True),dict(state='in')]:
            self.assertFalse(book.final({**game,**patch}))

    def test_public_index_and_structured_data_agree(self):
        pages=list((root/'records').rglob('index.html'))
        archive=json.loads((root/'records/archive.json').read_text(encoding='utf8'))
        self.assertEqual(set(archive),{p.parent.name for p in pages if 'matches' in p.parts})
        sites={e.text for e in ElementTree.parse(root/'sitemap.xml').iter() if e.tag.endswith('}loc')}
        for page in pages:
            path='/'+page.parent.relative_to(root).as_posix()+'/'
            markup=page.read_text(encoding='utf8')
            item=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',markup)[1])
            self.assertEqual(item['url'],book.BASE+path)
            excluded='<meta name="robots" content="noindex,follow">' in markup
            self.assertEqual(item['url'] in sites,not excluded,path)
            if excluded:self.assertTrue(path.startswith(('/records/duels/','/records/schedule/')),path)
            if path!='/records/':self.assertIn('data-results',markup)
            if '/schedule/' in path:
                self.assertEqual('/records/duels/' in markup,'맞대결 전적' in item['description'],path)
                self.assertEqual('예정 경기</h2>' in markup,'킥오프 시각' in item['description'],path)
            if '/players/' in path:
                periods=[int(s) for s in re.findall(r'data-period="(\d+)"',markup)]
                self.assertLessEqual(max(periods),10)
                self.assertEqual(len(set(periods)),len(periods))
            if '/matches/' in path:
                self.assertEqual(item['mainEntity']['@type'],'SportsEvent')
                self.assertTrue(item['mainEntity']['startDate'].endswith('+09:00'))

if __name__=='__main__':unittest.main()
