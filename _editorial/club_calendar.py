"""Build stable, score-free subscription calendars from the verified KST schedules."""
import datetime as dt
import json, re, hashlib
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit
from update_leagues import MAP, KST, compact, retired_cup
from overseas166 import CLUBS, SLUGS as OVERSEAS_CLUBS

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
        if state in ('pending','tbd'):when=when[:10]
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

def player_teams(players,ids):
    """An explicit null suppresses player reminders without dropping club feeds."""
    teams={}
    for p in players:
        pid=p['id']
        reg=p.get('registration') or {}
        current=reg.get('clubId') or ids.get(pid) or p.get('team')
        active=reg.get('status','active')=='active'
        teams[pid]=str(current) if active and str(current).isdigit() else None
    return teams

def registration_dates(players,teams):
    bounds={}
    for field in ('since','until'):
        values={}
        for p in players:
            day=(p.get('registration') or {}).get(field)
            if teams[p['id']] and day:values[p['id']]=dt.date.fromisoformat(day).isoformat()
        bounds['player'+field.title()]=values
    return bounds

def registered(pid,day,bounds):
    return bounds.get('playerSince',{}).get(pid,'')<=day<=bounds.get('playerUntil',{}).get(pid,'9999-12-31')

def competition_name(code):
    if code.startswith('코파 델 레이'):return LABELS['138']
    return LABELS.get(code,code)

def club_rows(clubs,names,now):
    """Calendar entries from verified club pages, including dates beyond player tracking."""
    today=now.date().isoformat()
    incoming={}
    for tid,(slug,league) in CLUBS.items():
        club=clubs.get(slug)
        if not club:continue
        if (club['id']!=tid or club['league']!=league or club['line'][1]!=tid
                or dt.date.fromisoformat(club['day'])>now.date()):
            raise ValueError('Unexpected club calendar '+slug)
        for game in club['upcoming']+club.get('retained',[]):
            key,other,at,state,comp=(game[k] for k in ('id','other','t','state','competition'))
            if at[:10]<today or state in ('final','live') or retired_cup(comp):continue
            if (not re.fullmatch('[1-9][0-9]*',key) or not re.fullmatch('[1-9][0-9]*',other)
                    or tid==other or type(game['away'])!=bool or state not in ('',*FLAGS)
                    or game.get('score') is not None or not comp or not game['name']
                    or not re.fullmatch(r'\d{4}-\d\d-\d\d(?:T\d\d:\d\d)?',at)):
                raise ValueError('Unverified club calendar event '+key)
            dt.datetime.fromisoformat(at)
            if not state and len(at)==10:state='tbd'
            if state:at=at[:10]
            pair=[tid,other]
            if game['away']:pair.reverse()
            title=' vs '.join(names[tid] if k==tid else names.get(k) or game['name'] for k in pair)
            row=[at,*pair,comp,state,title,'/match/?fixture='+key]
            prior=incoming.get(key)
            if prior:
                if prior[1][1:4]!=row[1:4]:raise ValueError('Conflicting club fixture '+key)
                if prior[0]>club['day']:continue
                if prior[0]==club['day'] and (prior[1][0],prior[1][4])!=(at,state):
                    # The same game appears on both clubs' pages. Do not send
                    # two reminders or pick a disputed kickoff by file order.
                    row[0]=min(prior[1][0],at)[:10]
                    row[4]=next(s for s in ('cancelled','postponed','pending')
                                if s=='pending' or s in (prior[1][4],state))
            incoming[key]=(club['day'],row)
    return incoming

