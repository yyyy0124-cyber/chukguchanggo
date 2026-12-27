// A single schedule shared with the TV guide. Only verified match-specific listings get external links.
;(()=>{
 'use strict'
 const strip=document.getElementById('kr121')
 if(!strip)return
 const list=strip.querySelector('.krList'),prev=strip.querySelector('.krPrev'),next=strip.querySelector('.krNext')
 const index=strip.querySelector('.krIndex'),day=window.ccDay
 const el=(tag,cls,text)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
 }
 const clock=t=>Date.parse(t+':00+09:00')
 const iso=t=>new Date(t+32400000).toISOString().slice(0,10)
 const slug=id=>String(id).replace(/^atlas\//,'')
 const priority=window.ccHomePriority
 const schedule='/players/schedule/'
 const guideUrl='/watch/'
 let scheduleData,tv,saved=false,photos={},current=[],sig,frame,failed=false
 const dialog=el('dialog','krSheet')
 dialog.setAttribute('aria-labelledby','krName121')
 document.body.append(dialog)
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 function link(url,label,cls){
  const a=el('a',cls,label)
  a.href=url
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 // 2026/27 club numbers from players/atlas/pool.json and teams/data41/{ger.1,other}.json.
 // The calendar uses club IDs. Match lineups can use the equivalent club slug.
 const shirts=new Map([
  ['1328820',{player:'1328820',team:'158085',club:'arouca',number:14}],
  ['jens-castrop',{player:'1185902',team:'9788',club:'gladbach',number:17}],
  ['kim-ye-geon',{player:'1988738',team:'8687',club:'red-star-belgrade',number:19}]
 ])
 function clubShirt(id,t,side,key,r,p){
  const kit=shirts.get(id)
  if(!kit||!t||t<'2026-07-01'||t>='2027-07-01'||(side!==0&&side!==1))return
  const matches=team=>String(team)===kit.team||team===kit.club
  const registered=scheduleData?.players?.[id]
  if(registered!==undefined&&!matches(registered))return
  if(r&&String(p?.[1])!==kit.player)return
  const team=r?(side?r.b:r.a):scheduleData?.events?.[key]?.[1+side]
  if(matches(team))return kit
 }
 function avatar({id,kit}){
  const image=window.ccHomePhotos59?.portrait(id)
  if(image)return image
  const icon=el('span','krNoPhoto')
  if(kit){
   icon.classList.add('krKit170')
   icon.dataset.club=kit.club
   icon.setAttribute('role','img')
   icon.setAttribute('aria-label','등번호 '+kit.number+'번')
   icon.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true">'+
    '<path d="M17 5q7 4 14 0l8 3 7 11-8 5-1-2v20H11V22l-1 2-8-5L9 8z"/>'+
    '<path class="krTrim170" d="M17 5q7 11 14 0M3 17l8 5m26 0 8-5"/>'+
    '<text x="24" y="33" text-anchor="middle"></text></svg>'
   icon.querySelector('text').textContent=kit.number
   return icon
  }
  icon.setAttribute('aria-hidden','true')
  if(window.ccIcon42)icon.append(window.ccIcon42('players',24))
  return icon
 }
 // One key per verified fixture. Two registrations at the same club are
 // teammates. Only a player on the other side turns it into a duel.
 function pairOpponents(rows){
  const groups=new Map(),singles=[]
  for(const g of rows){
   if(!g.fixture||![0,1].includes(g.side)){singles.push(g);continue}
   const token=g.fixture+'@'+g.t
   if(!groups.has(token))groups.set(token,[[],[]])
   groups.get(token)[g.side].push(g)
  }
  for(const [token,sides] of groups){
   const people=sides.flat()
   if(sides.some(s=>!s.length)||new Set(people.map(p=>p.id)).size!==people.length){
    singles.push(...people);continue
   }
   const first=people.find(p=>p.fromFeed)||people[0]
   const followed=people.some(p=>p.favorite)
   const ids=people.map(p=>p.id)
   const picked=window.ccMatchPicks
   const keys=picked?.ids?.(first.key,first.meta)||[first.key]
   const favorite=picked?.has?.(keys,followed)??followed
   singles.push({...first,token:'duel:'+token,ids,sides,favorite,
    points:people.reduce((n,g)=>n+g.points,0),rating:Math.max(...people.map(g=>Number(g.rating)||0))})
  }
  return singles
 }
 function collect(now){
  const today=iso(now),tomorrow=iso(now+86400000)
  const period=priority.daypart(now)
  const dawn=new Date(now+32400000).getUTCHours()<6
  const cutoff=(dawn?today:tomorrow)+'T06:00'
  const picked=new Map()
  function add(key,t,id,name,pair,url,info,r,p,side,fixture){
   const when=clock(t),token=id+'@'+t
   if(!Number.isFinite(when)||!name||!pair||picked.has(token))return
   const live=!!r&&day.live(r),minutes=(now-when)/60000
   const morning=r?.state==='post'&&priority.morning(when,now)
   const phase=morning?'result':priority.phase(r?.state||'pre',minutes,live)
   if(phase==='past')return
   const role=p?.[5],waiting=phase==='waiting',post=phase==='result'
   if(post&&r.score?.length!==2)return
   const stats=(live||post)&&r.stats?.find(x=>x[0]===p[0]&&x[1]===p[1])
   const rating=post&&Number.isFinite(stats?.[3])&&stats[3]>0?stats[3].toFixed(1):''
   const action=role==='벤치'&&live?'교체 대기':role==='벤치 미출전'?'미출전':role
   const tag=live?[r.clock,action&&action!=='명단 대기'?action:'경기 중'].filter(Boolean).join(' '):
    post?rating?'평점 '+rating:action||'경기 종료':
    waiting?'상황 확인 중':role==='선발'?'선발 확정':(['벤치','명단 제외'].includes(role)?role:phase==='soon'?'명단 대기':'')
   const stamp=post?'종료':live?'진행 중':waiting?day.pending(t):(t.startsWith(today)?'':t.startsWith(tomorrow)?'내일 ':t.slice(5,10).replace('-','.')+' ')+t.slice(11)
   const analysis=post&&day.hasReport(id,key)?'/players/analysis/?'+new URLSearchParams({player:id,game:key}):''
   const duration=Number.isFinite(stats?.[4])?stats[4]+'분':''
   const goals=stats?.[8]>0?stats[8]:0,assists=stats?.[9]>0?stats[9]:0
   const summary=[duration&&[role==='교체 출전'?'교체':role==='선발'?'선발':'',duration].filter(Boolean).join(' '),
    goals&&goals+'골',assists&&assists+'도움'].filter(Boolean).join(' · ')
   const xi=r?.l||r?.partialXI
   const lineup=!post&&Array.isArray(xi)&&xi.length===2?xi.map((side,i)=>{
    if(!Array.isArray(side?.[1])||side[1].length!==11||!side[1].every(x=>typeof x?.[1]==='string'&&x[1].trim()))return null
    return {team:r.names[i],shape:side[0],names:side[1].map(x=>window.ccPlayerName?.(x[1])||x[1])}
   }).filter(Boolean):[]
   const official=info?.type==='official'&&!saved&&!info.withdrawn&&info.target
   const brand=!saved&&(official||info?.type==='guide')?info.id:''
   const provider=saved?'저장된 일정':info?window.ccBroadcast.description(info):'중계 확인 중'
   const channel=brand?info.name:''
   const access=info?.access==='free'?'무료':info?.access==='paid'?'유료':''
   const note=!saved&&info?.notice||''
   const kit=clubShirt(id,t,side,key,r,p)
   picked.set(token,{token,key,t,id,name,kit,pair,url,live,phase,post,morning,side,fixture,fromFeed:!!r,
    points:goals+assists,summary,rating,analysis,duration,lineup,tag,stamp,official,provider,access,brand,channel,note,direct:info?.direct,score:live||post?r.score.join(' : '):'',role,waiting,meta:live||post?{t,a:r.a,b:r.b,names:r.names,kr:r.kr}:null})
  }
  const games=day?.uniqueFixtures([...day.snapshot()])||[]
  for(const [k,r] of games){
   for(const p of r.kr||[]){
    const id=slug(p[4])
    const code=scheduleData&&window.ccBroadcast.resolve(scheduleData,k,r.t,null,id)
    const f=scheduleData?.events[code]
    const info=tv?.get(code),teams=info?.teams||f?.slice(1,3)
    if(f&&(f[4]||f[0]!==r.t||!teams.includes(scheduleData.players[id])))continue
    if(f&&r.state!=='post'&&window.ccBroadcast?.eligible?.(scheduleData,id,r.t)===false)continue
    const side=p[0],club=scheduleData?.players?.[id]
    const same=(id,team)=>String(id)===String(team)||!!team&&scheduleData?.teams?.[id]?.[1]===team
    if(club&&r.a&&r.b&&!same(club,side?r.b:r.a)&&same(club,side?r.a:r.b))continue
    const verified=f&&teams.every((team,i)=>team&&same(team,i?r.b:r.a))
    add(k,r.t,id,p[2],r.names.join(' vs '),day.href(k,r),info,r,p,side,verified?code:k)
   }
  }
  if(scheduleData){
   const members=new Map()
   for(const [id,team] of Object.entries(scheduleData.players)){
    if(!team||!photos[id]?.name)continue
    if(!members.has(team))members.set(team,[])
    members.get(team).push(id)
   }
   for(const [key,[t,a,b,,state,pair,url]] of Object.entries(scheduleData.events)){
    if(state||!pair||!/^\/(?:match|live|players|teams|competitions)\//.test(url)||clock(t)<=now)continue
    const info=tv.get(key),primary=info?.ids?.[0]||key
    const teams=info?.teams||[a,b]
    for(const [side,team] of teams.entries())for(const id of members.get(team)||[]){
     if(window.ccBroadcast.eligible?.(scheduleData,id,t)===false)continue
     add(key,t,id,photos[id].name,window.ccBroadcast.title(pair),url,info,null,null,side,primary)
    }
   }
  }
  const rows=[...picked.values()]
  let prefer=true
  try{prefer=localStorage.getItem('cc.personal41')!=='off'}catch{}
  const chosen=new Set(prefer?window.ccFavorites?.chosen(rows).map(g=>g.id)||[]:[])
  for(const g of rows){
   g.favorite=chosen.has(g.id)
   if(period==='night'&&g.phase==='next'&&g.t<cutoff)g.tonight=dawn?'새벽 해외파':'오늘 밤 해외파'
  }
  const reading=period==='day'&&!games.some(([,r])=>
   day.live(r)||r.state==='pre'&&clock(r.t)>now&&clock(r.t)-now<=90*60000
  )&&!rows.some(g=>['live','soon','waiting'].includes(g.phase))
  return {reading,rows:priority.select(pairOpponents(rows),today,tomorrow,rows.some(g=>g.morning&&blocked(g)))}
 }
 function blocked(g){
  if(!g.live&&!g.post)return false
  if(window.ccSpoiler)return window.ccSpoiler.protects(g.key,g.meta)
  try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}
 }
 function title(g){return g.score&&!blocked(g)?g.pair.replace(' vs ',' '+g.score+' '):g.pair.replace(' vs ',' · ')}
 function detail(g){
  const box=el('div','krInside'),head=el('div','kTop','해외파 경기 · 한국시간'),close=el('button','','×')
  close.setAttribute('aria-label','닫기')
  close.onclick=()=>dialog.close()
  head.append(close)
  const player=el('div','kPlayer'),text=el('div'),name=el('h2','',g.name)
  name.id='krName121'
  text.append(name,el('p','',title(g)))
  player.append(avatar(g),text)
  box.append(head,player)
  const lines=[['경기 시작',g.t.slice(5).replace('-','.').replace('T',' ')]]
  if(g.post){
   lines.push(['출전 기록',blocked(g)?'결과 가림':[g.summary||g.role,g.rating&&'평점 '+g.rating].filter(Boolean).join(' · ')||'기록 확인 중'])
  }else lines.push(['출전 상황',blocked(g)?'결과 가림':g.tag||'명단 대기'],['국내 중계',g.provider])
  for(const [k,v] of lines){
   const row=el('div','kTv')
   row.append(el('span','',k),el('b','',v));box.append(row)
  }
  if(g.lineup.length&&!blocked(g)){
   const xi=el('details','xi129')
   xi.open=dialog.open&&dialog.dataset.token===g.token&&!!dialog.querySelector('.xi129[open]')
   xi.append(el('summary','',g.lineup.length===1?'한 팀 선발 명단':'선발 명단'))
   for(const team of g.lineup){
    xi.append(el('strong','',[team.team,team.shape].filter(Boolean).join(' · ')),el('p','',team.names.join(', ')))
   }
   box.append(xi)
  }
  if(g.note&&!g.post)box.append(el('p','kNote',g.note))
  if(g.post){
   box.append(link(g.url,'경기 상세 보기 ›','kGo'))
   if(g.analysis)box.append(link(g.analysis,g.name+' 경기 분석 ›','kMore'))
   if(!blocked(g))window.ccStories?.published().then(({briefs})=>{
    if(!box.isConnected||blocked(g))return
    const story=briefs.find(b=>['review','player','tactics','overseas'].includes(b.type)&&String(b.matchId)===String(g.key)&&b.kickoff===g.t&&
     String(b.score||"").replace(/\s*[-–:]\s*/,' : ')===g.score&&/^\/news\/[a-z0-9-]+\/$/.test(b.url))
    if(story)box.append(link(story.url,'경기 리포트 읽기 ›','kMore'))
   }).catch(()=>{})
  }else{
   box.append(link(g.url,'경기 상세 보기 ›','kGo'),link(guideUrl+'?date='+g.t.slice(0,10)+'&player='+encodeURIComponent(g.id),'중계표 보기 ›','kMore'))
   if(g.official)box.append(link(g.official,g.channel+(g.direct?' 중계 보기 ↗':' 공식 사이트 ↗'),'kMore'))
  }
  dialog.dataset.token=g.token
  dialog.replaceChildren(box)
  if(!dialog.open)dialog.showModal()
 }
 function duelCard(g){
  const item=el('article','krCard krDuel164'+(g.live?' playing':'')+(g.favorite?' follow128':''))
  const main=link(g.url,'','krMain'),hide=blocked(g)
  const teams=g.pair.split(' vs ')
  item.dataset.phase=g.phase
  item.dataset.krPlayers=g.ids.join(' ')
  item.dataset.fixture=g.fixture
  if(g.post)item.dataset.resultDay=g.t.slice(0,10)
  const sides=g.sides.map((people,i)=>{
   const person=people.find(p=>p.favorite)||people[0]
   const side=el('span','duelSide164'),copy=el('span','duelName164')
   const tone=window.ccClubTone164?.(teams[i])?.base||(i?'#44596d':'#00664c')
   side.style.setProperty('--team164',tone)
   const name=person.name+(people.length>1?' +'+(people.length-1):'')
   const detail=hide?'':g.post&&person.rating?'평점 '+person.rating:
    person.role&&person.role!=='명단 대기'?person.role:''
   copy.append(el('strong','',name),el('span','',detail||teams[i]))
   side.append(avatar(person),copy)
   return side
  })
  const info=el('span','duelTime164'),result=g.live||g.post
  const when=result?(hide?'결과 가림':g.score):g.stamp
  const caption=result?g.stamp:g.official?g.channel:g.brand?g.channel+' 예상':'기록 비교 ›'
  info.append(el('span','','한국 선수 맞대결'),el('strong','',when),el('span','',caption))
  main.append(sides[0],info,sides[1])
  const names=g.sides.map(side=>side.map(p=>p.name).join(' · ')).join(' 대 ')
  main.setAttribute('aria-label',[names,teams.join(' 대 '),when,caption,'맞대결 비교'].join(' · '))
  item.append(main)
  return item
 }
 function card(g){
  if(g.sides)return duelCard(g)
  const item=el('article','krCard'+(g.live?' playing':'')),main=el('button','krMain')
  const info=el('span','krInfo'),head=el('span','krFirst')
  head.append(el('strong','',g.name))
  if(g.favorite){
   item.classList.add('follow128')
   main.setAttribute('aria-label','관심 선수 '+g.name+' · '+title(g)+' 경기 안내')
  }
  item.dataset.phase=g.phase
  item.dataset.krPlayer=g.id
  if(g.post)item.dataset.resultDay=g.t.slice(0,10)
  const hide=blocked(g)
  const tag=hide?(g.post?'결과 가림':'경기 중'):g.tag
  if(tag)head.append(el('em',g.live?'on':g.role==='선발'?'start':'',tag))
  const teams=el('span','krMatch',g.pair.replace(' vs ',' · '))
  teams.title=teams.textContent
  info.append(head,teams)
  if(g.morning&&!hide&&g.summary)info.append(el('span','krSummary155',g.summary))
  main.append(avatar(g),info)
  main.onclick=()=>detail(g)
  main.setAttribute('aria-haspopup','dialog')
  if(g.post||g.live){
   const url=g.post?g.analysis||g.url:g.official||g.url
   const jump=link(url,'','krRight score129')
   const value=hide?g.stamp:g.score
   const label=g.post?g.analysis?'경기 분석 ›':'경기 상세 ›':g.official?g.direct?'중계 보기 ↗':'중계 안내 ↗':'경기 현황 ›'
   jump.append(el('strong','',value),el('span','',label))
   jump.setAttribute('aria-label',[g.name,g.stamp,hide?'결과 가림':value,label].join(' '))
   item.append(main,jump)
   return item
  }
  const right=g.official?link(g.official,'','krRight'):el('button','krRight')
  if(!g.official)right.onclick=main.onclick
  right.setAttribute('aria-label',g.name+' '+g.stamp+' '+g.provider+(g.official?' 공식 편성 열기':' 경기 안내'))
  const short=g.brand?(g.official?(g.access||'확정')+' ↗':'예상'):g.provider
  const channel=el('span',g.official?'channel':'',short)
  if(g.brand){
   const mark=el('b','krBrand',({spotv:'SPOTV NOW',coupang:'쿠팡플레이',apple:'Apple TV',tvn:'tvN SPORTS',tving:'TVING'})[g.brand])
   mark.dataset.provider=g.brand
   channel.prepend(mark)
  }
  right.append(el('time','',g.stamp),channel)
  item.append(main,right)
  return item
 }
 const step=()=>list.children[1]?list.children[1].offsetLeft-list.firstElementChild.offsetLeft:list.clientWidth
 function arrows(){
  const max=list.scrollWidth-list.clientWidth
  prev.disabled=list.scrollLeft<2
  next.disabled=list.scrollLeft>=max-2
  strip.querySelector('.krControl').hidden=max<2||!current.length
  const n=max>1&&next.disabled?current.length:Math.min(current.length,Math.round(list.scrollLeft/(step()||1))+1)
  index.textContent=n+' / '+current.length
 }
 function arrange(reading){
  const lead=document.getElementById('lead42'),board=lead?.querySelector('.match153')
  const focus=document.getElementById('focus24')
  if(!board||!focus||lead.hasAttribute('data-reading')===reading)return
  // Keep the tab order in sync. Do not move an open match panel under the reader.
  if(board.contains(document.activeElement)||board.querySelector('#match-centre:not([hidden])'))return
  if(reading)lead.append(board)
  else lead.insertBefore(board,focus)
  lead.toggleAttribute('data-reading',reading)
 }
 function render(){
  frame=0
  const {reading,rows}=collect(Date.now()),first=rows[0]
  arrange(reading)
  if(!first&&!scheduleData&&!failed)return
  const key=JSON.stringify([rows,!!window.ccHomePhotos59,rows.map(blocked),iso(Date.now()),saved])
  if(key===sig)return
  sig=key
  const recap=!!first?.morning
  const pos=strip.dataset.phase===first?.phase&&strip.hasAttribute('data-morning')===recap?list.scrollLeft:0,active=list.contains(document.activeElement)&&document.activeElement
  const target=active&&current.find((_,i)=>list.children[i]?.contains(active))
  current=rows
  if(dialog.open){
   const match=rows.find(r=>r.token===dialog.dataset.token)
   if(match){
    const controls='button,a,summary',index=[...dialog.querySelectorAll(controls)].indexOf(document.activeElement)
    detail(match)
    ;(dialog.querySelectorAll(controls)[index]||dialog.querySelector('button')).focus({preventScroll:true})
   }
   else dialog.close()
  }
  const today=first&&first.t.startsWith(iso(Date.now()))
  const phase=first?.phase||'empty'
  const labels={live:'해외파 실시간',soon:'곧 시작하는 경기',waiting:'해외파 경기',result:'해외파 경기 결과'}
  strip.dataset.phase=phase
  strip.toggleAttribute('data-morning',recap)
  strip.querySelector('h2').textContent=recap?'지난밤 해외파':labels[phase]||first?.tonight||(first?.favorite?'관심 해외파':today?'오늘의 해외파':'해외파 일정')
  const sub=strip.querySelector('small')
  const hint=phase==='soon'?(first.lineup.length===2?'선발 발표':first.lineup.length?'한 팀 발표':'한국시간'):saved?'저장된 일정':'한국시간'
  sub.replaceChildren(recap?link(schedule,'전체 일정 ›','my129'):hint)
  if(!recap&&rows.some(g=>g.favorite))sub.append(' · ',link('/my/?tab=news#players128','관심 소식 ›','my129'))
  list.replaceChildren(...rows.map(card))
  strip.setAttribute('aria-busy','false')
  document.dispatchEvent(new Event('cc-home-strip'))
  if(!first)list.append(link(schedule,failed?'해외파 일정 확인하기 ›':'해외파 전체 일정 보기 ›','krEmpty'))
  list.scrollLeft=pos
  arrows()
  if(target){
   const row=list.children[rows.findIndex(r=>r.token===target.token)]||list.firstElementChild
   ;(row?.querySelector(active.matches('.krRight')?'.krRight':'.krMain')||row)?.focus({preventScroll:true})
  }
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(render)}
 const move=n=>list.scrollBy({left:n*step(),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 prev.onclick=()=>move(-1);next.onclick=()=>move(1)
 list.onscroll=arrows
 new ResizeObserver(arrows).observe(list)
 function names(){window.ccPhotoCatalog?.then(data=>{photos=data||{};queue()}).catch(()=>{})}
 document.addEventListener('cc-home-photos',names)
 document.addEventListener('cc-home-guide',e=>{
  const g=e.detail
  scheduleData=g.data;tv=g.guide;saved=g.saved;failed=g.failed
  names();queue()
 })
 for(const event of ['cc-live-tick','cc-fixtures67','cc-day','cc-report-links','cc-home-priority','cc-match-picks','cc-spoiler','visibilitychange'])document.addEventListener(event,queue)
 window.ccLineups?.ready.then(queue)
 document.addEventListener('cc-favorites',()=>{list.scrollLeft=0;queue()})
 window.addEventListener('pageshow',queue)
 window.addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1'||e.key==='cc.personal41')queue()})
 setInterval(()=>{if(!document.hidden)queue()},60000)
 setTimeout(()=>{if(!scheduleData){failed=true;queue()}},10000)
 names();queue()
})()
