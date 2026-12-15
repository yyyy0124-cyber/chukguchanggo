import unittest
from matchday import timeline, player_rows, participation, roster, parse, fixtures

class MatchTests(unittest.TestCase):
    def test_audit(self):
        from matchday import audit, moment
        from unittest.mock import patch
        now=moment("2026-12-15T18:30")
        games={key:["2026-12-15T18:00"] for key in ("1","2","3")}
        data={"1":{"state":"in","checked":"2026-12-15T18:05+09:00"},"2":{"state":"post"}}
        with patch.dict('os.environ',{'GITHUB_STEP_SUMMARY':''}), patch('builtins.print'):
            report=audit(now,games,data,{},[],[],[])
        self.assertEqual(report["경기 누락"],["3"])
        self.assertEqual(report["20분 초과"],["1"])

    def test_events(self):
        goal=dict(type='Goal',isHome=True,time=45,overloadTime=2,player=dict(name='A'),assistInput='B')
        sub=dict(type='Substitution',isHome=False,time=50,swap=[dict(name='C',id=3),dict(name='D',id=4)])
        red=dict(type='Card',isHome=False,time=80,card='YellowRed',player=dict(name='C'))
        c={'matchFacts':{'events':{'events':[red,goal,sub,goal]}}}
        events,ok=timeline(c,[1,0])
        self.assertTrue(ok)
        self.assertEqual([e[3] for e in events],['득점','교체','경고 누적 퇴장'])
        self.assertEqual(events[0][5],'B')
        self.assertEqual(len(timeline(c,[0,0])[0]),2)
        players={'3':['C','2','club','slug']}
        self.assertEqual(participation(c,['1','2'],players,False,[],'in')[0][0][-1],'교체 출전')

    def test_data(self):
        self.assertGreater(len(roster()),0)
        self.assertGreater(len(fixtures()),0)
        p=dict(name='A',id=9,teamId=1,stats=[dict(stats={'minutes':dict(key='minutes_played',stat=dict(value=67)),'passes':dict(key='accurate_passes',stat=dict(value=4,total=5))})])
        row=player_rows({'playerStats':{'9':p}},['1','2'])[0]
        self.assertEqual(row[3:8],[None,67,80,None,None])
        self.assertEqual(player_rows({'playerStats':{'9':p}},['3','4']),[])

    def test_status(self):
        g=['2026-12-15T18:00','1','2','x7','/matches/example#3',[]]
        d=dict(general=dict(matchId=3,homeTeam=dict(id=1),awayTeam=dict(id=2),leagueId=7,matchTimeUTCDate='2026-12-15T09:00:00Z'),header={'status':{}},content={})
        self.assertEqual(parse('3',g,d,{})['state'],'pre')
        d['header']['status'].update(started=True,scoreStr='0 - 0')
        self.assertEqual(parse('3',g,d,{})['state'],'in')
        d['header']['status']['finished']=True
        self.assertEqual(parse('3',g,d,{})['state'],'post')
        with self.assertRaises(ValueError):parse('4',g,d,{})
        d['header']['status']['postponed']=True
        self.assertIsNone(parse('3',g,d,{}))

if __name__=='__main__':unittest.main()
