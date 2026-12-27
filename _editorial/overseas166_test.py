"""Offline league and fixture checks. All rollovers and writes use temporary data."""
from collections import Counter
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import unittest
from unittest.mock import patch

import overseas166 as clubs

DAY='2026-12-25'
SEASON='2026/2027'
TID='158085'
U21='2054260'


def table(code='61'):
    ids={'61':[TID],'146':['8262','8295'],'9084':[U21]}[code]
    rows=[]
    for rank,tid in enumerate(['801','802',*ids,'803','804','805'],1):
        rows.append(dict(idx=rank,id=int(tid),name='Club '+tid,scoresStr='3-3',played=3,
                         wins=1,draws=1,losses=1,goalConDiff=0,pts=4))
    return dict(details=dict(id=int(code),selectedSeason=SEASON,latestSeason=SEASON),
                table=[dict(data=dict(leagueId=int(code),table=dict(all=rows[::-1])))])


def fixture(n,tid=TID,*,away=False,score=None,code=None,at=None,**flags):
    pair=[tid,str(801+(n-1)%5)]
    if away:pair.reverse()
    status=dict(utcTime=at or f'2026-12-{18+n}T17:30:00Z',finished=score is not None,**flags)
    home,visitor=[dict(id=int(k),name='Club '+k) for k in pair]
    if score is not None:home['score'],visitor['score']=score
    return dict(id=91000000+n,home=home,away=visitor,status=status,
                tournament=dict(leagueId=int(code or clubs.CLUBS[tid][1]),name='League'))


def team(tid=TID):
    games=[fixture(1,tid,away=True,score=[0,2]),fixture(2,tid,score=[1,1]),
           fixture(3,tid,score=[0,2]),fixture(4,tid,code='186',score=[2,1]),fixture(8,tid)]
    info=dict(id=int(tid),primaryLeagueId=int(clubs.CLUBS[tid][1]),latestSeason=SEASON,
              gender='' if tid==U21 else 'male',name='Brentford U21' if tid==U21 else 'Club '+tid)
    return dict(details=info,fixtures=dict(allFixtures=dict(fixtures=games[::-1])))


def games(raw):
    return raw['fixtures']['allFixtures']['fixtures']


