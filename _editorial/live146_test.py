"""Offline tests. Git operations are confined to a new temporary repository."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import live146 as live


def game(now, phase='in', minutes=45):
    kickoff = (now - timedelta(minutes=minutes)).astimezone(live.KST)
    return dict(t=kickoff.isoformat(timespec='minutes')[:16], a='a', b='b', c='c',
                source='FotMob', u='/matches/a-vs-b/xyz#123', names=['홈', '원정'],
                state=phase, score=[] if phase == 'pre' else [1, 0], checked=now.isoformat(),
                collectedAt=(now - timedelta(minutes=1)).isoformat(),
                events=[], stats=[], out=[], kr=[], complete=(phase == 'post'))


class Snapshot(unittest.TestCase):
    now = datetime(2026, 12, 26, 15, 0, tzinfo=timezone.utc)

    def test_wrap_seed_and_fill_missing_slots_only(self):
        now = self.now - timedelta(seconds=1)
        ring = set(live.SLOTS)
        self.assertEqual(live.paths_for(now, set()), list(live.SLOTS))
        due = {live.SLOTS[-1], *live.SLOTS[:8]}
        self.assertEqual(set(live.paths_for(now, ring)), due)
        self.assertEqual(set(live.paths_for(now, ring - {live.SLOTS[20]})),
                         due | {live.SLOTS[20]})
        self.assertEqual(live.paths_for(now + timedelta(seconds=1), ring), list(live.SLOTS[:9]))

    def test_korean_midnight_and_windows(self):
        for phase, minutes, ok in (
            ('pre', -121, False), ('pre', -120, True), ('pre', 300, True),
            ('pre', 301, False), ('in', -1, False), ('in', 0, True),
            ('in', 300, True), ('in', 301, False), ('post', 361, False),
        ):
            with self.subTest(phase=phase, minutes=minutes):
                self.assertEqual(live.include('123', game(self.now, phase, minutes), self.now), ok)

    def test_final_correction_preserves_older_collected_time(self):
        row = game(self.now, 'post', 130)
        row['checked'] = row['collectedAt'] = (self.now - timedelta(minutes=31)).isoformat()
        self.assertIsNone(live.snapshot({'123': row}, self.now))
        for stamp in ('checked', 'finishedAt', 'finalChecked'):
            corrected = dict(row, **{stamp: (self.now - timedelta(minutes=30)).isoformat()})
            data = live.snapshot({'_meta': {'private': True}, '123': corrected}, self.now)
            self.assertEqual(json.loads(data), {'_meta': {'live146': 1,
                             'publishedAt': self.now.isoformat()}, '123': corrected})

    def test_reject_mismatched_and_invalid_rows(self):
        row = game(self.now)
        self.assertIsNone(live.snapshot({'124': row, 'bad': row, '_meta': {}}, self.now))
        for change in (dict(source='other'), dict(b='a'), dict(score=[True, 2]),
                       dict(score=[0, 100]), dict(state='unknown'), dict(t='bad'),
                       dict(checked='2026-12-26T13:00'), dict(_private=True),
                       dict(u='/matches/a-vs-b/xyz?key=value#123'), dict(names=[]),
                       dict(collectedAt=(self.now + timedelta(minutes=2)).isoformat())):
            with self.subTest(change=change):
                self.assertIsNone(live.snapshot({'123': {**row, **change}}, self.now))


class Publisher(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        clean = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        isolated = patch.dict(os.environ, clean, clear=True)
        isolated.start()
        self.addCleanup(isolated.stop)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(temp.name)
        live.git('init', '-q')
        live.git('config', 'core.autocrlf', 'false')
        live.git('config', 'user.name', 'test')
        live.git('config', 'user.email', 'test@example.com')
        live.git('config', 'commit.gpgsign', 'false')
        Path('pulse').mkdir()
        self.write_feed({})
        live.git('commit', '-qm', 'empty feed')
        live.git('sparse-checkout', 'set', 'pulse')
        self.row = game(datetime.now(timezone.utc))

    def write_feed(self, feed):
        Path(live.FEED).write_bytes(json.dumps(feed).encode())
        live.git('add', '--', live.FEED)

    def staged_slots(self):
        return live.git('diff', '--cached', '--name-only', '--', *live.SLOTS).decode().splitlines()

    def test_unchanged_feed_and_closed_window_skip_staging(self):
        self.write_feed({'123': self.row})
        live.git('commit', '-qm', 'existing feed')
        live.stage()
        self.write_feed({'123': game(datetime.now(timezone.utc), 'pre', -200)})
        live.stage()
        self.assertEqual(self.staged_slots(), [])

    def test_conflicting_local_file_is_preserved(self):
        path = Path(live.SLOTS[0])
        path.parent.mkdir()
        path.write_bytes(b'local')
        self.write_feed({'123': self.row})
        with self.assertRaises(ValueError):
            live.stage()
        live.restore()
        self.assertEqual(path.read_bytes(), b'local')
        self.assertEqual(self.staged_slots(), [])

    def test_restore_index_only_files_and_retry_after_a_concurrent_publish(self):
        self.write_feed({'123': self.row})
        real_git = live.git

        def interrupt(*args, **kwargs):
            if args[0] == 'restore':
                raise InterruptedError
            return real_git(*args, **kwargs)

        with patch.object(live, 'git', side_effect=interrupt), self.assertRaises(InterruptedError):
            live.stage()
        self.assertEqual(self.staged_slots(), list(live.SLOTS))
        live.restore()
        self.assertEqual(self.staged_slots(), [])
        live.stage()
        paths = self.staged_slots()
        self.assertEqual(paths, list(live.SLOTS))
        self.assertEqual(len({Path(p).read_bytes() for p in paths}), 1)
        self.assertEqual(json.loads(Path(paths[0]).read_bytes())['123'], self.row)
        live.git('commit', '--only', '-qm', 'first', '--', live.FEED, *paths)
        self.write_feed({'123': dict(self.row, score=[2, 0])})
        live.stage()
        self.assertEqual(len(self.staged_slots()), 9)
        live.restore()
        self.assertFalse(live.git('status', '--porcelain', '--', *live.SLOTS))
        live.stage()
        live.git('commit', '-qm', 'local attempt')
        live.git('checkout', '--detach', '-q', 'HEAD^')
        self.assertFalse(live.git('status', '--porcelain'))
        self.write_feed({'123': dict(self.row, score=[3, 0])})
        live.stage()
        retry = self.staged_slots()
        self.assertEqual(len(retry), 9)
        self.assertEqual(json.loads(Path(retry[0]).read_bytes())['123']['score'], [3, 0])


if __name__ == '__main__':
    unittest.main()
