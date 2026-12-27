"""Offline fixture recovery. No test touches remote sites, real feeds or Git branches."""
from copy import deepcopy
from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import recovery166 as r
import matchday as m


K='89000166'
T='2026-12-26T19:00'
NOW=m.moment('2026-12-27T03:00')
BASE=dict(t=T,a='101',b='202',c='x151',state='post',source='FotMob',names=['홈','원정'],
          u='/matches/home-vs-away/123#'+K,league='컵',score=[1,0],clock='',
          events=[[47,0,1,'경고','B','']],stats=[[0,'1011','선수',None,90,None,None,None,1,0,None,None,None,None]],
          kr=[[0,'1011','선수','홈','player-test','출전']],out=[],complete=False,
          checked='2026-12-26T21:00+09:00',finishedAt='2026-12-26T20:55+09:00')
META={'extra':{},'form':{'1011':dict(slug='player-test',club='홈',rows={})}}


def payload(key=K):
    def team(i):
        return dict(id=i,formation='4-3-3',starters=[
            dict(id=i*10+n,shirtNumber=n,name=f'{i}-{n}') for n in range(1,12)])
    def performance(tid,goals):
        fields={'minutes_played':90,'rating_title':7,'touches':40,'goals':goals,'assists':0,
                'chances_created':1,'total_shots':goals}
        return dict(teamId=tid,id=tid*10+1,name='선수',stats=[dict(stats={
            key:dict(key=key,stat=dict(value=value)) for key,value in fields.items()})])
    return dict(
        general=dict(matchId=key,leagueId=151,matchTimeUTCDate='2026-12-26T10:00:00Z',
                     homeTeam=dict(id=101),awayTeam=dict(id=202)),
        header=dict(status=dict(finished=True,scoreStr='1 - 0')),
        content=dict(lineup=dict(homeTeam=team(101),awayTeam=team(202),matchId=key,
                                 lineupType='standard',source='opta'),
                     matchFacts=dict(events=dict(events=[dict(type='Goal',time=24,isHome=True,
                                                             player=dict(name='선수'))])),
                     playerStats={'a':performance(101,1),'b':performance(202,0)}))


