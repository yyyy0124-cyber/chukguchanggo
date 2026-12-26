"""Send verified match snapshots to a data-only ref without checking it out."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import sys

import live146 as live

REF = 'refs/heads/live-scores-147'
PREFIX = 'pulse/live146/'
FAST_PREFIX = 'pulse/live148/'
FAST_SLOTS = tuple(f'{FAST_PREFIX}{i:03}.json' for i in range(600))
LEGACY = frozenset(live.SLOTS)
ALL_SLOTS = LEGACY.union(FAST_SLOTS)
BOT = 'github-actions[bot]'


def git(*args, payload=None):
    env = {**os.environ, 'GIT_TERMINAL_PROMPT': '0'}
    if args[:2] == ('cat-file', '--batch-check=%(objecttype)'):
        # This is a local cache check. A promisor remote must not fetch the
        # commit with its default blob:none filter before the explicit fetch.
        env['GIT_NO_LAZY_FETCH'] = '1'
    return subprocess.check_output(
        ['git', '-c', 'http.lowSpeedLimit=100', '-c', 'http.lowSpeedTime=4', *args],
        input=payload, timeout=6, env=env)


def parent_tip():
    # An empty successful listing means first publication. A failed listing
    # must never be treated as permission to create an unrelated root.
    line = git('ls-remote', '--refs', 'origin', REF).decode().strip()
    if not line:
        return None
    sha, ref = line.split()
    if ref != REF or not re.fullmatch('[a-f0-9]{40}', sha):
        raise ValueError('Unexpected live scores ref')
    # A successful push leaves its objects in this worker. Reuse them only
    # when the advertised remote tip still matches; a concurrent update
    # causes a fetch here or an ordinary non-fast-forward rejection later.
    if git('cat-file', '--batch-check=%(objecttype)', payload=(sha+'\n').encode()).strip() != b'commit':
        # The Actions checkout is sparse. Read every compact snapshot in
        # one transfer rather than fetching each missing blob during validation.
        git('fetch', '--quiet', '--no-tags', '--depth=1', '--no-filter', '--no-write-fetch-head',
            '--refmap=', 'origin', sha)
    return sha


def read_ring(parent):
    # Do not adopt a pre-existing branch containing other files or symlinks.
    slots = {}
    has_fast_tree = False
    for line in git('ls-tree', '-r', '-t', '-z', parent).split(b'\0'):
        if not line:
            continue
        entry, name = line.decode().split('\t')
        mode, kind, sha = entry.split()
        if name in ('pulse', 'pulse/live146', 'pulse/live148') and (mode, kind) == ('040000', 'tree'):
            has_fast_tree |= name == 'pulse/live148'
            continue
        if name not in ALL_SLOTS or (mode, kind) != ('100644', 'blob') or name in slots:
            raise ValueError('Unexpected live scores path or mode')
        slots[name] = sha
    if slots.keys() != (ALL_SLOTS if has_fast_tree else LEGACY):
        raise ValueError('Incomplete live scores branch')
    return slots


def fast_paths(now, slots):
    # One pathname per UTC second, reused after ten minutes. The first
    # deployment on a validated legacy-only branch seeds every new path.
    if FAST_SLOTS[0] not in slots:
        return list(FAST_SLOTS)
    start = int(now.timestamp())
    return [FAST_SLOTS[(start+i) % len(FAST_SLOTS)] for i in range(45)]


def latest_snapshot(slots):
    # Both rings reference the same compact blobs. Validate each once.
    blobs = sorted(set(slots.values()))
    request = ''.join(sha+'\n' for sha in blobs).encode()
    import io
    stream = io.BytesIO(git('cat-file', '--batch', payload=request))
    latest = None
    for sha in blobs:
        oid, kind, length = stream.readline().decode().split()
        if oid != sha or kind != 'blob':
            raise ValueError('Missing live scores snapshot')
        body = stream.read(int(length))
        data = json.loads(body)
        at = datetime.fromisoformat(data['_meta']['publishedAt'])
        if (at.tzinfo is None or stream.read(1) != b'\n' or live.snapshot(data, at) != body):
            raise ValueError('Unexpected live scores contents')
        if latest is None or at > latest[0]:
            latest = (at, data)
        elif at == latest[0]:
            raise ValueError('Conflicting live scores snapshots')
    return latest


def warm(feed, now=None):
    # Only the first approaching kickoff on a fresh runner needs a download.
    # Claim this attempt before touching the network, even if it times out.
    root = os.getenv('RUNNER_TEMP')
    if not root:
        return
    marker = Path(root) / 'match-window-fast147.warm'
    now = now or datetime.now(timezone.utc)
    if marker.exists() or not any(
            isinstance(row, dict) and row.get('state') == 'pre' and live.include(k, row, now)
            and -900 <= (datetime.fromisoformat(row['t']).replace(tzinfo=live.KST) - now).total_seconds() <= 300
            for k, row in feed.items()):
        return
    marker.touch(exist_ok=False)
    parent = parent_tip()
    if parent:
        latest_snapshot(read_ring(parent))


def observed(row):
    stamps = ['checked', 'collectedAt']
    if row['state'] == 'post':
        stamps.extend(('finishedAt', 'finalChecked'))
    return max(datetime.fromisoformat(row[k]) for k in stamps if row.get(k))


def check_newer(now, data, latest):
    previous_at, previous = latest
    if now <= previous_at:
        raise ValueError('Obsolete live scores publication')
    order = {'pre': 0, 'in': 1, 'post': 2}
    for mid, old in previous.items():
        if mid == '_meta':
            continue
        cur = data.get(mid)
        if not cur:
            if old['state'] == 'in' and now - observed(old) < timedelta(minutes=5):
                raise ValueError('Missing active match')
            continue
        if (any(cur[k] != old[k] for k in ('t', 'a', 'b', 'c')) or
                order[cur['state']] < order[old['state']] or observed(cur) < observed(old) or
                (observed(cur) == observed(old) and cur['state'] == old['state'] and
                 cur['score'] != old['score'])):
            raise ValueError('Stale or conflicting match in live scores')


def tree(entries):
    return git('mktree', payload=''.join(entries).encode()).decode().strip()


def publish(feed, now=None, *, pending=()):
    """Call only after the normal schedule, match and player checks."""
    now = (now or datetime.now(timezone.utc)).replace(microsecond=0)
    # A minute-old checkout can lag the live branch. Pending rows must
    # come only from that branch's validated snapshot, never from main.
    if pending:
        feed = {k: row for k, row in feed.items() if k not in pending}
    body = live.snapshot(feed, now)
    if not body:
        return 0
    parent = parent_tip()
    slots = {}
    if parent:
        slots = read_ring(parent)
        latest = latest_snapshot(slots)
        if pending:
            feed.update((k, row) for k, row in latest[1].items() if k in pending)
            body = live.snapshot(feed, now)
        check_newer(now, json.loads(body), latest)
    paths = live.paths_for(now, slots) + fast_paths(now, slots)
    blob = git('hash-object', '-w', '--stdin', payload=body).decode().strip()
    slots.update(dict.fromkeys(paths, blob))
    ring = tree(f'100644 blob {slots[p]}\t{p.removeprefix(PREFIX)}\n' for p in live.SLOTS)
    fast_ring = tree(f'100644 blob {slots[p]}\t{p.removeprefix(FAST_PREFIX)}\n' for p in FAST_SLOTS)
    pulse = tree([f'040000 tree {ring}\tlive146\n', f'040000 tree {fast_ring}\tlive148\n'])
    root = tree([f'040000 tree {pulse}\tpulse\n'])
    parents = ['-p', parent] if parent else []
    commit = git('-c', 'user.name='+BOT, '-c', 'user.email=41898282+'+BOT+'@users.noreply.github.com',
                 'commit-tree', root, *parents, '-m', 'Refresh verified live scores').decode().strip()
    # An intervening writer will cause a non-fast-forward rejection.
    git('push', '--quiet', '--no-follow-tags', '--no-force', 'origin', commit+':'+REF)
    print(f'Live scores {commit[:10]} updated {len(paths)} paths')
    return len(paths)


def main():
    if (os.getenv('GITHUB_ACTIONS') != 'true' or
            os.getenv('GITHUB_REF') != 'refs/heads/main' or os.getenv('GITHUB_EVENT_NAME') != 'backup'):
        raise SystemExit('Only the main match backup may publish live scores')
    if len(sys.argv) == 1:
        return publish(json.loads(Path(live.FEED).read_bytes()))
    if sys.argv[1:] == ['--warm']:
        return warm(json.loads(Path(live.FEED).read_bytes()))
    pending = set(sys.argv[2:])
    if (sys.argv[1] != '--partial' or not pending or
            not all(re.fullmatch(r'[1-9][0-9]{0,15}', k) for k in pending)):
        raise SystemExit('Expected --partial followed by pending match IDs')
    publish(json.loads(Path(live.FEED).read_bytes()), pending=pending)


if __name__ == '__main__':
    main()
