"""Exercise the active-match collector offline with a temporary feed."""
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import patch

import matchday as m
import match_window as window
import guard104
import update_leagues as source


def game(key='7',score=None):
    return ['2030-06-01T05:00','474525','9906','x138','/matches/example#'+key,
            score or [],['Arosa SC','Atletico Madrid'],'Copa del Rey']


def sample(state='in',goals=None,**fields):
    t,a,b,c,u=game()[:5]
    row=dict(t=t,a=a,b=b,c=c,u=u,kr=[],stats=[],events=goals or [],complete=True,state=state,
             score=[len(goals or []),0],clock='4′',checked='2030-06-01T05:03+09:00')
    return dict(row,**fields)


class Collector(unittest.TestCase):
    now=m.moment('2030-06-01T05:04')
    at=now.isoformat(timespec='seconds')

    def test_eight_games_collect_together_and_retry_only_failures(self):
        keys=[str(99988007000+n) for n in range(8)]
        extra={k:game(k) for k in keys}
        players={}
        for i,g in enumerate(extra.values()):
            g[1:3]=[str(1000+i),str(2000+i)]
            players[str(3000+i)]=['A'+str(i),g[2],'Team'+str(i),'a'+str(i)]
        meta=dict(extra=extra,form={},retry={},discovered='2030-06-01T02:00+09:00')
        original={k:sample(a=g[1],b=g[2],u=g[4],clock='3′') for k,g in extra.items()}
        gate=threading.Barrier(len(keys),timeout=6)
        calls={k:0 for k in keys}
        def fetch(k,g,players,previous,now):
            calls[k]+=1
            if calls[k]==1:gate.wait()
            if k==keys[0] or k==keys[1] and calls[k]==1:raise TimeoutError
            return sample(a=g[1],b=g[2],u=g[4])
        with tempfile.TemporaryDirectory() as folder, patch.object(m,'TARGET',m.Path(folder)/'feed.json'), \
             patch.object(m,'fetch',side_effect=fetch), patch.object(m,'roster',return_value=players), \
             patch('builtins.print'), patch.dict('os.environ',{'GITHUB_STEP_SUMMARY':''}), patch.object(m.time,'sleep'):
            m.TARGET.write_text(m.compact(dict(original,_meta=meta)))
            result=m.run(self.now,only=set(keys))
            self.assertEqual(result,m.read(m.TARGET))
            guard104.matches(original,result,self.now)
        self.assertEqual([calls[k] for k in keys],[2,2,1,1,1,1,1,1])
        self.assertEqual(list(result['_meta']['retry']),keys[:1])
        self.assertEqual(result[keys[0]],original[keys[0]])
        self.assertEqual(result[keys[1]]['observations'][-1][1],'재시도 성공')
        self.assertTrue(all(result[k]['clock']=='4′' and result[k]['collectedAt'] for k in keys[1:]))

    def test_both_urls_share_time_and_worker_resets_deadline(self):
        with patch.object(source.subprocess,'check_output',side_effect=subprocess.SubprocessError) as call, \
             patch.object(source.time,'monotonic',side_effect=[7,11,12]), \
             patch.dict('os.environ',{'CC_FIXTURES':'__no_cache134__'}):
            with self.assertRaises(subprocess.SubprocessError):
                m.bounded(12,m.page,'/matches/example#7','m7')
            with self.assertRaises(TimeoutError):
                m.bounded(12,m.page,'/matches/example#7','m7')
            with self.assertRaises(subprocess.SubprocessError):
                m.page('/matches/example#7','m7')
        self.assertEqual([float(c.args[0][3]) for c in call.call_args_list],[4,1,22,22])

    def test_budget_exhausted_does_not_start_further_retry(self):
        with patch.object(m,'fetch',side_effect=TimeoutError) as read, \
             patch.object(m.time,'monotonic',side_effect=[10,10+m.MATCH_SECONDS]):
            with self.assertRaises(TimeoutError):m.read_match('7',game(),{},sample(),self.now,10)
        read.assert_called_once()

    def test_delayed_and_missing_matches_lead_simultaneous_reads(self):
        due={k:game(k) for k in ('1','2','3','4','5')}
        due['5'][2]='1234'
        old={'1':sample(),'3':sample(checked='2030-06-01T05:01+09:00'),
             '4':sample(clockDelayed=True),'5':sample(clockDelayed=True)}
        self.assertEqual(m.collection_order(self.now,due,{'9906'},old),['4','2','3','1','5'])

    def test_missing_clock_rechecks_then_preserves_the_last_known_minute(self):
        for placeholder in ('—','--:--','<TBD>'):
            previous=sample(clock='3′')
            pending=sample(clock=placeholder)
            with patch.object(m,'page',return_value={}),patch.object(m,'parse',return_value=pending):
                kept=m.refresh_clock('7',game(),{},previous,pending,self.now)
            self.assertTrue(kept['clockDelayed'])
            self.assertEqual(kept['clock'],'3′')
            self.assertEqual(kept['checked'],previous['checked'])
            self.assertTrue(m.refresh_due(self.now+m.timedelta(minutes=1),game(),kept))
            with patch.object(m,'page',return_value={}),patch.object(m,'parse',return_value=sample()):
                recovered=m.refresh_clock('7',game(),{},kept,pending,self.now)
            self.assertFalse(recovered.get('clockDelayed'))
            self.assertEqual(m.changes(kept,recovered,self.at)[-1][1],'시계 복구')

    def test_stalled_recheck_does_not_erase_a_complete_goal_or_infer_var(self):
        goal=[4,0,0,'득점','A','']
        previous=sample(clockSince='2030-06-01T05:02:00+09:00')
        first=sample(goals=[goal])
        partial=sample(score=[1,0],complete=False)
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',return_value=partial):
            kept=m.refresh_clock('7',game(),{},previous,first,self.now)
            self.assertEqual(kept['events'],[goal])
            self.assertTrue(kept['clockDelayed'])
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',side_effect=[sample(),first]):
            with self.assertRaisesRegex(ValueError,'correction'):
                m.refresh_clock('7',game(),{},previous,sample(goals=[goal]),self.now)
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',side_effect=[sample(),sample()]):
            corrected=m.refresh_clock('7',game(),{},previous,sample(goals=[goal]),self.now)
            self.assertEqual(corrected['score'],[0,0])

    def test_pending_scorer_is_resolved_without_duplicate_goal_or_assist(self):
        goal=dict(type='Goal',isHome=True,time=4,player={'name':'<TBD>'},assistInput='TBD')
        events,complete=m.timeline(dict(matchFacts=dict(events=dict(events=[goal]))),[1,0])
        self.assertTrue(complete)
        self.assertEqual(events,[[4,0,0,'득점','','']])
        for player in (None,{},dict(name='&lt;TBD&gt;'),dict(name='Unknown Player')):
            goal['player']=player
            facts=dict(matchFacts=dict(events=dict(events=[goal])))
            self.assertEqual(m.timeline(facts,[1,0]),(events,True))
            self.assertEqual(m.timeline(facts,[0,0]),([],False))
        old=sample(goals=[[4,0,0,'득점','<TBD>','B']])
        named=sample(goals=[[4,0,0,'득점','A','B']])
        self.assertEqual([entry[1:4] for entry in m.changes(old,named,self.at)],[['득점 정정','4′','A']])
        self.assertEqual(m.changes(old,sample(),self.at)[0][1:4],['득점 취소','4′',''])

    def test_final_correction_needs_schedule_and_matching_recheck(self):
        goal=[4,0,0,'득점','A','']
        old=sample('post')
        corrected=sample('post',[goal])
        with patch.object(m,'page',return_value={}) as read, patch.object(m,'parse',return_value=corrected):
            with self.assertRaisesRegex(ValueError,'schedule'):m.fetch('7',game(),{},old,self.now)
            result=m.fetch('7',game(score=[1,0]),{},old,self.now)
            self.assertIn('?live=',read.call_args_list[-2].args[0])
            self.assertIn('?review=',read.call_args.args[0])
        self.assertEqual(m.changes(old,result,self.at)[1][1:4],['최종 점수 정정','','0-0 → 1-0'])
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',side_effect=[corrected,old]):
            with self.assertRaisesRegex(ValueError,'correction'):
                m.fetch('7',game(score=[1,0]),{},old,self.now)
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',return_value=dict(corrected,complete=False)):
            with self.assertRaisesRegex(ValueError,'Incomplete'):m.fetch('7',game(),{},corrected,self.now)

    def test_lineup_reordering_does_not_trigger_a_correction(self):
        xi=['4-4-2',[[str(i),'A'+str(i)] for i in range(11)]]
        first=sample(l=[xi,xi])
        again=sample(l=[['4-3-3',xi[1][::-1]],xi])
        self.assertEqual(m.changes(first,again,self.at),[])
        again['l'][0][1][0]=['22','Replacement']
        self.assertEqual(m.changes(first,again,self.at)[0][1],'선발 정정')

    def test_delayed_assist_and_verified_removal(self):
        goal=[4,0,0,'득점','A','']
        helper=goal[:5]+['B']
        first,second=sample(goals=[goal]),sample(goals=[helper])
        self.assertEqual([e[1:4] for e in m.changes(first,second,self.at)],[['도움','4′','B']])
        replacement=sample(goals=[goal[:5]+['C']])
        self.assertEqual(m.changes(second,replacement,self.at)[0][1:4],['도움 정정','4′','B → C'])
        m.verify_reduction('7',game(),{},second,first,self.now)
        self.assertEqual(first['events'][0][5],'B')
        final=sample('post',[helper[:5]+['']])
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',return_value=final):
            m.verify_reduction('7',game(),{},second,final,self.now)
        self.assertEqual(m.changes(second,final,self.at)[0][1:4],['도움 정정','4′','B → 취소'])

    def test_one_missing_substitution_does_not_imply_unused_bench(self):
        p=[0,'7','A','Home','a']
        original=sample(kr=[p+['교체 출전']],clock='3′')
        partial=sample(kr=[p+['벤치']],events=[[4,0,0,'경고','C','']])
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',side_effect=[partial,None]):
            self.assertEqual(m.fetch('7',game(),{},original,self.now)['kr'][0][-1],'교체 출전')
            with self.assertRaisesRegex(ValueError,'withdrawal'):m.fetch('7',game(),{},original,self.now)
        cancelled=dict(type='Substitution',isHome=True,isCancelled=True,swap=[dict(id=7),dict(id=8)])
        data=dict(content=dict(matchFacts=dict(events=dict(events=[cancelled]))))
        returned=sample(kr=[p+['벤치']])
        with patch.object(m,'page',return_value=data),patch.object(m,'parse',return_value=returned):
            self.assertEqual(m.fetch('7',game(),{},original,self.now)['kr'][0][-1],'벤치')

    def test_away_team_first_and_opponent_verification(self):
        players={'7':['A','9906','Team','a']}
        away=dict(id=9906,starters=[dict(id=i,name='A'+str(i)) for i in range(1,12)])
        line=dict(matchId=7,source='opta',lineupType='standard',awayTeam=away)
        meta=dict(matchId=7,matchTimeUTCDate='2030-05-31T20:00:00Z',leagueId=138,
                  homeTeam={'id':474525},awayTeam={'id':9906})
        data=dict(general=meta,header={'status':{}},content={'lineup':line})
        row=m.parse('7',game(),data,players)
        self.assertNotIn('l',row)
        self.assertIsNone(row['partialXI'][0])
        self.assertEqual(row['kr'][0][-1],'선발')
        line['homeTeam']=dict(id=999)
        self.assertNotIn('partialXI',m.parse('7',game(),data,players))

    def test_final_reopens_for_incomplete_events_or_schedule_revision_only(self):
        checked='2030-06-01T06:55+09:00'
        row=sample('post',finalChecked=checked,finishedAt=checked,checked=checked)
        now=m.moment('2030-06-01T07:00')
        def action(score,entry=row):
            return window.check(now,{'7':game(score=score)},{'7':entry},'standby')
        self.assertEqual(action([0,0]),'closed')
        self.assertEqual(action([0,0],dict(row,complete=False)),'collect')
        self.assertEqual(action([1,0]),'collect')
        now=m.moment('2030-06-01T08:00')
        self.assertEqual(action([1,0]),'closed')
        self.assertEqual(window.check(now,{'7':game()},{},'standby',{'9906'}),'collect')

    def test_partial_live_timeline_does_not_drop_confirmed_goal(self):
        goal=[3,0,0,'득점','A','B']
        card=[4,0,0,'경고','C','']
        original=sample(goals=[goal],clock='3′')
        partial=sample(score=[1,0],events=[card],complete=False)
        with patch.object(m,'page',return_value={}), patch.object(m,'parse',return_value=partial):
            result=m.fetch('7',game(),{},original,self.now)
        self.assertFalse(result['complete'])
        self.assertEqual(result['events'],[goal,card])
        self.assertEqual(m.changes(original,result,self.at),[])


if __name__=='__main__':unittest.main()
