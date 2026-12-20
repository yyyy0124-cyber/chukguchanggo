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
  for(const id of [...read('Players'),...read('Atlas')])if(data.players[id])clubs.add(data.players[id])
  return {clubs,leagues:read('Leagues')}
 }
 let data,guide,view='today',busy=false,last=0
 const picker=get('picker'),provider=get('provider'),status=get('status'),mine=get('mine'),out=get('results')
 const tabs=root.querySelectorAll('[data-time]')
 for(const [key,[label]] of Object.entries(api.providers))provider.add(new Option(label,key))
 function restore(){
  const q=new URLSearchParams(location.search)
  view=api.valid(q.get('date'))?'date':['week','night'].includes(q.get('view'))?q.get('view'):'today'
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
  for(const [key,v] of Object.entries({view:['night','week'].includes(view)?view:'',date:view==='date'?picker.value:'',platform:provider.value,status:status.value,mine:mine.matches('[aria-pressed=true]')?'1':''})){
   if(v)url.searchParams.set(key,v)
   else url.searchParams.delete(key)
  }
  try{history.replaceState(history.state,'',url)}catch{}
  render()
 }
 for(const button of tabs)button.onclick=()=>change(button.dataset.time)
 provider.onchange=status.onchange=()=>change()
 mine.onclick=()=>{mine.setAttribute('aria-pressed',String(!mine.matches('[aria-pressed=true]')));change()}
 picker.onchange=()=>change(api.valid(picker.value)?'date':'today')
 function reset(mode='today',type=''){
  provider.value='';status.value=type;mine.setAttribute('aria-pressed','false');change(mode)
 }
 get('reset').onclick=()=>reset()
 // Some overseas fixtures have a player calendar key instead of a match ID.
 function findRecord(id,records){
  const [t,a,b,,,title,url]=data.events[id]
  const team=(tid,value)=>tid===value||!!value&&data.teams[tid]?.[1]===value
  if(/^\d+$/.test(id)){
   const r=records.get(id)
   if(r&&r.t===t&&team(a,r.a)&&team(b,r.b))return [id,r]
   return []
  }
  const player=new URL(url,location.origin).searchParams.get('player')
  if(!player||!a||b)return []
  const hits=[]
  for(const [key,r] of records){
   if(r.t!==t)continue
   const side=r.kr.find(p=>p[4]===player||p[4]==='atlas/'+player)?.[0]
   if((side===0||side===1)&&team(a,side?r.b:r.a)&&
     api.title(title).split(' vs ')[1-side]===api.title(r.names.join(' vs ')).split(' vs ')[1-side])hits.push([key,r])
  }
  return hits.length===1?hits[0]:[]
 }
 function paintResults(){
  if(!data)return
  const day=window.ccDay,records=day?.snapshot?.(true)||new Map()
  for(const row of out.querySelectorAll('.tv-game')){
   const id=row.dataset.event
   const [key,r]=findRecord(id,records)
   const t=row.dataset.kick,started=Date.now()>=api.kick(t)
   const phase=r?.state||'pre'
   const label=r?day.status(r):started?(day?.pending(t)||'경기 확인 중'):'예정'
   const result=r?.score.length===2?r.score.join(' – '):''
   const stamp=r&&(phase==='in'||day.waiting(r))?day.stamp(r):''
   const pens=phase==='post'&&r.decision?.pens?.join(' – ')
   const signature=JSON.stringify([key,phase,label,result,stamp,pens])
   if(row._result===signature)continue
   row._result=signature
   row.dataset.matchId=key||id
   row.dataset.phase=phase
   row.dataset.roster=r?.kr.map(p=>p[4]).join(' ')||''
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
 }
 function card(game){
  const {info,t,url,league}=game,title=api.title(game.title)
  const row=el('article','tv-game')
  row.dataset.status=info.type
  const clock=el('time','',t.slice(11))
  clock.dateTime=t+':00+09:00'
  row.dataset.event=game.id
  row.dataset.kick=t
  clock.append(el('small','tv-phase'),el('b','tv-score'))
  const body=el('div','tv-body')
  const players=info.names.length?' · '+info.names.join(' · '):''
  body.append(el('small','',league+players),link(url,title,'tv-teams'),el('small','tv-checked'))
  const line=el('div','tv-line')
  line.append(el('span','tv-tag',api.description(info,true)))
  if(info.name)line.append(el('b','',info.name))
  body.append(line)
  if(info.source){
   const proof=link(info.source,api.proof(info)+' ↗','tv-proof')
   proof.setAttribute('aria-label',title+' '+api.description(info)+' 출처 '+api.proof(info))
   body.append(proof)
  }
  row.append(clock,body)
  if(info.target){
   const go=link(info.target,info.id==='spotv'?'편성표 ↗':'플랫폼 열기 ↗','tv-go')
   go.setAttribute('aria-label',title+' · '+info.name+' 열기')
   row.append(go)
  }
  if(window.ccMatchTV)row.append(window.ccMatchTV.actions(game))
  return row
 }
 function render(){
  const now=Date.now(),isMine=mine.matches('[aria-pressed=true]')
  get('date').textContent=pretty(api.date(now))+' · 한국시간'
  mine.textContent=(isMine?'★':'☆')+' 관심 경기'
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.time===view))
  picker.parentNode.classList.toggle('selected',view==='date')
  if(view!=='date')picker.value=api.date(now)
  const [from,to]=api.period(view,now,picker.value)
  const start=pretty(api.date(from)),end=pretty(api.date(to-1))
  get('when').textContent=view==='night'?start+' 18시 ~ '+end+' 10시':view==='week'?start+' ~ '+end:start
  root.querySelector('.tv-nav a[href^="/my/"]').href=view==='date'?'/my/?date='+picker.value:'/my/'
  if(!guide)return
  const f={...favorites(),view,day:picker.value,provider:provider.value,type:status.value,mine:isMine}
  const games=api.select(data,guide,f,now)
  const n=type=>games.filter(g=>(g.info.withdrawn?'withdrawn':g.info.type)===type).length
  get('count').textContent=games.length+'경기 · 확정 '+n('official')+' · 예상 '+n('guide')+' · 대회 중계사 '+n('league')+' · 미확인 '+n('unknown')+(n('withdrawn')?' · 편성 취소 '+n('withdrawn'):'')
  const list=document.createDocumentFragment()
  if(!games.length){
   const empty=el('div','tv-empty')
   if(isMine&&!f.clubs.size&&!f.leagues.length){
    empty.append(el('p','','관심 선수·구단·대회를 고르면 여기에 모아 볼 수 있어요.'),link('/?favorites=1','관심 설정 →','tv-go'))
   }else empty.append(el('p','','이 조건에 맞는 중계 일정이 없어요.'),action('7일 전체 보기',()=>reset('week')))
   if(f.provider){
    const [name,target]=api.providers[f.provider]
    empty.append(link(target,name+' 공식 사이트 ↗','tv-go'))
   }
   list.append(empty)
  }
  if(!games.some(g=>g.info.type==='official'&&g.time>=now)&&view!=='week'&&view!=='date'){
   const next=api.select(data,guide,{...f,view:'week',type:'official'},now).find(g=>g.time>=now)
   if(next)list.append(action('다음 확정 중계 · '+pretty(next.t)+' '+next.t.slice(11)+'  →',()=>{status.value='official';change('week')}))
  }
  function appendGames(parent,rows){
   let group,day
   for(const g of rows){
    if(day!==g.t.slice(0,10)){
     day=g.t.slice(0,10)
     if(view==='week'||view==='night')parent.append(el('h3','tv-day',pretty(day)))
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
  out.replaceChildren(list)
  paintResults()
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
   data=fresh;guide=result.guide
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
 function update(){
  if(document.hidden)return
  if(guide)render()
  if(Date.now()-last>300000)refresh()
 }
 for(const event of ['cc-day','cc-live-tick','cc-fixtures67'])document.addEventListener(event,paintResults)
 addEventListener('storage',e=>{if(!e.key||e.key.startsWith('cc.favorite'))render()})
 addEventListener('online',refresh)
 addEventListener('popstate',restore)
 addEventListener('pageshow',e=>{if(e.persisted)update()})
 document.addEventListener('visibilitychange',update)
 setInterval(()=>{if(!root.contains(document.activeElement)||Date.now()-last>300000)update()},60000)
 restore();refresh()
})()
