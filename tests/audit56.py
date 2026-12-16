import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'_editorial'))
from audit_stamp56 import snapshot

class AuditTests(unittest.TestCase):
    current=dict(at='2026-12-15T19:00+09:00',flags=[],matches=10)
    def test_push_is_not_scheduled(self):
        push=snapshot(self.current,{},'push')
        self.assertNotIn('scheduledAt',push)
        self.assertEqual(push['trigger'],'push')
        saved=snapshot(self.current,push,'schedule')
        self.assertEqual(saved['scheduledAt'],self.current['at'])
        self.assertIsNone(snapshot(dict(self.current,at='2026-12-15T19:05+09:00'),saved,'schedule'))
    def test_manual_or_push_does_not_move_schedule(self):
        old=snapshot(self.current,{},'schedule')
        for mode in ('workflow_dispatch','push','local'):
            updated=snapshot(dict(self.current,matches=11,at='2026-12-15T20:00+09:00'),old,mode)
            self.assertEqual(updated['scheduledAt'],old['scheduledAt'])
            self.assertNotEqual(updated['trigger'],'schedule')
    def test_periodic_record_and_changed_report(self):
        old=snapshot(self.current,{},'schedule')
        newer=dict(self.current,at='2026-12-16T01:00+09:00')
        self.assertEqual(snapshot(newer,old,'schedule')['scheduledAt'],newer['at'])
        self.assertTrue(snapshot(dict(self.current,flags=[['late','1']]),old,'schedule'))

    def test_live_backups_have_their_own_timestamp(self):
        old=snapshot(self.current,{},'schedule')
        for mode in ('backup','standby'):
            report=dict(self.current,at='2026-12-15T19:05+09:00')
            updated=snapshot(report,old,mode)
            self.assertEqual(updated['at'],report['at'])
            self.assertEqual(updated['trigger'],mode)
            self.assertEqual(updated['scheduledAt'],old['scheduledAt'])

if __name__=='__main__':unittest.main()
