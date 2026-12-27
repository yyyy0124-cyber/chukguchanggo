// Public view. Only this entry's two clubs and venue filter belong in a shared URL.
;(()=>{
 'use strict'
 const api=window.ccClub139,root=document.getElementById('compare139')
 const get=id=>document.getElementById(id)
 const selectors=[get('left'),get('right')],buttons=[...root.querySelectorAll('button[data-mode]')]
 const results=get('results139'),info=get('state139'),warning=get('warning139'),save=root.querySelector('.save139')
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const name=v=>esc(window.ccKo44?.(v)||v)
 const koSeason=v=>v.replace(/\/20/,'/')
 const cache=new Map()
 let data,teams,current,mode='all',version=0,show=false
 function read(path){
  if(!cache.has(path)){
   cache.set(path,fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(8000)}).then(async r=>{
    if(!r.ok)throw Error()
    const json=await r.json()
    return {json,saved:r.headers.get('X-CC-Saved')==='1'}
   }).catch(()=>{cache.delete(path);return null}))
  }
  return cache.get(path)
 }
 function warn(text){
  warning.hidden=!text
  warning.firstElementChild.textContent=text
 }
 function privacy(){
  try{return JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on===true}catch{return false}
 }
 const hidden=()=>privacy()&&!show
 function url(){
  const u=new URL('/teams/compare/',location.origin)
  u.searchParams.set('left',selectors[0].value)
  u.searchParams.set('right',selectors[1].value)
  if(mode!=='all')u.searchParams.set('mode',mode)
  return u
 }
 function pick(team){
  const opt=document.createDocumentFragment()
  const groups=new Map()
  for(const c of [...teams.values()].sort((a,b)=>a.name.localeCompare(b.name,'ko'))){
   if(!groups.has(c.league)){
    const group=document.createElement('optgroup')
    group.label=c.league
    opt.append(group)
    groups.set(c.league,group)
   }
   groups.get(c.league).append(new Option(c.name,c.id))
  }
  team.replaceChildren(opt)
 }
 async function start(){
  const run=++version
  info.textContent='경기 기록을 불러오고 있어요.'
  warn('')
  data=current=null
  get('report139').textContent=''
  results.hidden=save.hidden=get('blind139').hidden=true
  get('swap').disabled=true
  for(const s of selectors)s.disabled=true
  const [meta,calendar,history,duels,pulse]=await Promise.all([
   '/records/links103.json','/teams/data41/season47/calendar.json','/records/history139.json',
   '/records/duels104.json','/pulse/lineups.json'].map(read))
  if(run!==version)return
  try{
   if(!api||!Array.isArray(calendar?.json?.['47']?.games))throw Error()
   teams=api.teams(window.ccClubs30,meta.json)
   if(teams.size<2)throw Error()
   const saved=[meta,calendar,history,duels].some(v=>v?.saved)
   data={meta:meta.json,calendar:calendar.json,history:history?.json,duels:duels?.json,
    pulse:pulse?.saved?null:pulse?.json,saved}
   const q=new URLSearchParams(location.search)
   const first=teams.has(q.get('left'))?q.get('left'):teams.has('arsenal')?'arsenal':teams.keys().next().value
   const second=[q.get('right'),'liverpool','arsenal',...teams.keys()].find(k=>k!==first&&teams.has(k))
   const pair=[first,second]
   mode=Object.hasOwn(api.modes,q.get('mode'))?q.get('mode'):'all'
   selectors.forEach((s,i)=>{pick(s);s.value=pair[i];s.disabled=false})
   get('swap').disabled=false
   await draw(false)
   if(selectors.some((s,i)=>q.has(s.id)&&q.get(s.id)!==pair[i])){
    info.textContent='두 구단을 확인할 수 없어 다른 구단을 표시했어요.'
    historyReplace()
   }
  }catch{
   info.textContent=''
   warn('경기 기록을 불러오지 못했어요.')
  }
 }
 function historyReplace(){
  try{history.replaceState(history.state,'',url())}catch{}
 }
 async function draw(update=true){
  if(!data)return
  const run=++version
  current=null;info.textContent='';warn('')
  get('url139').hidden=true
  const pair=selectors.map(s=>teams.get(s.value))
  for(const [i,s] of selectors.entries()){
   for(const o of s.options)o.disabled=o.value===pair[1-i].id
   get('league-'+s.id).textContent=pair[i].league
   get('badge-'+s.id).innerHTML=window.ccMark?.match(pair[i].name)||''
  }
  for(const b of buttons)b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
  if(update)historyReplace()
  results.hidden=save.hidden=true;results.replaceChildren();get('report139').textContent=''
  get('blind139').hidden=!hidden()
  if(hidden())return
  const extras={}
  let overseas,cached=data.saved
  const failed=new Set()
  const missing=new Set(pair.filter(c=>!c.code).map(c=>c.id))
  if(missing.size){
   info.textContent='경기 기록을 불러오고 있어요.'
   const people=Object.entries(data.meta.squads||{}).filter(([,club])=>missing.has(club))
   const league=pair.some(c=>c.extended)?read('/teams/data41/overseas166.json'):null
   const records=people.map(async([player,club])=>{
    const id=api.recordKey(player)
    if(!id)return
    const file=await read('/records/players/'+id+'/games135.json')
    if(file?.json?.id!==id||!Array.isArray(file.json.games)){failed.add(club);return}
    if(file.saved)cached=true
    ;(extras[club]??=[]).push(...file.json.games)
   })
   const [file]=await Promise.all([league,...records])
   if(file?.saved)cached=true
   overseas=file?.json
  }
  if(run!==version||hidden())return
  const model=api.compare(api.matches({...data,extras,overseas},pair),mode)
  current=model
  info.textContent=''
  if(cached)warn('저장된 기록을 표시하고 있어요.')
  else if(model.rows.some(c=>c.code?!data.calendar[c.code]:c.partial&&(failed.has(c.id)||c.extended&&!overseas?.[c.id])))warn('일부 구단의 기록을 불러오지 못했어요.')
  else if(!data.history||!data.duels)warn('과거 맞대결 일부를 불러오지 못했어요.')
  results.innerHTML=season(model)+'<div class="side139">'+duels(model)+recent(model)+'</div>'
  get('report139').textContent=model.rows.map(r=>r.name+' '+r.venue+' '+(r.stats.n?r.stats.w+'승 '+r.stats.d+'무 '+r.stats.l+'패':'기록 없음')).join(', ')
  const more=results.querySelector('.more139')
  if(!update&&more&&window.ccReturn66?.list?.club139?.expanded)more.open=true
  results.hidden=save.hidden=false
  save.querySelector('#share').hidden=typeof navigator.share!=='function'
  get('png').disabled=!model.rows.some(r=>r.stats.n)&&!model.meetings.length
  window.ccReturn66?.ready()
 }
 function form(team,index){
  const s=team.stats
  const record=s.n?`${s.w}승 ${s.d}무 ${s.l}패`:'기록 없음'
  const latest=team.games.slice(0,5).map(g=>g.gf>g.ga?'<i class="win">승</i>':g.gf===g.ga?'<i>무</i>':'<i class="loss">패</i>').join('')
  return `<a class="team139 ${index?'right':'left'}" href="/teams/${team.id}/"><strong>${name(team.name)} ›</strong>
  <small>${esc(koSeason(team.season))} ${team.venue}${s.n?' · '+s.n+'경기':''}</small><b>${record}</b>
  <span class="form139" role="group" aria-label="최근 경기부터">${latest}</span></a>`
 }
 function metric(rows,key,label,fmt=v=>String(v)){
  const values=rows.map(r=>r.stats.n?r.stats[key]:null)
  const max=Math.max(...values,0)
  const chart=max>0&&key!=='gd'&&values.every(v=>v!=null)
  const scale=key==='rate'?100:max
  const [a,b]=values.map(v=>'<b>'+(v==null?'–':fmt(v))+'</b>')
  const bar=chart?'<div class="bar139" aria-hidden="true">'+values.map(v=>`<i><em style="width:${(100*v/scale).toFixed(3)}%"></em></i>`).join('')+'</div>':''
  return `<div class="compare-row139">${a}<span>${label}</span>${b}</div>${bar}`
 }
 function season(model){
  const {rows}=model
  const teams=rows.map(form).join('')
  const note=rows.filter(t=>t.partial&&t.stats.n).map(t=>name(t.short)).join(' · ')
  const empty=rows.filter(t=>!t.stats.n).map(t=>name(t.short)).join(' · ')
  const asAvg=v=>v.toFixed(2)
  const dates=rows.map(t=>t.updated).filter(Boolean).sort()
  const day=dates.length?(dates[0]===dates.at(-1)?dates[0]:dates[0]+' ~ '+dates.at(-1)):''
  return `<section class="paper139" aria-labelledby="seasonTitle">
   <div class="caption139"><h2 id="seasonTitle">리그 성적</h2><small>${day?esc(day)+' 기준':''}</small></div>
   <div class="twins139">${teams}</div>
   ${note?'<p class="note139">'+note+' · 해외파 기록에 남은 리그 경기만 집계했어요.</p>':''}
   ${empty?'<p class="note139">'+empty+' · 선택한 조건의 경기 기록이 없어요.</p>':''}
   ${rows.some(t=>t.stats.n)?metric(rows,'rate','승률',v=>v.toFixed(1)+'%')+
   metric(rows,'forAvg','경기당 득점',asAvg)+metric(rows,'againstAvg','경기당 실점',asAvg)+
   metric(rows,'gf','득점')+metric(rows,'ga','실점')+metric(rows,'gd','득실차',v=>v>0?'+'+v:v)+
   metric(rows,'clean','무실점 경기')+'<p class="note139">최근 5경기는 왼쪽부터 최신순이에요.</p>':''}
  </section>`
 }
 function duels(model){
  const {clubs,duel:s,meetings,next}=model
  const link=next?`<a class="next139" href="${next.href}"><div><small>다음 맞대결 · ${esc(next.league)}</small>
   <b>${name(clubs[next.home].short)} vs ${name(clubs[1-next.home].short)}</b><br>${next.t.replace('T',' ')} 한국시간</div>›</a>`:''
  const game=({date,home,goals:[a,b],href})=>`<a class="fixture139" href="${esc(href)}"${href.startsWith('https:')?' rel="noopener noreferrer" target="_blank"':''}>
   <span><small>${date}</small><strong class="${a>b?'won139':''}">${name(clubs[home].short)}</strong></span>
   <b>${a} – ${b}</b><span><strong class="${b>a?'won139':''}">${name(clubs[1-home].short)} ${href.startsWith('https:')?'↗':'›'}</strong></span></a>`
  return `<section class="paper139" aria-labelledby="duelTitle">
   <div class="caption139"><h2 id="duelTitle">맞대결</h2><small>${s.n?'확인된 '+s.n+'경기 · 홈팀 먼저':''}</small></div>${link}
   ${s.n?`<div class="score139"><span>${name(clubs[0].short)}<b>${s.w}승</b></span><span>무승부<b>${s.d}무</b></span>
   <span>${name(clubs[1].short)}<b>${s.l}승</b></span></div>${meetings.slice(0,5).map(game).join('')}
   ${s.n>5?'<details class="more139"><summary>이전 맞대결 '+(s.n-5)+'경기</summary>'+meetings.slice(5).map(game).join('')+'</details>':''}`:
   '<p class="note139">확인된 맞대결 기록이 없어요.</p>'}
  </section>`
 }
 function recent(model){
  return '<section class="paper139"><h2>최근 리그 경기</h2>'+model.rows.map(c=>`<div class="recent139">
   <div class="caption139"><h3>${name(c.name)} · ${c.venue}</h3><a href="/records/schedule/${c.id}/">일정 ›</a></div>
   ${c.games.slice(0,5).map(g=>`<a class="fixture139" href="${esc(g.href)}"${g.href.startsWith('https:')?' rel="noopener noreferrer" target="_blank"':''}>
    <small>${g.t.slice(0,10)}</small><span>${g.home?'홈':'원정'}</span><strong>${name(g.opponent)}</strong><b>${g.gf}–${g.ga} ${g.gf>g.ga?'승':g.gf===g.ga?'무':'패'}</b></a>`).join('')||'<p class="note139">경기 기록이 없어요.</p>'}
  </div>`).join('')+'<p class="note139">선택한 구단의 점수를 먼저 표시해요.</p></section>'
 }
 for(const s of selectors)s.onchange=()=>draw()
 get('swap').onclick=()=>{
  const [a,b]=selectors
  ;[a.value,b.value]=[b.value,a.value]
  draw()
 }
 for(const b of buttons)b.onclick=()=>{mode=b.dataset.mode;draw()}
 get('retry').onclick=()=>{cache.clear();start()}
 get('reveal').onclick=()=>{show=true;draw(false)}
 function conceal(){show=false;draw(false)}
 document.addEventListener('cc-spoiler',conceal)
 addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')conceal()})
 addEventListener('pageshow',e=>{if(e.persisted)conceal()})
 get('copy').onclick=async()=>{
  const path=url().href
  try{
   await navigator.clipboard.writeText(path)
   info.textContent='비교 링크를 복사했어요.'
  }catch{
   const input=get('url139')
   input.value=path;input.hidden=false;input.focus();input.select()
   info.textContent='아래 링크를 복사해 주세요.'
  }
 }
 get('share').onclick=async()=>{
  if(!current||hidden())return
  const model=current
  const title=model.rows.map(r=>r.name).join(' vs ')+' · '+api.modes[model.mode]+' 성적'
  const share={title,text:title,url:url().href}
  if(navigator.canShare&&!get('png').disabled)try{
   const image=new File([await window.ccClubImage139(model)],filename(model),{type:'image/png'})
   if(navigator.canShare({files:[image]}))share.files=[image]
  }catch{}
  if(current!==model||hidden())return
  try{await navigator.share(share)}
  catch(e){if(e.name!=='AbortError')get('copy').click()}
 }
 const filename=model=>['축구창고',...model.rows.map(r=>r.short),api.modes[model.mode],model.day].join('_')+'.png'
 get('png').onclick=async()=>{
  if(!current||hidden())return
  const model=current
  info.textContent=''
  get('png').disabled=true
  try{
   const blob=await window.ccClubImage139(model)
   if(current!==model||hidden())return
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob)
   a.download=filename(model)
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }catch{info.textContent='이미지를 저장하지 못했어요. 다시 시도해 주세요.'}
  finally{if(model===current)get('png').disabled=false}
 }
 window.ccReturn66?.bind(()=>({club139:{expanded:!!results.querySelector('.more139[open]')}}))
 start()
})()
