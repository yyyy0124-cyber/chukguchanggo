(()=>{
 'use strict'
 const api=window.ccLineups
 if(!api)return
 const $=s=>document.querySelector(s)
 const node=(tag,cls,value)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(value!=null)n.textContent=value
  return n
 }
 const time=t=>Date.parse(t+':00+09:00')
 const mins=r=>(Date.now()-time(r.t))/60000
 const fresh=r=>Date.parse(r.checked)<=Date.now()+60000&&Date.now()-Date.parse(r.checked)<15*60000
 const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
 const translations=new Map(Object.entries({
  'Gaziantep FK':'가지안테프','Süper Lig':'튀르키예 쉬페르리그','Liga Portugal':'포르투갈 프리메이라리가','Estrela da Amadora':'에스트렐라 아마도라','Championship':'EFL 챔피언십','West Bromwich Albion':'웨스트브로미치','First Division A':'벨기에 프로리그','Charlton Athletic':'찰턴 애슬레틱','League Cup':'리그컵','Hibernian':'히버니언','Portsmouth':'포츠머스','DBU Pokalen':'덴마크컵','FC København':'FC 코펜하겐','FC Zürich':'FC 취리히','Super League':'슈퍼리그','Casa Pia AC':'카사 피아','2. Bundesliga':'독일 2부','3. Liga':'독일 3부','Hertha BSC':'헤르타 베를린','Samsunspor':'삼순스포르','Würzburger Kickers':'뷔르츠부르크','Bangkapi FC':'방카피 FC','Thai League':'태국 리그','Buriram United':'부리람 유나이티드','Chonburi FC':'촌부리 FC','Sisaket United':'시사껫 유나이티드','Nakhon Phanom United':'나콘파놈 유나이티드','Lamphun Warrior':'람푼 워리어','J. League 3':'J3리그','FC Osaka':'FC 오사카','Zweigen Kanazawa':'츠에겐 가나자와','Ehime FC':'에히메 FC','Thespa Gunma':'더스파 군마','Eintracht Braunschweig':'브라운슈바이크'
 }))
 const ko=v=>translations.get(v)||window.ccKo44?.(v)||v
 const person=v=>window.ccPlayerName?.(v)||v
 const translate=r=>{
  const kr=r.kr.map(p=>p[5]==='교체 미출전'?[...p.slice(0,5),'벤치 미출전']:p)
  const players=new Map(r.stats.map(p=>[p[2],r.kr.find(x=>x[1]===p[1])?.[2]||person(p[2])]))
  const league=window.ccCupBook?.titles?.[String(r.c).replace(/^x/,'')]||(r.c==='x11023'?'태국 FA컵':ko(r.league))
  return {...r,kr,names:r.names.map(ko),league,events:r.events.map(e=>[...e.slice(0,4),players.get(e[4])||person(e[4]),players.get(e[5])||person(e[5])])}
 }
 const cupGames=new Map()
 const same=(r,g)=>r.t===g[0]&&r.a===g[1]&&r.b===g[2]&&r.c===g[4]
 const record=(k,r=api.records()[k])=>{
  if(!/^\d+$/.test(k)||!r||!['in','pre','post'].includes(r.state)||!Number.isFinite(time(r.t))||r.names?.length!==2||r.source!=='FotMob'||typeof r.u!=='string'||!r.u.endsWith('#'+k)||!r.u.startsWith('/matches/'))return
  if(![r.events,r.out,r.kr,r.stats,r.score].every(Array.isArray)||r.score.length!==(r.state==='pre'?0:2)||!r.score.every(x=>Number.isInteger(x)&&x>=0&&x<100))return
  const g=window.ccPulse?.games[k]
  if(g&&(r.t!==g[0]||r.a!==g[1]||r.b!==g[2]||r.c!==g[4]||g[3].length&&g[3].join()!=r.score.join()))return
  const final=cupGames.get(k)
  if(final?.state==='post'&&same(r,final.fixture)&&r.state!=='post'){
   const changed=r.score.join()!==final.score.join()
   r={...r,state:'post',score:final.score,scheduled:true,clock:'',clockDelayed:false,
    ...(changed?{stats:[],events:[],complete:false}:{})}
  }
  if(final?.decision&&same(r,final.fixture)&&r.score.join()===final.score.join())r={...r,decision:final.decision}
  return translate(r)
 }
 // A cup result can arrive before the match feed. Match the full fixture, never just a club name.
 function registerResults(data){
  const updated=new Map()
  for(const g of window.ccCupBook.fixtures(data)){
   const {mid,t,score:result,names,league}=g
   if(!/^\d+$/.test(mid)||!Number.isFinite(time(t))||!names.every(Boolean))continue
   if(result&&!/^\d{1,2}-\d{1,2}$/.test(result))continue
   const [,a,b]=g.row,c='x'+g.id,score=result?result.split('-').map(Number):[]
   const old=cupGames.get(mid)
   if(old?.state==='post'&&!result&&same(old,[t,a,b,null,c])){updated.set(mid,old);continue}
   updated.set(mid,{t,a,b,c,score,names,league,fixture:[t,a,b,score,c],cupUrl:g.href,decision:g.decision,
    state:result?'post':'pre',scheduled:true,kr:[],stats:[],events:[]})
  }
  cupGames.clear()
  for(const [key,row] of updated)cupGames.set(key,row)
 }
 function cupRecord(key,g){
  const r=record(key),f=[g.t,g.row[1],g.row[2],null,'x'+g.id]
  if(r&&same(r,f)&&(!g.score||r.state==='post'&&r.score.join('-')===g.score))return r
 }
 const href=(k,r)=>r.cupUrl||'/match/?'+(r.c.startsWith('x')?'day='+k:'game='+k+(/^\d+$/.test(r.c)?'&cup='+r.c:''))
 const all=()=>Object.keys(api.records()).map(k=>[k,record(k)]).filter(([,r])=>r)
 const displayName=(r,p)=>r.kr.find(x=>x[1]===p[1])?.[2]||person(p[2])
 const goal=e=>['득점','자책골','PK 득점'].includes(e[3])
 const minute=e=>e[0]+(e[1]?'+'+e[1]:'')+'′'
 const live=r=>r.state==='in'&&!r.late&&!r.clockDelayed&&fresh(r)&&mins(r)>=0&&mins(r)<300&&Date.parse(r.checked)>=time(r.t)
 const waiting=r=>r.state==='in'?!live(r):r.state==='pre'&&mins(r)>=0
 const pending=t=>Date.now()>=time(t)+120*60000?'결과 확인 중':'시작 확인 중'
 function status(r){
  if(r.state==='post')return r.decision?.shootout?'종료 · 승부차기':r.decision?.extra?'연장 종료':'종료'
  if(r.state==='in')return r.clockDelayed?'경기 시간 재확인 중':live(r)?('LIVE '+(r.clock||'')).trim():'갱신 대기'
  if(waiting(r))return pending(r.t)
  return r.l?'예정 · 선발 확정':r.partialXI?'예정 · 한 팀 선발 확인':'예정'
 }
 const stamp=r=>r.scheduled?(r.state==='post'?'대회 결과 기준':'일정 기준 · 실시간 기록 미확인'):(api.stamp?.(r.checked)||'확인 시각 미상')
 const score=r=>r.score.length?r.score.join(' – '):r.t.slice(11,16)
 const penalties=r=>r.state==='post'&&r.decision?.pens?'승부차기 '+r.decision.pens.join(' – '):''
 const playerText=(r,p)=>{
  const stats=r.stats.find(v=>v[1]===p[1])
  return [p[2],p[5],stats?.[8]?stats[8]+'골':'',stats?.[9]?stats[9]+'도움':''].filter(Boolean).join(' ')
 }
 async function lookup(k,archive=false){
  if(!/^\d+$/.test(k))return
  await api.ready
  const r=record(k)
  if(r||!archive)return r
  try{
   const res=await fetch('https://raw.githubusercontent.com/yyyy0124-cyber/chukguchanggo/main/pulse/history/'+k+'.json',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)})
   const saved=res.ok&&record(k,await res.json())
   if(saved&&saved.state==='post'){api.restore(k,saved);return saved}
  }catch{}
 }
 async function byPlayer(id,day){
  await api.ready
  return all().find(([,r])=>r.t.slice(0,10)===day&&r.kr.some(p=>p[4]===id))
 }
 function cup(row){
  const k=row.dataset.dayCup,r=record(k)
  if(r&&row.href.includes(r.u)){
   row.href=href(k,r);row.removeAttribute('target')
  }
 }
 function tabs(parent,labels,show,initial=0){
  const bar=node('div','bar38')
  bar.setAttribute('role','group')
  // Refreshing a fixture list must not send an outside click to open menus or search.
  function select(i){
   Array.from(bar.children).forEach((item,j)=>item.setAttribute('aria-pressed',i===j))
   show(i)
  }
  labels.forEach((text,i)=>{
   const b=node('button','',text);b.type='button'
   b.onclick=()=>select(i)
   bar.append(b)
  })
  parent.append(bar);select(initial)
 }
 function periods(r,root){
  if(!r.events.length)return
  const box=node('section','periods43')
  const count=r.events.some(e=>e[0]>90)?8:6
  const groups=Array.from({length:count},()=>[])
  for(const e of r.events){
   if(!r.complete&&goal(e))continue
   groups[Math.min(count-1,Math.max(0,Math.ceil(e[0]/15)-1))].push(e)
  }
  if(!groups.some(g=>g.length))return
  const rows=node('div','bands43'),read=node('div','read43')
  read.setAttribute('aria-live','polite')
  const draw=i=>{
   Array.from(rows.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
   read.replaceChildren()
   for(const e of groups[i]){
    const line=node('div'),type=goal(e)?'goal':e[3]==='교체'?'sub':e[3]==='경고'?'yellow':'red'
    line.dataset.event=type
    line.append(node('time','',minute(e)),node('b','',e[3]),node('span','',r.names[e[2]]+' · '+e[4]+(e[5]?(type==='sub'?' 투입 / '+e[5]+' 교체 아웃':' · 도움 '+e[5]):'')))
    read.append(line)
   }
  }
  const head=node('div','head38')
  head.append(node('b','','시간대별 주요 장면'),node('small','muted38','득점 · 교체 · 카드'))
  const scale=Math.max(1,...groups.map(g=>g.length))
  groups.forEach((g,i)=>{
   const b=node('button'),stack=node('span')
   b.type='button';b.disabled=!g.length
   b.setAttribute('aria-label',(15*i+1)+'분부터 '+15*(i+1)+'분까지 '+g.length+'건')
   for(const [type,n] of [['goal',g.filter(goal).length],['sub',g.filter(e=>e[3]==='교체').length],['yellow',g.filter(e=>e[3]==='경고').length],['red',g.filter(e=>e[3].includes('퇴장')).length]]){
    if(n){const bar=node('i');bar.dataset.event=type;bar.style.height=n*100/scale+'%';stack.append(bar)}
   }
   b.append(stack,node('small','',15*(i+1)+'′'));b.onclick=()=>draw(i)
   rows.append(b)
  })
  box.append(head,rows,read);root.append(box)
  const selected=document.querySelector('#report38 .bands43 [aria-pressed=true]')
  const prior=selected&&[...selected.parentNode.children].indexOf(selected)
  draw(groups[prior]?.length?prior:groups.map(g=>!!g.length).lastIndexOf(true))
 }
 function timeline(r,root){
  const d=node('details','fold38')
  d.dataset.slot='events'
  d.append(node('summary','', '경기 타임라인'))
  const list=node('div','log38')
  const draw=i=>{
   const frag=document.createDocumentFragment()
   for(const e of r.events.filter(e=>!i||(i===1?goal(e):i===2?e[3]==='교체':e[3]!=='교체'&&!goal(e)))){
    const [, ,side,label,player,other]=e
    const item=node('div',goal(e)?'goal38':label.includes('퇴장')?'red38':label==='경고'?'yellow38':'sub38')
    const body=node('div')
    body.append(node('small','',r.names[side]+' · '+label),node('b','',player+(label==='교체'?' IN':'')))
    if(other)body.append(node('span','',label==='교체'?other+' OUT':'도움  '+other))
    item.append(node('time','',minute(e)),node('i'),body)
    frag.append(item)
   }
   if(!frag.childNodes.length)frag.append(node('p','muted38','확인된 기록이 없습니다.'))
   list.replaceChildren(frag)
  }
  tabs(d,['전체','득점','교체','카드'],draw)
  if(!r.complete)d.append(node('p','muted38','득점 기록과 스코어를 대조하고 있습니다.'))
  d.append(list);root.append(d)
 }
 function ratings(r,root){
  const d=node('details','fold38')
  d.dataset.slot='ratings'
  d.append(node('summary','','선수 평점과 세부 기록'))
  const box=node('div','sheet38')
  const draw=i=>{
   const rows=r.stats.filter(p=>p[0]===i)
   const table=node('table')
   const head=table.createTHead().insertRow()
   for(const label of ['선수','평점','출전','패스','슈팅','터치'])head.append(node('th','',label))
   const body=table.createTBody()
   for(const p of rows){
    const line=body.insertRow()
    const kor=r.kr.some(v=>v[1]===p[1])
    if(kor)line.className='korea38'
    const who=node('th','',displayName(r,p))
    who.scope='row';line.append(who)
    for(const [j,x] of p.slice(3,8).entries()){
     const cell=line.insertCell()
     cell.textContent=x==null?'–':j===0?x.toFixed(1):x+(['','','%','',''][j])
     if(!j&&x>=7.5)cell.className='good38'
    }
   }
   box.replaceChildren(rows.length?table:node('p','muted38','선수 기록이 제공되지 않았습니다.'))
  }
  tabs(d,r.names,draw,r.kr[0]?.[0]||0)
  d.append(box,node('p','muted38','출전 시간은 분 단위이며 패스는 성공률입니다. 미제공 항목은 –로 표시합니다.'))
  root.append(d)
 }
 function returnDate(v){
  const m=/^(Early|Mid|Late) ([A-Za-z]+) (\d{4})$/.exec(v)
  if(m){
   const n='January February March April May June July August September October November December'.split(' ').indexOf(m[2])+1
   if(n)return m[3]+'년 '+n+'월 '+({Early:'초',Mid:'중순',Late:'말'})[m[1]]+' 예상'
  }
  return ({'Day to day':'경과 관찰 중','A few days':'수일 내 복귀 예상','A few weeks':'수 주 후 복귀 예상','About a week':'약 1주 후 복귀 예상','About 1-2 weeks':'약 1~2주 후 복귀 예상','Out for season':'시즌 아웃 전망','Back in training':'훈련 복귀','Doubtful':'출전 불투명'})[v]||'복귀일 미정'
 }
 function absences(r,root){
  const d=node('details','fold38')
  d.dataset.slot='out'
  d.append(node('summary','','부상·징계와 결장 정보'))
  for(const [i,name] of r.names.entries()){
   const rows=r.out.filter(o=>o[0]===i)
   if(!rows.length)continue
   d.append(node('h4','',name))
   for(const row of rows){
    const line=node('div','out38')
    line.append(node('b','',displayName(r,row)),node('span','',row[3]+' · '+returnDate(row[4])))
    d.append(line)
   }
  }
  d.append(node('p','muted38','경기 당시 제공된 정보로, 복귀 시점은 달라질 수 있습니다.'))
  root.append(d)
 }
 // Find the last goal that broke a tie, or the final equaliser.
 function review(names,score,goals,shots){
  if(score.length!==2||!score.every(n=>Number.isInteger(n)&&n>=0))return
  const counts=[0,0],tie=score[0]===score[1]
  let decisive,behind=false
  const winner=Number(score[1]>score[0])
  for(const [minute,side,who,kind] of goals){
   if(![0,1].includes(side))return
   if(counts[0]===counts[1]||tie)decisive=[minute,side,who,kind]
   counts[side]++
   if(counts[winner]<counts[1-winner])behind=true
  }
  if(counts.join()!==score.join())return
  const p=node('p','auto47')
  p.append(node('b','','자동 리뷰 · '+(tie?score[0]?'무승부':'무득점 무승부':names[winner]+(behind?' 역전승':' 승리'))))
  if(decisive){
   const [at,side,who,kind]=decisive
   const play=kind==='자책골'?'상대 자책골':(who||names[side])+(kind==='PK 득점'?' 페널티킥':'')
   p.append(node('span','',at+' '+play+' · '+(tie?'동점골':'결승골')))
  }
  if(shots?.length===2&&shots.every(n=>Number.isInteger(n)&&n>=0))p.append(node('small','','슈팅  '+names[0]+' '+shots[0]+' – '+shots[1]+' '+names[1]))
  return p
 }
 function summary(r,root){
  const labels=r.kr.map(p=>{
   const stat=r.stats.find(v=>v[1]===p[1])
   const a=node('a','person38')
   if(/^(atlas\/)?[a-z0-9-]+$/.test(p[4]))a.href='/players/'+p[4]+'/'
   a.append(node('b','',playerText(r,p)),node('span','',[stat?.[4]!=null?stat[4]+'분':'',stat?.[3]?'평점 '+stat[3].toFixed(1):''].filter(Boolean).join(' · ')||p[3]))
   return a
  })
  const top=node('div','recap38')
  const head=node('div','head38')
  head.append(node('b',live(r)?'live38':'',r.state==='post'?'경기 요약':status(r)),node('small','', 'FotMob · '+stamp(r)))
  top.append(head)
  if(r.state==='post'&&r.complete){
   const shots=r.shots?.length?[0,1].map(i=>r.shots.filter(s=>s[0]===i).length):null
   const note=review(r.names,r.score,r.events.filter(goal).map(e=>[minute(e),e[2],e[4],e[3]]),shots)
   if(note)top.append(note)
  }
  top.append(...labels)
  if(r.state!=='pre'){
   if(!r.score.some(Boolean)){if(r.state!=='post')top.append(node('p','muted38','아직 득점이 없습니다.'))}
   else if(r.complete){
    const tally=[0,0]
    for(const e of r.events.filter(goal)){
     tally[e[2]]++
     const line=node('div','scorer38')
     line.append(node('time','',minute(e)),node('strong','',tally.join('–')),node('span','',e[4]+(e[3]==='득점'?'':' · '+e[3])),node('small','',r.names[e[2]]))
     top.append(line)
    }
   }else top.append(node('p','muted38','득점 세부 기록 확인 중'))
   const best=r.stats.filter(x=>x[3]).sort((a,b)=>b[3]-a[3])[0]
   if(best&&r.state==='post')top.append(node('div','best38','최고 평점  '+displayName(r,best)+'  ·  '+best[3].toFixed(1)))
  }
  root.append(top)
 }
 let current,signature=''
 function detail(){
  if(!current)return
  const {key,g}=current,r=record(key)
  if(!r||g&&(g[0]!==r.t||g[1]!==r.a||g[2]!==r.b||g[4]!==r.c))return
  // A partial live feed must not replace a confirmed league or cup result.
  if(g?.[3]?.length){
   const final=Array.isArray(g[3])?g[3].join('-'):g[3].replace(/\s*[-–]\s*/g,'-')
   if(r.state!=='post'||final!==r.score.join('-'))return
  }
  const fast=window.ccLive?.active.get(key)
  const newer=fast&&preferFast(r,fast)&&fast.state!=='pre'&&(fast.state==='post'||Date.now()-fast.stamp<100000)
  const hero=$('.hero33'),digits=$('.duo33>b')
  if(!hero||!digits)return
  if(newer||r.score.length)digits.textContent=newer?fast.score:score(r)
  if(r.state!=='pre'){
   $('#expected34')?.remove()
   if(r.state==='post')$('#alarm34')?.remove()
   if(!newer&&hero.nextElementSibling?.textContent.includes('실시간 기록을 확인하지 못했습니다'))hero.nextElementSibling.hidden=true
  }
  const badge=$('#state44')
  if(badge){
   badge.textContent=newer?(fast.state==='post'?'종료':('LIVE '+(fast.time||'')).trim()):status(r)
   badge.dataset.kind=newer?fast.state:waiting(r)?'wait':r.state
  }
  const instant=$('#instant44')
  if(instant&&!newer&&(r.state==='post'||live(r)))instant.hidden=true
  const conflict=newer&&(fast.score!==score(r)||fast.state==='post'&&r.state!=='post')
  const sig=JSON.stringify([key,r.checked,conflict,status(r),r.score,r.events,r.kr])
  if(sig===signature)return
  signature=sig
  if(r.form?.some(Boolean)||r.h2h?.length||r.out?.length||r.state!=='pre')$('.local46')?.remove()
  const old=$('#report38'),box=node('section','day38')
  box.id='report38'
  if(!conflict)summary(r,box)
  else box.append(node('p','muted38','최신 스코어에 맞춰 경기 기록을 확인하고 있습니다.'))
  if(r.state!=='pre'){
   if(!conflict){periods(r,box);timeline(r,box)}
   if(!conflict&&r.stats.length)ratings(r,box)
  }
  if(!conflict)window.ccVisual40?.(r,box)
  if(r.out.length)absences(r,box)
  const source=node('a','ref38','풋몹 경기 기록 ↗')
  source.href='https://www.fotmob.com'+r.u;source.rel='noopener noreferrer';source.target='_blank'
  box.append(source)
  for(const d of box.querySelectorAll('details')){
   const prev=old?.querySelector('[data-slot="'+d.dataset.slot+'"]')
   d.open=prev?prev.open:live(r)&&d.dataset.slot==='events'
   if(prev&&d.dataset.slot==='individual'){
    const s=d.querySelector('select'),v=prev.querySelector('select')?.value
    if(Array.from(s.options).some(o=>o.value===v)){s.value=v;s.onchange()}
   }
   const btn=prev?.querySelector('button[aria-pressed=true]')
   if(btn)d.querySelectorAll('button')[[...btn.parentNode.children].indexOf(btn)]?.click()
  }
  if(old)old.replaceWith(box)
  else hero.after(box)
  if(r.complete&&r.events.some(goal)&&!conflict)document.querySelectorAll('#events36').forEach(n=>n.hidden=true)
 }
 async function bind(key,g){
  current={key,g};detail()
  const r=await lookup(key,Boolean(g?.[3]?.length))
  if(r)detail()
 }
 let focusPlayers=[]
 document.addEventListener('cc-home-players',e=>{focusPlayers=e.detail;lists()})
 function later(pinned){
  const fallback=[]
  for(const p of window.ccFavorites?.chosen(focusPlayers)||[]){
   if(pinned.some(([,r])=>r.kr.some(x=>x[4]===p.id)))continue
   const f=p.fixtures?.find(v=>Date.parse(v.kickoff)>Date.now())
   if(!f)continue
   const names=f.venue==='원정'?[f.opponent,p.club]:[p.club,f.opponent]
   fallback.push(['p'+p.id,{t:f.kickoff.slice(0,16),names,score:[],stats:[],kr:[[names.indexOf(p.club),'',p.name,p.club,p.id,'출전 미정']],state:'pre',league:f.competition||p.league,c:'other',personal:p.id}])
  }
  for(const id of window.ccFollowing?.chosen()||[]){
   if(pinned.some(([,r])=>[r.a,r.b].includes(id)))continue
   const club=window.ccClubs30[id]
   const g=club?.next?.find(row=>row[3]&&Date.parse(row[0])>Date.now())
   if(!g)continue
   const names=g[2]==='원정'?[g[1],club.name]:[club.name,g[1]]
   fallback.push([g[3],{t:g[0].slice(0,16),names,score:[],stats:[],kr:[],state:'pre',league:club.league,c:club.code}])
  }
  // A player on either side and the followed club can point to one kickoff.
  const keyFor=r=>[r.t,...r.names.map(n=>n.replace(/\s+/g,''))].join('|')
  const known=new Set(pinned.map(([,r])=>keyFor(r)))
  const grouped=new Map()
  for(const pair of fallback){
   const [,r]=pair,id=keyFor(r)
   if(known.has(id))continue
   const existing=grouped.get(id)
   if(!existing)grouped.set(id,pair)
   else existing[1].kr.push(...r.kr)
  }
  return [...grouped.values()].sort((a,b)=>a[1].t.localeCompare(b[1].t))
 }
 function favorite(r){
  try{
   const ids=JSON.parse(localStorage.getItem('cc.favoriteLeagues.v1')||'[]')
   const code=({'eng.1':'47','esp.1':'87','ger.1':'54','ita.1':'55','fra.1':'53','kor.1':'9080','kor.2':'9116'})[r.c]||String(r.c)
   if(Array.isArray(ids)&&ids.includes(code))return true
  }catch{}
  const saved=window.ccFavorites?.chosen(r.kr.map(p=>({id:p[4].replace(/^atlas\//,'')})))||[]
  if(saved.length)return true
  return (window.ccFollowing?.chosen()||[]).some(id=>{
   const club=window.ccClubs30?.[id]
   return [r.a,r.b].includes(id)||club&&r.names.some(s=>s===club.name||s===club.short)
  })
 }
 function preferFast(r,x){
  if(!r)return true
  if(r.state==='post')return false
  if(x.state==='post')return true
  if(x.state==='pre')return r.state==='pre'&&!!x.lineup
  if(r.state!=='in')return true
  if(x.stamp<Date.parse(r.checked)&&live(r))return false
  const minute=v=>{
   const s=String(v||'').replace(/[\s\u200e\u200f]/g,'')
   if(s==='HT'||s==='하프타임')return 4599
   const m=/^(\d{1,3})(?:\+(\d{1,2}))?/.exec(s)
   return m?Number(m[1])*100+Number(m[2]||0):NaN
  }
  const a=minute(r.clock),b=minute(x.time)
  if(b<a)return false
  return !r.clockDelayed||b>a
 }
 function snapshot(includeResults=false){
  const merged=new Map(all())
  for(const [key,row] of cupGames){
   const prior=merged.get(key)
   if(!prior||!same(prior,row.fixture))merged.set(key,row)
  }
  for(const [key,row] of api.scheduled?.(includeResults)||[]){
   const prev=merged.get(key)
   if(!prev||row.state==='post'&&prev.state!=='post')merged.set(key,row)
  }
  for(const [k,x] of window.ccLive?.active||[]){
   const r=merged.get(k),g=window.ccLive?.games?.[k]||window.ccPulse?.games[k]
   if(!g||r&&!same(r,g)||x.state==='pre'&&!x.lineup||!preferFast(r,x))continue
   const late=Date.now()-x.stamp>=100000&&x.state!=='post'
   if(late&&(x.state!=='in'||r&&live(r)))continue
   const names=x.names||g.slice(1,3).map(id=>ko(window.ccClubs30[id].short||window.ccClubs30[id].name))
   const fastEvents=[]
   for(const [m,type,who,side,off] of x.log||[]){
    const stamp=/^(\d+)(?:\+(\d+))?/.exec(m)
    if(stamp)fastEvents.push([+stamp[1],+stamp[2]||0,side,type,person(who)||'',person(off)||''])
   }
   merged.set(k,{fastEvents,late,a:g[1],b:g[2],t:g[0],c:g[4],names,league:x.league||window.ccClubs30[g[1]].league,kr:[],stats:[],...r,scheduled:false,clockDelayed:false,...(r&&x.state!=='pre'&&x.score!==score(r)?{events:[],stats:[],complete:false}:{}),l:r?.l||x.lineup,score:x.state==='pre'?[]:x.score.split(' – '),state:x.state,clock:x.time,checked:new Date(x.stamp).toISOString()})
  }
  return merged
 }
 function shortlist(){
  const merged=snapshot()
  // The same fixture may arrive under two ids. Keep home and away in order.
  const seen=new Map(),day=today()
  const weight=r=>(r.state==='post'?6:live(r)?4:r.state==='in'?2:0)+(r.scheduled?0:1)
  for(const [key,r] of merged){
   const age=mins(r)
   if(age>=7200||age< -4320||(r.state!=='post'&&age>300&&!r.t.startsWith(day)))continue
   const id=r.a&&r.b?[r.t,r.c,r.a,r.b].join('|'):key
   const prev=seen.get(id)?.[1]
   if(!prev||weight(r)>weight(prev)||(weight(r)===weight(prev)&&Date.parse(r.checked)>Date.parse(prev.checked)))seen.set(id,[key,r])
  }
  const entries=[...seen.values()]
  const byTime=(a,b)=>a[1].t.localeCompare(b[1].t)
  const priority=r=>r.kr.some(x=>!x[4].includes('/'))?0:r.kr.length?1:2
  const on=entries.filter(([,r])=>live(r)).sort((a,b)=>priority(a[1])-priority(b[1])||byTime(a,b))
  const next=entries.filter(([,r])=>r.state==='pre'&&mins(r)<0).sort(byTime)
  const recent=entries.filter(([,r])=>r.state==='post').sort((a,b)=>byTime(b,a))
  const delayed=entries.filter(([,r])=>waiting(r)).sort((a,b)=>byTime(b,a))
  const korean=[...on,...delayed,...next,...recent].filter(([,r])=>r.kr.length)
  const nextCup=next.find(([key,r])=>cupGames.has(key)||['42','73','x10216'].includes(r.c))
  const urgent=delayed.filter(([,r])=>mins(r)<120)
  const latest=recent.find(([,r])=>priority(r)===0)
  const focus=[...on,...urgent,...next.filter(([,r])=>r.l),...(nextCup?[nextCup]:[]),...(latest?[latest]:[]),
    ...next.filter(([,r])=>priority(r)===0),...korean,...next,...delayed,...recent]
  const unique=[...new Map(focus).entries()]
  return {on,next,recent,waiting:delayed,korean,unique}
 }
 function card([k,r]){
  const a=node('a','tile38')
  a.dataset.kick=r.t;a.dataset.phase=r.state;a.dataset.roster=r.kr.map(p=>p[4]).join(' ')
  a.href=r.personal?'/match/?player='+encodeURIComponent(r.personal)+'&date='+r.t.slice(0,10):href(k,r)
  const title=node('div','head38')
  const label=penalties(r)?'종료 · '+penalties(r):status(r)
  title.append(node('small','',r.league),node('b',live(r)?'live38':'',r.t.slice(5,10).replace('-','.')+' · '+label))
  const teams=node('div','teams38')
  const team=name=>{
   const el=node('span','side38')
   if(window.ccMark)el.innerHTML=window.ccMark.match(name)
   el.append(document.createTextNode(name))
   return el
  }
  teams.append(team(r.names[0]),node('strong','',score(r)),team(r.names[1]))
  a.append(title,teams)
  if(live(r)||waiting(r)||r.scheduled&&r.state!=='pre'){
   a.append(node('small','stale44',stamp(r)))
  }
  if(r.kr.length)a.append(node('div','who38',r.kr.map(p=>playerText(r,p)).join(' · ')))
  return a
 }
 function feed(place,sets,labels){
  const key=JSON.stringify(sets.map(list=>list.map(([k,r])=>[k,r.t,r.state,status(r),score(r),penalties(r),r.kr,r.checked,r.scheduled,r.cupUrl])))
  if(place._key===key)return
  place._key=key
  const active=place.querySelector('[aria-pressed=true]')
  const index=active?[...active.parentNode.children].indexOf(active):0
  const expanded=place.querySelector('.more38')?.getAttribute('aria-expanded')==='true'
  place.replaceChildren()
  const body=node('div','grid38'),more=node('button','more38')
  more.type='button'
  function show(i,full=false){
   const list=sets[i]
   body.classList.toggle('compact38',!full)
   const limit=matchMedia('(max-width:580px)').matches?1:3
   body.replaceChildren(...list.slice(0,full?list.length:limit).map(card))
   if(!list.length)body.append(node('p','muted38','현재 표시할 경기가 없습니다.'))
   more.hidden=list.length<=limit
   more.setAttribute('aria-expanded',String(full))
   more.textContent=full?'접기':'나머지 '+Math.max(0,list.length-limit)+'경기 보기'
   more.onclick=()=>show(i,!full)
  }
  tabs(place,labels,i=>show(i),index)
  if(expanded)show(index,true)
  place.append(body,more)
 }
 function lists(){
  for(const row of document.querySelectorAll('[data-day-cup]'))cup(row)
  const {on,next,recent,waiting,korean,unique}=shortlist()
  if(!unique.length&&!focusPlayers.length){
   for(const id of ['#top38','#board38','#korean38'])$(id)?.remove()
   return
  }
  const rail=$('#scores24'),match=$('#match-centre')
  if(rail&&match){
   let top=$('#top38')
   if(!top){
    top=node('div','day38');top.id='top38';rail.before(top)
   }
   const pinned=[...on,...waiting,...next,...recent].filter(([,r])=>favorite(r))
   pinned.push(...later(pinned))
   const picks=[...new Map([...pinned,...unique])].slice(0,3)
   if(!picks.length){top.remove();$('#board38')?.remove();$('#korean38')?.remove();return}
   if(picks.length===3&&!pinned.length&&!picks.some(([,r])=>r.kr.length)&&korean.length&&!live(picks[2][1])&&!waiting.length)picks[2]=korean[0]
   const signature=picks.map(([k,r])=>k+r.t+status(r)+score(r)+penalties(r)+r.kr.join()+stamp(r)+(r.cupUrl||'')).join()+'-'+on.length+'-'+pinned.length
   if(signature!==top._key){
    top._key=signature
    const heading=node('div','head38'),go=node('a','jump38','실시간 경기 →')
    go.href='/live/'
    if(!on.length&&!pinned.length&&window.ccIcon42)heading.append(window.ccIcon42('live'))
    heading.append(node('b',on.length?'live38':'',on.length?'● LIVE  '+on.length+'경기':pinned.length?'★ 관심 경기':'주요 경기 · 해외파'),go)
    const strip=node('div','rail38')
    strip.append(...picks.filter(Boolean).map(card))
    const pager=node('div','dots38')
    picks.forEach((_,i)=>{
     const b=node('button');b.type='button';b.setAttribute('aria-label',(i+1)+'번째 경기 보기')
     b.setAttribute('aria-pressed',String(i===0))
     b.onclick=()=>strip.scrollTo({left:strip.children[i].offsetLeft-strip.firstElementChild.offsetLeft,behavior:'instant'})
     pager.append(b)
    })
    strip.onscroll=()=>Array.from(pager.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.round(strip.scrollLeft*(picks.length-1)/Math.max(1,strip.scrollWidth-strip.clientWidth)))))
    top.replaceChildren(heading,strip,pager)
   }
   let board=$('#board38')
   if(!board){
    board=node('div','day38');board.id='board38'
    ;(match.querySelector('#games42')||match.querySelector('.head21'))?.after(board)
   }
   feed(board,[[...on,...waiting,...next],korean,recent,pinned],['진행·예정','해외파','최근 결과','★ 관심'])
  }
  const target=$('.rank-tools')||$('section.fx[aria-label="해외파 일정과 결과"]')
  if(target&&!korean.length)$('#korean38')?.remove()
  if(target&&korean.length){
   let list=$('#korean38')
   if(!list){
    list=node('section','day38');list.id='korean38';target.before(list)
   }
   const query=new URLSearchParams(location.search).get('player')
   const fix=korean.filter(([,r])=>!query||(query==='saved'?favorite(r):r.kr.some(x=>x[4]===query||x[4]==='atlas/'+query)))
   list.hidden=!fix.length
   feed(list,[fix.filter(([,r])=>r.state!=='post'),fix.filter(([,r])=>r.state==='post')],['출전 현황·예정','최근 출전 결과'])
  }
 }
 function render(){
  const badge=$('#state44[data-start67]')
  if(badge&&['pre','wait'].includes(badge.dataset.kind)&&time(badge.dataset.start67)<=Date.now()&&!current){
   badge.textContent=pending(badge.dataset.start67)
   badge.dataset.kind='wait'
  }
  detail();lists()
 }
 window.ccDay={record,status,waiting,pending,stamp,review,favorite,shortlist,snapshot,preferFast,cupRecord,registerResults,card,href,live,byPlayer,lookup,bind,cup,hasScore:k=>{const r=record(k);return r?.state==='post'||r&&live(r)}}
 let cupCheck=0
 function checkCups(){
  const book=window.ccCupBook
  if(!book||document.hidden||Date.now()-cupCheck<300000||$('#domesticCups'))return
  const needed=$('#tv,#scores24,#hub39[data-mode="live"]')||Object.values(api.records()).some(r=>r?.state&&r.state!=='post'&&book.ids.includes(r.c?.slice(1))&&mins(r)>=0&&mins(r)<7200)
  if(!needed)return
  const force=!!cupCheck
  cupCheck=Date.now()
  book.load(force).then(data=>{
   registerResults(data)
   document.dispatchEvent(new Event('cc-day'))
  }).catch(()=>{})
 }
 document.addEventListener('cc-day',checkCups)
 document.addEventListener('visibilitychange',checkCups)
 document.addEventListener('DOMContentLoaded',checkCups)
 api.ready.then(checkCups)
 setInterval(checkCups,60000)
 document.addEventListener('cc-day',render)
 document.addEventListener('cc-fixtures67',lists)
 for(const event of ['cc-favorites','cc-clubs'])document.addEventListener(event,lists)
 document.addEventListener('cc-live-tick',render)
 document.addEventListener('DOMContentLoaded',render)
 api.ready.then(render)
 setInterval(()=>{if(!document.hidden)render()},60000)
})()
