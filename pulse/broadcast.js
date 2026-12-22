// Domestic viewing information. Match-specific evidence expires on a change of kickoff.
;(()=>{
 'use strict'
 const providers={
  coupang:['쿠팡플레이','https://www.coupangplay.com/',['coupang.com','coupangplay.com']],
  spotv:['SPOTV NOW','https://www.spotvnow.co.kr/football/schedule',['spotv.net','spotvnow.co.kr']],
  apple:['Apple TV','https://tv.apple.com/kr/channel/mls/tvs.sbd.7000',['apple.com','mlssoccer.com','lafc.com']],
  tving:['티빙','https://www.tving.com/live/schedule',['tving.com']],
  tvn:['tvN SPORTS','https://tvnsports.cjenm.com/ko/tvnsports/schedule/',['tvnsports.cjenm.com']]
 }
 const labels={official:'중계 확정',guide:'중계 예상',league:'대회 중계사',unknown:'중계 미확인',free:'무료 중계',withdrawn:'중계 편성 취소',changed:'편성 변경'}
 const priority=['unknown','league','guide','official']
 const date=t=>new Date(t+32400000).toISOString().slice(0,10)
 const kick=t=>Date.parse(t+':00+09:00')
 const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(kick(d+'T00:00'))&&date(kick(d+'T00:00'))===d
 function period(view,now,day){
  const base=kick(date(now)+'T00:00'),hour=3600000
  if(view==='night'){
   const start=base+(now<base+10*hour?-6:18)*hour
   return [start,start+16*hour]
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
 }
 function stamp(value){
  return typeof value==='string'&&valid(value.slice(0,10))&&(value.length===10||/^.{10}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))
 }
 function proof(info){
  const domain=new URL(info.source).hostname.replace(/^www\./,'')
  const source=({'my-team-calendar.com':'마이팀 캘린더','chukppa.com':'축빠닷컴','mlssoccer.com':'MLS','spotvnow.co.kr':'SPOTV NOW','news.coupang.com':'쿠팡 뉴스룸'})[domain]||domain
  return source+(info.checked?' · '+info.checked.slice(5).replace('-','.').replace('T',' ')+' 확인':'')
 }
 function evidence(type,id,source,checked){
  if(!Object.hasOwn(providers,id)||!priority.slice(1).includes(type))return
  let u
  try{u=new URL(source)}catch{return}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return
  const [name,target,hosts]=providers[id]
  if(type==='official'&&!hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return
  return {type,id,name,target,source:u.href,checked:stamp(checked)?checked:''}
 }
 // Compare only verified records for the same ordered pair. A missing listing proves nothing.
 function changed(old,row){
  return old[5]===row[5]&&(old[0]!==row[0]||old[1]!==row[1]||old[2]!==row[2]||
   !!(old[6]&&row[6]&&old[6]!==row[6]))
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
  if(status==='withdrawn')notes.push('중계 재편성')
  if(t!==prior)notes.push('킥오프 '+prettyTime(prior)+' → '+prettyTime(t))
  if(provider!==id)notes.push(providers[provider][0]+' → '+providers[id][0])
  if(stamp(from)&&stamp(to)&&from!==to&&(from!==prior||to!==t))notes.push('방송 시작 '+prettyTime(from)+' → '+prettyTime(to))
  if((oldAccess||'')!==(access||''))notes.push(access==='free'?'무료 시청 확정':access==='paid'?'유료 시청으로 변경':'시청 조건 확인 필요')
  return notes.join(' · ')||'편성 변경'
 }
 function track(data,rules,history){
  const changes={...rules.changes}
  for(const [id,row] of Object.entries(rules.matches||{})){
   const game=data.events[id]
   if(!game||game[4]||game[0]!==row?.[0]||game[5]!==row[5]||!stamp(row[4])||
      !['official','withdrawn'].includes(row[1])||!evidence('official',row[2],row[3],row[4]))continue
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
 function compile(data,rules,players){
  const map=new Map(),byTeam=new Map(),byId=new Map()
  for(const p of players){
   const tid=data.players[p.id]
   if(!tid)continue
   if(!byTeam.has(tid))byTeam.set(tid,[])
   byTeam.get(tid).push(p.name)
   for(const f of p.fixtures||[]){
    if(!f.broadcast||!Number.isFinite(Date.parse(f.kickoff)))continue
    const id=provider(f.broadcast.name)
    const ev=evidence(f.broadcast.type,id,f.broadcast.url,f.checked)
    if(!ev)continue
    const k=tid+'/'+Date.parse(f.kickoff)
    byId.set(k,{ev,key:String(f.key||''),opponent:f.opponent,venue:f.venue})
   }
  }
  for(const [id,row] of Object.entries(data.events)){
   const [t,a,b,code,state,title]=row
   if(state||t.length!==16||!Number.isFinite(kick(t)))continue
   const names=[...new Set([...(byTeam.get(a)||[]),...(byTeam.get(b)||[])])]
   let best={type:'unknown'}
   const take=v=>{if(v&&(priority.indexOf(v.type)>priority.indexOf(best.type)||v.type===best.type&&v.checked>best.checked))best=v}
   const listing=rules.matches?.[id]
   const fixture=Array.isArray(listing)&&listing[0]===t&&(listing.length<=4||
    ([6,7].includes(listing.length)&&listing[5]===title&&stamp(listing[4])))?listing:null
   // A withdrawn listing overrides both player feeds and league rights.
   if(fixture?.[1]==='withdrawn'){
    const ev=evidence('official',fixture[2],fixture[3],fixture[4])
    if(ev||fixture.length===2){
     map.set(id,{type:'unknown',withdrawn:true,names,source:ev?.source,checked:ev?.checked})
     continue
    }
   }
   if(fixture&&['official','guide'].includes(fixture[1])){
    const ev=evidence(fixture[1],fixture[2],fixture[3],fixture[4]||rules.checked)
    if(ev?.type==='official'){
     if(['free','paid'].includes(fixture[6]))ev.access=fixture[6]
     ev.airtime=airtime(rules,id,fixture)
     const change=rules.changes?.[id]
     if(change?.[0]===t&&change[1]===title&&stamp(change[2])&&change[2]<=ev.checked&&change[3]===ev.type&&change[4]===ev.id){
      ev.changed=change[2];ev.notice=notice(change,ev.access)
     }
    }
    take(ev)
   }
   for(const tid of [a,b]){
    const rec=byId.get(tid+'/'+kick(t))
    if(!rec||rec.key&&rec.key!==id)continue
    // Single-club entries store the tracked club first even when it plays away.
    const away=a&&b?tid===b:rec.venue==='원정'
    if(rec.opponent?title.split(' vs ')[away?0:1]===rec.opponent:rec.key===id)take(rec.ev)
   }
   for(const [codes,platform,from,to,url] of rules.competitions||[]){
    if(codes.includes(code)&&t.slice(0,10)>=from&&t.slice(0,10)<=to)take(evidence('league',platform,url,rules.checked))
   }
   map.set(id,{...best,names})
  }
  return map
 }
 function select(data,guide,filters,now){
  const [start,end]=period(filters.view,now,filters.day)
  const result=[]
  for(const [id,info] of guide){
   const [t,a,b,code,,title,url]=data.events[id]
   const time=kick(t)
   if(time<start||time>=end)continue
   const match=filters.type==='free'?info.access==='free':filters.type==='changed'?info.changed:
    filters.type==='withdrawn'?info.withdrawn:!info.withdrawn&&filters.type===info.type
   if(filters.provider&&filters.provider!==info.id||filters.type&&!match)continue
   if(filters.player){
    const team=data.players[filters.player]
    if(!team||team!==a&&team!==b)continue
   }
   if(filters.mine&&!filters.clubs.has(a)&&!filters.clubs.has(b)&&!filters.leagues.includes(code))continue
   result.push({id,t,title,url,time,info,league:data.leagues[code]||code})
  }
  return result.sort((a,b)=>a.time-b.time||a.title.localeCompare(b.title,'ko'))
 }
 function description(info,short=false){
  if(info.withdrawn)return labels.withdrawn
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
  if(id&&Object.hasOwn(data.events,id))return id
  if(!t||(!pair&&!player))return
  const team=player&&data.players[player]
  const hits=Object.keys(data.events).filter(k=>{
   const row=data.events[k]
   return row[0]===t&&(pair?row[5]===pair:team&&(row[1]===team||row[2]===team))
  })
  if(hits.length===1)return hits[0]
 }

 const api={airtime,transition,notice,providers,labels,stamp,proof,period,date,valid,compile,select,evidence,resolve,countdown,description,kick,changed,track}
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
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
 const history=new Map()
 async function load(data){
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
  return {people,guide:compile(data,listings,[...regular,...extra]),saved:!!(rules?.saved||regular.saved||extra.saved),partial:!rules||!regular.length||!extra.length}
 }
 function title(pair){
  return pair.split(' vs ').map(n=>({PSG:'파리 생제르맹',LAFC:'로스앤젤레스 FC',PSV:'PSV 에인트호번','Düzyurtspor':'뒤쥐르트스포르'})[n]||window.ccKo44?.(n)||n).join(' vs ')
 }
 window.ccBroadcast={...api,json,load,title}
 if(document.getElementById('sg-home')||document.getElementById('hub39')||document.getElementById('detail33')){
  connect()
 }
 function connect(){
  const hero='#detail33 .hero33,#domesticCups .cupMain'
  const cards='a.tile38[data-kick]:not(#ticker91 *),a.match47[data-kick],a.pick46[data-kick],a.my-next30[href],a.m-row[href*="game="]'
  const selector=hero+','+cards
  const flag={cancelled:'경기 취소',postponed:'경기 연기',pending:'일정 확인 중',tbd:'시간 미정'}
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
   return {id,t:when,title:title(pair),url:urlPath,time,league:data.leagues[code]||code,info,warning,saved,partial}
  }
  const rail=document.getElementById('kr121')
  let near=!!rail||!document.getElementById('sg-home')||!window.IntersectionObserver
  const proximity=near?null:new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return
   near=true;proximity.disconnect();queue()
  },{rootMargin:'80px'})
  function paint(){
   frame=null
   const elements=document.querySelectorAll(selector)
   if(!elements.length&&!rail)return
   if(!near){proximity.disconnect();for(const e of elements)proximity.observe(e);return}
   if(!data&&!failed){refresh();return}
   for(const el of elements){
    const isDetail=el.matches(hero)
    const end=el.dataset.phase==='post'||(isDetail&&document.getElementById('state44')?.dataset.kind==='post')
    const game=data&&match(el)
    if(isDetail){
     window.ccMatchTV?.panel(el,end?null:game,failed,refresh)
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
   if(!near||busy||document.hidden||(!rail&&!document.querySelector(selector)))return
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
  if(liveStatus)new MutationObserver(queue).observe(liveStatus,{attributes:true,subtree:true,attributeFilter:['data-kind']})
  const resume=()=>{if(!document.hidden){queue();if(failed||Date.now()-last>60000)refresh()}}
  document.addEventListener('visibilitychange',resume)
  document.querySelector('#refresh39')?.addEventListener('click',refresh)
  addEventListener('online',refresh)
  addEventListener('pageshow',resume)
  setInterval(()=>{if(!document.hidden&&Date.now()-last>=290000)refresh()},300000)
  queue()
 }

})()
