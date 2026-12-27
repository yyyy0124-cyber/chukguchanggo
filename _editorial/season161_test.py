"""Exercise rollover without a network call or changing the active season."""
import copy
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import season47 as s
import season106
import season161 as ss
import update_leagues as ul


def sample(key,season,ids,start):
    rows=[dict(id=k,name='팀 '+k,played=0,pts=0,wins=0,draws=0,losses=0,
               scoresStr='0-0',goalConDiff=0) for k in ids]
    if key=='130':
        table={'tables':[dict(leagueName=label+' Conference',table={'all':part})
                        for label,part in [('Eastern',rows[:15]),('Western',rows[15:])]]}
    else:table=dict(leagueName=key,table={'all':rows})
    games=[]
    for a in ids:
        for b in ids:
            if a==b:continue
            mid=start+len(games)
            kickoff=season[:4]+('-08-19T01:00:00Z' if '/' in season else '-03-03T08:00:00Z')
            games.append(dict(id=mid,home=dict(id=a),away=dict(id=b),round=1,status=dict(utcTime=kickoff),
                              pageUrl='/matches/a-b/name#'+str(mid)))
    return dict(details=dict(id=int(key),selectedSeason=season,latestSeason=season),
                table=[dict(data=table)],fixtures=dict(allMatches=games))


def previous(ids,season='2026',mid=1):
    return dict(day='2026-12-27',season=season,teams={i:'팀 '+i for i in ids},
                games=[[season[:4]+'-11-27T16:00',int(ids[0]),int(ids[1]),'1-0',mid]])


def collect(key,old,data):
    return s.collect_league(key,old,{},lambda *_:data,None)


