import unittest
from unittest.mock import patch
import coverage101 as c
import matchday as m

class FixtureTests(unittest.TestCase):
    def setUp(self):
        self.now=m.moment('2026-12-20T18:00')
        self.teams={'100','200'}
        self.book=dict(day='2026-12-20',games=[['2026-12-20T19:00',100,200,'',123456]],teams=dict.fromkeys(self.teams,'name'))
        self.calendar={'42':self.book}
        self.key='123456'
        self.g=['2026-12-20T19:00','100','200','x42','/matches/a-b/ab#123456',[],['A','B'],'Cup']

    def cases(self,games=None):
        return c.candidates(self.now,self.calendar,games or {},{'100'},m.clubids,True)

    def test_missing_cup_confirmed_by_other_club(self):
        def source(path,tag):
            if tag=='team100':raise TimeoutError
            game=dict(id=123456,home=dict(id=100,name='A'),away=dict(id=200,name='B'),
                      pageUrl=self.g[4],tournament=dict(leagueId=42,name='Cup'),
                      status=dict(utcTime='2026-12-20T10:00:00.000Z'))
            return {'fallback':{'team-200':dict(details=dict(id=200),fixtures=dict(allFixtures=dict(fixtures=[game])))}}
        cases=self.cases()
        self.assertEqual(c.confirm(self.now,cases,source,{'100'}),{self.key:self.g})
        self.assertFalse(self.cases({self.key:self.g}))
        self.assertFalse(self.cases({'654321':self.g}))
        with patch.object(m,'read',return_value=self.calendar),patch.object(m,'page',source),patch.object(m,'missing_fixtures',return_value={}):
            self.assertEqual(m.schedule_gaps(self.now,{}, {},True),{self.key:self.g})

    def test_no_wrong_or_cancelled_data(self):
        for issue in [('tentative',[123456]),('interruptions',{self.key:[]}),('day','2026-10-01')]:
            book=dict(self.book);book[issue[0]]=issue[1]
            self.assertFalse(c.candidates(self.now,{'42':book},{},set(),m.clubids))
        for candidate in [({},set()),({},{self.key}),({self.key:['2026-12-20T19:10',*self.g[1:]]},set())]:
            with patch.object(c.tracking97,'schedule',return_value=candidate):
                self.assertFalse(c.confirm(self.now,self.cases(),lambda p,k:{'fallback':{'team-100':{},'team-200':{}}},set()))
        self.assertFalse(c.confirm(self.now,self.cases(),lambda p,k:None,set()))
        self.book['games'][0][0]='2026-12-20T21:01'
        self.assertFalse(self.cases())
        self.assertTrue(c.candidates(self.now,self.calendar,{},set(),m.clubids))

    def test_live_observations_and_retry(self):
        at='2026-12-20T18:00:05+09:00'
        previous=dict(state='in',collectedAt='2026-12-20T17:58:40+09:00')
        row=dict(state='post',collectedAt=at,observations=[[at,k,'','',''] for k in ('교체','퇴장','득점','종료 확인')])
        row['timing101']=c.measurement(previous,row,at,775)
        self.assertEqual(row['timing101'],dict(intervalSec=85,requestMs=775))
        lines=c.summary([self.key],{self.key:row},{},self.now)
        self.assertIn('교체, 퇴장, 득점, 종료 확인',lines[-1])
        self.assertFalse(c.summary([self.key],{self.key:row},{self.key:at},self.now))
        self.assertIsNone(c.measurement(previous,dict(row,lastAttempt=at),at,12))
        self.assertNotIn('intervalSec',c.measurement({},dict(state='in'),at,112))
        self.assertIsNone(c.measurement({},dict(state='post'),at,112))

if __name__=='__main__':unittest.main()
