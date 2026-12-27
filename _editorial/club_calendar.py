"""Build stable, score-free subscription calendars from the verified KST schedules."""
import datetime as dt
import json, re, hashlib
from pathlib import Path
from update_leagues import MAP, KST, compact, retired_cup

ROOT=Path('teams/data41')
OUT=ROOT/'subscriptions'
LABELS=dict(zip('47 87 54 55 53 9080 9116 42 73 130 223 132 133 138 209 141 9551'.split(),
 '프리미어리그|라리가|분데스리가|세리에 A|리그 1|K리그1|K리그2|챔피언스리그|유로파리그|MLS|J1리그|잉글랜드 FA컵|잉글랜드 리그컵|스페인 국왕컵|독일 DFB 포칼|코파 이탈리아|코리아컵'.split('|')))
FLAGS={'cancelled':'취소','postponed':'연기','pending':'일정 확인 중','tbd':'시간 미정'}
def load(p):
    return json.loads(Path(p).read_text())
def utc(d):
    return d.astimezone(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
def escape(s):
    return str(s).replace('\\','\\\\').replace('\r','').replace('\n','\\n').replace(';','\\;').replace(',','\\,')
def fold(line):
    out=''; size=0
    for c in line:
        n=len(c.encode())
        if size+n>75:
            out+='\r\n ';size=1
        out+=c;size+=n
    return out

def calendar(name, events):
    lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chukguchanggo//Club Calendar//KO','CALSCALE:GREGORIAN',
           'X-WR-CALNAME:'+escape('축구창고 · '+name),'X-WR-TIMEZONE:Asia/Seoul']
    for mid,(when,a,b,code,state,title,url,seq,at) in sorted(events,key=lambda item:item[1][0]):
        if retired_cup(code):continue
        label=FLAGS.get(state,'')
        status='CANCELLED' if state in ('cancelled','postponed') else 'TENTATIVE' if state else 'CONFIRMED'
        start=dt.datetime.fromisoformat(when).replace(tzinfo=KST)
        lines+=['BEGIN:VEVENT','UID:match-'+mid+'@chukguchanggo.com','DTSTAMP:'+at,'LAST-MODIFIED:'+at,'SEQUENCE:'+str(seq)]
        if len(when)==10:
            lines+=['DTSTART;VALUE=DATE:'+start.strftime('%Y%m%d'),'DURATION:P1D']
        else:
            lines+=['DTSTART:'+utc(start),'DURATION:PT2H']
        lines+=['SUMMARY:'+escape(('['+label+'] ' if label else '')+title),'STATUS:'+status,
                'TRANSP:TRANSPARENT','DESCRIPTION:'+escape(LABELS.get(code,code)+' · 축구창고'),
                'URL:https://chukguchanggo.com'+url,'END:VEVENT']
    lines.append('END:VCALENDAR')
    return ('\r\n'.join(map(fold,lines))+'\r\n').encode()

def active_events(rows):
    return {mid:row for mid,row in rows.items() if not retired_cup(row[3])}

