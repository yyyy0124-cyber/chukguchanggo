"""Report generation uses only player- and fixture-specific evidence."""
import unittest
from unittest.mock import patch

from matchday import player_rows
import reports127 as r


class Reports(unittest.TestCase):
    def setUp(self):
        self.profile={'id':'player','name':'선수','club':'구단','season':'2026/2027','league':'라리가',
                      'starts':7,'subs':3,'goals':3,'minutes':632,'assists':2,'checked':'2025-11-09'}
        self.g={'key':'123','date':'2025-11-09','score':'1–0','opponent':'상대','competition':'라리가',
                'status':'선발','minutes':84,'goals':1,'assists':0,'rating':7.7,
                'source':'https://www.fotmob.com/match/123'}
        self.profile['form']={'games':[self.g]}
        self.row=[1,'96','Player',7.7,84,80,2,54,1,0,0.37,4,8,10,2,0]
        self.match={'source':'FotMob','t':'2025-11-09T19:30','names':['상대','구단'],'state':'post',
                    'complete':True,'a':'1001','b':'1002','c':'x87','score':[0,1],'stats':[self.row],
                    'u':'/matches/one-vs-two/example#123','kr':[[1,'96','선수','구단','player','선발']]}

    def report(self):
        return r.report(self.profile,'96','1002',{}, {'123':self.match},{})

    def test_fixture_identity(self):
        data=self.report()
        g=data['games'][0]
        self.assertEqual(g['stats']['chances'],0)
        self.assertEqual(g['stats']['onTarget'],2)
        self.assertEqual(g['stats']['passPct'],80)
        self.assertEqual(g['href'],'/match/?day=123')
        self.assertEqual(data['regular'],dict(n=10,goals=0.3,minutes=63.2,assists=0.2))
        self.assertEqual(g['statsSource'],'https://www.fotmob.com/matches/one-vs-two/example#123')
        for change in [dict(state='in'),dict(fastSource=True),dict(complete=False),dict(t='2025-11-08T19:30'),
                       dict(u='/matches/test/test#45'),dict(score=[1,0]),dict(b='1003'),dict(kr=[]),
                       dict(stats=[self.row,self.row]),dict(stats=[[1,'96','Player',7.7,81,90,3,72,1,0]])]:
            altered={**self.match,**change}
            with self.subTest(change=change):
                self.assertIsNone(r.verified(altered,'123','player','96','1002',self.g))

    def test_missing_stats_are_not_zeroes(self):
        self.assertEqual(r.numbers(dict(status='벤치 미출전',minutes=0),self.row),{})
        self.assertEqual(r.numbers(dict(status='명단 제외',minutes=0),self.row),{})
        self.assertNotIn('rating',r.numbers(dict(status='교체',rating=0),[]))
        stats=r.numbers({'status':'교체'},[1,'96','Player',None,10,120,2,10,0,0,None,12,11,10,3,None])
        self.assertEqual(stats,dict(minutes=10,goals=0,assists=0,shots=2,touches=10))

    def test_rolling_samples(self):
        rows=[{'status':'벤치 미출전','stats':{}},{'status':'명단 제외','stats':{}}]
        rows+=[{'status':'교체','stats':{'minutes':10,'goals':0}} for _ in range(4)]
        rows+=[{'status':'선발','stats':{'minutes':90,'rating':6.7,'goals':2}},
               {'status':'선발','stats':{'minutes':90,'rating':8.0,'goals':5}}]
        self.assertEqual(r.previous(rows),dict(minutes=dict(avg=26,n=5),rating=dict(avg=6.7,n=1),goals=dict(avg=0.4,n=5)))
        self.assertIsNone(r.season(dict(self.profile,kr=True,league='Major League Soccer')))
        self.assertIsNone(r.season(dict(self.profile,starts=0,subs=0)))

    def test_history_without_static_page(self):
        record=dict(self.match,events=[],out=[])
        def href():
            return r.report(self.profile,'96','1002',{}, {},{})['games'][0]['href']
        with patch.object(r.Path,'is_file',return_value=True),patch.object(r.Path,'exists',return_value=False),patch.object(r,'read',return_value=record):
            self.assertEqual(href(),'/match/?day=123')
            record['l']=[['4-4-2',[]],['4-4-2',[]]]
            self.assertEqual(href(),'/match/?player=player&date=2025-11-09')
            record.pop('l')
            record['score']=[1,2]
            self.assertEqual(href(),'/match/?player=player&date=2025-11-09')

    def test_no_detail_links_only_to_matching_local_profile(self):
        result=r.report(self.profile,'96','1002',{}, {},{})
        game=result['games'][0]
        self.assertEqual(game['href'],'/match/?player=player&date=2025-11-09')
        self.assertNotIn('touches',game['stats'])
        self.assertEqual(game['statsSource'],self.g['source'])

    def test_archive_aliases_and_club_changes(self):
        old=dict(id='96',team='1002',games=[dict(self.g,key='122',date='2025-11-01',minutes=12),dict(self.g,minutes=4)])
        combined=r.game_rows(self.profile,old,'96','1002')
        self.assertEqual([x['minutes'] for x in combined],[84,12])
        self.assertEqual(len(r.game_rows(self.profile,old,'96','1111')),1)
        self.assertEqual(len(r.game_rows(self.profile,old,'97','1002')),1)

    def test_related_sources(self):
        item=dict(title='상대전 결승골',date='2025-11-10',source='리그',url='https://example.org/match')
        other=dict(title='최근 5경기 결산',date='2025-11-10',source='언론사',url='https://example.org/season')
        self.profile['news']=[item,dict(item,url='javascript:alert(1)'),other,item]
        self.profile['latest']=dict(self.g,opponent='다른 구단',review=dict(date=self.g['date'],summary='wrong',source=item['url']))
        data=self.report()
        self.assertNotIn('summary',data['games'][0])
        self.assertEqual(data['games'][0]['articles'],[item])
        self.assertEqual(data['coverage'],[other])

    def test_shot_accuracy_and_chances(self):
        stats=dict(shot_accuracy=dict(value=1,total=3,type='fractionWithPercentage'),total_shots=dict(value=3),
                   chances_created=dict(value=0),minutes_played=dict(value=67))
        def parse():
            group={k:dict(key=k,stat=v) for k,v in stats.items()}
            p=dict(teamId='1002',id=96,name='Player',stats=[dict(stats=group)])
            return player_rows({'playerStats':{'96':p}},['1001','1002'],{'96'})[0]
        self.assertEqual(parse()[14:],[1,0])
        stats['shot_accuracy']['value']=12
        self.assertEqual(parse()[14:],[None,0])
        stats.pop('chances_created')
        self.assertEqual(len(parse()),14)


if __name__=='__main__':unittest.main()