class Overseas(unittest.TestCase):
    def setUp(self):
        folder=TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root=Path(folder.name)
        (self.root/'history').mkdir()
        pulse=patch.object(clubs,'PULSE',self.root)
        pulse.start()
        self.addCleanup(pulse.stop)
        self.board=clubs.standings(table(),'61')
        self.raw=team()

    def snapshot(self,old=None,matches=()):
        return clubs.snapshot(TID,self.raw,self.board,{'801':'상대 팀',TID:'아로카'},DAY,old,matches)

    def test_table_sorted_nearby_and_away_score_from_club_view(self):
        row=self.snapshot()
        self.assertEqual(row['line'],[3,TID,'Club '+TID,3,1,1,1,0,4,3,3])
        self.assertEqual([r[0] for r in row['nearby']],[1,2,3,4,5])
        self.assertEqual(row['nearby'][2][2],'아로카')
        table=clubs.full_table(self.board[1],{TID:'아로카'},{TID:['아로카','arouca']})['table']
        self.assertEqual(len(table),row['total'])
        self.assertEqual(table[2],row['line'][:2]+['아로카']+row['line'][3:])
        self.assertEqual([g['score'] for g in row['leagueGames']],[[2,0],[1,1],[0,2]])
        self.assertEqual(row['leagueGames'][0]['name'],'상대 팀')
        self.assertEqual(row['recent'][0]['competition'],'포르투갈컵')
        self.assertEqual(row['recent'][-1]['t'],'2026-12-20T02:30')
        self.assertEqual(row['upcoming'][0]['t'],'2026-12-27T02:30')

    def test_missing_duplicate_or_inconsistent_table(self):
        for changes in [dict(idx=2),dict(id=801),dict(goalConDiff=1),dict(scoresStr='1-2'),
                        dict(played=4),dict(wins=True),dict(pts=5),dict(ongoing=True)]:
            with self.subTest(changes=changes):
                raw=table()
                raw['table'][0]['data']['table']['all'][0].update(changes)
                with self.assertRaises(ValueError):clubs.standings(raw,'61')
        for count in (0,2):
            raw=table()
            raw['table']*=count
            with self.assertRaises(ValueError):clubs.standings(raw,'61')

    def test_reject_wrong_season_league_and_first_team(self):
        for edits in [dict(selectedSeason='2025/2026'),dict(id=64),
                      dict(selectedSeason='2026/2028',latestSeason='2026/2028')]:
            raw=table()
            raw['details'].update(edits)
            with self.assertRaises(ValueError):clubs.standings(raw,'61')
        board=clubs.standings(table('9084'),'9084')
        self.assertEqual(clubs.snapshot(U21,team(U21),board,{},DAY)['id'],U21)
        for edits in [dict(id=9937),dict(primaryLeagueId=47),dict(latestSeason='2025/2026'),
                      dict(name='Brentford'),dict(gender='female')]:
            raw=team(U21)
            raw['details'].update(edits)
            with self.assertRaises(ValueError):clubs.snapshot(U21,raw,board,{},DAY)

    def test_provisional_dates_are_not_midnight_kickoffs(self):
        games(self.raw).extend([fixture(9,at='2026-12-28'),fixture(10,matchTimeTbd=True),
                                fixture(11,matchDateTbd=True),fixture(12,postponed=True),
                                fixture(13,cancelled=True),fixture(14,at='2027-01-01',code='134')])
        upcoming=self.snapshot()['upcoming']
        self.assertEqual([g['state'] for g in upcoming],['','tbd','tbd','pending','postponed','cancelled'])
        self.assertTrue(all(len(g['t'])==10 and g['score'] is None for g in upcoming[1:]))
        old=self.snapshot()
        games(self.raw)[0]['status']['utcTime']='2026-12-26T15:00:00Z'
        self.assertEqual(self.snapshot(old)['upcoming'][0]['t'],'2026-12-27T00:00')
        games(self.raw)[0]['status']['utcTime']='2026-12-35'
        with self.assertRaises(ValueError):self.snapshot(old)

    def test_bad_score_future_final_or_wrong_participant(self):
        for changes in [dict(score=True),dict(score=None),dict(score=3),dict(id=int(TID))]:
            self.raw=team()
            games(self.raw)[-1]['home'].update(changes)
            with self.assertRaises(ValueError):self.snapshot()
        self.raw=team()
        games(self.raw).append(fixture(8,score=[0,0]))
        with self.assertRaises(ValueError):self.snapshot()
        games(self.raw)[-1]=fixture(9,code='186',score=[1,0])
        with self.assertRaises(ValueError):self.snapshot()

    def test_inserted_cup_game_does_not_drop_a_subscribed_match(self):
        games(self.raw).extend(fixture(i,at=f'2027-01-{i:02d}T15:30:00Z') for i in range(9,16))
        first=self.snapshot()
        self.assertEqual(len(first['upcoming']),8)
        games(self.raw).append(fixture(16,code='186',at='2027-01-02T18:30:00Z'))
        second=self.snapshot(first)
        self.assertEqual(len(second['upcoming']),8)
        self.assertEqual(second['retained'],first['upcoming'][-1:])
        self.assertEqual(self.snapshot(second),second)
        games(self.raw).pop()
        self.assertEqual(self.snapshot(second),first)

    def test_undated_cancellation_retains_only_the_known_match_date(self):
        old=self.snapshot()
        game=games(self.raw)[0]
        game['status']={'cancelled':True}
        result=self.snapshot(old)['upcoming'][0]
        self.assertEqual((result['t'],result['state']),('2026-12-27','cancelled'))
        self.assertEqual(self.snapshot()['upcoming'],[])
        game['away']['id']=999
        with self.assertRaises(ValueError):self.snapshot(old)

    def test_stale_snapshot_never_overwrites_newer_table(self):
        old=self.snapshot()
        for stale in [dict(old,day='2026-12-26'),dict(old,id='10011'),
                      dict(old,season='2027/2028'),dict(old,line=old['line'][:3]+[4])]:
            with self.assertRaises(ValueError):self.snapshot(stale)

    def test_protect_cup_and_older_league_results_even_if_totals_agree(self):
        old=self.snapshot()
        games(self.raw)[1]['home']['score']=3
        with self.assertRaises(ValueError):self.snapshot(old)
        self.raw=team()
        games(self.raw)[-1]['away']['score']=1
        games(self.raw)[-1]['home']['score']=0
        games(self.raw)[-2]['home']['score']=2
        games(self.raw)[-2]['away']['score']=2
        games(self.raw)[-3]['away']['score']=1
        self.assertEqual(self.snapshot()['line'],old['line'])
        with self.assertRaises(ValueError):self.snapshot(old)
        self.raw=team()
        games(self.raw).extend(fixture(n,score=[1,0],code='186') for n in [5,6])
        old=self.snapshot()
        self.assertNotIn('91000001',[g['id'] for g in old['recent']])
        games(self.raw)[4]['id']=91999999
        with self.assertRaises(ValueError):self.snapshot(old)

    def test_changed_final_kickoff_requires_matching_score_and_clubs(self):
        old=self.snapshot()
        games(self.raw)[-1]['status']['utcTime']='2026-12-19T18:00:00Z'
        with self.assertRaises(ValueError):self.snapshot(old)
        key='91000001'
        saved=dict(state='post',t='2026-12-20T03:00',a='801',b=TID,score=[0,2],u='/matches/test#'+key)
        path=self.root/'history'/(key+'.json')
        for edits in [dict(score=[2,0]),dict(b='802'),dict(state='in'),dict(u='/matches/test#9')]:
            path.write_text(json.dumps(dict(saved,**edits)))
            with self.assertRaises(ValueError):self.snapshot(old)
        (self.root/'lineups.json').write_text(json.dumps({key:saved}))
        self.assertEqual(self.snapshot(old)['leagueGames'][0]['t'],saved['t'])
        path.write_text(json.dumps(saved))
        self.assertTrue(self.snapshot(old)['recent'][-1]['history'])

    def test_league_match_can_corroborate_a_corrected_time(self):
        old=self.snapshot()
        game=games(self.raw)[-1]
        game['status']['utcTime']='2026-12-19T19:00:00Z'
        evidence=deepcopy(game)
        evidence.update(pageUrl='/matches/test#91000001')
        evidence['status']['scoreStr']='0 - 2'
        self.assertEqual(self.snapshot(old,[evidence])['leagueGames'][0]['t'],'2026-12-20T04:00')
        with self.assertRaises(ValueError):self.snapshot(old,[evidence,evidence])
        for edits in [dict(scoreStr='2 - 0'),dict(finished=False),dict(matchTimeTbd=True),
                      dict(utcTime='2026-12-19T18:00:00Z')]:
            stale=dict(evidence,status=dict(evidence['status'],**edits))
            with self.assertRaises(ValueError):self.snapshot(old,[stale])

    def test_same_day_final_reopens_only_the_matching_team(self):
        old=self.snapshot()
        g=old['upcoming'][0]
        row=dict(a=TID,b=g['other'],state='post',u='/games/test#'+g['id'],score=[0,1])
        def due(**change):
            return clubs.finished_since_snapshot(TID,old,{g['id']:dict(row,**change)})
        self.assertTrue(due())
        self.assertFalse(due(b='901'))
        self.assertFalse(due(state='in'))
        self.assertFalse(due(u='/games/test#7'))
        self.assertFalse(due(score=[]))

    def test_partial_refresh_keeps_failed_team_and_shares_league_fetch(self):
        out=self.root/'clubs.json'
        calls=[]
        failures=set()
        def fetch(url,key):
            calls.append(key)
            if key in failures:raise TimeoutError()
            if key.startswith('l'):return table(key[1:])
            return {'fallback':{'team-'+key[4:]:team(key[4:])}}
        subset={k:clubs.CLUBS[k] for k in [TID,'8262','8295']}
        with patch.dict(clubs.CLUBS,subset,clear=True),patch('builtins.print'):
            old=clubs.refresh(fetch,'2026-12-24',out)
            self.assertEqual(set(old),{'arouca','darmstadt','karlsruhe'})
            self.assertEqual(Counter(calls)['l146'],1)
            failures.update(['team8262','l61'])
            latest=clubs.refresh(fetch,DAY,out)
            self.assertEqual(latest['arouca'],old['arouca'])
            self.assertEqual(latest['darmstadt'],old['darmstadt'])
            self.assertEqual(latest['karlsruhe']['day'],DAY)
            before=out.read_bytes()
            self.assertEqual(json.loads(before),latest)
            calls.clear()
            self.assertEqual(clubs.refresh(fetch,DAY,out),latest)
            self.assertNotIn('team8295',calls)
            self.assertEqual(out.read_bytes(),before)
            self.assertFalse(out.with_suffix('.tmp').exists())


if __name__=='__main__':unittest.main()
