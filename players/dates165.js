// A date-only fixture never gets a synthetic local kickoff.
;(()=>{
 'use strict'
 const labels={pending:'잠정 일정',tbd:'시간 미정',postponed:'경기 연기',cancelled:'경기 취소'}
 const day=ms=>new Date(ms+32400000).toISOString().slice(0,10)
 const stateText=s=>Object.hasOwn(labels,s)?labels[s]:''
 const stamp=(t,state)=>t.slice(0,10).replaceAll('-','.')+(stateText(state)?' '+labels[state]:t.slice(10).replace('T',' '))
 const norm=s=>String(s||'').trim().replace(/^FC\s+|\s+FC$/gi,'').replace(/\s+/g,'')
 const groups=new WeakMap()
 function index(data){
  if(groups.has(data))return groups.get(data)
  const teams=new Map(),history=new Map(),clubIds=new Set(data.clubFixtures||[])
  const put=(map,k,row)=>{if(!map.has(k))map.set(k,[]);map.get(k).push(row)}
  for(const row of data.history||[]){
   if(!Array.isArray(row)||row.length<6||!row.every(v=>typeof v==='string'))continue
   put(history,data.aliases?.[row[0]]||row[0],row)
  }
  for(const [id,row] of Object.entries(data.events)){
   if(!/^[a-z0-9-]+$/i.test(id)||!Array.isArray(row)||data.aliases?.[id]&&data.events[data.aliases[id]])continue
   const [time,a,b,code,flag,title,href,sequence,modified]=row
   if(!a||a===b||typeof title!=='string'||!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d)?$/.test(time)||flag&&!stateText(flag))continue
   const state=flag||(time.length===10?'tbd':'')
   const date=time.slice(0,10)
   if(!Number.isFinite(Date.parse(date+'T00:00:00Z'))||!state&&!Number.isFinite(Date.parse(time+':00+09:00')))continue
   const names=title.split(' vs ')
   if(names.length!==2||!names.every(Boolean))continue
   const changes=history.get(id)||[]
   const item={id,date,time,state,names,code,href,sequence,modified,changes,a,b}
   if(b&&/^\d+$/.test(id)&&clubIds.has(id)){
    item.clubFixture=true
    item.href='/match/?fixture='+id
   }
   put(teams,a,item)
   if(b)put(teams,b,item)
  }
  groups.set(data,teams)
  return teams
 }
 function project(data,p,now=Date.now()){
  const fixtures=p.fixtures||[],team=data?.players?.[p.id],reg=p.registration||{}
  const inactive=['out_of_contract','pending'].includes(reg.status)
  if(inactive||data?.players?.[p.id]===null)return {fixtures:[],waiting:[]}
  if(!team||!data.events)return {fixtures,waiting:[]}
  const since=data.playerSince?.[p.id]||reg.since,until=data.playerUntil?.[p.id]||reg.until
  const eligible=d=>(!since||since<=d)&&(!until||until>=d)
  const today=day(now),end=day(now+30*86400000),start=day(now-30*86400000)
  const upcoming=[],waiting=[],handled=new Set()
  const club=p.clubKo||p.club
  const rows=index(data).get(team)||[]
  for(const event of rows){
   const {id,date,time,state,names,a,b,changes,code}=event
   const side=b?Number(team===b):names.map(norm).indexOf(norm(club))
   if(side<0)continue
   const opponent=names[1-side],venue=side?'원정':'홈'
   const lookup=f=>String(data.aliases?.[f.key]||f.key)
   let old=fixtures.find(f=>lookup(f)===id)
   if(old&&(old.homeId&&String(old.homeId)!==a||b&&old.awayId&&String(old.awayId)!==b))continue
   if(!old){
    // Identity for legacy player-only events requires the opponent, venue
    // and exact published or previous kickoff, never just the date.
    const hits=fixtures.filter(f=>!f.key&&f.venue===venue&&norm(f.opponent)===norm(opponent)&&
     (f.kickoff?.slice(0,16)===time||changes.some(h=>h[1]===f.kickoff?.slice(0,16))))
    if(hits.length===1)old=hits[0]
   }
   if(old)handled.add(old)
   if(!eligible(date))continue
   const recent=changes.some(h=>h[5].slice(0,10)>=start&&h[1].slice(0,10)<=end)
   const competition=old?.competition||data.leagues?.[code]||code
   if(state){
    const stopped=state==='cancelled'||state==='postponed'
    if(date>=today&&(date<=end||event.clubFixture||old)||recent&&(stopped||date>=today))
     waiting.push({p,opponent,venue,competition,event,date})
    continue
   }
   const changed=old&&old.kickoff?.slice(0,16)!==time
   if(!old&&!event.clubFixture&&(!changes.length||date>end&&!recent))continue
   if(!old&&Date.parse(time+':00+09:00')<=now)continue
   if(!old&&p.latest?.date===date&&norm(p.latest.opponent)===norm(opponent))continue
   const f=old?{...old}:{competition,opponent,venue}
   if(changed){delete f.lineup;delete f.broadcast;delete f.checked}
   if(/^\d+$/.test(id))f.key=id
   if(b){f.homeId=a;f.awayId=b}
   f.kickoff=time+':00+09:00'
   upcoming.push({...f,event})
  }
  upcoming.push(...fixtures.filter(f=>!handled.has(f)&&eligible(f.kickoff?.slice(0,10))))
  return {fixtures:upcoming.sort((a,b)=>String(a.kickoff).localeCompare(String(b.kickoff))),waiting:waiting.sort((a,b)=>a.date.localeCompare(b.date))}
 }
 let short,last=0,pending
 async function load(){
  if(short&&Date.now()-last<60000)return short
  if(!pending)pending=fetch('/teams/data41/subscriptions/players165.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
   .then(res=>res.ok?res.json():null).then(data=>{
    if(data?.events&&data.players&&Array.isArray(data.history)){short=data;last=Date.now()}
    return short
   }).catch(()=>short).finally(()=>{pending=null})
  return pending
 }
 const api={project,load,stateText,stamp}
 if(typeof module==='object'&&module.exports)module.exports=api
 else window.ccDates165=api
})()
