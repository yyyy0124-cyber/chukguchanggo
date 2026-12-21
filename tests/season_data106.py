"""Offline regression checks for retained matches and confirmed appearances."""
import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'_editorial'))
import season106 as book

class SeasonTests(unittest.TestCase):
    def setUp(self):
        self.game=dict(id=10,teamId=9906,teamName='Atlético Madrid',opponentTeamId=9910,
                       opponentTeamName='Celta',matchDate={'utcTime':'2025-07-02T15:00:00.000Z'},
                       isHomeTeam=False,homeScore=1,awayScore=2,leagueName='LaLiga',
                       playedInMatch=True,subbedIn=True,minutesPlayed=30,goals=1,assists=0,
                       ratingProps={'rating':'7.5'})
        entry=dict(teamId=9906,team='Atlético Madrid',seasonName='2025/2026',appearances='2',goals='1',assists=None)
        self.data=dict(id=123,primaryTeam={'teamId':9906},recentMatches=[self.game],
                       careerHistory={'careerItems':{'senior':{'seasonEntries':[entry]}}})
    def collect(self,prior=None):
        return book.collect(self.data,9906,prior,'2025-07-04')
    def test_competition_and_day(self):
        self.data['recentMatches']+=[
            dict(self.game,id=11,teamId=1),dict(self.game,id=12,leagueName='Club Friendlies'),
            dict(self.game,id=13,playedInMatch=False,onBench=False),
            dict(self.game,id=14,matchDate={'utcTime':'2025-07-03T17:00:00.000Z'}),
            dict(self.game,id=15,awayScore=None)]
        item=self.collect()
        self.assertEqual(list(item['games']),['10'])
        self.assertEqual(item['games']['10'][7:],[2,1,'교체',30,1,0,7.5])
        self.assertEqual(item['totals']['9906@2025/2026'],[2,1,None])
        self.assertEqual(book.period('2026-01-01',False),'2025/2026')
        self.assertEqual(book.period('2026-01-01',True),'2026')
    def test_preserve_history(self):
        item=self.collect()
        self.data['recentMatches']=[dict(self.game,id=11,playedInMatch=False,onBench=True,
                                         minutesPlayed=0,goals=0)]
        newer=self.collect(item)
        self.assertEqual(len(newer['games']),2)
        self.assertEqual(newer['games']['11'][9:],['벤치',0,0,0,None])
        self.assertEqual(newer,self.collect(newer))
        with self.assertRaises(ValueError):self.collect(dict(item,id='12'))
        with self.assertRaises(ValueError):book.collect(self.data,9910,item)
    def test_merge(self):
        player=self.collect()
        ledger={'x':player}
        row=dict(t='2025-07-03T06:00',state='post',complete=True,a='a',b='b',score=[0,1],
                 league='라리가',names=['Celta','Atlético'],kr=[[1,'123','테스트','구단','x','명단 제외']])
        book.merge_final(ledger,{'10':row,'11':row,'12':dict(row,complete=False),
                           '13':dict(row,state='live'),'14':dict(row,fastSource=True),
                           '15':dict(row,b='100'),'16':dict(row,kr=[[1,'123','','','x','명단 미확인']])},
                           {'a':'9910','b':'9906'})
        self.assertEqual(set(player['games']),{'10','11'})
        self.assertEqual(player['games']['10'][9],'교체')
        self.assertEqual(player['games']['11'][9],'명단 제외')
    def test_published_schema(self):
        ledger=book.read(book.FILE)
        players=book.read('records/analysis102/players.json')
        people=book.read(book.ROOT/'careers.json')
        self.assertEqual(set(ledger),set(players))
        for key,p in ledger.items():
            self.assertEqual(p['id'],people[key]['id'])
            for mid,g in p['games'].items():
                self.assertTrue(mid.isdigit() and len(g)==14 and g[9] in book.ROLES)
                self.assertNotEqual(g[2],g[3])
                self.assertIn(g[2],p['clubs'])
                if g[9] in ('벤치','명단 제외'):self.assertEqual(g[10:],[0,0,0,None])

if __name__=='__main__':unittest.main()
