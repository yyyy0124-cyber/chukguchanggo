"""Bounded backup for missed scheduled runs. Only refresh open matches."""
from datetime import datetime
import os,sys
from matchday import playing_now, midpoint_due, awaiting_kickoff
from matchday import KST, TARGET, fixtures, moment, read, run, refresh_due, schedule_gaps, roster, focused, pending_fixtures, final_needs_check, calendar_gaps
from tracking97 import KOREA

def same_match(row, game):
    return tuple(row.get(x) for x in ('t','a','b','c')) == tuple(game[:4])

def window(now, games, data, clubs=()):
    for key,g in games.items():
        r=data.get(key,{})
        if not same_match(r,g):r={}
        if r.get('state')=='post':
            # One independent read after the final, including shootouts and extra time.
            if not r.get('finishedAt') or not final_needs_check(g,r):continue
            if (now-datetime.fromisoformat(r['finishedAt'])).total_seconds()<=3600:yield key
            continue
        # A table can receive the final score before the live record does.
        if g[5] and not r and not focused(g,clubs):continue
        elapsed=(now-moment(g[0])).total_seconds()/60
        if -120<=elapsed<=150 or (150<elapsed<=300 and (r.get('state')=='in' or g[5] or focused(g,clubs))):
            yield key

def needs_update(now, game, row, limit, clubs=(), *, backup=False):
    if not same_match(row,game):return True
    return refresh_due(now,game,row,limit,clubs,backup=backup)

def backup_limit(row):
    """Read active matches each minute; keep the five-minute pre-match cadence."""
    return 1 if row.get('state')=='in' else 5

def check(now, games, data, trigger, clubs=()):
    active=list(window(now,games,data,clubs))
    def stale(k,limit):
        return needs_update(now,games[k],data.get(k,{}),limit,clubs,backup=trigger=='backup')
    if not active:return 'closed'
    if trigger in ('backup','standby'):
        return 'collect' if any(stale(k,backup_limit(data.get(k,{}))) for k in active) else 'fresh'
    # A scheduled visit normally arrives within five minutes.
    if trigger=='schedule' and not any(stale(k,15) for k in active):return 'fresh'
    return 'watch'

def live_pass(data,now):
    """Choose the fast publication mode independently of the schedule watchdog."""
    live=[r for k,r in data.items() if k.isdigit() and r.get('state')=='in']
    if any(playing_now(now,r) for r in live):return 'playing'
    retry=data.get('_meta',{}).get('retry',{})
    if any(k.isdigit() and k not in retry and awaiting_kickoff(now,r,arm=True) for k,r in data.items()):
        return 'playing'
    return 'pause' if live else 'idle'

def collect_midpoint(now,data):
    # Calendar discovery, lineup retries and final rechecks stay on the full pass.
    games=fixtures()
    for key,g in data.get('_meta',{}).get('extra',{}).items():games.setdefault(key,g)
    retry=data.get('_meta',{}).get('retry',{})
    due={key for key,g in games.items() if key not in retry and key in data
         and same_match(data[key],g) and midpoint_due(now,data[key])}
    if due:run(now,only=due,midpoint=True)
    return 0

def main():
    now=datetime.now(KST)
    data=read(TARGET)
    games=fixtures()
    for key,g in data['_meta'].get('extra',{}).items():games.setdefault(key,g)
    trigger=os.getenv('GITHUB_EVENT_NAME','local')
    players=roster()
    registered=data['_meta'].get('registrations',{})
    blocked=set(data['_meta'].get('statuses159',{}))
    from contracts159 import eligible
    players={pid:p for pid,p in players.items() if eligible(registered.get(pid,{}),p[1],now.date().isoformat())}
    clubs={p[1] for p in players.values()}|{KOREA}
    supplement={}
    if trigger in ('backup','standby'):
        supplement=schedule_gaps(now,games,players,backup=True,blocked=blocked)
        games.update(supplement)
        # The recovery pass can span a minute boundary. Start the collection
        # clock after it, so the stored observation times include that wait.
        now=datetime.now(KST)
    action=check(now,games,data,trigger,clubs)
    if action=='closed':
        # No other game may be open. Keep the watchdog alive while a club feed is missing.
        pending=pending_fixtures(now,games,players,backup=True,blocked=blocked)
        if pending:
            print('::warning::해외파 일정 재확인 대기 (구단 ID)',','.join(sorted(pending)))
            action='watch'
        elif any(focused(g,clubs) for g in calendar_gaps(now,games,clubs,backup=True,blocked=blocked).values()):
            print('::warning::국가대표·해외파 시즌 일정 재확인 대기')
            action='watch'
    print('Match window',now.isoformat(timespec='minutes'),action,flush=True)
    if action=='collect':
        due={k for k in window(now,games,data,clubs)
             if needs_update(now,games[k],data.get(k,{}),backup_limit(data.get(k,{})),clubs,backup=trigger=='backup')}
        run(now,only=due,supplement=supplement,backup=trigger=='backup')
    if action=='closed' and trigger=='backup':return 3
    # A single scheduled run is not evidence that the next one will arrive.
    # Let the workflow's concurrency group keep one watchdog for the open window.
    if action in ('fresh','watch') and trigger not in ('backup','standby') and os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'],'a') as f:f.write('watch=true\n')
    return 0

if __name__=='__main__':
    if sys.argv[1:]==['--mode']:
        print(live_pass(read(TARGET),datetime.now(KST)))
    elif sys.argv[1:]==['--midpoint'] and os.getenv('GITHUB_EVENT_NAME')=='backup':
        raise SystemExit(collect_midpoint(datetime.now(KST),read(TARGET)))
    elif not sys.argv[1:]:raise SystemExit(main())
    else:raise SystemExit('Unexpected match window mode')
