import datetime as dt
from tempfile import TemporaryDirectory
from pathlib import Path
import unittest, json
from club_calendar import reconcile, calendar, KST, run, home_schedule, player_schedule, player_teams, registration_dates
from club_calendar import add_club_fixtures


class PlayerUpdates(unittest.TestCase):
    def setUp(self):
        self.now=dt.datetime(2026,12,27,12,tzinfo=KST)
        self.row=['2027-01-17T23:00','9906','8560','87','','아틀레티코 마드리드 vs 레알 소시에다드','/match/?fixture=5868201']
        self.base=dict(players={'lee-kang-in':'9906'},teams={'9906':['아틀레티코 마드리드','atletico']},leagues={'87':'라리가'})

    def test_tentative_confirmation_changes_and_cancellation_share_one_subscription(self):
        key='5868201'
        doc=self.base.copy()
        for seq,(stamp,raw,state) in enumerate([
            ('2027-01-17T23:00','pending','pending'),('2027-01-18T05:00','tbd','tbd'),
            ('2027-01-18T05:00','',''),('2027-01-19T01:30','',''),
            ('2027-01-19T01:30','postponed','postponed'),('2027-01-19T01:30','cancelled','cancelled')]):
            meta=dict(statuses159={key:raw} if raw else {})
            rows={key:[stamp,*self.row[1:]]} if state not in ('postponed','cancelled') else {}
            now=self.now+dt.timedelta(minutes=seq)
            events,history=reconcile(rows,doc,now,meta=meta)
            doc=dict(self.base,events=events,history=history)
            self.assertEqual(reconcile(rows,doc,now,meta=meta),(events,history))
            self.assertEqual(events[key][7],seq)
            self.assertEqual(events[key][4],state)
            self.assertEqual(len(history),seq)
            data=calendar('아틀레티코',events.items())
            self.assertEqual(data.count(b'UID:match-5868201@chukguchanggo.com'),1)
            self.assertIn(('SEQUENCE:'+str(seq)).encode(),data)
            self.assertIn(('STATUS:'+('TENTATIVE' if seq<2 else 'CONFIRMED' if seq<4 else 'CANCELLED')).encode(),data)
            self.assertEqual(b'DTSTART;VALUE=DATE:' in data,seq<2)
            self.assertEqual(b'DTSTART:' in data,seq>=2)
            self.assertEqual(player_schedule(doc,now)['history'],history)
        self.assertEqual(history[1][1:5],['2027-01-18','tbd','2027-01-18T05:00',''])

    def test_missing_league_still_gets_a_date_and_only_then_a_time(self):
        key='777'
        meta=dict(statuses159={key:'tbd'},provisional165={
            key:['2027-01-01','9906','123','61',['Club A','Club B'],'Liga Portugal']})
        teams=self.base['players']
        self.assertFalse(reconcile({}, {},self.now,meta=meta,players={'one':None})[0])
        rows,h=reconcile({}, {},self.now,meta=meta,players=teams,names={'9906':'가','123':'나'})
        self.assertEqual(rows[key][:6],['2027-01-01','9906','123','프리메이라리가','tbd','가 vs 나'])
        self.assertNotIn(b'DTSTART:',calendar('가',rows.items()))
        fixed=['2027-01-02T00:00',*rows[key][1:4],'',rows[key][5],'/match/?player=one&date=2027-01-02']
        current,h=reconcile({key:fixed},{'events':rows},self.now,players=teams)
        self.assertEqual(h[0][:5],[key,'2027-01-01','tbd','2027-01-02T00:00',''])
        data=calendar('가',current.items())
        self.assertIn(b'DTSTART:20270101T150000Z',data)
        self.assertIn(b'SEQUENCE:1',data)
        self.assertIn(b'UID:match-777@',data)

    def test_window_boundaries_rescheduled_outside_and_registration(self):
        def event(date,state=''):
            return [date,*self.row[1:4],state,*self.row[5:],1,'20261226T235500Z']
        events={'1':event('2026-12-27','pending'),'2':event('2027-01-26T23:59'),
                '3':event('2027-01-27T00:00'),'4':event('2026-12-09','postponed'),
                '5':event('2027-02-03T01:00'),'6':event('2026-12-26T12:00')}
        changed=[['5','2027-01-19T23:00','','2027-02-03T01:00','','2026-12-27T10:00+09:00']]
        doc=dict(self.base,events=events,history=changed,aliases={'p1':'1','p2':'3'})
        small=player_schedule(doc,self.now)
        self.assertEqual(set(small['events']),{'1','2','4','5'})
        self.assertEqual(small['aliases'],{'p1':'1'})
        self.assertEqual(small['history'],changed)
        doc['playerSince']={'lee-kang-in':'2027-01-01'}
        doc['playerUntil']={'lee-kang-in':'2027-01-31'}
        self.assertEqual(set(player_schedule(doc,self.now)['events']),{'2'})

    def merged(self,old=None,*,time='2027-02-07T02:00',state='',now=None,rows=None,
               meta=None,players=None,bounds=None,day=None,opposite=None):
        now=now or self.now
        day=day or now.date().isoformat()
        if rows is None:rows={}
        if players is None:players={'one':'8262'}
        game=dict(id='8001',t=time,other='8295',name='카를스루에',away=False,
                  competition='독일 2부',score=None,state=state)
        clubs={'darmstadt':dict(id='8262',line=[1,'8262'],league='146',day=day,upcoming=[game])}
        if opposite:
            away=dict(game,t=opposite,other='8262',name='다름슈타트',away=True)
            clubs['karlsruhe']=dict(id='8295',line=[2,'8295'],league='146',day=day,upcoming=[away])
        names={'8262':'다름슈타트','8295':'카를스루에'}
        ids=add_club_fixtures(rows,clubs,old or {},names,now,meta or {},players,bounds or {})
        aliases={}
        events,history=reconcile(rows,old or {},now,names=names,players=players,aliases=aliases,
                                 bounds=bounds,meta=meta)
        return dict(events=events,history=history,aliases=aliases,clubFixtures=ids,players=players,
                    teams={k:[v,''] for k,v in names.items()},leagues={},**(bounds or {}))

    def test_club_subscription_enters_player_window_without_uid_or_kickoff_change(self):
        first=self.merged()
        original=first['events']['8001']
        self.assertEqual(original[6],'/match/?fixture=8001')
        self.assertEqual(player_schedule(first,self.now)['clubFixtures'],['8001'])
        self.assertEqual(player_schedule(first,self.now)['events'],first['events'])
        now=self.now+dt.timedelta(days=20)
        row=[*original[:6],'/match/?player=one&date=2027-02-07']
        self.assertEqual(self.merged(first,now=now,rows={'8001':row}),first)
        self.assertEqual(self.merged(first,now=now,opposite=row[0]),first)
        changed='2027-02-08T05:30'
        feed=[changed,'8262','8295','x146','/matches/a-vs-b#8001',[]]
        meta=dict(discovered=now.isoformat(),clubGames={'8001':feed})
        second=self.merged(first,now=now,rows={'8001':row},meta=meta)
        self.assertEqual(second['events']['8001'],[changed,*original[1:7],1,'20270116T030000Z'])
        self.assertEqual(len(second['history']),1)
        self.assertEqual(self.merged(second,time=changed,now=now),second)
        self.assertEqual(calendar('다름슈타트',second['events'].items()).count(b'UID:match-8001@'),1)

    def test_club_calendar_preserves_priorities_and_respects_contracts(self):
        first=self.merged()
        source=first['events']['8001'][:6]+['/match/?player=one&date=2027-02-07']
        old=self.merged(rows={'8001':source})
        self.assertEqual(old['events']['8001'][6],source[6])
        for kw in [dict(players={'one':'999'}),dict(players={'one':None}),
                   dict(bounds={'playerUntil':{'one':'2027-02-06'}}),
                   dict(bounds={'playerSince':{'one':'2027-02-08'}})]:
            doc=self.merged(old,**kw)
            self.assertEqual(doc['events']['8001'][6],'/match/?fixture=8001')
            self.assertFalse(player_schedule(doc,self.now)['events'])
            self.assertFalse(home_schedule(doc,self.now)['events'])
            self.assertFalse(doc['history'])
        cup=['2027-02-08T05:30','8262','8295','209','',source[5],'/live/?cup=209&match=8001']
        self.assertEqual(self.merged(rows={'8001':cup})['events']['8001'][:7],cup)

    def test_tentative_or_conflicting_club_dates_never_trigger_timed_alerts(self):
        doc=self.merged()
        delayed=self.merged(doc,opposite='2027-02-07T20:00')
        row=delayed['events']['8001']
        self.assertEqual((row[0],row[4]),('2027-02-07','pending'))
        for state,expected in [('tbd','TENTATIVE'),('pending','TENTATIVE'),
                               ('cancelled','CANCELLED'),('postponed','CANCELLED')]:
            moved=self.merged(doc,state=state)
            out=calendar('다름슈타트',moved['events'].items())
            self.assertIn(('STATUS:'+expected).encode(),out)
            self.assertIn(b'DTSTART;VALUE=DATE:20270207',out)
            self.assertNotIn(b'DTSTART:',out)
            self.assertEqual(self.merged(moved,state=state),moved)
        now=self.now+dt.timedelta(days=18)
        cancelled=self.merged(doc,now=now,meta={'statuses159':{'8001':'cancelled'}})
        stale=self.merged(cancelled,now=now,day='2026-12-27')
        self.assertEqual(stale,cancelled)

    def test_player_alias_cannot_revive_the_old_date_after_rescheduling(self):
        first=self.merged()
        old=first['events']['8001'][:6]+['/match/?player=one&date=2027-02-07']
        doc=self.merged(first,rows={'pold':old})
        self.assertEqual(doc['aliases'],{'pold':'8001'})
        changed=self.merged(doc,rows={'pold':old},time='2027-02-08T05:30')
        self.assertEqual(set(changed['events']),{'8001'})
        self.assertEqual(changed['aliases'],doc['aliases'])
        self.assertEqual(changed['events']['8001'][0],'2027-02-08T05:30')

