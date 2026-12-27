// The match ID, kickoff and team pair are shared across all three phases.
;(()=>{
 'use strict'
 const root=document.querySelector('#detail33'),day=window.ccDay
 if(!root||!day)return
 const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  return n
 }
 const link=(title,url)=>{
  const a=el('a',title)
  a.href=url
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 const portals={
  'ger.1':['분데스리가','https://www.bundesliga.com/en/bundesliga/videos'],
  'eng.1':['프리미어리그','https://www.premierleague.com/en/video/highlights'],
  '42':['챔피언스리그','https://www.uefa.com/uefachampionsleague/video/highlights/'],
  '73':['유로파리그','https://www.uefa.com/uefaeuropaleague/video/highlights/'],
  'x10216':['콘퍼런스리그','https://www.uefa.com/uefaconferenceleague/video/highlights/']
 }
 function media(r,phase){
  const box=el('div',null,'media97')
  if(phase==='post'){
   const portal=portals[r.c]||(/콘퍼런스리그|Conference League/.test(r.league)?portals.x10216:null)
   if(/^[\w-]{11}$/.test(r.highlight97||''))box.append(link('공식 하이라이트 보기 ↗','https://www.youtube.com/watch?v='+r.highlight97))
   else if(portal)box.append(link(portal[0]+' 공식 영상 모음 ↗',portal[1]))
  }
  return box
 }
 function flow(r){
  const shots=(r.shots||[]).filter(s=>[0,1].includes(s[0])&&Number.isFinite(s[3])&&s[3]>=0&&s[3]<=120)
  const goals=r.complete?(r.events||[]).filter(e=>['득점','PK 득점','자책골'].includes(e[3])):[]
  if(!shots.length&&!goals.length)return
  const extra=r.decision?.extra||shots.some(s=>s[3]>90)||goals.some(e=>e[0]>90)||parseInt(r.clock)>90
  const rows=Array.from({length:extra?8:6},()=>[0,0])
  const index=m=>Math.max(0,Math.ceil(m/15)-1)
  if(shots.length)for(const s of shots)rows[index(s[3])][s[0]]++
  else for(const e of goals)if(rows[index(e[0])])rows[index(e[0])][e[2]]++
  const max=Math.max(1,...rows.flat()),field=shots.length?'슈팅':'득점'
  const box=el('section',null,'flow97'),heading=el('div',null,'legend97')
  heading.append(el('b',r.names[0]),el('span','15분별 '+field),el('b',r.names[1]))
  const chart=el('div',null,'chart97')
  const minute=r.clock==='HT'?45:parseInt(r.clock)
  rows.forEach(([a,b],i)=>{
   const future=r.state==='in'&&Number.isFinite(minute)&&i*15>=minute&&!a&&!b
   const slot=el('div')
   const caption=(i*15+1)+'~'+(i*15+15)+'분'
   slot.setAttribute('role','img')
   slot.setAttribute('aria-label',caption+' '+(future?'경기 전':field+' '+r.names[0]+' '+a+'회, '+r.names[1]+' '+b+'회'))
   if(future)slot.className='future97'
   for(const n of [a,b]){
    const bar=el('span',future?'–':n)
    bar.style.setProperty('--n97',(n/max*100)+'%')
    slot.append(bar)
   }
   slot.append(el('small',(i*15+15)+'′'))
   chart.append(slot)
  })
  box.append(heading,chart)
  return box
 }
 function ranks(key,r,records){
  const data=window.ccSeason34?.[r.c],calc=window.ccProjectTable97
  if(!data?.table||!calc||!day.live(r))return
  const base=Object.entries(data.table).sort((a,b)=>a[1][0]-b[1][0]).map(([id,v])=>[id,...v.slice(1,4)])
  const fixtures={}
  for(const [k,[t,a,b,y,,round]] of Object.entries(data.games))fixtures[k]=[t,a,b,y,round]
  const {rows,included}=calc(base,fixtures,[...records].filter(([,g])=>g.c===r.c&&(day.live(g)||g.state==='post')))
  if(!included.some(([k])=>k===key)||![r.a,r.b].every(id=>data.table[id]))return
  const panel=el('section',null,'rank97')
  panel.append(el('b','이대로 끝난다면'))
  ;[r.a,r.b].forEach((id,i)=>{
   const at=rows.findIndex(p=>p.id===id),info=rows[at]
   const line=el('div')
   line.append(el('span',r.names[i]),el('strong',info.rank+'위 → '+(at+1)+'위'),el('span','승점 '+info.pts))
   panel.append(line)
  })
  panel.append(el('small','진행 중인 경기 반영 · 승점, 득실차, 기존 순위순으로 계산한 예상 순위예요.'))
  return panel
 }
 function selection(r,key){
  const lines=el('div',null,'players97')
  for(const p of r.kr||[]){
   const row=r.stats?.find(s=>s[0]===p[0]&&s[1]===p[1])
   const info=[day.role97(r,p)]
   if(row?.[4]!=null)info.push(row[4]+'분')
   if(row?.[8]!=null&&row?.[9]!=null)info.push(row[8]+'골 '+row[9]+'도움')
   if(row?.[3])info.push('평점 '+row[3].toFixed(1))
   const line=el('div')
   const name=el('b',p[2])
   if(/^(atlas\/)?[a-z0-9-]+$/.test(p[4]))name.replaceChildren(link(p[2],'/players/'+p[4]+'/'))
   line.append(name,el('span',info.join(' · ')))
   const proof=r.krEvidence?.[p[1]]
   if(proof?.role===p[5]&&proof.date===r.t.slice(0,10)&&
      /^https:\/\/www\.tff\.org\/Default\.aspx\?macId=[1-9]\d*&pageI[dD]=528$/.test(proof.url)){
    line.append(link(r.goalSource===proof.url?'협회 기록 ↗':'협회 명단 ↗',proof.url))
   }
   lines.append(line)
   const slug=String(p[4]).replace(/^atlas\//,'')
   if(r.state==='post'&&r.complete&&p[3]!=='대한민국'&&/^(?:[a-z-]+|\d+)$/.test(slug)&&day.hasReport?.(slug,key)){
    lines.append(link(p[2]+' 경기 분석 →','/players/analysis/?player='+slug+'&game='+key))
   }
  }
  return lines
 }
 const panel=el('section',null,'box stage97')
 panel.id='stage97'
 let prior='',pending=false,storyKey='',archive,duelKey='',duelCard
 function draw(){
  const hero=root.querySelector('.hero33'),key=hero?.dataset.matchId
  if(!hero||!/^\d+$/.test(key)){panel.remove();return}
  if(hero.dataset.held165){panel.remove();return}
  const records=day.snapshot(),match=records.get(key)||day.calendar97(key),g=window.ccPulse?.games?.[key]
  const t=hero.dataset.kick
  if(match&&match.t!==t){panel.remove();return}
  const r=match||{c:g?.[4],t,state:hero.dataset.phase,names:hero.dataset.pair.split(' vs ')}
  const phase=r.state,live=phase==='in'&&day.live(r),waiting=day.waiting(r)
  const mediaLinks=media(r,phase)
  if(phase==='post'){
   if(!archive){
    archive={}
    fetch('/records/archive.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)}).then(x=>x.ok?x.json():{}).then(data=>{archive=data;queue()}).catch(()=>{})
   }
   if(archive[key]?.[0]===t)mediaLinks.append(link('이 경기 기록실 ›','/records/matches/'+key+'/'))
  }
  const edition=window.ccEdition98
  const scene=edition?.scene(r,s=>window.ccPlayerName?.(s)||window.ccKo44?.(s)||s)
  if(phase==='post'&&r.score?.length===2&&!r.fastSource&&storyKey!==key+'-'+r.score.join('-')){
   storyKey=key+'-'+r.score.join('-')
   window.ccStories?.matchStory(root,{matchId:key,t,home:r.names[0],away:r.names[1],score:r.score.join(' – ')})?.catch(()=>{})
  }
  if(phase==='pre'&&!waiting){
   const expected=root.querySelector('#expected34:not([hidden])')
   if(expected&&!r.l){
    const a=link('예상 선발 11명 보기 ↓','#expected34')
    a.onclick=()=>{expected.open=true}
    mediaLinks.append(a)
   }
   if(root.querySelector('#broadcast-panel:not([hidden])'))mediaLinks.append(link('중계 안내 ↓','#broadcast-panel'))
   const out=root.querySelector('[data-slot=out]')
   if(out){
    out.id=out.id||'jump44-out'
    const a=link('결장 정보 ↓','#'+out.id)
    a.onclick=()=>{out.open=true}
    mediaLinks.append(a)
   }
  }
  const table=live?ranks(key,r,records):null
  const graph=(phase==='post'||live)?flow(r):null
  const duel=window.ccDuel164?.plan(key,r,day)
  const people=duel||phase==='in'&&root.querySelector('#report38 .person38')?el('div'):selection(r,key)
  const title=phase==='pre'?'경기 전':phase==='in'?'경기 중':'경기 종료'
  const headline=waiting?day.status(r):phase==='pre'?(r.l?'선발 명단 발표':r.partialXI?'한 팀 선발 발표':'선발 발표 전'):
    live?day.status(r):'최종 기록'
  const sig=JSON.stringify([key,t,title,headline,scene,mediaLinks.textContent,duel,people.textContent,table?.textContent,graph?.textContent,r.events,r.shots,r.l,r.stats,r.complete,r.form,r.h2h,live,waiting])
  const anchor=root.querySelector('.jump44')||hero
  if(panel.isConnected&&anchor.nextElementSibling!==panel)anchor.after(panel)
  if(panel.isConnected&&prior===sig)return
  prior=sig
  const analyse=!waiting&&(phase==='pre'||phase==='post'||live)
  if(!duel&&!analyse&&!scene&&!mediaLinks.childElementCount&&!table&&!graph&&!people.childElementCount){panel.remove();return}
  const focused=duel&&panel.contains(document.activeElement)&&document.activeElement.dataset.duelFocus
  const head=el('div',null,'phase97')
  head.append(el('h2',duel?'한국 선수 맞대결':title),el('span',headline))
  panel.dataset.phase=phase
  panel.replaceChildren(head)
  if(duel){
   const identity=JSON.stringify(duel)
   if(identity!==duelKey){duelKey=identity;duelCard=window.ccDuel164.mount(duel)}
   panel.append(duelCard)
  }else{duelKey='';duelCard=null}
  if(scene){
   const note=el('div',null,'turn98')
   note.append(el('strong','승부처'),el('div',scene))
   panel.append(note)
  }
  for(const part of [people,graph,table])if(part?.childElementCount)panel.append(part)
  if(analyse){
   const host=el('div')
   panel.append(host)
   import('/insights/analysis102.js?v=102').then(()=>window.ccAnalysis102.match(host,r,key,g)).catch(()=>host.remove())
  }
  if(mediaLinks.childElementCount)panel.append(mediaLinks)
  if(!panel.isConnected)anchor.after(panel)
  if(focused)panel.querySelector('[data-duel-focus="'+focused+'"]')?.focus({preventScroll:true})
 }
 function queue(){
  if(pending)return
  pending=true
  requestAnimationFrame(()=>{pending=false;draw()})
 }
 for(const type of ['cc-match-hero','cc-match-picks','cc-report-links','cc-day','cc-live-tick','cc-live-final','cc-spoiler'])document.addEventListener(type,queue)
 addEventListener('storage',e=>{if(!e.key||e.key.startsWith('cc.spoiler.'))queue()})
 new MutationObserver(queue).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']})
 queue()
})()
