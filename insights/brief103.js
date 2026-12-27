;(()=>{
 'use strict'
 const codes={'eng.1':'47','esp.1':'87','ger.1':'54','ita.1':'55','fra.1':'53','kor.1':'9080','kor.2':'9116'}
 const epoch=t=>Date.parse(t+(t?.length===16?':00+09:00':''))
 const kst=ms=>new Date(ms+32400000).toISOString().slice(0,10)
 const slug=s=>String(s).replace(/^atlas\//,'')
 function digest(now,prefs,line,feed,market,baseline,mode){
  const {players,clubs,leagues}=prefs,ids=new Set(clubs)
  for(const [id,[,key]] of Object.entries(feed?.teams||{}))if(clubs.includes(key))ids.add(id)
  const today=kst(now),midnight=epoch(today+'T00:00'),hour=3600000
  const from=midnight-6*hour,until=midnight+9*hour
  const end=midnight+(mode==='pm'?33:24)*hour
  const past=[],next=[],changes=[],transfers=[],seen=new Set(),marks={}
  const interested=(a,b,c)=>ids.has(String(a))||ids.has(String(b))||leagues.includes(codes[c]||String(c).replace(/^x/,''))
  const record=(id,value,x)=>{
   marks[id]=value
   if(baseline&&baseline[id]!==value)changes.push(x)
  }
  for(const [key,r] of Object.entries(line||{})){
   if(!/^\d+$/.test(key)||!r.t||r.names?.length!==2)continue
   const t=epoch(r.t),ev=feed?.events?.[key]
   if(!Number.isFinite(t)||t<midnight-7*86400000||t>end||ev?.[4])continue
   const who=(r.kr||[]).filter(p=>players.includes(slug(p[4])))
   if(!who.length&&!interested(r.a,r.b,r.c)&&!(ev?.[0]===r.t&&interested(ev[1],ev[2],ev[3])))continue
   const url=ev?.[0]===r.t?ev[6]:'/match/?day='+key
   const x={key,t:r.t,title:r.names.map(name=>globalThis.ccKo44?.(name)||name).join(' vs '),url,people:[],appearances:[],league:r.league}
   if(r.state==='pre'&&t>now){
    next.push(x);seen.add(key)
    if(r.l?.length===2){x.label='선발 발표';record(key,r.t+'-xi',x)}
    continue
   }
   if(r.state!=='post'||!r.complete||r.fastSource||t>now||r.score?.length!==2||!r.score.every(n=>Number.isInteger(n)&&n>=0))continue
   seen.add(key)
   const finish=epoch(r.finishedAt)
   x.night=Number.isFinite(finish)&&finish>=t&&finish>=from&&finish<until&&finish<=now
   x.label=r.score.join(' – ')+' 종료'
   for(const [side,pid,name,,,role] of who){
    const s=r.stats?.find(v=>v[0]===side&&String(v[1])===String(pid))
    if(s?.[4]>0||['선발','교체 출전','출전'].includes(role))x.appearances.push(String(pid))
    const stats=[role,s?.[4]>0?s[4]+'분':'',s?.[8]>0?s[8]+'골':'',s?.[9]>0?s[9]+'도움':''].filter(Boolean)
    if(stats.length)x.people.push(name+' '+stats.join(' · '))
   }
   if((x.night||t>=from||finish>=midnight)&&!(finish>now))past.push(x)
   record(key,[r.t,x.label,...x.people].join('/'),x)
  }
  const followed=new Set(players.map(p=>String(feed?.players?.[p]||'')).filter(Boolean))
  for(const [key,[t,a,b,c,status,title,url]] of Object.entries(feed?.events||{})){
   if(status||seen.has(key)||epoch(t)<=now||epoch(t)>=end||!Number.isFinite(epoch(t)))continue
   if(!interested(a,b,c)&&!followed.has(a)&&!followed.has(b))continue
   next.push({key,t,title,url,league:feed.leagues?.[c],people:[]})
  }
  for(const [type,rows] of [['공식',market?.deals],['보도',market?.reports]]){
   for(const r of rows||[]){
    if(!clubs.includes(r.srcId)&&!clubs.includes(r.toId)&&!players.includes(r.player))continue
    if(!r.day||r.day<kst(now-6*86400000)||r.day>today||!r.name||!r.url?.startsWith('https://'))continue
    const x={title:r.name+' · '+[r.src,r.to].filter(Boolean).join(r.src===r.to?'':' → '),label:[type,r.type||r.stage,r.site].filter(Boolean).join(' · '),t:r.day,url:r.url,market:true}
    if(r.src===r.to)x.title=r.name+' · '+r.src
    const id=type+'|'+r.day+'|'+r.name+'|'+r.src+'|'+r.to
    if(marks[id])continue
    transfers.push(x);record(id,x.label,x)
   }
  }
  const newest=(a,b)=>b.t.localeCompare(a.t)
  return {past:past.sort(newest),next:next.sort((a,b)=>newest(b,a)),changes:changes.sort(newest),transfers:transfers.sort(newest),marks}
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={digest};return}
 const {el,div,card,note,link,tabs,load,read,hidden,button,date}=window.cc103
 const home=document.querySelector('#my-home'),desk=document.querySelector('#desk52[data-page="briefing"]')
 if(!home&&!desk)return
 const root=div('hub103 digest103')
 root.id='brief103';root.hidden=true
 if(home){
  const panel=home.querySelector('#my-panel')
  if(panel)panel.after(root)
  else home.append(root)
 }
 else document.querySelector('#view52').before(root)
 const key='cc.brief103'
 let previous=read(key),cleared=false
 const list=k=>{const v=read('cc.favorite'+k+'.v1');return Array.isArray(v)?v.filter(x=>typeof x==='string'&&x):[]}
 const preferences=()=>({players:[...list('Players'),...list('Atlas')].map(slug),clubs:list('Clubs'),leagues:list('Leagues')})
 const auto=()=>new Date(Date.now()+32400000).getUTCHours()<15?'am':'pm'
 let chosen,version=0,feed,market,line,signature='',expanded=false
 function render(force=false){
  const prefs=preferences(),now=Date.now(),mode=chosen||auto()
  if(!Object.values(prefs).flat().length||home&&localStorageOff()){
   root.hidden=true;return
  }
  const source=home?window.ccLineups?.records()||line:line
  const store=!cleared&&read('cc.recent.v1')?.enabled!==false
  const before=store&&previous?.time<=now&&now-previous.time<7*86400000?previous:null
  const d=digest(now,prefs,source,feed,market,before?.marks,mode),muted=hidden()
  const missing=!feed||!source||(!market&&(prefs.clubs.length||prefs.players.length))
  const sig=JSON.stringify([d,mode,muted,missing,expanded,store])
  if(!force&&sig===signature&&!root.hidden)return
  signature=sig
  const heading=mode==='am'?'밤사이 내 축구 소식':'오늘 밤 내 축구 일정'
  const body=div('digestBody103')
  const title=div('heading103',el('h2',heading),tabs('브리핑 시간',[['am','아침'],['pm','저녁']],mode,v=>{chosen=v;render(true)}))
  const changes=d.changes.filter(x=>!muted||x.market)
  const recent=mode==='am'?d.past.filter(x=>x.night):d.past
  const items=mode==='am'?[...recent,...d.next,...d.past.filter(x=>!x.night)]:[...d.next,...recent]
  const summary=div('totals103')
  for(const [n,label] of [[recent.length,mode==='am'?'밤사이 종료':'최근 종료'],[d.next.length,mode==='am'?'오늘 예정':'내일 아침까지'],[d.transfers.length,'주간 이적 소식']]){
   summary.append(div('',el('small',label),el('strong',n+(label==='주간 이적 소식'?'건':'경기'))))
  }
  const entry=x=>link(x.url,x.title,[date(x.t),x.league,muted&&!x.market&&x.label?'결과 가림':x.label,...(muted?[]:x.people||[])].filter(Boolean).join(' · '))
  const more=div('briefList103')
  const visible=new Set()
  function section(text,rows){
   const list=rows.filter(x=>!visible.has(x.url))
   if(!list.length)return
   more.append(el('h3',text))
   for(const x of list){more.append(entry(x));visible.add(x.url)}
  }
  if(before)section('지난 방문 이후 새 소식',changes)
  section('관심 경기',items)
  section('최근 일주일 이적 소식',d.transfers)
  if(!more.childElementCount)more.append(note(missing?'일부 기록을 불러오지 못했어요.':'이 시간대에 새로 확인된 일정이나 소식이 없어요.'))
  if(muted)more.append(note('결과 숨김 설정에 따라 점수와 선수 기록을 가렸어요.'))
  if(missing)more.append(button('누락된 자료 다시 불러오기',()=>start(true)))
  const when=before?'지난 방문 '+date(new Date(before.time+32400000).toISOString())+' 이후 '+changes.length+'건 · ':''
  more.append(note(when+(mode==='am'?'밤사이 종료는 어제 18시부터 오늘 9시까지 종료 시각이 확인된 경기예요.':'내일 오전 9시 전까지 시작하는 경기를 모았어요.')))
  more.append(link('/my/','내 일정과 알림 관리'))
  body.append(title,summary)
  const played=new Set(recent.flatMap(g=>g.appearances))
  if(!muted&&played.size)body.append(note((mode==='am'?'밤사이 ':'')+'관심 선수 '+played.size+'명이 출전했어요.'))
  if(home){
   const toggle=button(expanded?'브리핑 접기':(before?'새 소식 '+changes.length+'건 · ':'')+'브리핑 펼치기',()=>{expanded=!expanded;render(true);root.querySelector('.toggle103').focus({preventScroll:true})})
   toggle.className='toggle103';toggle.setAttribute('aria-expanded',String(expanded));body.append(toggle)
  }
  if(!home||expanded)body.append(more)
  root.replaceChildren(body);root.hidden=false
  if(store&&!missing&&source&&Object.keys(source).length&&!document.hidden){
   try{localStorage.setItem(key,JSON.stringify({time:now,marks:d.marks}))}catch{}
  }
 }
 function localStorageOff(){try{return localStorage.getItem('cc.personal41')==='off'}catch{return true}}
 async function start(force=false){
  const prefs=preferences(),v=++version
  if(read('cc.recent.v1')?.enabled===false||!Object.values(prefs).flat().length)try{localStorage.removeItem(key)}catch{}
  if(!Object.values(prefs).flat().length||home&&localStorageOff()){root.hidden=true;return}
  const [a,b,c]=await Promise.allSettled([load('/teams/data41/subscriptions/index.json'),
    prefs.clubs.length||prefs.players.length?load('/transfer/records.json'):null,
    home&&window.ccLineups?(force?window.ccLineups.refresh():window.ccLineups.ready):load('/pulse/lineups.json')])
  if(v!==version)return
  feed=a.value;market=b.value;line=c.value
  render(true)
 }
 for(const event of ['cc-favorites','cc-clubs','cc-leagues'])document.addEventListener(event,()=>start())
 document.addEventListener('cc-spoiler',()=>render(true))
 document.addEventListener('cc-day',()=>{if(feed&&home)render()})
 function clear(){
  previous=null;cleared=true
  if(!root.hidden)render(true)
 }
 document.addEventListener('cc-brief-reset',clear)
 addEventListener('storage',e=>{
  if(!e.key||e.key===key&&!e.newValue)clear()
  else if(e.key==='cc.recent.v1'||e.key.startsWith('cc.favorite')||e.key==='cc.personal41')start()
 })
 addEventListener('pageshow',()=>start())
 if(home)home.addEventListener('click',e=>{if(e.target.closest('[data-action="personal41"]'))start()})
 start()
})()
