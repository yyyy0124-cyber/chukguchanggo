"""Bounded backup for missed scheduled runs. Only refresh open matches."""
from datetime import datetime
import os
from matchday import KST, TARGET, age, fixtures, moment, read, run

def window(now, games, data):
    for key,g in games.items():
        r=data.get(key,{})
        if g[5] or r.get('state')=='post':continue
        elapsed=(now-moment(g[0])).total_seconds()/60
        if -90<=elapsed<=150 or (r.get('state')=='in' and 150<elapsed<=180):
            yield key

def check(now, games, data, trigger):
    active=list(window(now,games,data))
    def stale(k,limit):
        row=data.get(k,{})
        if tuple(row.get(x) for x in ('t','a','b','c'))!=tuple(games[k][:4]):return True
        mins=age(now,row.get('checked'))
        return mins<0 or mins>=limit
    if not active:return 'closed'
    if trigger=='backup':
        return 'collect' if any(stale(k,5) for k in active) else 'fresh'
    # A scheduled visit normally arrives within 5 min (10 for unchanged pregame data).
    if trigger=='schedule' and not any(stale(k,15) for k in active):return 'fresh'
    return 'watch'

def main():
    now=datetime.now(KST)
    data=read(TARGET)
    games=fixtures()
    for key,g in data['_meta'].get('extra',{}).items():games.setdefault(key,g)
    action=check(now,games,data,os.getenv('GITHUB_EVENT_NAME','local'))
    print('Match window',now.isoformat(timespec='minutes'),action,flush=True)
    if action=='collect':run(now,only=set(window(now,games,data)))
    if action=='closed' and os.getenv('GITHUB_EVENT_NAME')=='backup':return 3
    if action=='watch' and os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'],'a') as f:f.write('watch=true\n')
    return 0

if __name__=='__main__':raise SystemExit(main())