def add_club_fixtures(rows,clubs,old,names,now,meta,players,bounds):
    """Keep the published numeric UID across the 30-day window and changes of club."""
    calendar=club_rows(clubs,names,now)
    before=old.get('events',{})
    checked=meta.get('discovered','')[:10]
    for key,(day,game) in calendar.items():
        previous=before.get(key)
        current=rows.get(key)
        # The main season and domestic cup calendars have their own authoritative
        # timings, flags and links. Never replace those with a club-page copy.
        if current and not current[6].startswith('/match/?player='):continue
        for known in (previous,current):
            if not known:continue
            if (known[2] and known[1:3]!=game[1:3]) or known[1] not in game[1:3]:
                raise ValueError('Club fixture participants changed '+key)
        # The rolling match feed can be more recent than a daily team snapshot.
        # A date-only flag from the same feed is applied by mark_uncertain below.
        feed=meta.get('clubGames',{}).get(key) or meta.get('extra',{}).get(key)
        verified=(feed and checked>=day and feed[1:3]==game[1:3] and not feed[5]
                  and feed[4].endswith('#'+key) and re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d',feed[0])
                  and key not in meta.get('statuses159',{}) and (not game[4] or checked>day))
        if verified:
            game[0],game[4]=feed[0],''
        elif current and not game[4] and not feed:
            game[0]=current[0]
        elif previous and not current:
            # A failed refresh can leave yesterday's club page alongside a
            # newer postponement. It must not silently restore timed alerts.
            changed=dt.datetime.strptime(previous[8],'%Y%m%dT%H%M%SZ').replace(tzinfo=dt.timezone.utc)
            if changed.astimezone(KST).date().isoformat()>day:
                game[0],game[4]=previous[0],previous[4]
        # Preserve an editorial opponent name and a player link only for a
        # matching registration. A departed player's page cannot own the event.
        if current:
            game[3],game[5]=current[3],current[5]
        if previous and previous[6]==game[6]:
            if not current:game[5]=previous[5]
        elif current or previous:
            source=current or previous
            link=re.fullmatch(r'/match/\?player=([\w-]+)&date=(\d{4}-\d\d-\d\d)',source[6])
            if (link and link[2]==game[0][:10] and players.get(link[1]) in game[1:3]
                    and registered(link[1],link[2],bounds)):
                game[6]=source[6]
            elif source[6]=='/players/schedule/' and game[4] in ('pending','tbd'):
                game[6]=source[6]
        rows[key]=game
    # A retired player UID may survive in an older profile after a reschedule.
    # Keep its alias instead of reviving an event at the old kickoff.
    for alias,target in old.get('aliases',{}).items():
        if target not in calendar or alias not in rows or not alias.startswith('p'):continue
        row=rows[alias]
        if (row[6].startswith('/match/?player=') and row[1] in rows[target][1:3]
                and (not row[2] or row[1:3]==rows[target][1:3]) and row[3]==rows[target][3]
                and row[5] in (rows[target][5],before.get(target,rows[target])[5])):
            del rows[alias]
    return sorted(calendar)

def coalesce(rows,before,names):
    """Only merge an exact pairing, competition and kickoff with compatible club IDs."""
    candidates={**before,**rows}
    groups=defaultdict(list)
    for mid,row in candidates.items():
        when,a,b,code,state,title,url=row[:7]
        if len(when)!=16 or state not in ('','pending') or not a:continue
        if not mid.isdigit() and not (mid.startswith('p') and url.startswith('/match/?player=') and a.isdigit()):continue
        pair=tuple(title.split(' vs '))
        if len(pair)!=2 or not all(pair) or pair[0]==pair[1]:continue
        comp=competition_name(code)
        if comp=='MLS':pair=tuple(re.sub(r' FC$','',x) for x in pair)
        groups[when,comp,pair].append(mid)
    aliases={}
    for (_,_,pair),keys in groups.items():
        if len(keys)<2 or sum(k.isdigit() for k in keys)>1:continue
        teams={tid for k in keys for tid in candidates[k][1:3] if tid}
        if len(teams)>2:continue
        ordered={tuple(candidates[k][1:3]) for k in keys if candidates[k][2]}
        if len(ordered)>1:continue
        if len(teams)==2 and not ordered:
            # Two player-only links on opposing teams. A name alone is not a
            # reliable identifier, so both club IDs must match their sides.
            ids={names.get(tid):tid for tid in teams}
            if set(ids)!=set(pair):continue
            ordered.add((ids[pair[0]],ids[pair[1]]))
        # Prefer the provider ID, then a published calendar UID. When two
        # were already published, the one still confirmed takes precedence.
        def rank(k):
            return (not k.isdigit(),k not in before,bool(candidates[k][4]),k not in rows,
                    int(candidates[k][1]),k)
        target=min(keys,key=rank)
        incoming=[k for k in keys if k in rows]
        source=min(incoming,key=rank) if incoming else target
        if incoming:
            row=candidates[source][:7]
            if ordered:row[1:3]=next(iter(ordered))
            rows[target]=row
        for k in keys:
            if k!=target:
                rows.pop(k,None)
                before.pop(k,None)
                aliases[k]=target
    return aliases