class Recovery(unittest.TestCase):
    def setUp(self):
        temp=TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root=Path(temp.name)
        self.feed=self.root/'pulse/lineups.json'
        self.state=self.root/'_editorial/recovery166.json'
        self.folder=self.root/'cache'
        self.base=deepcopy(BASE)
        r.write(self.feed,{K:self.base,'_meta':META})
        api=patch.object(m,'source_page',return_value=payload())
        self.api=api.start()
        self.addCleanup(api.stop)
        registry=patch.object(m,'roster',return_value={'1011':['선수','101','홈','player-test']})
        registry.start()
        self.addCleanup(registry.stop)

    def refresh(self,time=NOW,**kw):
        return r.run(time,self.folder,feed=self.feed,state=self.state,**kw)

    def test_complete_recovery_no_duplicates_or_spoiler_reset(self):
        status=self.refresh()
        self.assertFalse(status['pending'])
        self.assertIn(K,status['restored'])
        data=m.read(self.feed)
        row=data[K]
        self.assertEqual(m.verified_sides(row)[1][0],'4-3-3')
        self.assertEqual(len(row['l'][0][1]),11)
        self.assertEqual(row['finishedAt'],BASE['finishedAt'])
        self.assertEqual(row['kr'][0][5],'선발')
        self.assertEqual(row['stats'][0][7],40)
        self.assertEqual(len(row['stats']),2)
        self.assertEqual([e[3] for e in row['events']],['득점','경고'])
        self.assertEqual(data['_meta']['form']['1011']['rows'][K],[T[:10],90,1,0])
        self.assertEqual(self.refresh(),status)
        self.api.assert_called_once()
        self.assertEqual(m.read(self.feed),data)

    def test_collision_retry_rechecks_latest_evidence(self):
        self.refresh()
        newer=dict(self.base,observations=[['earlier','선발 확인']])
        r.write(self.feed,{K:newer,'_meta':META})
        self.refresh()
        self.assertEqual(m.read(self.feed)[K]['observations'],newer['observations'])
        self.api.assert_called_once()
        changed=dict(self.base,score=[0,0])
        r.write(self.feed,{K:changed,'_meta':META})
        self.assertEqual(self.refresh()['pending'][K]['status'],'conflict')
        self.assertEqual(m.read(self.feed)[K],changed)

    def test_reject_different_kickoff_club_fixture_score_or_phase(self):
        for edits in [
            {'matchId':'2'},{'matchTimeUTCDate':'2026-12-26T10:01:00Z'},{'leagueId':1},
            {'homeTeam':{'id':202}},{'abandoned':True},{'matchDateTbd':True}]:
            source=payload()
            source['general'].update(edits)
            with self.assertRaises(ValueError):r.candidate(K,self.base,source)
        for status in [dict(finished=False),dict(postponed=True),dict(matchTimeTbd=True),dict(awarded=True),dict(scoreStr='2 - 0')]:
            source=payload()
            source['header']['status'].update(status)
            with self.assertRaises(ValueError):r.candidate(K,self.base,source)

    def test_preserve_playing_time_and_sheet_during_conflict(self):
        row=r.candidate(K,self.base,payload())
        row['stats'][0][4]=55
        with self.assertRaises(ValueError):r.enrich(K,self.base,row)
        self.assertEqual(self.base,BASE)
        row=r.candidate(K,self.base,payload())
        old=dict(self.base,partialXI=[['4-4-2',[]],None])
        with self.assertRaises(ValueError):r.enrich(K,old,row)
        other=payload()
        other['content']['playerStats']['b']['id']=1011
        with self.assertRaises(ValueError):r.candidate(K,self.base,other)

    def test_missing_side_cannot_be_stitched_across_provider_reads(self):
        first=payload()
        del first['content']['lineup']['awayTeam']
        old=r.candidate(K,self.base,first)
        second=payload()
        del second['content']['lineup']['homeTeam']
        merged=r.enrich(K,old,r.candidate(K,old,second))
        self.assertNotIn('l',merged)
        self.assertEqual(merged['partialXI'],old['partialXI'])
        self.assertEqual(r.missing(merged),['awayXI'])
        source=payload()
        source['content']['lineup']['predicted']=True
        self.assertNotIn('l',r.candidate(K,self.base,source))

    def test_partial_coverage_and_retry_limits(self):
        source=payload()
        source['content']['playerStats']={}
        self.api.return_value=source
        result=self.refresh()
        self.assertEqual(result['pending'][K]['status'],'partial')
        self.assertEqual(result['pending'][K]['missing'],['stats','performance'])
        self.refresh(NOW+timedelta(minutes=59))
        self.api.assert_called_once()
        for n,delta in enumerate([1,4,16,40,72]):
            self.folder=self.root/str(n)
            result=self.refresh(NOW+timedelta(hours=delta))
        self.assertEqual(result['pending'][K]['status'],'exhausted')
        self.assertEqual(self.api.call_count,5)
        self.assertFalse(self.refresh(NOW+timedelta(days=16))['pending'])

    def test_network_failure_leaves_verified_snapshot_intact(self):
        previous=self.feed.read_bytes()
        self.api.side_effect=TimeoutError()
        status=self.refresh()
        self.assertEqual(status['pending'][K]['status'],'failed')
        self.assertEqual(self.feed.read_bytes(),previous)
        self.assertEqual(status['pending'][K]['next'],'2026-12-27T04:00+09:00')

    def test_daily_sweep_caps_requests_and_defers_a_recent_normal_read(self):
        feed={'_meta':META}
        for i in range(6):
            key=str(int(K)+i)
            feed[key]=dict(self.base,u='/matches/home-vs-away/123#'+key)
        feed[K]['checked']=NOW.isoformat(timespec='minutes')
        r.write(self.feed,feed)
        self.api.side_effect=TimeoutError()
        status=self.refresh(limit=99)
        self.assertEqual(self.api.call_count,r.MAX_BATCH)
        self.assertEqual(status['pending'][K]['attempts'],0)
        self.assertEqual(sum(v['attempts'] for v in status['pending'].values()),r.MAX_BATCH)

    def test_rolling_to_archived_and_live_gate(self):
        path=self.feed.parent/'history'/(K+'.json')
        r.write(path,self.base)
        for phase,t in [('in','2026-12-27T02:40'),('pre','2026-12-27T03:04')]:
            r.write(self.feed,{'9':dict(t=t,state=phase),'_meta':META})
            self.assertIsNone(self.refresh())
        self.api.assert_not_called()
        r.write(self.feed,{'_meta':META})
        self.assertFalse(self.refresh()['pending'])
        self.assertFalse(r.missing(m.read(path)))
        self.assertNotIn(K,m.read(self.feed))

    def test_routine_pass_cannot_drop_covered_columns(self):
        old=r.candidate(K,self.base,payload())
        fresh=deepcopy(BASE)
        m.retain_final_players(old,fresh)
        self.assertEqual(fresh['stats'][0][7],40)
        self.assertEqual(len(fresh['stats']),2)
        shifted=dict(BASE,t='2026-12-26T19:01')
        m.retain_final_players(old,shifted)
        self.assertEqual(shifted['stats'][0][7],None)

    def test_official_sheet_validates_both_elevens_and_identity(self):
        reviews=m.read(Path(__file__).with_name('appearance_reviews.json'))
        for key in ('6844215','6844223'):
            review=reviews[key]
            row=dict(state='post',source='FotMob',u='/matches/m#'+key,c=review['competition'],
                     t=review['kickoff'],a=review['home'],b=review['away'],score=review['score'],kr=[])
            current=deepcopy(row)
            m.apply_review(key,current,reviews)
            self.assertEqual([len(s[1]) for s in current['l']],[11,11])
            self.assertTrue(current['xiUrl'].startswith('https://www.tff.org/'))
            for edit in [dict(state='in'),dict(a='1'),dict(t='2026-12-25T00:00'),dict(score=[0,0])]:
                alternate=dict(row,**edit)
                m.apply_review(key,alternate,reviews)
                self.assertNotIn('l',alternate)
            bad=deepcopy(reviews)
            bad[key]['lineup']['sides'][1][1][0][0]=bad[key]['lineup']['sides'][1][1][1][0]
            m.apply_review(key,row,bad)
            self.assertNotIn('l',row)


if __name__=='__main__':unittest.main()
