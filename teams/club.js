(()=>{
'use strict'
function clubView(){
 const h=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const safe=s=>typeof s==='string'&&/^https:\/\/[\w.-]+\/[^\s"<>]*$/i.test(s)
 const external=(url,label)=>safe(url)?`<a rel="noopener noreferrer" target="_blank" href="${h(url)}">${h(label)} ↗</a>`:''
 const date=s=>s.slice(5,10).replace('-','.')
 const show=(p,g)=>`<a class="member" href="/players/${p.id}/"><strong>${h(p.name)} ↗</strong><span>${g?h(g.status)+(['선발','교체','출전'].includes(g.status)&&Number.isInteger(g.minutes)?' '+g.minutes+'분':''):'기록 확인 중'}</span>${g&&['선발','교체','출전'].includes(g.status)?`<small>${g.goals>0?g.goals+'골 ':''}${g.assists>0?g.assists+'도움 ':''}${Number.isFinite(g.rating)&&g.rating>0&&g.rating<=10?'평점 '+g.rating.toFixed(1):''}</small>`:''}</a>`
 function render(ps,name,now){
  const team=ps.filter(p=>p.club===name&&/^[a-z-]+$/.test(p.id)&&Array.isArray(p.fixtures))
  if(!team.length)return '<p>등록된 한국 선수의 소속팀이 변경됐거나 기록을 확인 중입니다. <a href="/teams/">구단 목록으로 →</a></p>'
  const matches=new Map(),recent=new Map()
  for(const p of team){
   for(const g of p.fixtures){
    if(!g||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:00\+09:00$/.test(g.kickoff)||!(Date.parse(g.kickoff)>now)||!safe(g.source)||!g.opponent||p.latest?.date===g.kickoff.slice(0,10)&&p.latest.opponent===g.opponent)continue
    const key=g.kickoff+'|'+g.opponent
    if(!matches.has(key)||g.broadcast&&!matches.get(key).broadcast)matches.set(key,g)
   }
   if(!Array.isArray(p.form?.games)||!safe(p.form.source))continue
   for(const g of p.form.games.slice(0,5)){
    if(!g||!/^\d{4}-\d\d-\d\d$/.test(g.date)||!/^\d{1,2}\s*[–:-]\s*\d{1,2}$/.test(g.score)||!g.opponent)continue
    const key=g.date+'|'+g.opponent
    if(!recent.has(key))recent.set(key,{g,rows:[]})
    const entry=recent.get(key)
    if(entry.g.score===g.score)entry.rows.push({p,g})
   }
  }
  const list=[...matches.values()].sort((a,b)=>a.kickoff.localeCompare(b.kickoff)).slice(0,5)
  const fixtures=list.map(g=>{
   const b=g.broadcast,label={official:'중계',league:'리그 중계사',guide:'예상 중계'}[b?.type]
   const source=label&&safe(b.url)&&b.name?label+' · '+external(b.url,b.name):'국내 중계 미확인'
   const d=new Date(g.kickoff.slice(0,10)),day=`${d.getUTCFullYear()}.`+date(g.kickoff)+` (${'일월화수목금토'[d.getUTCDay()]})`
   return `<div class="fixture"><time datetime="${h(g.kickoff)}">${day}<b>${g.kickoff.slice(11,16)}</b></time><div><strong>${h(name)} <i>vs</i> ${h(g.opponent)}</strong><small>${h(g.competition)} · ${h(g.venue)}</small><small>${source}　${external(g.source,'일정 출처')}</small></div></div>`
  }).join('')
  const results=[...recent.values()].sort((a,b)=>b.g.date.localeCompare(a.g.date)).slice(0,5)
  let w=0,d=0,l=0,f=0,a=0
  const rows=results.map(({g,rows})=>{
   const [x,y]=g.score.split(/[–:-]/).map(Number)
   f+=x;a+=y
   const res=x===y?(d++,'무'):x>y?(w++,'승'):(l++,'패')
   return `<div class="game"><div class="score"><time datetime="${g.date}">${date(g.date)}</time><div>${h(g.opponent)}<small>${h(g.competition)}</small></div><b>${h(g.score)}</b><em class="${res==='승'?'win':res==='패'?'loss':'draw'}">${res}</em></div>${rows.map(({p,g})=>show(p,g)).join('')}</div>`
  }).join('')
  const checked=team.map(p=>p.checked).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).sort()[0]
  const notes=team.map(p=>{
   const g=p.latest,r=g?.review
   if(!r?.summary||!safe(r.source)||r.date!==g.date||r.opponent!==g.opponent||g.date!==results[0]?.g.date||g.score!==results[0]?.g.score||g.opponent!==results[0]?.g.opponent)return ''
   return `<p class="brief"><b>${h(p.name)} · ${h(g.opponent)}전</b> ${h(r.summary)} ${external(r.source,'출처')}</p>`
  }).join('')
  return `<div class="headrow"><h2>다음 경기</h2><small>한국시간${checked?' · '+checked.replaceAll('-','.')+' 확인':''}</small></div>
  ${fixtures||'<p>새 일정을 확인 중입니다.</p>'}
  <div class="links">${team.map(p=>`<a href="/players/schedule/?player=${p.id}">${h(p.name)} 일정·캘린더 →</a>`).join('')}<a href="/mag/watch/">중계 확인 방법 →</a></div>
  <p class="fine">일정과 중계는 변경될 수 있습니다. 선수 출전 여부는 경기 전 명단에서 확인하세요.</p>
  ${results.length?`<h2>최근 ${results.length}경기 결과</h2><div class="record">${w}승 ${d}무 ${l}패 <span>${f}득점 · ${a}실점</span></div>
  <small>소속팀 공식전 · ${h(name)} 점수 먼저 · 표시 스코어 기준</small>${notes}${rows}`:''}
  <div class="links">${team.map(p=>`<a href="/players/${p.id}/">${h(p.name)} 기록·소식 ↗</a>`).join('')}</div>
  <p class="fine">${team.map(p=>external(p.form?.source,p.name+' 경기 기록')).join('　')}</p>`
 }
 return {render,h}
}
function startClubs(){
 if(document.querySelector('main[data-team]')){
  const css=document.createElement('link'),script=document.createElement('script')
  css.rel='stylesheet';css.href='/teams/hub71.css?v=1'
  script.src='/teams/hub71.js?v=167'
  document.head.append(css,script)
 }
 const root=document.querySelector('[data-club-board]')
 const team=document.querySelector('main[data-team]')?.dataset.team||'directory'
 document.addEventListener('click',e=>{
  const a=e.target.closest('main a[href]')
  if(a&&typeof window.gtag==='function')window.gtag('event','club_link_click',{club_id:team,link_url:a.origin===location.origin?a.pathname:a.hostname})
 })
 const search=document.querySelector('#club-search')
 if(search){
  const cards=Array.from(document.querySelectorAll('a[data-terms]'))
  const normal=s=>s.toLowerCase().replace(/[\s.-]/g,'')
  const initials=s=>s.replace(/[가-힣]/g,c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)])
  const menu=document.getElementById('league33')
  const resume=window.ccReturn66?.list
  if(typeof resume?.term==='string')search.value=resume.term
  window.ccReturn66?.bind(()=>({term:search.value.slice(0,120),league:menu?.value}))
  if(menu){
   menu.value=resume?.league??new URLSearchParams(location.search).get('league')??''
   if(!menu.value)menu.value=''
   menu.addEventListener('change',filter)
  }
  function filter(){
   const term=normal(search.value)
   let count=0
   const saved=menu?.value==='saved'?window.ccFollowing?.chosen()||[]:null
   for(const a of cards){
    const slug=a.pathname.split('/')[2],team=window.ccClubs30?.[slug]
    const names=normal([a.querySelector('b')?.textContent||'',a.dataset.terms,team?.short||'',slug].join(' '))
    const wrong=saved?!saved.includes(slug):menu?.value&&(menu.value==="players"?a.dataset.korean!=="1":a.closest("[data-group]").dataset.group!==menu.value)
    const prefix=/^[ㄱ-ㅎ]+$/.test(term)&&[team?.name,team?.short,team?.league,...a.dataset.terms.split(/\s+/)].some(s=>s&&initials(normal(s)).startsWith(term))
    a.hidden=!!wrong||!(names.includes(term)||prefix)
    if(!a.hidden)count++
   }
   for(const section of document.querySelectorAll('[data-group]'))section.hidden=!section.querySelector('a[data-terms]:not([hidden])')
   document.querySelector('#matches').textContent=count?`${count}개 구단`:'일치하는 구단이 없어요. 다른 이름으로 검색해 보세요.'
   document.dispatchEvent(new CustomEvent('cc-team-filter',{detail:{term,count,league:menu?.value,initials}}))
  }
  search.addEventListener('input',filter)
  document.addEventListener('cc-clubs',filter)
  window.addEventListener('pageshow',filter)
  filter()
  window.ccReturn66?.ready()
 }
 const form=document.querySelector('.convert')
 if(form){
  const answer=form.querySelector('output')
  form.addEventListener('input',()=>answer.hidden=true)
  form.addEventListener('submit',e=>{
   e.preventDefault()
   const values=new FormData(form)
   try{
    answer.textContent=window.ReaderTools.kickoff(values.get('date'),values.get('time'),form.dataset.zone)
    if(typeof window.gtag==='function')window.gtag('event','club_time_convert',{club_id:team})
   }catch(err){answer.textContent=window.ReaderTools?err.message:'시간 변환기를 불러오지 못했습니다. 한국시간 변환 도구를 이용해 주세요.'}
   answer.hidden=false
  })
 }
 if(!root)return
 const ui=clubView()
 let last=0,ps,pending=false,previous
 const paint=()=>{
  if(!ps)return
  const html=ui.render(ps,root.dataset.clubBoard,Date.now())
  if(html!==previous){root.innerHTML=html;previous=html}
 }
 async function update(){
  if(pending||document.hidden&&ps)return
  paint()
  if(Date.now()-last<900000)return
  pending=true
  try{
   const r=await fetch('/players/overseas.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(!Array.isArray(data.players)||!data.players.length)throw Error()
   ps=data.players;window.ccTeamPlayers=ps;paint();last=Date.now();document.dispatchEvent(new CustomEvent("cc-club-players",{detail:ps}))
   document.querySelector('#refresh-error').hidden=true
  }catch{document.querySelector('#refresh-error').hidden=false}
  finally{pending=false}
 }
 update();setInterval(update,60000)
 document.addEventListener('visibilitychange',update)
 window.addEventListener('pageshow',update)
}
startClubs()
})()
