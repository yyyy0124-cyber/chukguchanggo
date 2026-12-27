// Domestic viewing information. Match-specific evidence expires on a change of kickoff.
;(()=>{
 'use strict'
 const providers={
  coupang:['쿠팡플레이','https://www.coupangplay.com/',['coupang.com','coupangplay.com']],
  spotv:['SPOTV NOW','https://www.spotvnow.co.kr/football/schedule',['spotv.net','spotvnow.co.kr']],
  apple:['Apple TV','https://tv.apple.com/kr/channel/mls/tvs.sbd.7000',['apple.com','mlssoccer.com','lafc.com']],
  tving:['티빙','https://www.tving.com/live/schedule',['tving.com']],
  tvn:['tvN SPORTS','https://tvnsports.cjenm.com/ko/tvnsports/schedule/',['tvnsports.cjenm.com']],
  kbs:['KBS','https://schedule.kbs.co.kr/',['schedule.kbs.co.kr','onair.kbs.co.kr','news.kbs.co.kr','sports.kbs.co.kr']],
  mbc:['MBC','https://schedule.imbc.com/',['schedule.imbc.com','onair.imbc.com','imnews.imbc.com']],
  sbs:['SBS','https://www.sbs.co.kr/schedule/index.html',['www.sbs.co.kr','news.sbs.co.kr','play.sbs.co.kr']]
 }
 const labels={official:'중계 확정',guide:'중계 예상',league:'대회 중계사',unknown:'중계 미확인',free:'무료 중계',paid:'유료 중계',unlisted:'미편성',withdrawn:'중계 편성 취소',changed:'편성 변경',feeUnknown:'요금 미확인',direct:'경기별 시청 링크',pending:'해외파 중계 미확정'}
 const coupangBulletin='https://www.youtube.com/@CoupangPlaySports/videos'
 const coupangPosts='https://www.youtube.com/@CoupangPlaySports/posts'
 const priority=['unknown','league','guide','official']
 const date=t=>new Date(t+32400000).toISOString().slice(0,10)
 const kick=t=>Date.parse(t+':00+09:00')
 const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(kick(d+'T00:00'))&&date(kick(d+'T00:00'))===d
 function period(view,now,day){
  const base=kick(date(now)+'T00:00'),hour=3600000
  // As on the home and live boards, 06:00 KST belongs to the next day.
  if(view==='night'||view==='lastnight'){
   const start=base+(now<base+6*hour?-6:18)*hour-(view==='lastnight'?24*hour:0)
   return [start,start+12*hour]
  }
  const start=view==='date'&&valid(day)?kick(day+'T00:00'):base
  return [start,start+(view==='week'?7:1)*24*hour]
 }
 function provider(name){
  if(/쿠팡플레이|coupang play/i.test(name))return 'coupang'
  if(/SPOTV NOW|스포티비 나우/i.test(name))return 'spotv'
  if(/Apple TV|애플 TV/i.test(name))return 'apple'
  if(/티빙|TVING/i.test(name))return 'tving'
  if(/tvN sports/i.test(name))return 'tvn'
  if(/^KBS(?:[12]| [12]TV)?$/i.test(name))return 'kbs'
  if(/^MBC$/i.test(name))return 'mbc'
  if(/^SBS$/i.test(name))return 'sbs'
 }
 function stamp(value){
  return typeof value==='string'&&valid(value.slice(0,10))&&(value.length===10||/^.{10}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))
 }
 function proof(info){
  const domain=new URL(info.source).hostname.replace(/^www\./,'')
  if(info.source===coupangPosts&&info.id==='coupang')return '쿠팡플레이 공식 공지'
  if(domain==='efl.com')return 'EFL 중계사 안내'
  if(domain==='sbs.co.kr'&&info.id==='sbs')return info.name+' 편성표'
  if(domain==='spotv.net'&&info.id==='spotv')return 'SPOTV 공식 공지'
  const source=info.source===coupangBulletin?'쿠팡플레이 공식 공지':({'tving.com':'티빙','coupangplay.com':'쿠팡플레이','tv.apple.com':'Apple TV','tvnsports.cjenm.com':'tvN SPORTS','my-team-calendar.com':'마이팀 캘린더','chukppa.com':'축빠닷컴','mlssoccer.com':'MLS','spotvnow.co.kr':'SPOTV NOW','news.coupang.com':'쿠팡 뉴스룸'})[domain]||domain
  return source
 }
 // A broadcaster home page, its live channel and a fixture player are distinct.
 // Never synthesize a player address from a game ID or follow a redirect link.
 function streamTarget(id,url){
  let u
  try{u=new URL(url)}catch{return}
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return
  const host=u.hostname,path=u.pathname
  if(id==='sbs'&&host==='www.sbs.co.kr'&&path==='/live'&&/^\?id=S0[12]$/.test(u.search))
   return {target:u.href,channel:true}
  if(id==='kbs'&&host==='onair.kbs.co.kr'&&path==='/index.html'&&
     /^\?sname=onair&stype=live&ch_code=\d{2}&ch_type=globalList$/.test(u.search))
   return {target:u.href,channel:true}
  if(u.search)return
  if(id==='tving'&&host==='www.tving.com'&&/^\/live\/(?:player\/)?C\d+\/?$/.test(path))
   return {target:u.href,channel:true}
  // A directory under /live or /play can be a schedule, not an event ID.
  if(/^\/(?:live|play|content)\/(?:home|schedule|channel|channels|list|index|football|sports|player|redirect)\/?$/i.test(path))return
  if(id==='coupang'&&host==='www.coupangplay.com'&&/^\/(?:play|content)\/[\w-]+\/?$/.test(path)||
     id==='spotv'&&host==='www.spotvnow.co.kr'&&/^\/(?:live|play)\/[\w-]+\/?$/.test(path)||
     id==='apple'&&host==='tv.apple.com'&&/^\/kr\/sporting-event\/[^/]+\/[\w.:-]+\/?$/.test(path))
   return {target:u.href,direct:true}
 }
 function streamFor(rules,id,row){
  const v=rules.streams?.[id]
  if(row?.[1]!=='official'||!v||!Array.isArray(v)||v.length!==4||v[0]!==row[0]||v[1]!==row[5]||v[2]!==row[2])return
  return streamTarget(row[2],v[3])
 }
 // A public programming announcement is a source, never a live stream.
 function bulletinFor(rules,id,row){
  const b=rules.bulletins?.[id]
  if(!Array.isArray(b)||b.length!==4||row?.[2]!=='coupang'||
     b[0]!==row[0]||b[1]!==row[5]||b[2]!==row[2]||typeof b[3]!=='string')return
  if(row[3]===coupangPosts&&/^Ug[\w-]{34}$/.test(b[3]))return 'https://www.youtube.com/post/'+b[3]
  if(row[3]===coupangBulletin&&/^[\w-]{11}$/.test(b[3]))return 'https://www.youtube.com/watch?v='+b[3]
 }
 function evidence(type,id,source,checked){
  if(!Object.hasOwn(providers,id)||!priority.slice(1).includes(type))return
  let u
  try{u=new URL(source)}catch{return}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return
  const [name,target,hosts]=providers[id]
  const notice=id==='coupang'&&(source===coupangBulletin||source===coupangPosts)
  if(type==='official'&&!notice&&!hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return
  const sports=id==='sbs'&&u.hostname==='www.sbs.co.kr'&&u.searchParams.get('channel')==='ESPN'
  return {type,id,name:sports?'SBS Sports':name,target:id==='sbs'&&u.pathname==='/schedule/index.html'?u.href:target,source:u.href,checked:stamp(checked)?checked:'',
   ...(type==='official'?streamTarget(id,u.href):null)}
 }
 // Compare only verified records for the same ordered pair. A missing listing proves nothing.
 function changed(old,row){
  return old[5]===row[5]&&(old[0]!==row[0]||old[1]!==row[1]||old[2]!==row[2]||
   (old[6]||'')!==(row[6]||''))
 }

 function airtime(rules,id,row){
  const v=rules.airtimes?.[id]
  return row&&v&&v[0]===row[0]&&v[1]===row[5]&&v[2]===row[2]&&stamp(v[3])&&v[3].length===16?v[3]:row?.[0]
 }
 function transition(old,row,from=old[0],to=row[0]){
  return [row[0],row[5],row[4],row[1],row[2],old[0],old[1],old[2],old[6]||'',from,to]
 }
 const prettyTime=t=>t.slice(5,10).replace('-','/')+' '+t.slice(11)
 function notice(change,access){
  if(!stamp(change?.[5])||!Object.hasOwn(providers,change[7]))return '편성 변경'
  const [t,,checked,type,id,prior,status,provider,oldAccess,from,to]=change
  const notes=[]
  if(status==='guide')notes.push('예상 → 중계 확정')
  if(type==='withdrawn')return providers[id][0]+' 편성 취소'
  if(type==='unlisted')return providers[id][0]+' 미편성'
  if(status==='withdrawn'||status==='unlisted')notes.push('중계 재편성')
  if(t!==prior)notes.push('킥오프 '+prettyTime(prior)+' → '+prettyTime(t))
  if(provider!==id)notes.push(providers[provider][0]+' → '+providers[id][0])
  if(stamp(from)&&stamp(to)&&from!==to&&(from!==prior||to!==t))notes.push('방송 시작 '+prettyTime(from)+' → '+prettyTime(to))
  if((oldAccess||'')!==(access||''))notes.push(access==='free'?'무료 시청 확정':access==='paid'?(oldAccess==='free'?'유료 시청으로 변경':'유료 시청 확정'):'요금 미확인')
  return notes.join(' · ')||'편성 변경'
 }
 function track(data,rules,history){
  const changes={...rules.changes}
  for(const [id,row] of Object.entries(rules.matches||{})){
   const game=data.events[id]
   if(!game||game[4]||game[0]!==row?.[0]||game[5]!==row[5]||!stamp(row[4])||
      !['official','withdrawn','unlisted'].includes(row[1])||!evidence('official',row[2],row[3],row[4]))continue
   const previous=history.get(id),start=airtime(rules,id,row)
   if(previous&&previous.row[5]===row[5]){
    if(previous.row[4]>row[4])continue
    if(previous.row[4]<row[4]&&(changed(previous.row,row)||previous.start!==start)){
     changes[id]=transition(previous.row,row,previous.start,start)
    }else if(!changes[id]&&previous.change)changes[id]=previous.change
   }
   history.set(id,{row,start,change:changes[id]})
  }
  for(const id of history.keys())if(!data.events[id])history.delete(id)
  return {...rules,changes}
 }
 // Review coverage is scoped to the listed networks, never all domestic rights.
 function reviewFor(rules,id,t,title){
  const r=rules.reviews?.[id]
  if(!r||r.t!==t||r.title!==title||![72,24,6,1,0.25].includes(r.window)||!stamp(r.checked)||r.checked.length!==16||
    !['matched','not_found','partial','unavailable'].includes(r.status)||!Array.isArray(r.providers))return
  const ids=[...new Set(r.providers.filter(k=>typeof k==='string'&&Object.hasOwn(providers,k)))]
  const missing=Array.isArray(r.missing)?[...new Set(r.missing.filter(k=>typeof k==='string'&&Object.hasOwn(providers,k)&&!ids.includes(k)))]:[]
  if(ids.length||r.status==='unavailable')return {...r,providers:ids,missing}
 }
 function pendingTV(info){
  return !!info?.names?.length&&!info.unlisted&&!info.withdrawn&&info.type!=='official'
 }
 function badge(info){
  if(!info)return labels.unknown
  if(info.retained||info.withdrawn||info.unlisted||!info.name)return description(info)
  if(info.type==='official')return [info.name,info.access==='free'?'무료':info.access==='paid'?'유료':''].filter(Boolean).join(' · ')
  if(info.type==='guide')return info.name+' 예상'
  return info.name+' · '+labels[info.type]
 }
 function actionLabel(info){
  return info.direct?'공식 중계 열기 ↗':info.channel?'실시간 채널 ↗':info.id==='coupang'||info.id==='apple'?info.name+' 열기 ↗':'공식 편성표 ↗'
 }
 // A pair of single-club calendars can refer to one fixture. Preserve
 // every subscription ID for saved links, but give each group one stable key.
 const aliases=new WeakMap(),retired=new WeakMap()
 function buildAliases(data){
  const buckets=new Map(),groups=new Map()
  for(const [id,[t,a,b,code,flag,pair,url]] of Object.entries(data.events)){
   if(flag||!t||!code||!a||!pair?.includes(' vs '))continue
   const key=JSON.stringify([t,code,pair])
   if(!buckets.has(key))buckets.set(key,[])
   buckets.get(key).push(id)
  }
  for(const ids of buckets.values()){
   if(ids.length<2||ids.filter(k=>/^\d+$/.test(k)).length>1)continue
   const sides=data.events[ids[0]][5].split(' vs ')
   if(sides.length!==2||!sides[0]||!sides[1]||sides[0]===sides[1])continue
   const teams=new Set()
   const safe=ids.every(id=>{
    const [t,a,b,,,,url]=data.events[id]
    teams.add(a)
    if(b){
     teams.add(b)
     return /^\d+$/.test(id)&&a!==b
    }
    // Restrict merging to real player-calendar URLs, not coincidental
    // matches with identical names, for example a senior and a youth side.
    if(!/^\/match\/\?player=/.test(url))return false
    const q=new URLSearchParams(url.split('?')[1])
    return q.get('date')===t.slice(0,10)&&data.players?.[q.get('player')]===a
   })
   if(!safe||teams.size>2)continue
   const names=[...teams].map(k=>data.teams?.[k]?.[0]).filter(Boolean)
   if(names.some(n=>!sides.includes(n))||new Set(names).size!==names.length)continue
   ids.sort((x,y)=>Number(/^\d+$/.test(y))-Number(/^\d+$/.test(x))||
    Number(data.events[x][1])-Number(data.events[y][1])||x.localeCompare(y))
   for(const id of ids)groups.set(id,ids)
  }
  // The feed can retire a former calendar UID after merging it into a
  // confirmed fixture. Keep those keys for personal choices only. Callers
  // of fixtureIds still need every calendar key to address a real row.
  const previous=new Map()
  for(const [old,id] of Object.entries(data.aliases||{})){
   if(!/^(?:p[a-z0-9]+|\d+)$/.test(old)||Object.hasOwn(data.events,old)||!Object.hasOwn(data.events,id))continue
   const ids=groups.get(String(id))||[String(id)]
   groups.set(old,ids)
   if(!previous.has(ids[0]))previous.set(ids[0],[])
   previous.get(ids[0]).push(old)
  }
  retired.set(data,previous)
  aliases.set(data,groups)
  return groups
 }
 // The event calendar and the live feed can use different names for one club.
 // Keep the sides ordered. A short substring is never a club identifier.
 const clubNames=new Map(Object.entries({
  PSG:'파리 생제르맹',LAFC:'로스앤젤레스 FC',PSV:'PSV 에인트호번','Düzyurtspor':'뒤쥐르트스포르',
  Blackburn:'블랙번 로버스',블랙번:'블랙번 로버스',Motherwell:'마더웰',머더웰:'마더웰',
  'OH Leuven':'OH 뢰번',Kilmarnock:'킬마녹',Wolves:'울버햄프턴',Wrexham:'렉섬','Sporting Charleroi':'스포르팅 샤를루아'
 }))
 function clubName(name){
  const local=clubNames.get(name)||(typeof window!=='undefined'&&window.ccKo44?.(name))||name
  return clubNames.get(local)||local
 }
 function findRecord(data,id,records){
  id=String(id)
  const row=data?.events?.[id]
  if(!row||row[4]||!records)return []
  const [t,a,b,,,pair,url]=row
  const team=(tid,value)=>!!tid&&!!value&&(String(tid)===String(value)||data.teams?.[tid]?.[1]===value)
  if(/^\d+$/.test(id)){
   const r=records.get(id)
   return r?.t===t&&team(a,r.a)&&team(b,r.b)?[id,r]:[]
  }
  const player=/[?&]player=([\w-]+)(?:[&#]|$)/.exec(url)?.[1],sides=pair?.split(' vs ')
  if(!a||!b&&(!player||sides?.length!==2))return []
  const hits=[]
  for(const [key,r] of records){
   if(r.t!==t)continue
   if(b){
    if(team(a,r.a)&&team(b,r.b))hits.push([key,r])
    continue
   }
   const side=r.kr?.find(p=>p[4]===player||p[4]==='atlas/'+player)?.[0]
   if((side===0||side===1)&&team(a,side?r.b:r.a)&&r.names?.length===2&&
      clubName(sides[1-side])===clubName(r.names[1-side]))hits.push([key,r])
  }
  return hits.length===1?hits[0]:[]
 }
 function fixtureIds(data,id,record){
  id=String(id)
  if(!data?.events)return [id]
  const groups=aliases.get(data)||buildAliases(data)
  if(groups.has(id)||Object.hasOwn(data.events,id)||!record||!/^\d+$/.test(id))return groups.get(id)||[id]
  // Live feeds can use a FotMob ID absent from the player calendars.
  const {t,names,a,b}=record
  if(!t||!a||!b||!Array.isArray(names)||names.length!==2)return [id]
  const pair=names.join(' vs '),hits=new Set()
  const same=(tid,k)=>tid===String(k)||!!k&&data.teams?.[tid]?.[1]===k
  for(const [key,row] of Object.entries(data.events)){
   if(row[4]||row[0]!==t||title(row[5])!==title(pair)||/^\d+$/.test(key))continue
   if(row[2]){
    if(same(row[1],a)&&same(row[2],b))hits.add(groups.get(key)?.[0]||key)
    continue
   }
   const side=names.map(clubName).indexOf(clubName(data.teams?.[row[1]]?.[0]))
   if(side>=0?!same(row[1],side?b:a):!same(row[1],a)&&!same(row[1],b))continue
   hits.add(groups.get(key)?.[0]||key)
  }
  if(hits.size!==1)return [id]
  const [key]=hits,keys=groups.get(key)||[key]
  if(keys.some(k=>/^\d+$/.test(k)||!same(data.events[k][1],a)&&!same(data.events[k][1],b)))return [id]
  return [...keys,id]
 }
 function savedIds(data,id,record){
  const keys=fixtureIds(data,id,record),prior=retired.get(data)?.get(keys[0])
  return prior?[...new Set([...keys,...prior])]:keys
 }
 // Calendar timestamps are already in Korea time. Contract and loan
 // end dates include the final day, even for an evening kickoff.
 function eligible(data,id,t,registration){
  if(data?.players?.[id]===null||['out_of_contract','pending'].includes(registration?.status))return false
  const day=t?.slice(0,10)
  const since=data?.playerSince?.[id]||registration?.since,until=data?.playerUntil?.[id]||registration?.until
  return !day||(!since||since<=day)&&(!until||day<=until)
 }
 function mergedListing(rows){
  // Explicit withdrawals override estimates; prefer the most recent proof
  // if a newer confirmation is attached to the other player's calendar.
  const rank=x=>x.withdrawn||x.unlisted||x.type==='official'?3:priority.indexOf(x.type)
  const best=rows.slice().sort((a,b)=>rank(b)-rank(a)||(b.checked||'').localeCompare(a.checked||'')||
   Number(!!(b.withdrawn||b.unlisted))-Number(!!(a.withdrawn||a.unlisted))||
   Number(!!b.direct)-Number(!!a.direct)||Number(!!b.channel)-Number(!!a.channel))[0]
  const review=rows.map(x=>x.review).filter(Boolean).sort((a,b)=>b.checked.localeCompare(a.checked))[0]
  if(!review||best.withdrawn||best.unlisted)return best
  if(review.status==='not_found'&&best.type==='guide'&&review.providers.includes(best.id)&&review.checked>=best.checked)return {type:'unknown',review}
  return {...best,review}
 }
 function compile(data,rules,players){
  const groups=buildAliases(data)
  const map=new Map(),byTeam=new Map(),byId=new Map()
  for(const p of players){
   const tid=data.players[p.id]
   if(!tid||!eligible(data,p.id,null,p.registration))continue
   if(!byTeam.has(tid))byTeam.set(tid,[])
   byTeam.get(tid).push(p)
   for(const f of p.fixtures||[]){
    if(!eligible(data,p.id,f.kickoff,p.registration))continue
    if(!f.broadcast||!Number.isFinite(Date.parse(f.kickoff)))continue
    const id=provider(f.broadcast.name)
    const ev=evidence(f.broadcast.type,id,f.broadcast.url,f.checked)
    if(!ev)continue
    const k=tid+'/'+Date.parse(f.kickoff)
    if(!byId.has(k))byId.set(k,[])
    byId.get(k).push({ev,key:String(f.key||''),opponent:f.opponent,venue:f.venue})
   }
  }
  const playersAt=(team,t)=>(byTeam.get(team)||[]).filter(p=>eligible(data,p.id,t,p.registration)).map(p=>p.name)
  const previous=retired.get(data)
  const entries=Object.entries(data.events)
  for(const [id,keys] of previous)for(const old of keys){
   // Carry forward only evidence tied to this exact pairing and kickoff.
   const row=data.events[id],listing=rules.matches?.[old]
   if(listing?.[0]===row[0]&&listing[5]===row[5])entries.push([old,row])
  }
  for(const [id,row] of entries){
   const [t,a,b,code,state,title]=row
   if(state||t.length!==16||!Number.isFinite(kick(t)))continue
   const names=[...new Set([...playersAt(a,t),...playersAt(b,t)])]
   let best={type:'unknown'}
   const take=v=>{if(v&&(priority.indexOf(v.type)>priority.indexOf(best.type)||v.type===best.type&&v.checked>best.checked))best=v}
   const listing=rules.matches?.[id]
   const fixture=Array.isArray(listing)&&listing[0]===t&&(listing.length<=4||
    ([6,7].includes(listing.length)&&listing[5]===title&&stamp(listing[4])))?listing:null
   const review=reviewFor(rules,id,t,title)
   // Explicitly ruled out by one broadcaster. A failed scrape cannot set this flag.
   const bulletin=bulletinFor(rules,id,fixture)
   const change=rules.changes?.[id]
   const changedAt=change?.[0]===t&&change[1]===title&&stamp(change[2])&&change[2]<=fixture?.[4]&&
     change[3]===fixture?.[1]&&change[4]===fixture?.[2]?change[2]:undefined
   if(fixture?.[1]==='unlisted'&&fixture.length===6){
    const ev=evidence('official',fixture[2],fixture[3],fixture[4])
    if(ev){
     map.set(id,{type:'unknown',unlisted:true,id:ev.id,name:ev.name,names,source:ev.source,checked:ev.checked,changed:changedAt,bulletin})
     continue
    }
   }
   // A withdrawn listing overrides both player feeds and league rights.
   if(fixture?.[1]==='withdrawn'){
    const ev=evidence('official',fixture[2],fixture[3],fixture[4])
    if(ev||fixture.length===2){
     map.set(id,{type:'unknown',withdrawn:true,id:ev?.id,name:ev?.name,names,source:ev?.source,checked:ev?.checked,changed:changedAt,bulletin})
     continue
    }
   }
   if(fixture&&['official','guide'].includes(fixture[1])){
    const ev=evidence(fixture[1],fixture[2],fixture[3],fixture[4]||rules.checked)
    if(ev?.type==='official'){
     if(bulletin)ev.bulletin=bulletin
     const stream=streamFor(rules,id,fixture)
     if(stream){
      delete ev.direct;delete ev.channel
      Object.assign(ev,stream)
     }
     if(['free','paid'].includes(fixture[6]))ev.access=fixture[6]
     ev.airtime=airtime(rules,id,fixture)
     if(changedAt){
      ev.changed=changedAt;ev.notice=notice(change,ev.access)
     }
    }
    take(ev)
   }
   for(const tid of [a,b])for(const rec of byId.get(tid+'/'+kick(t))||[]){
    if(rec.key&&rec.key!==id)continue
    // Single-club entries store the tracked club first even when it plays away.
    const away=a&&b?tid===b:rec.venue==='원정'
    if(rec.opponent?title.split(' vs ')[away?0:1]!==rec.opponent:rec.key!==id)continue
    // A profile can point at the same provider home page. Keep the verified
    // fixture player, airtime and price attached to this exact listing.
    if(fixture?.[1]==='official'&&best.type==='official'&&best.id===rec.ev.id){
     if(rec.ev.direct&&!best.direct)best={...best,...streamTarget(best.id,rec.ev.target),channel:undefined}
    }else take(rec.ev)
   }
   for(const [codes,platform,from,to,url] of rules.competitions||[]){
    if(codes.includes(code)&&t.slice(0,10)>=from&&t.slice(0,10)<=to)take(evidence('league',platform,url,rules.checked))
   }
   // A newer check of the same platform can supersede an estimate, not another carrier.
   if(review?.status==='not_found'&&best.type==='guide'&&review.providers.includes(best.id)&&review.checked>=best.checked)
    best={type:'unknown'}
   if(review)best={...best,review}
   map.set(id,{...best,names})
  }
  function addMatchup(info,teams,t){
   const sides=teams.map(k=>playersAt(k,t))
   if(sides.length===2&&sides.every(side=>side.length)){
    info.matchup=sides.map(side=>[...new Set(side)].join(' · ')).join(' vs ')
   }
  }
  for(const [id,keys] of previous){
   const known=[id,...keys].map(k=>map.get(k)).filter(Boolean)
   if(known.length>1)map.set(id,{...mergedListing(known),names:map.get(id).names})
   for(const k of keys)map.delete(k)
  }
  for(const [id,info] of map){
   const ids=groups.get(id),t=data.events[id][0]
   if(!ids){
    if(previous.has(id))info.ids=savedIds(data,id)
    addMatchup(info,data.events[id].slice(1,3),t)
    continue
   }
   if(ids[0]!==id)continue
   const teams=[...new Set(ids.flatMap(k=>data.events[k].slice(1,3)).filter(Boolean))]
   const names=data.events[id][5].split(' vs ')
   teams.sort((a,b)=>names.indexOf(data.teams?.[a]?.[0])-names.indexOf(data.teams?.[b]?.[0]))
   const merged={...mergedListing(ids.map(k=>map.get(k))),ids:savedIds(data,id),teams,
    names:[...new Set(teams.flatMap(k=>playersAt(k,t)))]}
   addMatchup(merged,teams,t)
   for(const key of ids)map.set(key,merged)
  }
  return map
 }
 function select(data,guide,filters,now){
  const [start,end]=period(filters.view,now,filters.day)
  const result=[]
  for(const [id,info] of guide){
   if(info.ids&&id!==info.ids[0])continue
   const [t,a,b,code,,title,url]=data.events[id]
   const teams=info.teams||[a,b]
   const time=kick(t)
   if(time<start||time>=end)continue
   const match=filters.type==='pending'?time>now&&pendingTV(info):
    filters.type==='direct'?info.direct:
    filters.type==='feeUnknown'?info.type==='official'&&!info.access:
    ['free','paid'].includes(filters.type)?info.access===filters.type:filters.type==='changed'?info.changed:
    filters.type==='withdrawn'?info.withdrawn:filters.type==='unlisted'?info.unlisted:!info.unlisted&&!info.withdrawn&&filters.type===info.type
   if(filters.provider&&filters.provider!==info.id||filters.type&&!match)continue
   if(filters.player){
    const team=data.players[filters.player]
    if(!team||!teams.includes(team)||!eligible(data,filters.player,t))continue
   }
   const ids=info.ids||[id]
   const inherited=teams.some(team=>team&&filters.clubs?.has(team))||!!filters.leagues?.includes(code)||
    !!filters.players?.some(k=>data.players[k]&&teams.includes(data.players[k])&&eligible(data,k,t))
   const mine=filters.picks?.has(ids,inherited)??inherited
   if(filters.mine&&!mine)continue
   result.push({id,ids,teams,t,title,url,time,info,inherited,mine,league:data.leagues[code]||code})
  }
  return result.sort((a,b)=>a.time-b.time||a.title.localeCompare(b.title,'ko'))
 }
 function description(info,short=false){
  if(info.retained)return short?'기존 편성':'기존 편성 · '+info.name
  if(info.withdrawn)return labels.withdrawn
  if(info.unlisted)return short?labels.unlisted:info.name+' 미편성'
  if(info.type==='unknown'&&info.review&&info.review.status!=='unavailable')return '중계 확인 중'
  return [info.changed?labels.changed:'',labels[info.type],info.access==='free'?'무료':info.access==='paid'?'유료':'',short?'':info.name].filter(Boolean).join(' · ')
 }
 function countdown(t,now){
  const left=Math.ceil((t-now)/1000)
  if(!Number.isFinite(left)||left<=0)return ''
  const day=Math.floor(left/86400)
  const digits=[Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0'))
  return '시작까지 '+(day?day+'일 ':'')+digits.join(':')
 }
 // Keep IDs authoritative. For secondary feeds accept only one exact, ordered pairing.
 function resolve(data,id,t,pair,player){
  if(id&&(Object.hasOwn(data.events,id)||Object.hasOwn(data.aliases||{},id))){
   const key=fixtureIds(data,id)[0]
   if(Object.hasOwn(data.events,key))return key
  }
  if(!t||(!pair&&!player))return
  const team=player&&eligible(data,player,t)&&data.players[player]
  const hits=Object.keys(data.events).filter(k=>{
   const row=data.events[k]
   return row[0]===t&&(pair?title(row[5])===title(pair):team&&(row[1]===team||row[2]===team))
  })
  if(hits.length===1)return fixtureIds(data,hits[0])[0]
  // Calendar revisions can keep an older, pending copy of an unchanged fixture.
  const active=hits.filter(k=>!data.events[k][4])
  if(active.length&&hits.every(k=>data.events[k][5]===data.events[active[0]][5])){
   const keys=new Set(active.map(k=>fixtureIds(data,k)[0]))
   if(keys.size===1)return [...keys][0]
  }
 }

 // Ignore missing evidence. Notify only on explicit listing changes, once per transition.
 function observed(info){
  return JSON.stringify([info.withdrawn?'withdrawn':info.unlisted?'unlisted':info.type,info.id,info.access,info.airtime])
 }
 function baseline(t,pair,info){
  const official=info.type==='official'||info.withdrawn||info.unlisted
  const stream=info.direct&&info.type==='official'&&streamTarget(info.id,info.target)?.direct?info.target:''
  return {t,pair,value:observed(info),checked:official?info.checked||'':'',stream}
 }
 // The final pre-match review may publish the player just before kickoff.
 // Check the site's guide more often only while a fixture is close to starting.
 function refreshDelay(data,now=Date.now()){
  for(const [t,,,,state] of Object.values(data?.events||{})){
   if(state)continue
   const left=kick(t)-now
   if(left<=15*60000&&left>=-5*60000)return 60000
  }
  return 300000
 }
 function changesFor(data,guide,subscriptions,now){
  const changes=[]
  // Coalesce saved watches from either side before comparing listing transitions.
  // Prefer the latest confirmation so an existing alert is not delivered twice.
  for(const id of Object.keys(subscriptions)){
   const keys=guide.get(id)?.ids||guide.get(fixtureIds(data,id)[0])?.ids
   if(!keys||keys[0]===id)continue
   const keep=keys[0],old=subscriptions[id],current=subscriptions[keep]
   if(!old||old.pair!==data.events[keep]?.[5]||!stamp(old.t))continue
   if(!current||current.pair!==old.pair||!stamp(current.t)||(old.checked||'')>(current.checked||'')||
      old.checked===current.checked&&old.value===observed(guide.get(keep)))subscriptions[keep]=old
   delete subscriptions[id]
  }
  for(const [id,old] of Object.entries(subscriptions)){
   const row=data.events[id],info=guide.get(id)
   if(!old||!stamp(old.t)||!Number.isFinite(kick(old.t))||now-kick(old.t)>3*3600000){
    delete subscriptions[id];continue
   }
   if(!row||!info||row[5]!==old.pair||now-kick(row[0])>3*3600000)continue
   if(!info.withdrawn&&!info.unlisted&&info.type!=='official')continue
   if(info.retained||!stamp(info.checked)||!evidence('official',info.id,info.source,info.checked)||info.checked<old.checked)continue
   const next=baseline(row[0],old.pair,info)
   const changed=next.value!==old.value||next.t!==old.t
   // Keep previous subscriptions quiet on upgrade. A missing link on its
   // own isn't a cancellation, and a channel is never a fixture player.
   const linkChanged=next.stream&&typeof old.stream==='string'&&old.stream!==next.stream
   if(changed||linkChanged){
    const update=changed?info:{...info,changed:undefined,notice:old.stream?'시청 링크 변경':'시청 링크 공개'}
    changes.push({id,t:row[0],pair:old.pair,info:update})
   }
   if(!changed&&!next.stream&&old.stream)next.stream=old.stream
   Object.assign(old,next)
  }
  return changes
 }
 // A provider can remove a game from “upcoming” when the broadcast starts.
 // Keep only the last confirmed carrier for this fixture. A cached player URL
 // or price must never survive an absent listing or an explicit cancellation.
 function keepLive(data,guide,last,now,verified=true){
  const shown=new Map(guide)
  for(const [id,info] of guide){
   const event=data.events[id],time=kick(event[0]),signature=JSON.stringify(event.slice(0,6))
   if(now>=time+3*3600000||event[4]){last.delete(id);continue}
   const old=last.get(id)
   if(old?.signature!==signature||info.withdrawn||info.unlisted)last.delete(id)
   if(info.type==='official'){
    if(verified&&info.name&&info.checked&&providers[info.id])last.set(id,{signature,id:info.id,checked:info.checked})
    continue
   }
   if(now<time||!last.has(id)||info.withdrawn||info.unlisted)continue
   const [name,target]=providers[old.id]
   shown.set(id,{type:'official',name,id:old.id,target,checked:old.checked,retained:true,
    names:info.names,ids:info.ids,teams:info.teams,matchup:info.matchup})
  }
  for(const id of last.keys())if(!guide.has(id))last.delete(id)
  return shown
 }
 const api={badge,keepLive,streamTarget,streamFor,bulletinFor,findRecord,title,fixtureIds,savedIds,eligible,actionLabel,observed,baseline,refreshDelay,changesFor,airtime,transition,notice,providers,labels,stamp,proof,period,date,valid,compile,select,evidence,resolve,countdown,description,kick,changed,track}
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 const watchKey='cc.tvChanges126'
 function subscriptions(){
  try{
   const value=JSON.parse(localStorage.getItem(watchKey))
   if(value&&typeof value==='object'&&!Array.isArray(value))return value
  }catch{}
  return {}
 }
 function store(value){
  try{localStorage.setItem(watchKey,JSON.stringify(value));return true}catch{return false}
 }
 function toggleWatch(game){
  const active=subscriptions()
  const ids=game.info?.ids||[game.id]
  if(ids.some(id=>Object.hasOwn(active,id))){
   for(const id of ids)delete active[id]
  }else{
   if(!/^[a-z0-9_-]{1,80}$/i.test(game.id)||game.id==='__proto__')return false
   active[game.id]=baseline(game.t,game.pair||game.title,game.info)
  }
  return store(active)
 }
 function notifyCurrent(){
  if(document.hidden||!window.ccBroadcast.current)return
  const run=()=>{
   const current=window.ccBroadcast.current
   if(current&&!document.hidden)notify(current.data,current.guide)
  }
  if(navigator.locks)return navigator.locks.request('cc-tvChanges126',run).catch(()=>{})
  run()
 }
 function notify(data,guide){
  const active=subscriptions(),before=JSON.stringify(active)
  const direct=changesFor(data,guide,active,Date.now())
  const changes=before!==JSON.stringify(active)&&store(active)?direct:[]
  changes.push(...(window.ccNotify93?.broadcast?.(data,guide,active)||[]))
  if(!changes.length)return
  let tray=document.querySelector('.tvChanges126')
  if(!tray){
   if(!document.querySelector('link[href^="/watch/match.css"]')){
    const css=document.createElement('link')
    css.rel='stylesheet';css.href='/watch/match.css?v=152';document.head.append(css)
   }
   tray=document.createElement('aside');tray.className='tvChanges126'
   tray.setAttribute('aria-live','polite')
   document.body.append(tray)
  }
  for(const {id,t,pair,info} of changes){
   const note=document.createElement('div'),a=document.createElement('a'),close=document.createElement('button')
   a.href='/watch/?date='+t.slice(0,10)+'#tv-event-'+encodeURIComponent(id)
   const label=info.withdrawn&&info.name?info.name+' 편성 취소':description(info)
   a.textContent=title(pair)+' · '+label+(info.notice?' · '+info.notice:'')
   close.type='button';close.textContent='×';close.setAttribute('aria-label',title(pair)+' 편성 알림 닫기')
   close.onclick=()=>note.remove()
   note.append(a,close);tray.append(note)
   setTimeout(()=>{
    if(!note.matches(':focus-within'))note.remove()
    else note.addEventListener('focusout',e=>{if(!note.contains(e.relatedTarget))note.remove()})
   },24000)
  }
 }
 const pending=new Map()
 async function request(path){
  const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error(path)
  const data=await r.json()
  if(r.headers.get('X-CC-Saved')==='1')data.saved=true
  return data
 }
 // The player board and the TV guide start in the same render pass.
 // Share ongoing reads, never retain an error or delay an explicit refresh.
 function json(path){
  if(pending.has(path))return pending.get(path)
  const task=request(path).finally(()=>pending.delete(path))
  pending.set(path,task)
  return task
 }
 const history=new Map(),carriers=new Map()
 async function load(data){
  window.ccMatchPicks?.calendar?.(data)
  const players=async key=>{
   if(key==='overseas'&&window.ccData55){
    const current=window.ccData55.read('roster',60000)
    if(current)return current.data.players
    const {raw,cached}=await window.ccData55.roster()
    const rows=JSON.parse(raw).players
    if(cached)rows.saved=true
    return rows
   }
   return window.ccPlayers44?.(key)||[]
  }
  const [rules,regular,extra]=await Promise.all([json('/watch/listings.json').catch(()=>null),players('overseas').catch(()=>[]),players('coverage').catch(()=>[])])
  const listings=rules&&!rules.saved&&!data.saved?track(data,rules,history):rules||{}
  const people=[...regular,...extra].filter(p=>data.players[p.id]).map(p=>({id:String(p.id),name:p.name}))
  const guide=compile(data,listings,[...regular,...extra])
  if(rules&&!rules.saved&&!data.saved&&!regular.saved&&!extra.saved){
   window.ccBroadcast.current={data,guide}
   await notifyCurrent()
  }
  const saved=!!(rules?.saved||regular.saved||extra.saved)
  return {people,guide:keepLive(data,guide,carriers,Date.now(),!data.saved&&!saved&&!!rules),saved,
   partial:!rules||!regular.length||!extra.length}
 }
 function title(pair){
  return (pair||'').split(' vs ').map(clubName).join(' vs ')
 }
 window.ccBroadcast={...api,json,load,title,subscriptions,toggleWatch,watchKey,notifyCurrent}
 if(document.getElementById('sg-home')||document.getElementById('hub39')||document.getElementById('detail33')){
  connect()
 }
 function connect(){
  const hero='#detail33 .hero33,#domesticCups .cupMain'
  const cards='a.tile38[data-kick]:not(#ticker91 *),a.match47[data-kick],a.pick46[data-kick],a.my-next30[href],a.m-row[href*="game="]'
  const selector=hero+','+cards
  const flag={cancelled:'경기 취소',postponed:'경기 연기',pending:'잠정 일정 · 시간 미정',tbd:'시간 미정'}
  let data,guide,busy=false,last=0,saved=false,partial=false,failed=false,frame
  const pairs=new WeakMap()
  function match(el){
   const url=el.tagName==='A'?el:location
   const q=new URLSearchParams(url.search)
   const key=el.dataset.matchId||q.get('game')||q.get('day')||q.get('match')||q.get('fixture')
   const t=(el.dataset.kick||el.querySelector('time[datetime]')?.dateTime)?.slice(0,16)
   if(!pairs.has(el)){
    const names=[...el.querySelectorAll('.teams38 .side38')].map(x=>[...x.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim())
    pairs.set(el,el.dataset.pair||el.querySelector('span strong')?.textContent||names.join(' vs '))
   }
   const player=q.get('player')||el.dataset.roster?.split(' ')[0]?.replace(/^atlas\//,'')
   const id=resolve(data,key,t,pairs.get(el),player)
   if(!id)return
   const [when,,,code,state,pair,urlPath]=data.events[id]
   const info=guide.get(id)
   const warning=flag[state]||(t&&t!==when?'경기 시간 변경 · '+when.replace('T',' '):'')
   const time=kick(when)
   if(!warning&&!info)return
   const history=el.matches(hero)?data.history?.filter(row=>row[0]===id||data.aliases?.[row[0]]===id):null
   return {id,t:when,pair,title:title(pair),url:urlPath,time,league:data.leagues[code]||code,info,warning,state,history,saved,partial}
  }
  const rail=document.getElementById('kr121')
  // Filters can remove every card from a board. Keep checking the guide
  // for opted-in games and players even while those cards are out of view.
  function subscribed(){
   if(Object.keys(subscriptions()).length)return true
   const settings=window.ccNotify93?.settings?.()
   return settings?.prefs?.broadcast===true&&!!(settings.players?.length||Object.keys(settings.games||{}).length)
  }
  let near=!!rail||!document.getElementById('sg-home')||!window.IntersectionObserver
  const proximity=near?null:new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return
   near=true;proximity.disconnect();queue()
  },{rootMargin:'80px'})
  function paint(){
   frame=null
   const elements=document.querySelectorAll(selector)
   if(!elements.length&&!rail&&!subscribed())return
   if(!near){proximity.disconnect();for(const e of elements)proximity.observe(e);return}
   if(!data&&!failed){refresh();return}
   for(const el of elements){
    const isDetail=el.matches(hero)
    // An extra overseas match may already have a score when its header
    // is built. The live badge knows whether the referee has ended play.
    const phase=(isDetail&&el.querySelector('#state44')?.dataset.kind)||el.dataset.phase
    const end=phase==='post'
    const game=data&&match(el)
    if(isDetail){
     window.ccMatchTV?.panel(el,game,failed,refresh,phase)
     continue
    }
    const old=el.querySelector('.tv-chip')
    if(!game||end||game.time<Date.now()-3*3600000){
     old?.remove();continue
    }
    const chip=old||document.createElement('em')
    const label=game.warning||description(game.info)
    const text=(saved||failed?'저장된 정보 · ':'')+label
    if(chip.textContent!==text)chip.textContent=text
    chip.className='tv-chip'
    chip.dataset.type=game.warning?'unknown':game.info.type
    if(!old){
     const parent=el.matches('.pick46')?el.querySelector('span'):el.matches('.my-next30')?el.querySelector('div'):el
     if(parent)parent.append(chip)
    }
   }
  }
  function queue(){if(!frame)frame=requestAnimationFrame(paint)}
  async function refresh(){
   if(!near||busy||document.hidden||(!rail&&!document.querySelector(selector)&&!subscribed()))return
   busy=true
   try{
    const home=!!document.getElementById('sg-home')
    const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
    const short=home&&!window.ccKickoff?await json('/teams/data41/subscriptions/home.json').catch(()=>null):null
    const fresh=short?.day===today&&short.events&&short.players&&short.leagues&&!short.saved
     ?short:await json('/teams/data41/subscriptions/index.json')
    const result=await load(fresh)
    data=fresh;guide=result.guide;saved=!!(fresh.saved||result.saved);partial=result.partial
    failed=false
    window.ccKickoff?.apply(data);window.ccKickoff?.tick()
   }catch{failed=true}
   finally{
    busy=false;last=Date.now();queue()
    if(rail)document.dispatchEvent(new CustomEvent('cc-home-guide',{detail:{data,guide,saved:saved||failed,failed}}))
   }
  }
  // Card nodes can be replaced when filters, lineups or live scores change.
  const observer=new MutationObserver(changes=>{
   if(changes.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))))queue()
  })
  for(const node of document.querySelectorAll('#sg-home,#hub39,#detail33'))observer.observe(node,{childList:true,subtree:true})
  const liveStatus=document.getElementById('detail33')
  if(liveStatus)new MutationObserver(queue).observe(liveStatus,{attributes:true,subtree:true,attributeFilter:['data-kind','data-phase']})
  const resume=()=>{if(!document.hidden){queue();if(failed||Date.now()-last>60000)refresh()}}
  document.addEventListener('visibilitychange',resume)
  document.querySelector('#refresh39')?.addEventListener('click',refresh)
  addEventListener('online',refresh)
  addEventListener('pageshow',resume)
  setInterval(()=>{
   if(document.hidden)return
   const delay=liveStatus||subscribed()?refreshDelay(data):300000
   if(Date.now()-last>=delay-5000)refresh()
  },60000)
  queue()
 }

})()
