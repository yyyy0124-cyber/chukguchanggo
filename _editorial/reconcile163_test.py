"""Offline checks for the correction path. Never request a live match."""
from copy import deepcopy
from datetime import datetime,timedelta
import unittest
from unittest.mock import patch

import reconcile163 as r
from season106 import reviewed_goals
from routes135 import mls_playoffs

NOW=datetime(2026,12,27,13,0,tzinfo=r.KST)
SCOPE='9956@2026/2027'
ROW=['2026-12-27T01:00','2026/2027','9956','4036','상대','스위스컵',False,5,0,'교체',43,1,0,None]


def setup():
    person=dict(id='1238478',team='9956',season='2026/2027',annual=False,
                totals={SCOPE:[0,0,0]},games={'10':ROW[:]})
    career=dict(id=person['id'],rows=[[person['season'],'Grasshopper',0,0,0]])
    stats=dict(appearances='1',goals='1',assists='0')
    entry=dict(stats,teamId=9956,team='Grasshopper',seasonName=person['season'],
               tournamentStats=[dict(stats,leagueName='Swiss Cup')])
    player=dict(id=1238478,primaryTeam=dict(teamId=9956),
                careerHistory=dict(careerItems=dict(senior=dict(seasonEntries=[entry]))))
    return person,career,player


def match():
    home=dict(id=4036,name='상대',score=0)
    away=dict(id=9956,name='Grasshopper',score=5)
    utc='2026-12-26T16:00:00Z'
    status=dict(finished=True,utcTime=utc,scoreStr='0 - 5')
    fixture=dict(id=10,pageUrl='/matches/home-away/abc#10',home=home,away=away,status=status,
                 tournament=dict(leagueId=164,name='Cup'))
    calendar=dict(details=dict(id=9956),fixtures=dict(allFixtures=dict(fixtures=[fixture])))
    groups={k:dict(key=k,stat=dict(value=v)) for k,v in [('minutes_played',43),('goals',1),('assists',0)]}
    stats=dict(id=1238478,name='Lee',teamId=9956,stats=[dict(stats=groups)])
    header=dict(matchId=10,leagueId=164,leagueName='Swiss Cup',matchTimeUTCDate=utc,homeTeam=home,awayTeam=away)
    report=dict(general=header,header=dict(status=status),content=dict(playerStats={'1238478':stats}))
    return calendar,report