def mark_uncertain(rows,meta,now,names,players):
    """A club can withdraw a kickoff before the season snapshot catches up."""
    start=(now.date()-dt.timedelta(days=3)).isoformat()
    end=(now.date()+dt.timedelta(days=30)).isoformat()
    statuses=meta.get('statuses159',{})
    # A fixture outside our league calendars may first appear without an
    # announced kickoff. It must never acquire a synthetic midnight start.
    dates=meta.get('provisional165',{})
    if dates:
        from player_calendar159 import COMPETITIONS, OPPONENTS, TEAMS
        eligible=set(players.values())
        for mid,(day,a,b,code,pair,label) in dates.items():
            if (mid not in statuses or not mid.isdigit() or not start<=day<=end
                or not a.isdigit() or not b.isdigit() or a==b or not eligible.intersection((a,b))
                or retired_cup(code) or retired_cup(label)):continue
            prior=rows.get(mid)
            if prior:
                if prior[1:3]==[a,b] and prior[4] not in ('cancelled','postponed') and statuses[mid] in ('tbd','pending'):
                    rows[mid]=[day,*prior[1:]]
                continue
            title=' vs '.join(names.get(tid) or OPPONENTS.get(tid) or TEAMS.get(name,name)
                              for tid,name in zip((a,b),pair))
            rows[mid]=[day,a,b,COMPETITIONS.get(code,label),'pending',title,'/players/schedule/']
    for mid in statuses:
        row=rows.get(mid)
        if not row or not start<=row[0][:10]<=end or row[4]=='cancelled':continue
        raw=statuses.get(mid)
        if row[4]=='postponed' and raw not in ('cancelled','abandoned'):continue
        if raw in ('cancelled','abandoned','postponed'):
            state='postponed' if raw=='postponed' else 'cancelled'
        elif raw in ('tbd','matchTimeTbd'):
            state='tbd'
        else:
            state='pending'
        # A blocked time must not leak into notifications or DTSTART.
        when=row[0][:10] if state in ('tbd','pending') else row[0]
        rows[mid]=[when,*row[1:4],state,*row[5:7]]

def reconcile(rows,old,now,*,names=None,players=None,aliases=None,bounds=None,meta=None):
    """ID, not date, identifies a fixture. A missing row cannot prove cancellation."""
    events={}; history=old.get('history',[])[:]
    # A retired competition is not a temporary gap in the source schedule.
    rows=active_events(rows)
    before=active_events(old.get('events',{}))
    # A club may have changed its source URL before moving kickoff. A
    # previously verified alias still belongs to the same subscription UID.
    for alias,target in old.get('aliases',{}).items():
        if alias not in rows or target not in before or target in rows:continue
        item,prev=rows[alias],before[target]
        if (item[1] in prev[1:3] and item[3]==prev[3] and item[5]==prev[5]
                and item[6].startswith('/match/?player=') and prev[6].startswith('/match/?player=')):
            rows[target]=rows.pop(alias)
            if prev[2] and not item[2]:rows[target]=[item[0],*prev[1:3],*item[3:]]
    merged=coalesce(rows,before,names or {})
    for mid,prev in before.items():
        if mid not in rows and prev[0][:10]>=(now.date()-dt.timedelta(days=30)).isoformat():
            link=re.match(r'/match/\?player=([^&]+)',prev[6])
            if link and players is not None and prev[0]>now.isoformat()[:16]:
                if players.get(link[1]) not in prev[1:3] or not registered(link[1],prev[0][:10],bounds or {}):continue
            rows[mid]=prev[:7]
            if not prev[4] and prev[0]>now.isoformat()[:16]:
                rows[mid][4]='pending'
    mark_uncertain(rows,meta or {},now,names or {},players or {})
    for mid,row in rows.items():
        if mid.isdigit() and row[4] in ('pending','tbd'):
            row=[row[0][:10],*row[1:]]
        prev=before.get(mid)
        if prev and prev[:7]==row:
            events[mid]=prev
            continue
        if prev and (prev[0],prev[4])!=(row[0],row[4]):
            history.append([mid,prev[0],prev[4],row[0],row[4],now.isoformat(timespec='minutes')])
        elif not prev and row[4] in ('cancelled','postponed'):
            history.append([mid,row[0],'',row[0],row[4],now.isoformat(timespec='minutes')])
        events[mid]=row+[(prev[7]+1 if prev else 0),utc(now)]
    if aliases is not None:
        for key,mid in {**old.get('aliases',{}),**merged}.items():
            target=merged.get(mid,mid)
            if key not in events and target in events:aliases[key]=target
    return events,[v for v in history if v[0] in events][-2000:]