class Fixtures(unittest.TestCase):
    def setUp(self):
        self.now=dt.datetime(2026,12,16,11,tzinfo=KST)
        self.row=['2026-12-20T01:00','1','2','47','','가 vs 나','/match/?fixture=123']
    def test_followed_team_after_break(self):
        def event(t,flag=''):
            return [t,*self.row[1:4],flag,*self.row[5:]]
        doc=dict(players={'one':'1'},leagues={},events={
            'late':event('2027-01-21T12:00'),'next':event('2027-01-17T05:00'),
            'onhold':event('2027-01-10T06:00','pending'),'old':event('2026-12-15T18:30')})
        self.assertEqual(set(home_schedule(doc,self.now)['events']),{'old','next'})
    def test_change(self):
        old,h=reconcile({'123':self.row},{},self.now)
        for i,(t,flag) in enumerate([('2026-12-20T04:30',''),('2026-12-20T04:30','postponed'),('2026-12-26T01:00',''),('2026-12-26T01:00','cancelled')],1):
            row=self.row.copy();row[0]=t;row[4]=flag
            old,h=reconcile({'123':row},{'events':old,'history':h},self.now)
            self.assertEqual(old['123'][7],i)
            self.assertEqual(len(h),i)
            data=calendar('아스널',old.items())
            self.assertEqual(b'STATUS:CANCELLED' in data,bool(flag))
            self.assertIn(b'UID:match-123@chukguchanggo.com',data)
    def test_absence(self):
        old,h=reconcile({'123':self.row},{},self.now)
        after,h=reconcile({},{'events':old},self.now)
        self.assertEqual(after['123'][4],'pending')
        self.assertEqual(h[0][2],'')
    def test_registration_does_not_erase_history_or_club_fixtures(self):
        players=player_teams([
            {'id':'one','team':1,'registration':{'status':'out_of_contract'}},
            {'id':'two','team':2,'registration':{'status':'pending','clubId':'2'}},
            {'id':'three','registration':{'status':'active','clubId':'3'}},
            {'id':'four','team':4}],{'one':'1','three':'1'})
        self.assertEqual(players,{'one':None,'two':None,'three':'3','four':'4'})
        def fixture(player,day):
            return [day+'T01:00','1','','리그','','가 vs 나','/match/?player='+player+'&date='+day]
        old,_=reconcile({'psaved':fixture('one','2026-12-01'),'pghost':fixture('one','2026-12-22'),
                         'ptransfer':fixture('three','2026-12-23')},{},self.now)
        current,_=reconcile({'123':self.row},{'events':old},self.now,players=players)
        self.assertEqual(set(current),{'123','psaved'})
        self.assertEqual(current['psaved'],old['psaved'])
    def test_celtic_pending_duplicate_is_not_recreated(self):
        confirmed='pc6f4c9e06d71021ed1'
        pending='p7c37e7bfc7b7946092'
        row=['2026-12-31T04:45','9925','','스코틀랜드 프리미어십','','던디 유나이티드 vs 셀틱',
             '/match/?player=yang-hyun-jun&date=2026-12-31']
        stale=row.copy();stale[4]='pending'
        timestamp='20261214T000000Z'
        doc={'events':{pending:stale+[1,timestamp],confirmed:row+[0,timestamp]},'history':[[pending]]}
        for i in range(2):
            aliases={}
            result,h=reconcile({confirmed:row},doc,self.now,aliases=aliases)
            self.assertEqual(aliases,{pending:confirmed})
            self.assertEqual(result,{confirmed:row+[0,timestamp]})
            self.assertEqual(h,[])
            blob=calendar('셀틱',result.items())
            self.assertEqual(blob.count(b'BEGIN:VEVENT'),1)
            self.assertIn(b'STATUS:CONFIRMED',blob)
            doc=dict(events=result,history=h,aliases=aliases,leagues={},players={'yang-hyun-jun':'9925'})
            self.assertEqual(home_schedule(doc,self.now)['aliases'],aliases)
    def test_registration_bounds_do_not_remove_club_games(self):
        people=[{'id':'a','registration':{'status':'active','clubId':'1','since':'2027-01-03','until':'2027-01-10'}},
                {'id':'b','registration':{'status':'pending','until':'2027-01-10'}}]
        teams=player_teams(people,{})
        bounds=registration_dates(people,teams)
        self.assertEqual(bounds,{'playerSince':{'a':'2027-01-03'},'playerUntil':{'a':'2027-01-10'}})
        rows={k:[day+'T15:00',*self.row[1:]] for k,day in [('1','2027-01-02'),('2','2027-01-03'),('3','2027-01-11')]}
        old={'pold':['2027-01-11T08:00','1','','리그','','가 vs 다','/match/?player=a&date=2027-01-11',0,'20261212T000000Z']}
        events,_=reconcile(rows,{'events':old},self.now,players=teams,bounds=bounds)
        self.assertEqual(set(events),set(rows))
        home=home_schedule(dict(players=teams,events=events,leagues={},**bounds),self.now)
        self.assertEqual(list(home['events']),['2'])
        self.assertEqual(home['playerUntil'],bounds['playerUntil'])
        self.assertEqual(home['playerSince'],bounds['playerSince'])
    def test_uncertain_club_schedule_overrides_old_kickoff(self):
        old,_=reconcile({'123':self.row},{},self.now)
        for status,expected in [('cancelled','cancelled'),('postponed','postponed'),('abandoned','cancelled'),
                                ('matchDateTbd','pending'),('matchTimeTbd','tbd'),('unknown','pending')]:
            meta={'statuses159':{'123':status}}
            current,_=reconcile({'123':self.row},{'events':old},self.now,meta=meta)
            self.assertEqual(current['123'][4],expected)
            self.assertEqual(current['123'][7],1)
            data=calendar('가',current.items())
            if expected in ('pending','tbd'):
                self.assertIn(b'STATUS:TENTATIVE',data)
                self.assertIn(b'DTSTART;VALUE=DATE:20261220',data)
                self.assertNotIn(b'DTSTART:',data)
            else:
                self.assertIn(b'STATUS:CANCELLED',data)
            after,_=reconcile({'123':self.row},{'events':current},self.now,meta=meta)
            self.assertEqual(after,current)
            back,_=reconcile({'123':self.row},{'events':current},self.now)
            self.assertEqual(back['123'][:7],self.row)
            self.assertEqual(back['123'][7],2)
        after,_=reconcile({},{'events':old},self.now,meta={'statuses159':{'123':'postponed'}})
        self.assertEqual(after['123'][4],'postponed')
        later={'123':['2027-03-19T00:00',*self.row[1:]]}
        after,_=reconcile(later,{},self.now,meta={'statuses159':{'123':'pending'}})
        self.assertEqual(after['123'][:7],later['123'])
    def test_same_fixture_new_source_then_rescheduled(self):
        row=['2026-12-20T01:00','1','','리그','','가 vs 나','/match/?player=a&date=2026-12-20']
        old,_=reconcile({'pfirst':row},{},self.now)
        aliases={}
        current,_=reconcile({'psecond':row},{'events':old},self.now,aliases=aliases)
        self.assertEqual(current,old)
        self.assertEqual(aliases,{'psecond':'pfirst'})
        later=row.copy();later[0]='2026-12-20T05:30'
        after,h=reconcile({'psecond':later},{'events':current,'aliases':aliases},self.now)
        self.assertEqual(list(after),['pfirst'])
        self.assertEqual(after['pfirst'][7],1)
        self.assertEqual(h[0][:5],['pfirst',row[0],'',later[0],''])
        numeric={}
        upgraded,_=reconcile({'4321':later},{'events':after,'aliases':aliases},self.now,aliases=numeric)
        self.assertEqual(list(upgraded),['4321'])
        self.assertEqual(numeric,{'pfirst':'4321','psecond':'4321'})
    def test_one_game_two_player_calendars(self):
        names={'9773':'FC 포르투','10214':'CD 나시오날'}
        home=['2026-12-29T05:45','9773','','프리메이라리가','','FC 포르투 vs CD 나시오날',
              '/match/?player=hwang-in-beom&date=2026-12-29']
        away=home.copy();away[1]='10214';away[6]='/match/?player=song-min-kyu&date=2026-12-29'
        for rows in ({'ph':home,'pa':away},{'pa':away,'ph':home}):
            aliases={}
            games,h=reconcile(rows,{},self.now,names=names,aliases=aliases)
            self.assertEqual(aliases,{'pa':'ph'})
            self.assertEqual(list(games),['ph'])
            self.assertEqual(games['ph'][1:3],['9773','10214'])
            for tid in names:
                items=[(k,v) for k,v in games.items() if tid in v[1:3]]
                self.assertIn(b'UID:match-ph@chukguchanggo.com',calendar(names[tid],items))
        self.assertEqual(len(reconcile({'1':home,'2':away},{},self.now,names=names)[0]),2)
        # Same kickoff and labels are insufficient when IDs do not agree.
        for i,value in ((1,'567'),(3,'컵'),(5,'CD 나시오날 vs FC 포르투'),(5,'FC 포르투 vs 다른 팀')):
            other=away.copy();other[i]=value
            self.assertEqual(len(reconcile({'ph':home,'pa':other},{},self.now,names=names)[0]),2)
    def test_retired_fixtures_are_not_restored_as_pending(self):
        def event(code):
            return [*self.row[:3],code,*self.row[4:]]
        events={'1':event('134'),'2':event('Coupe de France'),'3':event('53'),'4':event('9551')}
        old=dict(events={k:v+[0,'20261215T000000Z'] for k,v in events.items()},
                 leagues={'134':'프랑스컵','53':'리그 1'},players={'player':'1'},history=[['1'],['3']])
        current,history=reconcile({'5':event('프랑스컵'),'6':event('x134')},old,self.now)
        self.assertEqual(set(current),{'3','4'})
        self.assertEqual(history[0],['3'])
        self.assertEqual(current['3'][4],'pending')
        self.assertEqual(calendar('가',old['events'].items()).count(b'BEGIN:VEVENT'),2)
        short=home_schedule(old,self.now)
        self.assertEqual(short['leagues'],{'53':'리그 1'})
        self.assertEqual(set(short['events']),{'3','4'})

    def test_retired_only_subscriber_gets_empty_feed(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            old=dict(teams={'99999999':['Archive','']},events={
                '90000001':['2027-01-10T00:00','99999999','9847','134','','Archive vs PSG','/live/?cup=134',0,'20261215T000000Z']})
            (root/'index.json').write_text(json.dumps(old))
            run(root)
            doc=json.loads((root/'index.json').read_text())
            self.assertNotIn('99999999',doc['teams'])
            self.assertNotIn('90000001',doc['events'])
            self.assertIn('9847',doc['teams'])
            feed=(root/'99999999.ics').read_bytes()
            self.assertIn(b'BEGIN:VCALENDAR',feed)
            self.assertNotIn(b'BEGIN:VEVENT',feed)
    def test_wien_provider_id_replaces_placeholder(self):
        temp='pd5b523883d62349452'
        row=['2027-01-23T03:30','10011','','오스트리아 분데스리가','',
             '아우스트리아 빈 vs 그라처 AK','/match/?player=1107251&date=2027-01-23']
        old,_=reconcile({temp:row},{},self.now)
        pending,h=reconcile({},{'events':old},self.now)
        before={'events':pending,'history':h}
        result,h=reconcile({'5846048':row},before,self.now)
        self.assertEqual(list(result),['5846048'])
        self.assertFalse(h)
        self.assertEqual(calendar('빈',result.items()).count(b'BEGIN:VEVENT'),1)
        for i in (0,1,3,5):
            other=row.copy()
            other[i]+='x'
            self.assertIn(temp,reconcile({'5846048':other},before,self.now)[0])
        self.assertEqual(reconcile({temp:row},{'events':result},self.now)[0],result)

    def test_output(self):
        old,h=reconcile({'123':self.row},{},self.now)
        data=calendar('축구창고'*20,old.items())
        self.assertIn(b'DTSTART:20261219T160000Z',data)
        self.assertTrue(all(len(s)<=75 for s in data.split(b'\r\n')))
        self.assertNotIn(b'\n',data.replace(b'\r\n',b''))
        self.assertEqual(reconcile({'123':self.row},{'events':old},self.now+dt.timedelta(hours=1))[0],old)
    def test_stable_feeds(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            run(root)
            doc=json.loads((root/'index.json').read_text())
            short=json.loads((root/'home.json').read_text())
            day=dt.date.fromisoformat(short['day'])
            summary=json.loads((root/'players165.json').read_text())
            self.assertEqual(summary,player_schedule(doc,dt.datetime.fromisoformat(short['day'])))
            self.assertEqual(short['players'],doc['players'])
            self.assertEqual(short['playerUntil'],doc['playerUntil'])
            self.assertEqual(short['playerSince'],doc['playerSince'])
            expected={k:v[:7] for k,v in doc['events'].items()
                if -2<=(dt.date.fromisoformat(v[0][:10])-day).days<=10}
            # Outside the usual home window, keep exactly one confirmed fixture per team.
            for team in set(doc['players'].values())-{None,''}:
                later=[(key,row) for key,row in doc['events'].items()
                    if team in row[1:3] and not row[4] and row[5] and row[6]
                    and any(tid==team and doc['playerSince'].get(pid,'')<=row[0][:10]<=doc['playerUntil'].get(pid,'9999-12-31')
                            for pid,tid in doc['players'].items())
                    and (dt.date.fromisoformat(row[0][:10])-day).days>10]
                if later:
                    key,row=min(later,key=lambda entry:entry[1][0])
                    expected[key]=row[:7]
            self.assertEqual(short['events'],expected)
            self.assertEqual(len(doc['players']),32)
            self.assertGreater(len(doc['teams']),150)
            self.assertEqual(len(doc['leagues']),17)
            self.assertNotIn('134',doc['leagues'])
            self.assertEqual(doc['leagues']['53'],'리그 1')
            self.assertTrue(any(v[3]=='53' for v in doc['events'].values()))
            self.assertFalse(any(v[3]=='134' for v in doc['events'].values()))
            before={f.name:f.read_bytes() for f in root.iterdir()}
            run(root)
            self.assertEqual(before,{f.name:f.read_bytes() for f in root.iterdir()})
            for tid in doc['teams']:
                blob=before[tid+'.ics']
                self.assertTrue(blob.startswith(b'BEGIN:VCALENDAR\r\n'))
                self.assertIn(b'END:VCALENDAR\r\n',blob)
                uids=[line for line in blob.splitlines() if line.startswith(b'UID:')]
                self.assertEqual(len(uids),len(set(uids)))
if __name__=='__main__':unittest.main()
