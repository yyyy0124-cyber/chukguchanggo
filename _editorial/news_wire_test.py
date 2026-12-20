import unittest
import news_wire as w

class Collector(unittest.TestCase):
    def test_desk_preserves_manual_links_and_rejects_stale_and_unverified_rows(self):
        now=1797731617933
        pin=[['intl','2026-12-11','기획','/mag/','축구창고']]
        def row(n,topic):
            return [topic,'','축구 소식 '+str(n),'https://www.yna.co.kr/view/AKR'+str(n),'연합뉴스','yna',now,dict(at=now,code=200)]
        wire=dict(at=now,sources={'yna':dict(ok=True)},rows=[row(1,'intl'),row(2,'korean'),row(1,'intl'),row(3,'intl'),row(4,'korean')])
        wire['rows'][3][7]['miss']=2
        wire['rows'][4][6]-=49*w.HOUR
        rows=w.desk_rows(pin,wire)
        self.assertEqual(len(rows),3)
        self.assertEqual(rows[-1],pin[0])
        self.assertEqual(rows,w.desk_rows(rows,wire))
        wire['sources']['yna']['ok']=False
        self.assertEqual(rows,w.desk_rows(rows,wire))

    def test_watchdog_handoff_and_scheduled_recovery(self):
        now = 1800000000000
        wire = dict(sources={k:dict(lastOK=now) for k in w.SOURCES})
        def plan(elapsed, flag='--watchdog'):
            return w.recovery_plan(wire, now+elapsed, 'push', None, [flag])
        # A fresh snapshot can still need a successor when the previous window expires.
        self.assertEqual(plan(0), ('skip', True))
        self.assertEqual(plan(w.INTERVAL-1, '--backup'), ('skip', False))
        self.assertEqual(plan(w.INTERVAL), ('full', True))
        self.assertEqual(plan(w.INTERVAL, '--backup'), ('full', False))
        wire['lastScheduled'] = now
        wire['scheduledStreak'] = 1
        self.assertEqual(plan(0, '--backup'), ('skip', False))
        self.assertEqual(plan(0), ('skip', True))
        wire['scheduledStreak'] = w.STABLE_RUNS
        self.assertEqual(plan(0), ('skip', False))
        self.assertEqual(plan(0, '--backup'), ('stop', False))
        self.assertEqual(plan(w.INTERVAL), ('full', True))
        self.assertEqual(w.recovery_plan(wire,now+w.HOUR,'schedule','8,28,48 * * * *',[]),
                         ('full',False))

    def test_schedule_must_be_consistent_before_retiring_backup(self):
        now = 1800000000000
        def step(data, minutes, event='schedule', scope='full', fail=None):
            def get(k, t):
                if k == fail:
                    raise TimeoutError()
                return []
            return w.refresh(data, now + minutes*w.MINUTE, scope, event,
                             getter=get, pause=lambda _:None)
        data = step({}, 0)
        data = step(data, 10, scope='market')
        data = step(data, 20, 'backup')
        self.assertEqual(data['scheduledStreak'], 1)
        data = step(data, 45)
        self.assertEqual(data['scheduledStreak'], 1)
        data = step(data, 65)
        self.assertEqual(data['scheduledStreak'], 2)
        data = step(data, 85, fail='world')
        self.assertEqual(data['scheduledStreak'], 0)
        for minute in (105,125,145):
            data = step(data, minute)
        self.assertEqual(w.recovery_plan(data,now+146*w.MINUTE,'backup',None,['--backup']),
                         ('stop',False))
        self.assertEqual(w.recovery_plan(data,now+180*w.MINUTE,'push',None,['--watchdog']),
                         ('full',True))

    def test_day_without_cron_with_queued_window_handoffs(self):
        # Simulate 185-minute jobs, a queued successor and up to one missed
        # five-minute check per handoff. No network requests or real sleeps.
        start = 1800000000000
        data = {}
        writes = []
        for minute in range(24*60):
            now = start + minute*w.MINUTE
            offset = minute % 185
            if offset == 120:
                self.assertTrue(w.recovery_plan(data,now,'push',None,['--watchdog'])[1])
            if offset % 5 or (minute and not offset):
                continue
            scope, watch = w.recovery_plan(data,now,'backup',None,['--backup'])
            self.assertFalse(watch)
            self.assertIn(scope, ('full','skip'))
            if scope == 'full':
                writes.append(minute)
                data = dict(sources={k:dict(lastOK=now, lastAttempt=now) for k in w.SOURCES})
        self.assertEqual(writes[0],0)
        self.assertLessEqual(max(b-a for a,b in zip(writes,writes[1:]+[1440])),25)

    def test_partial_outage_backoff_does_not_delay_other_sources(self):
        now = 1800000000000
        wire = dict(sources={k:dict(lastOK=now) for k in w.SOURCES})
        wire['sources']['yna'] = dict(lastOK=None, lastAttempt=now, ok=False)
        self.assertFalse(w.due(wire, now+5*60000))
        self.assertTrue(w.due(wire, now+15*60000))
        wire['sources']['world']['lastOK'] = now-w.INTERVAL
        self.assertTrue(w.due(wire, now))

    def test_due_uses_each_source_and_promotes_late_market_slot(self):
        now = 1800000000000
        old = dict(at=now, sources={k:dict(lastOK=now) for k in w.SOURCES})
        slot = w.MARKET_SLOT
        self.assertIn("cron: '"+slot+"'", w.Path('.github/workflows/news.yml').read_text(encoding='utf8'))
        old['sources']['world']['lastOK'] = now - w.INTERVAL + 1
        self.assertEqual(w.mode(old,now,slot), 'market')
        self.assertEqual(w.mode(old,now,None,True), 'skip')
        self.assertEqual(w.mode(old,now+1,slot), 'full')
        self.assertEqual(w.mode(old,now+1,None,True), 'full')
        self.assertEqual(w.mode({},now,slot), 'full')

    def test_recovery_does_not_claim_a_schedule_or_mask_failed_sweeps(self):
        now = 1800000000000
        def empty(k,t):
            return []
        def down(k,t):
            raise TimeoutError()
        options = dict(getter=empty, pause=lambda _:None)
        first = w.refresh({},now,'full','schedule',**options)
        second = w.refresh(first,now+100,'market','schedule',**options)
        self.assertEqual(second['sources']['league']['lastOK'],now)
        third = w.refresh(second,now+w.INTERVAL,'full','backup',**options)
        self.assertEqual(third['lastScheduled'],now)
        self.assertEqual(third['trigger'],'backup')
        self.assertFalse(w.due(third,now+w.INTERVAL))
        for scope in ('market','full'):
            with self.assertRaises(RuntimeError):
                w.refresh(first,now+1,scope,'schedule',getter=down,pause=lambda _:None)
        self.assertEqual(first['at'],now)

    def test_interleaved_market_sweep(self):
        prev = {'ok': True, 'lastOK': 100, 'samples': [1]}
        now=1800000000000
        seen=[]
        old={'sources': {'world': prev},'rows': [['intl','2026-12-15','토트넘 축구 경기 일정','https://news.google.com/rss/articles/old','뉴스','world',now-1000]]}
        data=w.collect(old,now,lambda k,t:seen.append(k) or [],lambda url:200,lambda _:None,market_only=True)
        self.assertEqual(set(seen),{'market','market_kr','market_reports','market_abroad'})
        self.assertEqual(data['sources']['world'],prev)
        self.assertEqual(data['rows'][0][:7],old['rows'][0])
        self.assertEqual(data['sources']['market_reports']['lastOK'],now)

    def test_addresses(self):
        for url in ['https://news.google.com@localhost/rss/articles/a','http://www.yna.co.kr/a',
                    'https://news.google.com/rss/search','https://www.yna.co.kr.evil.test/a']:
            self.assertFalse(w.trusted(url))

    def test_only_korea_team_is_tagged_national_in_new_and_cached_news(self):
        now=1800000000000
        base='https://news.google.com/rss/articles/'
        old={'rows':[['national','2026-12-15','베트남 축구 국가대표팀 훈련',base+'cached','뉴스','korea',now-60000]]}
        def get(k,t):
            cases={'korea':['한국 축구대표팀, 브라질과 평가전','일본 축구대표팀 소집 명단 발표','K리그 동계 훈련'],
                   'world':['대한민국 여자 축구대표팀 명단 공개','캐나다 축구대표팀 새 감독 선임']}
            return [dict(key=k,title=title,url=base+k+str(i),source='뉴스',ms=t)
                    for i,title in enumerate(cases.get(k,[]))]
        data=w.collect(old,now,get,lambda url:200,lambda _:None)
        self.assertEqual(data['sources']['korea']['count'],1)
        self.assertEqual({r[3] for r in data['rows'] if r[0]=='national'},{base+'korea0',base+'world0'})
        self.assertTrue(any(r[3]==base+'cached' and r[0]=='intl' for r in data['rows']))

    def test_fresh_and_cached_sections_are_recomputed_from_title(self):
        now = 1800000000000
        base = 'https://news.google.com/rss/articles/'
        old = {'rows': [
            ['transfer','2026-12-15','말레이시아 축구 FIFA 제재',base+'1','뉴스','market',now-60000],
            ['korean','2026-12-15','손흥민 절친, 토트넘 경기 득점',base+'2','뉴스','abroad',now-60000],
            ['domestic','2026-12-15','K리그 무료 생중계 링크',base+'3','뉴스','league',now-60000]]}
        def fetch(key, t):
            title = {'world':'K리그 수원FC, 선수 영입 확정','market':'손흥민 LAFC 결승골',
                     'abroad':'프리미어리그 첼시 경기 연기','league':'오현규 베식타시 결승골'}.get(key)
            return [dict(key=key, title=title, url=base+key, source='뉴스', ms=t)] if title else []
        data = w.collect(old,now,fetch,lambda url:200,lambda _:None)
        self.assertEqual({r[3][len(base):]:r[0] for r in data['rows']},
                         {'1':'intl','2':'intl','world':'transfer','market':'korean',
                          'abroad':'intl','league':'korean'})

    def test_retry_history_and_quarantine(self):
        now=1800000000000
        url='https://news.google.com/rss/articles/foo'
        calls=[]
        def get(k,t):
            calls.append(k)
            if k=='world' and calls.count(k)==1:
                raise TimeoutError()
            if k!='world':
                return []
            return [dict(key=k,title='토트넘 축구 소식',ms=t,url=url,source='방송'),
                    dict(key=k,title='토트넘 축구보다 족구',ms=t,url=url+'2',source='방송')]
        first=w.collect({},now,get,lambda _:404,lambda _:None)
        self.assertEqual(len(calls),len(w.SOURCES)+1)
        self.assertEqual(len(first['rows']),1)
        self.assertEqual(first['rows'][0][7]['miss'],1)
        def down(*args):
            raise TimeoutError()
        second=w.collect(first,now+7*w.HOUR,down,lambda _:410,lambda _:None)
        self.assertEqual(second['rows'][0][:7],first['rows'][0][:7])
        self.assertEqual(second['sources']['world']['lastOK'],now)
        self.assertEqual(second['sources']['world']['samples'],[1,0])
        self.assertEqual(second['rows'][0][7]['miss'],2)
        third=w.collect(second,now+14*w.HOUR,get,lambda _:200,lambda _:None)
        self.assertEqual(third['rows'][0][7]['miss'],0)

if __name__=='__main__':
    unittest.main()
