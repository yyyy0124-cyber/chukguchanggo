"""Publish short-lived copies of the verified public match rows alongside their source."""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import re
import subprocess
import sys

FEED = 'pulse/lineups.json'
SLOTS = tuple(f'pulse/live146/{n:02}.json' for n in range(72))
KST = timezone(timedelta(hours=9))


def paths_for(now, tracked):
    # Rotate filenames, since a CDN can ignore query parameters. Cover the next
    # minute plus a margin for a late push, and seed the whole ring on day one.
    first = int(now.timestamp()) // 10
    due = {SLOTS[(first + i) % len(SLOTS)] for i in range(9)}
    return [path for path in SLOTS if path in due or path not in tracked]


def include(key, row, now):
    if not re.fullmatch(r'[1-9][0-9]{0,15}', key) or not isinstance(row, dict):
        return False
    if (row.get('source') != 'FotMob' or not isinstance(row.get('u'), str)
            or not re.fullmatch(r'/matches/[^?#\s]+#' + key, row['u'])
            or not all(isinstance(row.get(k), str) and row[k].strip() for k in ('a', 'b', 'c'))
            or row['a'] == row['b']
            or any(k.startswith('_') or k.lower() in ('private', 'token', 'secret') for k in row)):
        return False
    names, score, phase = row.get('names'), row.get('score'), row.get('state')
    if (not isinstance(names, list) or len(names) != 2 or
            not all(isinstance(s, str) and s.strip() for s in names) or
            not isinstance(score, list) or len(score) != (0 if phase == 'pre' else 2) or
            not all(type(n) is int and 0 <= n < 100 for n in score) or
            not all(isinstance(row.get(k), list) for k in ('events', 'stats', 'kr', 'out'))):
        return False
    try:
        kickoff = datetime.strptime(row['t'], '%Y-%m-%dT%H:%M').replace(tzinfo=KST)
        stamps = [datetime.fromisoformat(row['checked'])]
        stamps.extend(datetime.fromisoformat(row[k]) for k in ('finishedAt', 'finalChecked')
                      if row.get(k))
        collected = datetime.fromisoformat(row['collectedAt']) if row.get('collectedAt') else stamps[0]
        if max(*stamps, collected) > now + timedelta(minutes=1):
            return False
        elapsed = (now - kickoff).total_seconds() / 60
        if phase == 'pre':
            return -120 <= elapsed <= 300
        if phase == 'in':
            return 0 <= elapsed <= 300
        if phase == 'post' and 0 <= elapsed <= 360:
            # A result correction can retain the last live collectedAt.
            return now - max(stamps) <= timedelta(minutes=30)
    except (KeyError, TypeError, ValueError, OverflowError):
        return False
    return False


def snapshot(feed, now):
    rows = {k: row for k, row in feed.items() if include(k, row, now)}
    if not rows:
        return None
    # Never copy the full feed's operational metadata or change a row's timestamps.
    meta = dict(live146=1, publishedAt=now.astimezone(timezone.utc).isoformat(timespec='seconds'))
    data = json.dumps({'_meta': meta, **rows}, ensure_ascii=False, allow_nan=False,
                      separators=(',', ':'))
    return (data + '\n').encode('utf8')


def git(*args, payload=None):
    return subprocess.check_output(['git', *args], input=payload)


def stage():
    # Work only from the exact public feed approved for this commit.
    if not git('diff', '--cached', '--name-only', '--', FEED):
        return
    feed = json.loads(git('show', ':' + FEED))
    now = datetime.now(timezone.utc)
    body = snapshot(feed, now)
    if not body:
        return
    tracked = set(git('ls-files', '--', *SLOTS).decode().splitlines())
    paths = paths_for(now, tracked)
    directory = Path('pulse/live146')
    if directory.is_symlink() or ((directory.exists() or tracked) and
            git('status', '--porcelain', '--untracked-files=all', '--ignored', '--', *paths)):
        raise ValueError('Refusing to replace modified live match snapshots')
    # Add one shared blob atomically to the index first. Even on interruption,
    # newly created slots are tracked and can be restored with the other outputs.
    blob = git('hash-object', '-w', '--stdin', payload=body).decode().strip()
    entries = ''.join(f'100644 {blob}\t{path}\n' for path in paths)
    git('update-index', '--add', '--index-info', payload=entries.encode('ascii'))
    git('restore', '--worktree', '--', *paths)


def restore():
    changed = git('diff', '--cached', '--name-only', '--', *SLOTS).decode().splitlines()
    if changed:
        git('restore', '--staged', '--worktree', '--', *changed)


if __name__ == '__main__':
    if sys.argv[1:] == ['--stage']:
        stage()
    elif sys.argv[1:] == ['--restore']:
        restore()
    else:
        raise SystemExit('Use --stage or --restore in the match publisher')
