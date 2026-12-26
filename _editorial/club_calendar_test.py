import datetime as dt
from tempfile import TemporaryDirectory
from pathlib import Path
import unittest, json
from club_calendar import reconcile, calendar, KST, run, home_schedule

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
            self.assertEqual(short['players'],doc['players'])
            expected={k:v[:7] for k,v in doc['events'].items()
                if -2<=(dt.date.fromisoformat(v[0][:10])-day).days<=10}
            # Outside the usual home window, keep exactly one confirmed fixture per team.
            for team in set(doc['players'].values())-{None,''}:
                later=[(key,row) for key,row in doc['events'].items()
                    if team in row[1:3] and not row[4] and row[5] and row[6]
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
