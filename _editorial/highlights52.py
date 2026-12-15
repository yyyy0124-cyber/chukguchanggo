"""Position-verified, rolling seven-day XI for the league squad registry."""
import json
from datetime import date,timedelta
from pathlib import Path
from collections import Counter

def weekly(root,today,codes,compact):
    path=root/'weekly.json'
    lower=(date.fromisoformat(today)-timedelta(days=6)).isoformat()
    previous=json.loads(path.read_text()) if path.exists() else {}
    # Retain qualified rows when they rotate out of the five-day match feed.
    games={k:g for k,g in previous.get('games',{}).items() if lower<=g['day']<=today}
    roles={'keepers':'GK','defenders':'DF','midfielders':'MF','attackers':'FW'}
    rosters={}
    for code in codes:
        file=root.parent/(code+'.json')
        if file.is_file():rosters.update(json.loads(file.read_text()))
    for key,m in json.loads(Path('pulse/lineups.json').read_text()).items():
        if not key.isdigit() or m.get('state')!='post' or m.get('c') not in codes or m.get('source')!='FotMob':continue
        day=m['t'][:10]
        if not lower<=day<=today or len(m.get('l') or [])!=2 or not m.get('stats'):continue
        candidates=[]
        for side,team in enumerate([m['a'],m['b']]):
            squad=rosters.get(team,{}).get('roster',[])
            starts=m['l'][side][1]
            byname=Counter(n for num,n in starts)
            stats=[r for r in m['stats'] if r[0]==side]
            repeated=Counter(r[2] for r in stats)
            for r in stats:
                _,pid,name,rating,minutes=r[:5]
                if byname[name]!=1 or repeated[name]!=1 or not str(pid).isdigit():continue
                if not rating or not 0<rating<=10 or not minutes or not 60<=minutes<=160:continue
                numbers=[num for num,n in starts if n==name and num]
                pos=[roles[x[0]] for x in squad if x[0] in roles and x[2]==name and str(x[1]) in numbers]
                if len(pos)!=1:continue
                candidates.append([pos[0],str(pid),name,team,rating,minutes,r[8],r[9],side])
        if candidates:
            games[key]=dict(day=day,teams=m['names'],score=m['score'],rows=candidates)
    doc=dict(day=today,start=lower,games=games)
    if doc!=previous:path.write_text(compact(doc)+'\n')