def reconcile(rows,old,now):
    """ID, not date, identifies a fixture. A missing row cannot prove cancellation."""
    events={}; history=old.get('history',[])[:]
    # A retired competition is not a temporary gap in the source schedule.
    rows=active_events(rows)
    before=active_events(old.get('events',{}))
    # Before the MLS schedule arrives, a player feed can carry a temporary ID.
    # Only replace it on an exact kickoff, ordered pairing and matching club.
    def mls_pair(title):
        return tuple(re.sub(r' FC$','',v.strip()) for v in title.split(' vs '))
    confirmed_mls={(r[0],tid,mls_pair(r[5])) for key,r in rows.items()
                   if key.isdigit() and r[3]=='130' and not r[4] and r[2] for tid in r[1:3]}
    # A player-only placeholder can acquire a provider ID on the next refresh.
    # Require an exact kickoff, club, competition and ordered home/away title.
    def player_key(row):
        if not row[2] and len(row[0])==16 and row[6].startswith('/match/?player='):
            return row[0],row[1],row[3],row[5]
    known={player_key(row):mid for mid,row in {**before,**rows}.items()
           if mid.isdigit() and player_key(row) and row[4] in ('','pending')}
    for mid,row in list(rows.items()):
        if mid.startswith('p') and row[4]=='' and player_key(row) in known:
            rows.setdefault(known[player_key(row)],rows.pop(mid))
    for mid,prev in before.items():
        if (mid.startswith('p') and prev[3]=='MLS' and prev[4] in ('','pending') and player_key(prev)
                and (prev[0],prev[1],mls_pair(prev[5])) in confirmed_mls):
            continue
        if mid.startswith('p') and prev[4] in ('','pending') and player_key(prev) in known:
            continue
        if mid not in rows and prev[0][:10]>=(now.date()-dt.timedelta(days=30)).isoformat():
            rows[mid]=prev[:7]
            if not prev[4] and prev[0]>now.isoformat()[:16]:
                rows[mid][4]='pending'
    for mid,row in rows.items():
        prev=before.get(mid)
        if prev and prev[:7]==row:
            events[mid]=prev
            continue
        if prev and (prev[0],prev[4])!=(row[0],row[4]):
            history.append([mid,prev[0],prev[4],row[0],row[4],now.isoformat(timespec='minutes')])
        elif not prev and row[4] in ('cancelled','postponed'):
            history.append([mid,row[0],'',row[0],row[4],now.isoformat(timespec='minutes')])
        events[mid]=row+[(prev[7]+1 if prev else 0),utc(now)]
    return events,[v for v in history if v[0] in events][-2000:]

def home_schedule(doc,now):
    # Keep the normal window plus one future fixture per overseas club.
    # Fans following a team on a winter break still need its next match.
    start=(now.date()-dt.timedelta(days=2)).isoformat()
    end=(now.date()+dt.timedelta(days=10)).isoformat()
    active=active_events(doc['events'])
    events={key:row[:7] for key,row in active.items() if start<=row[0][:10]<=end}
    upcoming={}
    teams=set(doc['players'].values())-{None,''}
    for key,row in active.items():
        if row[4] or row[0][:10]<=end or not row[5] or not row[6]:continue
        for team in row[1:3]:
            if team in teams and (team not in upcoming or row[0]<upcoming[team][0]):
                upcoming[team]=(row[0],key)
    for _,key in upcoming.values():events[key]=doc['events'][key][:7]
    leagues={code:name for code,name in doc['leagues'].items() if not retired_cup(code)}
    return dict(day=now.date().isoformat(),players=doc['players'],leagues=leagues,events=events)