def home_schedule(doc,now):
    # Keep the normal window plus one future fixture per overseas club.
    # Fans following a team on a winter break still need its next match.
    start=(now.date()-dt.timedelta(days=2)).isoformat()
    end=(now.date()+dt.timedelta(days=10)).isoformat()
    active=active_events(doc['events'])
    events={key:row[:7] for key,row in active.items() if start<=row[0][:10]<=end}
    upcoming={}
    owners=defaultdict(list)
    for pid,tid in doc['players'].items():
        if tid:owners[tid].append(pid)
    for key,row in active.items():
        if row[4] or row[0][:10]<=end or not row[5] or not row[6]:continue
        for team in row[1:3]:
            if any(registered(p,row[0][:10],doc) for p in owners.get(team,())) and (team not in upcoming or row[0]<upcoming[team][0]):
                upcoming[team]=(row[0],key)
    for _,key in upcoming.values():events[key]=doc['events'][key][:7]
    leagues={code:name for code,name in doc['leagues'].items() if not retired_cup(code)}
    aliases={k:v for k,v in doc.get('aliases',{}).items() if v in events}
    return dict(day=now.date().isoformat(),players=doc['players'],leagues=leagues,events=events,aliases=aliases,
                playerUntil=doc.get('playerUntil',{}),playerSince=doc.get('playerSince',{}))

def player_schedule(doc,now):
    """Subset the canonical calendar without putting date-only fixtures in timed reminders."""
    today=now.date().isoformat()
    start=(now.date()-dt.timedelta(days=30)).isoformat()
    end=(now.date()+dt.timedelta(days=30)).isoformat()
    owners=defaultdict(list)
    for pid,tid in doc['players'].items():
        if tid:owners[tid].append(pid)
    changes=defaultdict(list)
    for entry in doc.get('history',[]):
        changes[entry[0]].append(entry)
    events={}
    club_ids=set(doc.get('clubFixtures',()))
    for mid,row in active_events(doc['events']).items():
        day=row[0][:10]
        previous=changes.get(mid,())
        if not (today<=day<=end or mid in club_ids and day>=today or any(today<=v[1][:10]<=end for v in previous)
                or row[4] in ('postponed','cancelled') and
                (start<=day<today or any(start<=v[5][:10]<=today for v in previous))):
            continue
        if any(registered(p,day,doc) for t in row[1:3] for p in owners.get(t,())):
            events[mid]=row
    teams=set(owners)|{t for row in events.values() for t in row[1:3]}
    return dict(day=today,events=events,players=doc['players'],leagues=doc['leagues'],
                clubFixtures=sorted(club_ids.intersection(events)),
                teams={k:v for k,v in doc['teams'].items() if k in teams},
                aliases={k:v for k,v in doc.get('aliases',{}).items() if v in events},
                history=[v for v in doc.get('history',[]) if v[0] in events],
                playerUntil=doc.get('playerUntil',{}),playerSince=doc.get('playerSince',{}))