class Recheck(unittest.TestCase):
    def test_agreement_required_and_repeat_is_idle(self):
        person,career,player=setup()
        ledger={'lee':person}
        calls=[]
        def fetch(url,key):
            calls.append(key)
            return dict(data=player)
        prior=r.reconcile(ledger,{'lee':career},{},{},NOW,fetch)
        self.assertEqual(person['totals'][SCOPE],[1,1,0])
        self.assertEqual(career['rows'][0][2:],[1,1,0])
        self.assertNotIn('retry',prior['lee'])
        self.assertEqual(r.reconcile(ledger,{'lee':career},{},prior,NOW,fetch),prior)
        self.assertEqual(calls,['p1238478'])

    def test_retry_delays_and_preserves_disagreements(self):
        person,career,player=setup()
        person['games']['10'][11]=0
        before=deepcopy(person)
        calls=[]
        def fetch(url,key):
            calls.append(key)
            return dict(data=player)
        def run(prior,minutes):
            return r.reconcile({'lee':person},{'lee':career},{},prior,NOW+timedelta(minutes=minutes),fetch)
        prior=run({},0)
        self.assertEqual(prior['lee']['retry'],'2026-12-27T13:30+09:00')
        self.assertEqual(prior,run(prior,29))
        retry=run(prior,30)
        self.assertEqual(retry['lee']['attempts'],2)
        self.assertEqual(len(calls),2)
        self.assertEqual(person,before)
        self.assertEqual(retry['lee']['competitions'],[['Swiss Cup',1,1,0]])
        person['games']['10'][0]='2026-10-03T01:00'
        self.assertEqual(run({},0)['lee']['retry'],'2026-12-28T13:00+09:00')

    def test_registration_season_and_coverage_must_match(self):
        for field in ('player','club','season','competition'):
            person,career,player=setup()
            row=player['careerHistory']['careerItems']['senior']['seasonEntries'][0]
            if field=='player':player['id']=99
            if field=='club':player['primaryTeam']['teamId']=7
            if field=='season':row['seasonName']='2025/2026'
            if field=='competition':row['tournamentStats'][0]['isFriendly']=True
            with self.assertRaises(ValueError):r.profile(player,person,career)

    def test_closed_registration_and_pre_transfer_fixture(self):
        person,career,_=setup()
        registration=dict(slug='lee',club='9956',until='2026-12-26')
        state=r.reconcile({'lee':person},{'lee':career},{},{},NOW,
                          lambda *_:self.fail('expired registration'),registrations={'1238478':registration})
        self.assertFalse(state)
        person['games']={}
        self.assertFalse(r.fixtures(match()[0],person,{},NOW,dict(since='2026-12-28')))

    def test_failure_keeps_previous_snapshot_and_retries(self):
        person,career,_=setup()
        old=deepcopy(person)
        def unavailable(*_):raise TimeoutError('offline')
        with patch('builtins.print') as warning:
            result=r.reconcile({'lee':person},{'lee':career},{},{},NOW,unavailable)
        warning.assert_called_once()
        self.assertEqual(person,old)
        self.assertTrue(result['lee'].get('retry'))

    def test_bench_previous_club_and_stale_overlay(self):
        person,_,_=setup()
        for mid,index,value in [('11',9,'벤치'),('12',2,'101'),('13',1,'2025/2026'),('14',9,'명단 제외')]:
            person['games'][mid]=ROW[:]
            person['games'][mid][index]=value
        stale=dict(pid='1238478',dates={'10':'2026-12-26'},extra={'10':ROW[:11]+[3,0,None]})
        self.assertEqual(r.stats(r.current(person,stale)),[1,1,0])
        person['games']['10'][12]=None
        self.assertEqual(r.stats(r.current(person,{})),[1,1,None])

    def test_recover_only_verified_fixture(self):
        person,career,player=setup()
        person['games']={}
        person['totals'][SCOPE]=[1,1,0]
        career['rows'][0][2:]=[1,1,0]
        calendar,report=match()
        pages={'p1238478':dict(data=player),'team9956':calendar,'m10':report}
        r.reconcile({'lee':person},{'lee':career},{},{},NOW,lambda url,key:pages[key])
        self.assertEqual(person['games']['10'][10:13],[43,1,0])
        self.assertEqual(person['totals'][SCOPE],[1,1,0])

    def test_no_recovery_from_incomplete_or_different_match(self):
        for field in ('club','cancelled','minute','score','player','competition','time','id'):
            person,_,_=setup()
            person['games']={}
            calendar,report=match()
            expected=r.fixtures(calendar,person,{},NOW)['10']
            entry=report['content']['playerStats']['1238478']
            if field=='club':entry['teamId']=4036
            if field=='cancelled':report['header']['status']['cancelled']=True
            if field=='minute':entry['stats'][0]['stats']['minutes_played']['stat']['value']=0
            if field=='score':report['header']['status']['scoreStr']='1 - 5'
            if field=='player':entry['id']=70
            if field=='competition':report['general']['leagueId']=99
            if field=='time':report['general']['matchTimeUTCDate']='2026-12-26T16:01:00Z'
            if field=='id':report['general']['matchId']=88
            self.assertFalse(r.recover(person,'10',expected,report),field)
            self.assertFalse(person['games'])

    def test_event_override_is_specific(self):
        entry=ROW[:]
        entry[0]='2026-08-16T01:00'
        entry[11]=0
        reviewed_goals('99','5960584',entry)
        self.assertEqual(entry[11],0)
        reviewed_goals('1238478','5960584',entry)
        self.assertEqual(entry[11],1)

    def test_mls_uses_saved_round(self):
        games={k:[None]*5+['MLS'] for k in ('5071499','6580840','6580844','6833997')}
        self.assertEqual(mls_playoffs({'son':dict(games=games)}),['6580840','6580844','6833997'])


if __name__=='__main__':unittest.main()
