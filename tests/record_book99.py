"""Regression coverage for static match pages and Korean player trends."""
import re,sys,unittest,json
from pathlib import Path
from xml.etree import ElementTree

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'_editorial'))
import records99 as book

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
            self.assertIn(item['url'],sites)
            if path!='/records/':self.assertIn('data-results',markup)
            if '/players/' in path:
                periods=[int(s) for s in re.findall(r'data-period="(\d+)"',markup)]
                self.assertLessEqual(max(periods),10)
                self.assertEqual(len(set(periods)),len(periods))
            if '/matches/' in path:
                self.assertEqual(item['mainEntity']['@type'],'SportsEvent')
                self.assertTrue(item['mainEntity']['startDate'].endswith('+09:00'))

if __name__=='__main__':unittest.main()