def run(dest=OUT,now=None):
    now=now or dt.datetime.now(KST)
    path=dest/'index.json'
    old=load(path) if path.exists() else {}
    base={k:v for k,v in load(ROOT/'season47/calendar.json').items() if not retired_cup(k)}
    domestic={k:v for k,v in load(ROOT/'domestic.json').items() if not retired_cup(k)}
    if not set(LABELS)<=base.keys()|domestic.keys():raise ValueError('Missing competitions')
    ko=load('teams/cup-names.json')
    names={};slugs=dict(MAP); supported=set(); placeholders=set()
    slugs.update(OVERSEAS_CLUBS)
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
    ids={pid:str(v[2]) for pid,v in load('_editorial/korean_ids.json').items()}
    tidByPlayer=player_teams(players,ids)
    bounds=registration_dates(players,tidByPlayer)
    clubs=load(ROOT/'overseas166.json')
    labels=load(Path(__file__).with_name('club_names166.json'))
    for tid,slug in OVERSEAS_CLUBS.items():
        if slug in clubs:
            names.setdefault(tid,labels[tid])
            supported.add(tid)
    for p in players:
        tid=tidByPlayer[p['id']]
        if not tid:continue
        names.setdefault(tid,p['club']);supported.add(tid)
        slug=next((k for k,v in roster.items() if p['club']==v['name']),None)
        if not slug and tid==ids.get(p['id']) and not p.get('registration'):
            slug=next((k for k,v in roster.items() if p['id'] in v.get('players',[])),None)
        if slug:slugs.setdefault(tid,slug)
    for tid,slug in slugs.items():
        if tid in names and slug in roster:
            names[tid]=roster[slug]['name'].replace('아스날','아스널')
            supported.add(tid)
    rows={}; index=set()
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
                index.add((team,when,competition_name(code)))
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
            if not registered(p['id'],date,bounds):continue
            if (tid,when,competition_name(comp)) in index or (tid,date,competition_name(comp)) in index:continue
            source=f.get('source','')
            m=urlsplit(source).hostname in ('fotmob.com','www.fotmob.com') and re.search(r'(?:#|/match/)(\d+)$',source)
            mid=str(f.get('key') or (m and m[1]) or '')
            if not mid.isdigit():
                stable=tid+'|'+comp+'|'+f['opponent']+'|'+str(f.get('venue'))+'|'+str(f.get('source',''))
                mid='p'+hashlib.sha256(stable.encode()).hexdigest()[:18]
                if mid in rows and rows[mid][0]!=when:
                    mid='p'+hashlib.sha256((stable+'|'+when).encode()).hexdigest()[:18]
            if mid in rows:continue
            names2=[names[tid],ko.get(f['opponent'],f['opponent'])]
            if f.get('venue')=='원정':names2.reverse()
            a,b=str(f.get('homeId','')),str(f.get('awayId',''))
            if not (a.isdigit() and b.isdigit() and a!=b):a,b=tid,''
            elif tid not in (a,b):continue
            rows[mid]=[when,a,b,comp,'',' vs '.join(names2),'/match/?player='+p['id']+'&date='+date]
    aliases={}
    meta=load('pulse/lineups.json').get('_meta',{})
    club_ids=add_club_fixtures(rows,clubs,old,names,now,meta,tidByPlayer,bounds)
    events,history=reconcile(rows,old,now,names=names,players=tidByPlayer,aliases=aliases,bounds=bounds,meta=meta)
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
    doc=dict(teams=visible,players=tidByPlayer,events=events,history=history,leagues=LABELS,aliases=aliases,
             clubFixtures=club_ids,**bounds)
    dest.mkdir(parents=True,exist_ok=True)
    for tid,items in feeds.items():
        if not tid.isdigit():raise ValueError('Bad team ID')
        data=calendar(published[tid][0],items)
        target=dest/(tid+'.ics')
        if not target.exists() or data!=target.read_bytes():target.write_bytes(data)
    path.write_text(compact(doc)+'\n')
    (dest/'home.json').write_text(compact(home_schedule(doc,now))+'\n')
    (dest/'players165.json').write_text(compact(player_schedule(doc,now))+'\n')
    print('Club feeds',len(feeds),'matches',len(events),'changes',len(history))

if __name__=='__main__':run()