class Rollover(unittest.TestCase):
    def test_valid_paths_and_no_jump(self):
        for key,year,expected in [('9080','2026','2027'),('9116','2027','2028'),('47','2026/2027','2027/2028'),
                                  ('42','2027/2028','2028/2029'),('223','2026/2027','2027/2028'),
                                  ('130','2026','2027'),('130','2027','2027/2028'),('130','2027/2028','2028/2029')]:
            self.assertEqual(ss.successor(key,year),expected)
        for key,year in [('47','2026'),('47','2026/2029'),('130','2028'),('9116','2027/2028'),('130','../2027')]:
            self.assertFalse(ss.valid_season(key,year))

    def test_sprint_and_first_full_season_keep_distinct_player_records(self):
        for t,period in [('2026-11-15','2026'),('2027-05-10','2027'),('2027-09-23','2027/2028'),('2028-04-23','2027/2028')]:
            self.assertEqual(season106.period(t,True,'867280'),period)
            self.assertEqual(season106.period(t,False,'867280'),period)
            self.assertEqual(season106.period(t,True,'92630'),t[:4])
        ids=sorted(season106.MLS_TEAMS)
        doc=sample('130','2027/2028',ids,40000)
        old=previous(ids,'2027')
        old['games'][0][0]='2027-05-10T05:00'
        cal,leaders,feed=collect('130',old,doc)
        self.assertEqual(len(cal['games']),870)
        self.assertTrue(cal['season']==leaders['season']==feed['season']=='2027/2028')
        self.assertTrue(ss.player_season('2027/2028','2027','867280',cal,'2027-09-01'))
        self.assertFalse(ss.player_season('2027','2027/2028','867280',cal,'2027-09-01'))
        self.assertFalse(ss.player_season('2027/2028','2027','999',cal,'2027-09-01'))
        doc['fixtures']['allMatches'].pop()
        with self.assertRaises(ValueError):collect('130',old,doc)

    def test_european_promotion_and_nonoverlapping_fixture_ids(self):
        ids=[str(v) for v in range(900001,900021)]
        doc=sample('47','2027/2028',ids,20000)
        old=previous(ids[:-1]+['9825'],'2026/2027')
        cal,board,table=collect('47',old,doc)
        self.assertEqual(len(cal['games']),380)
        self.assertFalse(any(board['boards']))
        self.assertEqual(table['members']['club-'+ids[-1]],[ids[-1],'팀 '+ids[-1]])
        self.assertEqual(ss.moves({'47':old},{'47':cal}),{'9825':['47',None],ids[-1]:[None,'47']})
        for change in [dict(season='2028/2029'),dict(season='2026/2027'),dict(day='2000-01-01'),
                       dict(games=cal['games']+cal['games'][:1]),dict(games=[old['games'][0]])]:
            with self.assertRaises(ValueError):ss.validate_change('47',old,dict(cal,**change))
        old['games'][0][3]=''
        with self.assertRaises(ValueError):collect('47',old,doc)

    def test_only_a_verified_league_opener_can_reset_player_totals(self):
        import player_results
        p=dict(league='분데스리가',season='2026/27',checked='2027-05-01',starts=13,subs=5)
        snap=dict(id=54,team='9823',season='2027/2028',date='2027-08-19',totals=[1,1,0,0,90])
        game=['2027-08-19T02:00',9823,12,'',2000]
        cal={'54':dict(season='2027/2028',games=[game])}
        with patch.object(player_results,'installed_calendar',return_value=cal):
            player_results.league_totals(p,snap,False)
            self.assertEqual(p['starts'],13)
            game[3]='1-0'
            for stale in [dict(snap,team='99'),dict(snap,season='2028/2029'),dict(snap,totals=[18,12,9,4,810])]:
                player_results.league_totals(p,stale,False)
                self.assertEqual(p['starts'],13)
            player_results.league_totals(p,snap,False)
            self.assertEqual((p['season'],p['starts'],p['minutes']),('2027/28',1,90))
            player_results.league_totals(p,dict(snap,season='2026/2027',totals=[19,14,0,1,1200]),False)
            self.assertEqual(p['season'],'2027/28')

    def test_reject_mismatched_source_before_writing(self):
        ids=[str(v) for v in range(501,519)]
        doc=sample('54','2027/2028',ids,30000)
        old=previous(ids,'2026/2027')
        match=doc['fixtures']['allMatches'][0]
        team=doc['table'][0]['data']['table']['all'][0]
        for item,patches in [(doc['details'],dict(id=47)),(doc['details'],dict(latestSeason='2028/2029')),
                             (team,dict(played=1)),(team,dict(pts=1)),(match,dict(id=30001)),
                             (match['home'],dict(id=999)),(match['status'],dict(utcTime='2026-09-01T00:00:00Z')),
                             (match['status'],dict(finished=True,scoreStr='1 - 0'))]:
            with patch.dict(item,patches), self.assertRaises(ValueError):collect('54',old,doc)
        doc['fixtures']['allMatches'].pop()
        with self.assertRaises(ValueError):collect('54',old,doc)

    def test_korean_divisions_publish_together_with_archived_scores_and_ranks(self):
        base=[str(i) for i in range(101,130)]
        first,second=base[:12],base[12:]
        new1=first[:-1]+second[:3]
        new2=second[3:]+first[-1:]
        cal={'9080':previous(first),'9116':previous(second,mid=2)}
        rank={k:dict(season='2026',boards=[[[1,4,9,'선수','팀']]]) for k in cal}
        groups={'9080':'kor.1','9116':'kor.2'}
        state={c:dict(day='2026-12-27',table={},games={}) for c in groups.values()}
        candidates={k:collect(k,cal[k],sample(k,'2027',ids,num)) for k,ids,num in
                    [('9080',new1,50000),('9116',new2,60000)]}
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with patch.object(s,'ROOT',root),patch.object(ss,'ARCHIVE',root/'archive'),patch.object(ss,'STATE',root/'state.js'),patch.object(ss,'CUPS',root/'cups.json'):
                before=copy.deepcopy(cal)
                s.install({'9080':candidates['9080']},cal,rank,state,{},groups)
                self.assertEqual(cal,before)
                self.assertFalse((ss.ARCHIVE/'9080-2026.json').exists())
                changes=s.install(candidates,cal,rank,state,{},groups)
                self.assertEqual(changes[second[0]],['9116','9080'])
                self.assertEqual(changes[first[-1]],['9080','9116'])
                self.assertEqual(len(changes),4)
                self.assertEqual(set(cal['9080']['teams']),set(new1))
                self.assertFalse(set(cal['9080']['teams']) & set(cal['9116']['teams']))
                self.assertEqual(ss.state()['kor.1']['season'],'2027')
                archived=json.loads((ss.ARCHIVE/'9080-2026.json').read_bytes())
                self.assertEqual(archived['calendar'],before['9080'])
                self.assertEqual(archived['leaders']['boards'][0][0][1],4)
                self.assertEqual(json.loads((ss.ARCHIVE/'index.json').read_bytes()),{'9080-2026':[1],'9116-2026':[2]})
                self.assertFalse(any(rank['9080']['boards']))
                self.assertEqual(s.install(candidates,cal,rank,ss.state(),{},groups),{})

    def test_no_mixed_batch_on_io_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            a,b=Path(tmp)/'a.json',Path(tmp)/'b.json'
            a.write_bytes(b'{"year":2026}')
            replace=os.replace
            def fail_second(src,dst):
                if dst==b:raise OSError('simulated failure')
                return replace(src,dst)
            with patch.object(os,'replace',side_effect=fail_second),self.assertRaises(OSError):
                ss.publish({a:{'year':2027},b:{'year':2027}})
            self.assertEqual(a.read_bytes(),b'{"year":2026}')
            self.assertEqual(list(Path(tmp).iterdir()),[a])


if __name__=='__main__':unittest.main()
