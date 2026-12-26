// Dates in the feed are wall-clock times in Seoul.
;(()=>{
 'use strict'
 const final=r=>r.state==='post'&&r.complete&&!r.fastSource&&r.score?.length===2&&r.score.every(n=>Number.isInteger(n)&&n>=0)
 const slug=s=>/^(atlas\/\d+|[a-z][a-z-]*)$/.test(s||'')
 function scene(r,ko=s=>s){
  if(!final(r)||!r.names?.length)return ''
  const [a,b]=r.score
  if(r.decision?.shootout||r.decision?.pens){
   const p=r.decision.pens
   return a!==b?'':p?.length===2&&p.every(Number.isInteger)&&p[0]!==p[1]?
    '승부차기 '+p.join('–')+' · '+ko(r.names[p[0]>p[1]?0:1])+' 승리':'승부차기까지 이어진 경기'
  }
  if(!a&&!b){
   if(!r.shots?.length)return ''
   const shots=[0,1].map(side=>r.shots.filter(s=>s[0]===side).length)
   return '슈팅 '+shots.join('–')+' · 두 팀이 슈팅 '+(shots[0]+shots[1])+'개를 주고받았지만 골은 없었습니다.'
  }
  const goals=(r.events||[]).filter(e=>['득점','PK 득점','자책골'].includes(e[3]))
    .sort((x,y)=>x[0]-y[0]||x[1]-y[1])
  if(goals.length!==a+b)return ''
  const tally=[0,0],winner=a>b?0:1
  let moment,trailed=false
  for(const e of goals){
   const side=e[2]
   if(![0,1].includes(side)||!Number.isInteger(e[0])||e[0]<0||!Number.isInteger(e[1]??0)||(e[1]??0)<0)return ''
   tally[side]++
   if(tally[winner]<tally[1-winner])trailed=true
   if(a===b?tally[0]===tally[1]:side===winner&&tally[side]===tally[1-side]+1)moment=[e,tally.join('–')]
  }
  if(!moment||tally[0]!==a)return ''
  const [[min,extra,side,type,name,assist],score]=moment
  const who=type==='자책골'?'상대 자책골':(name?ko(name):'')+(type==='PK 득점'?' (PK)':'')
  const label=a===b?'마지막 동점골':moment[0]===goals.at(-1)?'결승골':moment[0]===goals[0]?'선제골':trailed?'역전골':'다시 앞선 골'
  const minute=min+(extra?'+'+extra:'')+'분'
  const later=goals.slice(goals.indexOf(moment[0])+1).find(e=>e[2]===side)
  const tail=a!==b&&later?' · '+later[0]+(later[1]?'+'+later[1]:'')+'분 추가골':''
  return minute+' '+label+' ('+score+') · '+ko(r.names[side])+' '+who+
   (assist&&type==='득점'?' · 도움 '+ko(assist):'')+tail
 }
 function games(line,from,date,to,now=Date.now(),calendar={},leagues={}){
  const night=[],picks=[],seen=new Set()
  for(const [id,r] of Object.entries(line||{})){
   if(!/^\d+$/.test(id)||r.names?.length!==2||!r.t||r.cancelled||r.postponed||r.pending)continue
   const pair=r.t+r.names.join('|')
   const people=(r.kr||[]).filter(k=>slug(k[4])).map(k=>{
    const s=r.stats?.find(x=>x[0]===k[0]&&String(x[1])===String(k[1]))||[]
    return {id:k[4].replace('atlas/',''),slug:k[4],name:k[2],club:k[3],role:k[5],rate:s[3],min:s[4],goals:s[8],assists:s[9],passes:s[12],attempts:s[13]}
   })
   if(seen.has(pair))continue
   const game={...r,id,people}
   if(final(r)&&r.t>=from+'T18:00'&&r.t<date+'T10:00'&&!/^(kor\.|9080$|9116$)/.test(r.c)&&!/^K리그|코리아컵/.test(r.league)){
    game.points=people.reduce((n,p)=>n+(p.min?10:1)+3*((p.goals||0)+(p.assists||0)),0)
    night.push(game)
   }else if(r.state==='pre'&&r.t>=date+'T00:00'&&r.t<to+'T10:00'&&Date.parse(r.t+':00+09:00')>now){
    const cup=['42','73','x10216'].includes(r.c)
    const major=/^(eng|esp|fra|ger|ita)\.1$/.test(r.c)
    game.points=people.length*10+(cup?4:major?2:0)
    game.reason=people.length?people.map(p=>p.name).join(' · ')+' 소속팀 경기':cup?'유럽 클럽 대항전':major?'유럽 5대 리그':'곧 시작할 경기'
    picks.push(game)
   }else continue
   seen.add(pair)
  }
  if(picks.length<3){
   for(const [code,d] of Object.entries(calendar||{}))for(const [t,h,b,result,key] of d.games){
    if(result||!/^\d+$/.test(key)||line?.[key]||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)||
       t<date+'T00:00'||t>=to+'T10:00'||!(Date.parse(t+':00+09:00')>now))continue
    const names=[d.teams[h],d.teams[b]]
    if(!names.every(Boolean)||seen.has(t+names.join('|')))continue
    seen.add(t+names.join('|'))
    picks.push({id:String(key),calendar:true,t,names,league:leagues[code]||'일정',points:-1,reason:'다음 킥오프'})
   }
  }
  const order=(a,b)=>b.points-a.points||a.t.localeCompare(b.t)
  const top=picks.sort(order).slice(0,3)
  const today=picks.find(g=>g.t.startsWith(date))
  if(today&&!top.some(g=>g.t.startsWith(date)))top[top.length-1]=today
  return {night:night.sort(order),picks:top.sort((a,b)=>a.t.localeCompare(b.t))}
 }
 function weekly(line,players,start,end){
  const candidates=[],known=new Map(players.map(p=>[String(p.id),p])),dates=new Set()
  for(const [key,r] of Object.entries(line||{})){
   if(!/^\d+$/.test(key)||!final(r))continue
   for(const k of r.kr||[]){
    if(!slug(k[4]))continue
    const id=k[4].replace('atlas/',''),s=r.stats?.find(v=>v[0]===k[0]&&String(v[1])===String(k[1]))
    const date=r.t.slice(0,10)
    if(!known.has(id)||!s?.[3])continue
    dates.add(id+date)
    candidates.push({id,date,key,c:r.c,opponent:r.names[1-k[0]],rate:s[3],min:s[4],goals:s[8],assists:s[9]})
   }
  }
  for(const [id,p] of known)for(const g of p.form?.games||[]){
   if(dates.has(id+g.date)||!['선발','교체','출전'].includes(g.status))continue
   candidates.push({id,date:g.date,opponent:g.opponent,rate:g.rating,min:g.minutes,goals:g.goals,assists:g.assists})
  }
  const best=new Map()
  for(const v of candidates.sort((a,b)=>b.rate-a.rate||b.min-a.min||b.date.localeCompare(a.date)||a.id.localeCompare(b.id))){
   if(v.date<start||v.date>end||!Number.isFinite(v.rate)||v.rate<=0||v.rate>10||!(v.min>0)||best.has(v.id))continue
   const p=known.get(v.id)
   best.set(v.id,{...v,name:p.name,club:p.clubKo||p.club,pos:p.profile?.pos||p.pos})
   if(best.size===11)break
  }
  return [...best.values()]
 }
 const norm=t=>String(t||'').normalize('NFKC').replace(/\s/g,'').toLowerCase()
 function media(yt,blog,terms){
  const keys=[...new Set(terms.map(norm).filter(t=>t.length>=3||['맨유','맨시티','셀틱','뮌헨','첼시','울산','포항','전북','볼턴'].includes(t)))]
  const result=[],used=new Set()
  for(const [kind,items,prefix] of [['롱폼',yt?.videos,'watch?v='],['쇼츠',yt?.shorts,'shorts/'],['블로그',blog,'']]){
   if(!Array.isArray(items))continue
   for(const item of items){
    if(!keys.some(k=>norm(item.title).includes(k)))continue
    if(prefix?!/^[\w-]{11}$/.test(item.id||''):!/^https:\/\/blog\.naver\.com\/48975_\/\d+$/.test(item.url))continue
    if(used.has(item.id||item.url))continue
    used.add(item.id||item.url)
    result.push({kind,title:item.title,url:prefix?'https://www.youtube.com/'+prefix+item.id:item.url})
    break
   }
  }
  return result
 }
 let feeds
 async function related(terms){
  if(!feeds)feeds=Promise.all(['youtube','blog'].map(name=>fetch('/news/'+name+'.json',{signal:AbortSignal.timeout(7000)}).then(r=>r.ok?r.json():null).catch(()=>null)))
  const [yt,blog]=await feeds
  return media(yt?.channel==='UCrnWcWwlBUSvYra46zPqK_w'?yt:null,blog,terms)
 }
 const api={scene,games,weekly,media,related}
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 else window.ccEdition98=api
})()
