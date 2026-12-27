;(()=>{
 'use strict'
 const api=window.ccBroadcast
 const root=document.getElementById('tv')
 const get=id=>root.querySelector('#tv-'+id)
 const el=(tag,cls,label)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(label)n.textContent=label
  return n
 }
 function link(url,label,cls){
  const a=el('a',cls,label)
  a.href=url
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 function action(label,fn){
  const n=el('button','tv-action',label)
  n.type='button';n.onclick=fn;return n
 }
 const pretty=d=>Number(d.slice(5,7))+'월 '+Number(d.slice(8,10))+'일 ('+'일월화수목금토'[new Date(d.slice(0,10)+'T00:00Z').getUTCDay()]+')'
 const read=key=>{try{const v=JSON.parse(localStorage.getItem('cc.favorite'+key+'.v1'));if(Array.isArray(v))return v}catch{}return []}
 function favorites(){
  const slugs=read('Clubs')
  const clubs=new Set(Object.keys(data.teams).filter(tid=>slugs.includes(data.teams[tid][1])))
  const players=[...read('Players'),...read('Atlas')].filter(id=>Object.hasOwn(data.players,id))
  return {clubs,players,leagues:read('Leagues'),picks:window.ccMatchPicks}
 }
 let people=[],savedPlayers=[],player='',data,guide,view='today',busy=false,last=0
 const picker=get('picker'),provider=get('provider'),status=get('status'),mine=get('mine'),out=get('results')
 const person=get('player')
 function fillPeople(){
  const fav=new Set([...read('Players'),...read('Atlas')].map(String))
  const choices=people.slice().sort((a,b)=>Number(fav.has(b.id))-Number(fav.has(a.id))||a.name.localeCompare(b.name,'ko'))
  if(player&&!choices.some(p=>p.id===player)&&Object.hasOwn(data.players,player))choices.push({id:player,name:data.players[player]===null?'소속팀 미정':'선택한 선수'})
  if(!Object.hasOwn(data.players,player))player=''
  savedPlayers=choices.filter(p=>fav.has(p.id))
  const options=[new Option('선수별 중계','')]
  for(const p of choices)options.push(new Option((fav.has(p.id)?'★ ':'')+p.name,p.id))
  person.replaceChildren(...options)
  person.value=player
 }
 const tabs=root.querySelectorAll('[data-time]')
 const relativeViews=['night','lastnight','week']
 for(const [key,[label]] of Object.entries(api.providers))provider.add(new Option(label,key))
 let jump=''
 function restore(){
  jump=/^#tv-event-[a-z0-9_-]{1,80}$/i.test(location.hash)?location.hash.slice(1):''
  const q=new URLSearchParams(location.search)
  player=q.get('player')||''
  view=api.valid(q.get('date'))?'date':relativeViews.includes(q.get('view'))?q.get('view'):'today'
  picker.value=view==='date'?q.get('date'):api.date(Date.now())
  provider.value=Object.hasOwn(api.providers,q.get('platform'))?q.get('platform'):''
  status.value=Object.hasOwn(api.labels,q.get('status'))?q.get('status'):''
  mine.setAttribute('aria-pressed',String(q.get('mine')==='1'))
  render()
 }
 function change(mode=view){
  view=mode
  if(view!=='date')picker.value=api.date(Date.now())
  const url=new URL(location.href)
  if(url.hash.startsWith('#tv-event-'))url.hash=''
  jump=''
  for(const [key,v] of Object.entries({player,view:relativeViews.includes(view)?view:'',date:view==='date'?picker.value:'',platform:provider.value,status:status.value,mine:mine.matches('[aria-pressed=true]')?'1':''})){
   if(v)url.searchParams.set(key,v)
   else url.searchParams.delete(key)
  }
  try{history.replaceState(history.state,'',url)}catch{}
  render()
 }
 for(const button of tabs)button.onclick=()=>change(button.dataset.time)
 provider.onchange=status.onchange=()=>change()
 person.onchange=()=>{
  player=person.value
  if(player)mine.setAttribute('aria-pressed','false')
  change(player&&view==='today'?'week':view)
 }
 for(const key of ['free','changed','direct'])get(key)?.addEventListener('click',()=>{
  status.value=status.value===key?'':key
  change()
 })
 mine.onclick=()=>{mine.setAttribute('aria-pressed',String(!mine.matches('[aria-pressed=true]')));change()}
 picker.onchange=()=>change(api.valid(picker.value)?'date':'today')
 function reset(mode='today',type=''){
  player='';provider.value='';status.value=type;mine.setAttribute('aria-pressed','false');change(mode)
 }
 get('reset').onclick=()=>reset()
 function paintResults(){
  if(!data)return
  const day=window.ccDay,records=day?.snapshot?.(true)||new Map()
  for(const row of out.querySelectorAll('.tv-game')){
   const id=row.dataset.event
   const [key,r]=api.findRecord(data,id,records)
   const t=row.dataset.kick,started=Date.now()>=api.kick(t)
   const phase=r?.state||'pre'
   const label=r?day.status(r):started?(day?.pending(t)||'경기 확인 중'):'예정'
   const result=r?.score.length===2?r.score.join(' – '):''
   const stamp=r&&(phase==='in'||day.waiting(r))?day.stamp(r):''
   const pens=phase==='post'&&r.decision?.pens?.join(' – ')
   const roster=r?.kr.map(p=>p[4]).join(' ')||''
   const signature=JSON.stringify([key,phase,label,result,stamp,pens,roster])
   if(row._result===signature)continue
   row._result=signature
   // A personal calendar URL can roll on to another fixture. Once play begins,
   // link the card and its share action to the same verified game as the home board.
   const original=data.events[id][6]
   if(original.startsWith('/match/?player=')){
    const url=r&&phase!=='pre'&&/^\d+$/.test(key)?day.href(key,r):original
    row.querySelector('.tv-teams').href=url
    row._game.url=url
   }
   row.dataset.matchId=key||id
   row.dataset.phase=phase
   row.dataset.roster=roster
   const state=row.querySelector('.tv-phase')
   state.textContent=pens?'종료':label
   state.classList.toggle('is-live',!!r&&day.live(r))
   const score=row.querySelector('.tv-score')
   score.textContent=result
   if(pens)score.append(el('small','','승부차기'),el('small','tv-pens',pens))
   score.hidden=!result
   const info=row.querySelector('.tv-checked')
   info.textContent=stamp
   info.hidden=!stamp
  }
  // A shared link can arrive before the live feed supplies the match ID.
  if(jump){
   const id=jump.slice(9),alias=api.resolve(data,id)
   const target=document.getElementById(jump)||(alias&&document.getElementById('tv-event-'+alias))||
    out.querySelector('.tv-game[data-match-id="'+id+'"]')
   if(target){
    jump=''
    const fold=target.closest('.tv-past')
    if(fold)fold.open=true
    target.classList.add('linked136')
    target.scrollIntoView({block:'center',behavior:'instant'})
   }
  }
 }
 function card(game){
  const {info,t,url,league}=game,title=api.title(game.title)
  const row=el('article','tv-game')
  row._game=game
  row.dataset.status=info.type
  const clock=el('time','',t.slice(11))
  clock.dateTime=t+':00+09:00'
  row.dataset.event=game.id;row.id='tv-event-'+game.id
  if(location.hash==='#'+row.id)row.classList.add('linked136')
  row.dataset.kick=t
  clock.append(el('small','tv-phase'),el('b','tv-score'))
  const body=el('div','tv-body')
  const players=info.matchup?' · 한국 선수 맞대결':info.names.length?' · '+info.names.join(' · '):''
  const heading=el('div','tv-title145')
  heading.append(link(url,title,'tv-teams'))
  const star=window.ccMatchPicks?.button(game.ids,game.inherited,title)
  if(star)heading.append(star)
  body.append(el('small','',league+players),heading,el('small','tv-checked'))
  if(info.matchup)body.append(el('strong','tv-duel133',info.matchup))
  const line=el('div','tv-line')
  line.append(el('span','tv-tag',api.description({...info,access:undefined},true)))
  if(info.name)line.append(el('b','tv-brand',info.name))
  if(info.type==='official'){
   const fee=el('small','fee136',info.access==='free'?'무료':info.access==='paid'?'유료':api.labels.feeUnknown)
   if(info.access)fee.dataset.access=info.access
   line.append(fee)
  }
  body.append(line)
  const marked=savedPlayers.filter(p=>
    game.teams.includes(data.players[p.id])&&api.eligible?.(data,p.id,t)!==false)
  if(game.mine&&marked.length)body.append(el('small','favorite107','★ '+marked.map(p=>p.name).join(' · ')+' 관심 경기'))
  if(info.notice)body.append(el('small','notice107',info.notice))
  if(info.airtime&&info.airtime!==t)body.append(el('small','','방송 시작 '+info.airtime.slice(5).replace('T',' ')))
  if(info.source&&(info.bulletin||info.source!==info.target)){
   const proof=link(info.bulletin||info.source,api.proof(info)+' ↗','tv-proof')
   proof.setAttribute('aria-label',title+' '+api.description(info)+' 출처 '+api.proof(info))
   body.append(proof)
  }
  row.append(clock,body)
  if(info.target){
   const go=link(info.target,api.actionLabel(info),'tv-go')
   go.dataset.target=info.direct?'fixture':info.channel?'channel':'provider'
   go.setAttribute('aria-label',title+' · '+info.name+' · '+api.actionLabel(info).replace(' ↗',''))
   row.append(go)
  }
  if(window.ccMatchTV){
   const actions=window.ccMatchTV.actions(game)
   const sleep=window.ccRest107?.button(game)
   if(sleep)actions.insertBefore(sleep,actions.querySelector('.broadcast-msg'))
   row.append(actions)
   window.ccMatchTV.compact?.(actions)
  }
  return row
 }
 function render(){
  const now=Date.now(),isMine=mine.matches('[aria-pressed=true]')
  mine.textContent=(isMine?'★':'☆')+' 관심 경기'
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.time===view))
  picker.parentNode.classList.toggle('selected',view==='date')
  if(view!=='date')picker.value=api.date(now)
  const [from,to]=api.period(view,now,picker.value)
  const start=pretty(api.date(from)),end=pretty(api.date(to-1))
  get('date').textContent=start+' · 한국시간'
  root.querySelector('.tv-hero h1').textContent=({night:'오늘 밤 중계',lastnight:'지난밤 중계',week:'7일간의 축구 중계',date:'축구 중계 일정'})[view]||'오늘의 축구 중계'
  const overnight=view==='night'||view==='lastnight',previous=view==='lastnight'
  get('when').dataset.start=from
  const short=t=>api.date(t).slice(5).replace('-','.')
  get('when').textContent=overnight?(previous?'지난밤':'오늘 밤')+' · '+short(from)+' 18:00 ~ '+short(to)+' 06:00':view==='week'?start+' ~ '+end:start
  const live=root.querySelector('.tv-nav a[href^="/live/"]')
  const params=new URLSearchParams()
  if(overnight)params.set('night',previous?'last':'1')
  if(view==='date')params.set('date',picker.value)
  if(isMine)params.set('mine','1')
  if(new URLSearchParams(location.search).get('kr')==='1')params.set('kr','1')
  live.href='/live/'+(params.size?'?'+params:'')
  live.textContent=previous?'지난밤 경기':overnight?'오늘 밤 경기':view==='date'?'이날의 경기':'실시간 경기'
  root.querySelector('.tv-nav a[href^="/my/"]').href=view==='date'?'/my/?date='+picker.value:'/my/'
  if(!guide)return
  fillPeople()
  const f={...favorites(),player,view,day:picker.value,provider:provider.value,type:status.value,mine:isMine}
  const games=api.select(data,guide,f,now)
  for(const [key,title] of [['free','무료 중계'],['changed','편성 변경'],['direct','시청 링크']]){
   const b=get(key)
   if(!b)continue
   b.setAttribute('aria-pressed',String(status.value===key))
   const total=api.select(data,guide,{...f,type:key},now).length
   b.textContent=title+' '+total
   if(key==='direct')b.hidden=!total&&status.value!==key
  }
  const counts=new Map()
  for(const {info} of games){
   const label=info.retained?'기존 편성':info.withdrawn?'편성 취소':info.unlisted?'미편성':
    info.type==='official'?'확정':info.type==='guide'?'예상':info.type==='league'?'대회 중계사':
    api.description(info,true)===api.labels.unknown?'미확인':'확인 중'
   counts.set(label,(counts.get(label)||0)+1)
  }
  const order=['확정','기존 편성','예상','대회 중계사','확인 중','미확인','미편성','편성 취소']
  get('count').textContent=[games.length+'경기',...order.filter(k=>counts.has(k)).map(k=>k+' '+counts.get(k))].join(' · ')
  const list=document.createDocumentFragment()
  if(!games.length){
   const empty=el('div','tv-empty')
   if(player&&data.players[player]===null||isMine&&!f.clubs.size&&!f.leagues.length&&!f.picks?.any()&&f.players.length&&f.players.every(k=>data.players[k]===null)){
    empty.append(el('p','','소속팀이 정해지면 구단 경기 중계가 여기에 표시돼요.'),action('전체 경기 보기',()=>reset(view)))
   }else if(isMine&&!f.clubs.size&&!f.players.length&&!f.leagues.length&&!f.picks?.any()){
    empty.append(el('p','','경기 옆 별을 누르거나 관심 선수·구단·대회를 선택해 보세요.'),action('전체 경기 보기',()=>reset(view)),link('/?favorites=1','관심 설정 →','tv-go'))
   }else{
    const note=f.type==='pending'?'이 기간에는 중계 확인을 기다리는 해외파 경기가 없어요.':
     f.type==='direct'?'이 기간에는 경기별 시청 링크가 공개된 경기가 없어요.':
     f.type==='feeUnknown'?'이 기간에는 요금이 확인되지 않은 확정 중계가 없어요.':
     f.type==='paid'?'선택한 기간에 유료 시청이 확인된 경기가 없어요.':f.type==='free'?'선택한 기간에 무료 시청이 확인된 경기가 없어요.':f.type==='changed'?'선택한 기간에 변경된 편성이 없어요.':'이 조건에 맞는 중계 일정이 없어요.'
    empty.append(el('p','',note))
    if(view!=='week'&&(f.type||player))empty.append(action('이 조건으로 7일 보기',()=>change('week')))
    empty.append(action('7일 전체 보기',()=>reset('week')))
   }
   if(f.provider){
    const [name,target]=api.providers[f.provider]
    empty.append(link(target,name+' 공식 사이트 ↗','tv-go'))
   }
   list.append(empty)
  }
  if(!f.type&&!games.some(g=>g.info.type==='official'&&g.time>=now)&&view!=='week'&&view!=='date'&&!previous){
   const next=api.select(data,guide,{...f,view:'week',type:'official'},now).find(g=>g.time>=now)
   if(next)list.append(action('다음 확정 중계 · '+pretty(next.t)+' '+next.t.slice(11)+'  →',()=>{status.value='official';change('week')}))
  }
  function appendGames(parent,rows){
   let group,day
   for(const g of rows){
    if(day!==g.t.slice(0,10)){
     day=g.t.slice(0,10)
     if(view==='week'||overnight)parent.append(el('h3','tv-day',pretty(day)))
     group=el('div','tv-group');parent.append(group)
    }
    group.append(card(g))
   }
  }
  // Keep recent kickoffs accessible without guessing a live result or final whistle.
  const split=games.findIndex(g=>g.time>now-3*3600000)
  if(split>0&&view!=='date'){
   const past=el('details','tv-past')
   past.open=!!out.querySelector('.tv-past[open]')
   past.append(el('summary','','앞서 시작한 '+split+'경기'))
   appendGames(list,games.slice(split))
   appendGames(past,games.slice(0,split))
   list.append(past)
  }else appendGames(list,games)
  // A late TV listing can arrive while someone is using a card by keyboard.
  const active=document.activeElement,cardId=active?.closest('.tv-game')?.id
  const label=active?.getAttribute('aria-label')
  out.replaceChildren(list)
  paintResults()
  if(cardId){
   const row=document.getElementById(cardId)
   const same=row&&label&&[...row.querySelectorAll('[aria-label]')].find(el=>el.getAttribute('aria-label')===label)
   if(row)(same||row.querySelector('.tv-teams'))?.focus({preventScroll:true})
  }
 }
 async function refresh(){
  if(busy)return
  busy=true
  try{
   const fresh=await api.json('/teams/data41/subscriptions/index.json')
   const result=await api.load(fresh)
   const open=document.querySelector('.broadcast-share')
   if(open){
    const id=open.dataset.match
    if(data?.events[id]?.[0]!==fresh.events[id]?.[0]||JSON.stringify(guide?.get(id))!==JSON.stringify(result.guide.get(id)))open.close?.()
   }
   data=fresh;guide=result.guide;people=result.people
   window.ccRest107?.check(fresh)
   window.ccKickoff?.apply(data)
   window.ccKickoff?.tick()
   get('warn').replaceChildren()
   if(result.saved||fresh.saved)get('warn').append(el('p','','저장된 일정을 표시하고 있어요. 연결이 복구되면 편성을 다시 확인해 주세요.'),action('다시 확인',refresh))
   else if(result.partial)get('warn').append(el('p','','일부 중계 자료를 받을 수 없어 확인한 정보만 표시해요.'),action('다시 확인',refresh))
   render();last=Date.now()
  }catch{
   if(!guide)get('count').textContent='일정을 불러오지 못했어요.'
   get('warn').replaceChildren(el('p','',guide?'새로고침에 실패해 이전 일정을 표시해요.':'연결 상태를 확인해 주세요.'),action('다시 확인',refresh),link('/live/','실시간 경기 →','tv-go'))
  }finally{busy=false}
 }
 function due(){
  return Date.now()-last>=api.refreshDelay(data)-5000
 }
 function update(){
  if(document.hidden)return
  if(guide)render()
  if(due())refresh()
 }
 for(const event of ['cc-day','cc-live-tick','cc-fixtures67'])document.addEventListener(event,paintResults)
 document.addEventListener('cc-match-picks',()=>{
  const selected=mine.matches('[aria-pressed=true]')&&out.contains(document.activeElement)&&document.activeElement.matches('[data-match-pick]')
  render()
  if(selected)mine.focus({preventScroll:true})
 })
 if(!window.ccMatchPicks)addEventListener('storage',e=>{if(!e.key||e.key.startsWith('cc.favorite'))render()})
 addEventListener('online',refresh)
 addEventListener('hashchange',restore)
 addEventListener('popstate',restore)
 addEventListener('pageshow',e=>{if(e.persisted)update()})
 document.addEventListener('visibilitychange',update)
 // A focused filter must not leave the previous night on screen at 06:00.
 setInterval(()=>{
  const start=api.period(view,Date.now(),picker.value)[0]
  if(!root.contains(document.activeElement)||due()||get('when').dataset.start!==String(start))update()
 },60000)
 restore();refresh()
})()
