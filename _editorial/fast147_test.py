"""End-to-end publisher tests using temporary file-only Git remotes."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import fast147 as fast
import live146 as live


def feed(at, score=0):
    return {'_meta': {'private': 'should never be sent'},
            '123': dict(t='2030-04-03T19:00', a='a', b='b', c='cup', names=['A', 'B'],
                        source='FotMob', u='/matches/a-b/demo#123', state='in', score=[score, 0],
                        collectedAt=at.isoformat(), checked=at.replace(second=0).isoformat(),
                        clock='12′', events=[], stats=[], out=[], kr=[])}


class Rules(unittest.TestCase):
    at = datetime(2030, 4, 3, 10, 11, 51, tzinfo=timezone.utc)

    def test_preload_once_near_kickoff_even_after_failure(self):
        kickoff = self.at.replace(minute=0, second=0)
        before = kickoff - timedelta(minutes=3)
        rows = feed(before)
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, RUNNER_TEMP=folder), \
                patch.object(fast, 'parent_tip', side_effect=subprocess.TimeoutExpired('git', 6)) as load:
            fast.warm(rows, before)
            rows['123'].update(state='pre', score=[])
            fast.warm(rows, kickoff - timedelta(minutes=6))
            fast.warm(rows, kickoff + timedelta(minutes=16))
            load.assert_not_called()
            with self.assertRaises(subprocess.TimeoutExpired):
                fast.warm(rows, before)
            fast.warm(rows, kickoff)
            load.assert_called_once()

    def test_cli_never_writes_from_other_jobs_or_local_runs(self):
        allowed = {'GITHUB_ACTIONS': 'true', 'GITHUB_REF': 'refs/heads/main', 'GITHUB_EVENT_NAME': 'backup'}
        with patch.object(fast, 'publish') as send, patch.object(fast.sys, 'argv', ['fast147.py']):
            for key in allowed:
                with patch.dict(os.environ, {**allowed, key: 'other'}), self.assertRaises(SystemExit):
                    fast.main()
            send.assert_not_called()
            with patch.dict(os.environ, allowed), patch.object(Path, 'read_bytes', return_value=b'{"123":{}}'):
                fast.main()
            send.assert_called_once_with({'123': {}})
        with patch.object(fast, 'git') as git:
            self.assertEqual(fast.publish({'_meta': {}}), 0)
            git.assert_not_called()

    def test_validation(self):
        latest = self.at, feed(self.at, 1)
        now = self.at + timedelta(seconds=30)
        for new in (feed(self.at - timedelta(seconds=1)), {}, feed(self.at, 0),
                    {'123': dict(feed(now)['123'], a='wrong')},
                    {'123': dict(feed(now)['123'], state='pre', score=[])}):
            with self.assertRaises(ValueError):
                fast.check_newer(now, new, latest)
        with self.assertRaises(ValueError):
            fast.check_newer(self.at, feed(self.at), latest)
        fast.check_newer(now, feed(now, 0), latest)  # Later VAR correction.
        with patch.object(fast, 'git', side_effect=subprocess.TimeoutExpired('git', 6)) as cmd:
            with self.assertRaises(subprocess.TimeoutExpired):
                fast.publish(feed(now), now)
            cmd.assert_called_once_with('ls-remote', '--refs', 'origin', fast.REF)

    def test_partial_cli_only_accepts_pending_match_ids_on_backup(self):
        allowed = {'GITHUB_ACTIONS': 'true', 'GITHUB_REF': 'refs/heads/main', 'GITHUB_EVENT_NAME': 'backup'}
        with patch.object(fast, 'publish') as send, patch.dict(os.environ, allowed), \
                patch.object(Path, 'read_bytes', return_value=b'{"123":{}}'):
            for args in [['123'], ['--partial'], ['--partial', '123', '_meta'], ['--partial', '0']]:
                with patch.object(fast.sys, 'argv', ['fast147.py', *args]), self.assertRaises(SystemExit):
                    fast.main()
            with patch.object(fast.sys, 'argv', ['fast147.py', '--partial', '456', '789']):
                for key in allowed:
                    with patch.dict(os.environ, {key: 'other'}), self.assertRaises(SystemExit):
                        fast.main()
                send.assert_not_called()
                fast.main()
                send.assert_called_once_with({'123': {}}, pending={'456', '789'})


class GitPublisher(unittest.TestCase):
    at = Rules.at

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1', GIT_ALLOW_PROTOCOL='file')
        clean = patch.dict(os.environ, env, clear=True)
        clean.start()
        self.addCleanup(clean.stop)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(temp.name)
        fast.git('init', '--bare', '-q', 'remote.git')
        Path('source').mkdir()
        os.chdir('source')
        fast.git('init', '-q', '-b', 'main')
        fast.git('remote', 'add', 'origin', (Path(temp.name)/'remote.git').as_uri())
        Path('unrelated').write_bytes(b'not in data branch')
        fast.git('add', 'unrelated')
        fast.git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'main')
        Path('pulse').mkdir()
        Path(live.FEED).write_bytes(json.dumps(feed(self.at)).encode())
        fast.git('add', live.FEED)
        Path('unrelated').write_bytes(b'uncommitted')
        Path('.git/FETCH_HEAD').write_bytes(b'sentinel')

    def state(self):
        return [fast.git('rev-parse', 'HEAD'), fast.git('symbolic-ref', 'HEAD'),
                Path('.git/index').read_bytes(), Path('.git/FETCH_HEAD').read_bytes(),
                Path(live.FEED).read_bytes(), Path('unrelated').read_bytes()]

    def tip(self):
        return fast.git('ls-remote', '--refs', 'origin', fast.REF).decode().split()[0]

    def test_cold_sparse_runner_fetches_all_snapshots_without_publishing(self):
        fast.git('--git-dir=../remote.git', 'config', 'uploadpack.allowFilter', 'true')
        fast.publish(feed(self.at), self.at)
        later = self.at + timedelta(seconds=10)
        fast.publish(feed(later, 1), later)
        tip = self.tip()
        remote = fast.git('remote', 'get-url', 'origin').decode().strip()
        cwd = Path.cwd()
        with tempfile.TemporaryDirectory() as tmp:
            runner = Path(tmp)/'runner'
            fast.git('init', '-q', str(runner))
            try:
                os.chdir(runner)
                fast.git('remote', 'add', 'origin', remote)
                fast.git('config', 'remote.origin.promisor', 'true')
                fast.git('config', 'remote.origin.partialclonefilter', 'blob:none')
                rows = feed(later)
                rows['123'].update(state='pre', score=[], t='2030-04-03T19:15')
                with patch.dict(os.environ, RUNNER_TEMP=tmp, GIT_NO_LAZY_FETCH='1'):
                    fast.warm(rows, later)
                    self.assertEqual(self.tip(), tip)
                    self.assertEqual(len(set(fast.read_ring(tip).values())), 2)
                    self.assertFalse(Path('.git/FETCH_HEAD').exists())
                    self.assertFalse(fast.git('for-each-ref'))
            finally:
                os.chdir(cwd)

    def test_orphan_seed_rotation_stale_and_intervening_writer(self):
        state = self.state()
        self.assertEqual(fast.publish(feed(self.at), self.at), 672)
        first = self.tip()
        self.assertEqual(fast.git('rev-list', '--parents', '-1', first).decode().split(), [first])
        self.assertEqual(fast.git('ls-tree', '-r', '--name-only', first).decode().splitlines(), sorted(fast.ALL_SLOTS))
        self.assertEqual(fast.git('show', first+':'+live.SLOTS[0]), live.snapshot(feed(self.at), self.at))
        later = self.at + timedelta(seconds=30)
        with patch.object(fast, 'git', wraps=fast.git) as cmd:
            self.assertEqual(fast.publish(feed(later, 1), later), 54)
            self.assertFalse(any(call.args[0]=='fetch' for call in cmd.call_args_list))
        second = self.tip()
        changed = fast.git('diff', '--name-only', first, second).decode().splitlines()
        self.assertEqual(changed, live.paths_for(later, set(live.SLOTS)) +
                         sorted(fast.fast_paths(later, fast.ALL_SLOTS)))
        self.assertEqual(fast.git('show', second+':'+changed[-1]), live.snapshot(feed(later, 1), later))
        self.assertEqual(fast.git('rev-parse', second+'^').decode().strip(), first)
        self.assertEqual(json.loads(fast.git('show', second+':'+changed[0]))['123']['score'], [1, 0])
        with self.assertRaises(ValueError):
            fast.publish(feed(self.at), later + timedelta(seconds=30))
        # Simulate a concurrent publisher advancing the ref after the parent lookup.
        with patch.object(fast, 'parent_tip', return_value=first), self.assertRaises(subprocess.CalledProcessError):
            fast.publish(feed(later + timedelta(seconds=30)), later + timedelta(seconds=30))
        self.assertEqual(self.tip(), second)
        self.assertFalse(Path('pulse/live146').exists())
        self.assertEqual(self.state(), state)

    def test_legacy_migration_and_wrap(self):
        now = self.at.replace(minute=19, second=55)
        blob = fast.git('hash-object', '-w', '--stdin', payload=live.snapshot(feed(self.at), self.at)).decode().strip()
        old = fast.tree(f'100644 blob {blob}\t{i:02}.json\n' for i in range(72))
        pulse = fast.tree([f'040000 tree {old}\tlive146\n'])
        root = fast.tree([f'040000 tree {pulse}\tpulse\n'])
        prev = fast.git('-c', 'user.name=test', '-c', 'user.email=test@example.com',
                        'commit-tree', root, '-m', 'legacy').decode().strip()
        fast.git('push', '--quiet', 'origin', prev+':'+fast.REF)
        self.assertEqual(fast.publish(feed(now), now), 609)
        head = self.tip()
        slots = fast.read_ring(head)
        self.assertEqual(slots.keys(), fast.ALL_SLOTS)
        self.assertEqual(len({slots[k] for k in fast.FAST_SLOTS}), 1)
        self.assertEqual(fast.fast_paths(now, slots), list(fast.FAST_SLOTS[-5:] + fast.FAST_SLOTS[:40]))
        self.assertEqual(fast.git('show', head+':'+fast.FAST_SLOTS[0]), live.snapshot(feed(now), now))
        for path in set(live.SLOTS) - set(live.paths_for(now, fast.LEGACY)):
            self.assertEqual(slots[path], blob)
        # Existing second-resolution trees must be complete, not silently reseeded.
        partial = fast.tree([f'100644 blob {blob}\t000.json\n'])
        broken = fast.tree([f'040000 tree {old}\tlive146\n', f'040000 tree {partial}\tlive148\n'])
        with self.assertRaises(ValueError):
            fast.read_ring(fast.tree([f'040000 tree {broken}\tpulse\n']))

    def test_partial_keeps_last_verified_rows_until_full_update(self):
        first = feed(self.at, 1)
        first['456'] = dict(first['123'], u='/matches/c-d/demo#456', a='c', b='d')
        fast.publish(first, self.at)
        later = self.at + timedelta(seconds=15)
        ready = feed(later, 2)
        ready['456'] = dict(first['456'], score=[0, 0], collectedAt=(self.at-timedelta(seconds=30)).isoformat())
        ready['789'] = dict(first['456'], u='/matches/e-f/demo#789')
        with self.assertRaises(ValueError):
            fast.publish(ready, later)
        self.assertEqual(fast.publish(ready, later, pending={'456', '789'}), 54)
        head = self.tip()
        body = fast.git('show', head+':'+fast.fast_paths(later, fast.ALL_SLOTS)[0])
        self.assertEqual(body, live.snapshot({**feed(later, 2), '456': first['456']}, later))
        self.assertEqual(ready['456']['score'], [0, 0])
        final = later + timedelta(seconds=2)
        with self.assertRaises(ValueError):
            fast.publish(first, final, pending={'456'})
        self.assertEqual(self.tip(), head)
        full = feed(later, 2)
        full['456'] = dict(first['456'], score=[1, 1], collectedAt=final.isoformat())
        self.assertEqual(fast.publish(full, final), 54)
        blob = fast.git('show', self.tip()+':'+fast.fast_paths(final, fast.ALL_SLOTS)[0])
        self.assertEqual(blob, live.snapshot(full, final))

    def test_refuse_to_adopt_unrelated_branch(self):
        fast.git('push', '--quiet', 'origin', 'HEAD:'+fast.REF)
        before = self.tip()
        with self.assertRaises(ValueError):
            fast.publish(feed(self.at), self.at)
        self.assertEqual(self.tip(), before)


if __name__ == '__main__':
    unittest.main()