def run(dest=OUT):
    now=dt.datetime.now(KST)
    path=dest/'index.json'
    old=load(path) if path.exists() else {}
    base={k:v for k,v in load(ROOT/'season47/calendar.json').items() if not retired_cup(k)}
    domestic={k:v for k,v in load(ROOT/'domestic.json').items() if not retired_cup(k)}
    if not set(LABELS)<=base.keys()|domestic.keys():raise ValueError('Missing competitions')
    ko=load('teams/cup-names.json')
    names={};slugs=dict(MAP); supported=set(); placeholders=set()
    for code,comp in {**domestic,**base}.items():
        for tid,v in comp['teams'].items():
            if not tid.isdigit():continue
            name=v if isinstance(v,str) else v[0]
            if re.match(r'^(Winner|Loser) ',name):
                placeholders.add(tid)
            names[tid]=ko.get(name,name).replace('아스날','아스널')
            if isinstance(v,list) and v[1]:slugs[tid]=v[1]
            if code in base:supported.add(tid)
    for comp in load('pulse/cups.json').values():
        for tid,pair in comp['teams'].items():
            if pair[1]:slugs[tid]=pair[1]
    roster=json.JSONDecoder().raw_decode(Path('teams/roster30.js').read_text().split('window.ccClubs30=',1)[1])[0]
    players=load('players/overseas.json')['players']+load('players/coverage.json')['players']
    tidByPlayer={pid:str(v[2]) for pid,v in load('_editorial/korean_ids.json').items()}
    for p in players:
        tid=tidByPlayer.get(p['id']) or str(p.get('team',''))
        if not tid.isdigit():continue
        tidByPlayer[p['id']]=tid
        names.setdefault(tid,p['club']);supported.add(tid)
        slug=next((k for k,v in roster.items() if p['id'] in v.get('players',[]) or p['club']==v['name']),None)
        if slug:slugs.setdefault(tid,slug)
    for tid,slug in slugs.items():
        if tid in names and slug in roster:
            names[tid]=roster[slug]['name'].replace('아스날','아스널')
            supported.add(tid)
    rows={}; index={}
    for code,comp in {**base,**domestic}.items():
        flags=comp.get('interruptions',{})
        for g in comp['games']:
            when,a,b,score,mid=g[:5];a,b,mid=map(str,(a,b,mid))
            if a in placeholders or b in placeholders:continue
            if not mid.isdigit() or not when or a not in names or b not in names:continue
            link='/live/?cup='+code+'&match='+mid if code in domestic else '/match/?fixture='+mid
            state='tbd' if len(when)==10 or mid in comp.get('tentative',[]) else ''
            if state:when=when[:10]
            rows[mid]=[when,a,b,code,state,names[a]+' vs '+names[b],link]
            for team in (a,b):
                index[team,when[:10]]=mid
                if when[:10]>=now.date().isoformat():supported.add(team)
        for mid,(state,when,a,b) in flags.items():
            if state not in FLAGS or not mid.isdigit():continue
            prev=old.get('events',{}).get(mid)
            if prev:rows[mid]=prev[:4]+[state]+prev[5:7]
            elif when and a in names and b in names:
                rows[mid]=[when,a,b,code,state,names[a]+' vs '+names[b],'/my/?date='+when[:10]]
    # Add confirmed player fixtures beyond the league feeds, coalescing team-mates.
    for p in players:
        tid=tidByPlayer.get(p['id'])
        if not tid:continue
        for f in p.get('fixtures',[]):
            comp=f.get('competition') or p.get('league') or '소속팀 일정'
            if retired_cup(comp) or any(retired_cup(f.get(k)) for k in ('leagueId','parentLeagueId','competitionId')):continue
            when=dt.datetime.fromisoformat(f['kickoff']).astimezone(KST).isoformat()[:16]
            date=when[:10]
            if (tid,date) in index:continue
            m=re.search(r'(?:#|/match/)(\d+)$',f.get('source',''))
            mid=str(f.get('key') or (m and m[1]) or '')
            if not mid.isdigit():
                stable=tid+'|'+comp+'|'+f['opponent']+'|'+str(f.get('venue'))+'|'+str(f.get('source',''))
                mid='p'+hashlib.sha256(stable.encode()).hexdigest()[:18]
            if mid in rows:continue
            names2=[names[tid],ko.get(f['opponent'],f['opponent'])]
            if f.get('venue')=='원정':names2.reverse()
            rows[mid]=[when,tid,'',comp,'',' vs '.join(names2),'/match/?player='+p['id']+'&date='+date]
            index[tid,date]=mid
    events,history=reconcile(rows,old,now)
    teams={tid:[names[tid],slugs.get(tid,'')] for tid in sorted(supported) if tid in names and tid not in placeholders}
    # Keep previously published URLs alive. Orphaned teams get an empty feed
    # so existing subscribers clear removed fixtures without seeing a 404.
    removed={tid for row in old.get('events',{}).values() if retired_cup(row[3]) for tid in row[1:3]}
    published={**old.get('teams',{}),**teams}
    feeds={tid:[] for tid in published}
    for mid,row in events.items():
        for tid in row[1:3]:
            if tid in feeds:feeds[tid].append((mid,row))
    visible={tid:v for tid,v in published.items() if tid not in removed or tid in teams or feeds[tid]}
    doc=dict(teams=visible,players=tidByPlayer,events=events,history=history,leagues=LABELS)
    dest.mkdir(parents=True,exist_ok=True)
    for tid,items in feeds.items():
        if not tid.isdigit():raise ValueError('Bad team ID')
        data=calendar(published[tid][0],items)
        target=dest/(tid+'.ics')
        if not target.exists() or data!=target.read_bytes():target.write_bytes(data)
    path.write_text(compact(doc)+'\n')
    (dest/'home.json').write_text(compact(home_schedule(doc,now))+'\n')
    print('Club feeds',len(feeds),'matches',len(events),'changes',len(history))

if __name__=='__main__':run()
