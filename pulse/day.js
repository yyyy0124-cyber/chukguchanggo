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
 const fresh=r=>Date.parse(r.checked)<=Date.now()+60000&&Date.now()-Date.parse(r.checked)<5*60000
 const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
 const translations=new Map(Object.entries({
  'Eskişehirspor':'에스키셰히르스포르','Gil Vicente':'질 비센트','Famalicão':'파말리캉','Moreirense':'모레이렌스','Greuther Fürth':'그로이터 퓌르트','VfB Stuttgart II':'슈투트가르트 2군',
  'Taça de Portugal':'포르투갈컵','Taca de Portugal':'포르투갈컵','Conference League':'콘퍼런스리그','União de Leiria':'우니앙 레이리아',
  'South Korea':'대한민국','Benfica':'벤피카','FC Porto':'FC 포르투','Asian Cup':'아시안컵',
  'Hajduk Split':'하이두크 스플리트','Trabzonspor':'트라브존스포르',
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
  if(final?.decision&&same(r,final.fixture)&&r.score.join()===final.score.join())r={...r,decision:{...r.decision,...final.decision}}
  return translate(r)
 }
 // A cup result can arrive before the match feed. Match the full fixture, never just a club name.
 function registerResults(data){
  const updated=new Map()
  for(const g of window.ccCupBook.fixtures(data)){
   const {mid,t,score:result,names,league}=g
   if(data[g.id]?.interruptions?.[mid]||!/^\d+$/.test(mid)||!Number.isFinite(time(t))||!names.every(Boolean))continue
   if(result&&!/^\d{1,2}-\d{1,2}$/.test(result))continue
   const [,a,b]=g.row,c='x'+g.id,score=result?result.split('-').map(Number):[]
   const old=cupGames.get(mid)
   if(old?.state==='post'&&!result&&same(old,[t,a,b,null,c])){updated.set(mid,old);continue}
   updated.set(mid,{t,a,b,c,score,names,league,fixture:[t,a,b,score,c],cupUrl:g.href,decision:g.decision,
    state:result?'post':'pre',scheduled:true,kr:[],stats:[],events:[]})
  }
  cupGames.clear()
  for(const [key,row] of updated)cupGames.set(key,row)
  api.registerDomestic?.(cupGames)
 }
 function cupRecord(key,g){
  const r=record(key),f=[g.t,g.row[1],g.row[2],null,'x'+g.id]
  if(r&&same(r,f)&&(!g.score||r.state==='post'&&r.score.join('-')===g.score))return r
 }
 const href=(k,r)=>r.fixtureUrl||r.cupUrl||'/match/?'+(r.c.startsWith('x')?'day='+k:'game='+k+(/^\d+$/.test(r.c)?'&cup='+r.c:''))
 const all=()=>Object.keys(api.records()).map(k=>[k,record(k)]).filter(([,r])=>r)
 const displayName=(r,p)=>r.kr.find(x=>x[1]===p[1])?.[2]||person(p[2])
 const goal=e=>['득점','자책골','PK 득점'].includes(e[3])
 const minute=e=>e[0]+(e[1]?'+'+e[1]:'')+'′'
 const live=r=>r.state==='in'&&!r.late&&!r.clockDelayed&&fresh(r)&&mins(r)>=0&&mins(r)<300&&Date.parse(r.checked)>=time(r.t)
 const waiting=r=>r.state==='in'?!live(r):r.state==='pre'&&mins(r)>=0
 const pending=t=>Date.now()>=time(t)+120*60000?'결과 확인 중':'시작 확인 중'
 function status(r){
  if(r.state==='post')return r.decision?.shootout?'종료 · '+(penalties(r)||'승부차기'):r.decision?.extra?'연장 종료':'종료'
  if(live(r)&&/^pens?\.?$/i.test(r.clock))return 'LIVE 승부차기'+(r.livePens?' '+r.livePens.join(' – '):'')
  if(r.state==='in')return r.clockDelayed?'경기 시간 재확인 중':!live(r)?'갱신 대기':r.clock==='HT'?'하프타임':('LIVE '+(r.clock||'')).trim()
  if(waiting(r))return pending(r.t)
  return r.l?'예정 · 선발 확정':r.partialXI?'예정 · 한 팀 선발 확인':'예정'
 }
 const stamp=r=>r.scheduled?(r.state==='post'?'대회 결과 기준':'일정 기준 · 실시간 기록 미확인'):(api.stamp?.(r.checked)||'확인 시각 미상')
 const score=r=>r.score.length?r.score.join(' – '):r.t.slice(11,16)
 const penalties=r=>r.state==='post'&&r.decision?.pens?'승부차기 '+r.decision.pens.join(' – '):''
 function role97(r,p){
  const role=p[5]==='벤치'&&r.state==='in'?'교체 대기':p[5]||'명단 대기'
  const reason=r.out?.find(x=>x[0]===p[0]&&x[1]===p[1])?.[3]
  return reason&&['명단 제외','명단 대기','출전 미확인'].includes(role)?role+' · '+reason:role
 }
 function calendar97(k){
  const data=api.records()._meta,g=data?.extra?.[k]||data?.clubGames?.[k]
  if(!/^\d+$/.test(k)||!Array.isArray(g)||!/^x\d+$/.test(g[3])||g[6]?.length!==2||
    !/^\/matches\/[a-zA-Z0-9/-]+#\d+$/.test(g[4])||!g[4].endsWith('#'+k)||!(time(g[0])>Date.now()))return
  const names=g[6].slice(),kr=[]
  for(const [pid,team] of Object.entries(data.registrations||{})){
   const side=g.slice(1,3).indexOf(team.team),p=data.form?.[pid]
   if(side<0||team.changed||!p?.slug||!p.name||!p.club)continue
   names[side]=p.club
   kr.push([side,pid,p.name,p.club,p.slug,'명단 대기'])
  }
  for(const i of [0,1])if(g[i+1]==='7804')names[i]='대한민국'
  const known=window.ccPulse?.games?.[k]
  if(known&&known[0]!==g[0])return
  const fixtureUrl=known?'/match/?game='+k:undefined
  return translate({t:g[0],a:g[1],b:g[2],c:g[3],u:g[4],names,league:g[7],fixtureUrl,state:'pre',scheduled:true,events:[],stats:[],score:[],out:[],kr})
 }
 const playerText=(r,p)=>{
  const stats=r.stats.find(v=>v[1]===p[1])
  return [p[2],role97(r,p),stats?.[8]?stats[8]+'골':'',stats?.[9]?stats[9]+'도움':''].filter(Boolean).join(' ')
 }
 async function lookup(k,archive=false){
  if(!/^\d+$/.test(k))return
  await api.ready
  const r=record(k)||calendar97(k)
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
   if(counts[0]===counts[1]||tie)decisive=[minute,side,who,kind,counts[0]+counts[1]]
   counts[side]++
   if(counts[winner]<counts[1-winner])behind=true
  }
  if(counts.join()!==score.join())return
  const p=node('p','auto47')
  p.append(node('b','','자동 리뷰 · '+(tie?score[0]?'무승부':'무득점 무승부':names[winner]+(behind?' 역전승':' 승리'))))
  if(decisive){
   const [at,side,who,kind,index]=decisive
   const label=tie?'동점골':index===goals.length-1?'결승골':index===0?'선제골':behind?'역전골':'다시 앞선 골'
   const play=kind==='자책골'?'상대 자책골':(who||names[side])+(kind==='PK 득점'?' 페널티킥':'')
   p.append(node('span','',at+' '+play+' · '+label))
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
  if(r.state==='post'&&(r.complete||r.decision?.shootout)){
   const shots=r.teamStats?.['슈팅']
   const goals=r.events.filter(goal)
   const valid=goals.every(e=>Number.isInteger(e[0])&&e[0]>=0&&Number.isInteger(e[1]??0)&&(e[1]??0)>=0)
   const note=valid&&!r.fastSource&&review(r.names,r.score,goals.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(e=>[minute(e),e[2],e[4],e[3]]),shots)
   if(r.decision?.shootout){
    const pens=r.decision.pens
    const text=pens?r.names[Number(pens[1]>pens[0])]+' 승부차기 승리 · '+pens.join(' – '):'승부차기 점수 확인 중'
    top.append(node('p','auto47',text))
   }else if(note)top.append(note)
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
 // Measure the first visible paint of a new collector sample, never an on-field event time.
 // Reopening a tab, scrolling to old results and independent scoreboard reads are excluded.
 const painted96=new Map()
 let visibleSince96=Date.now(),epoch96=0
 document.addEventListener('visibilitychange',()=>{visibleSince96=Date.now();epoch96++})
 // Local browser timing only. This measures the first painted card or match header
 // carrying a new snapshot. It cannot date an on-field event or an offscreen panel.
 const rendered134=new Map()
 let measures134=0
 function eventPaint134(element,key,row){
  if(!row.observations?.length||row.fastSource||row.scheduled||row.lastAttempt||document.hidden||
     typeof requestAnimationFrame!=='function'||typeof window.performance?.measure!=='function')return
  const epoch=epoch96,now=Date.now()
  const pending=row.observations.filter(item=>{
   if(!Array.isArray(item)||!item[1])return false
   const at=Date.parse(item[0])
   return at>=visibleSince96&&at<=now&&!rendered134.has(JSON.stringify([key,...item.slice(0,4)]))
  })
  if(!pending.length)return
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!element.isConnected||epoch!==epoch96||document.hidden)return
   const bounds=element.getBoundingClientRect()
   if(!bounds.width||!bounds.height||bounds.top>=innerHeight||bounds.bottom<=0||bounds.left>=innerWidth||bounds.right<=0)return
   const current=api.records()[key]?.observations
   if(!Array.isArray(current))return
   const seen=Date.now(),end=performance.now()
   for(const item of pending){
    const token=JSON.stringify([key,...item.slice(0,4)])
    if(rendered134.has(token)||!current.some(e=>Array.isArray(e)&&JSON.stringify([key,...e.slice(0,4)])===token))continue
    const delay=seen-Date.parse(item[0])
    if(delay<0||delay>end+1000)continue
    try{
     if(rendered134.size>=480)rendered134.delete(rendered134.keys().next().value)
     if(measures134>=240){performance.clearMeasures('cc-match-update');measures134=0}
     performance.measure('cc-match-update',{start:Math.max(0,end-delay),end,
      detail:{id:key,kind:item[1],collected:item[0],painted:seen,delayMs:delay}})
     rendered134.set(token,seen);measures134++
    }catch{} // Older browsers may only support mark names.
   }
  }))
 }
 function delivery96(element,key,row){
  eventPaint134(element,key,row)
  if(!row.collectedAt||row.fastSource||row.scheduled||row.lastAttempt||row.clockDelayed||
     document.hidden||!['in','post'].includes(row.state)||typeof requestAnimationFrame!=='function')return
  const at=Date.parse(row.collectedAt),epoch=epoch96
  if(!Number.isFinite(at)||at<visibleSince96||at>Date.now()||painted96.get(key)>=at)return
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!element.isConnected||epoch!==epoch96||document.hidden||painted96.get(key)>=at||
      api.records()[key]?.collectedAt!==row.collectedAt)return
   const rect=element.getBoundingClientRect()
   if(!rect.width||!rect.height||rect.top>=innerHeight||rect.bottom<=0||rect.left>=innerWidth||rect.right<=0)return
   const elapsed=Date.now()-at
   if(elapsed<0)return
   painted96.set(key,at)
   const bucket=elapsed<=60000?'60':elapsed<=90000?'90':elapsed<=180000?'180':'late'
   window.ccInsights95?.track('cc96_delay_'+bucket)
  }))
 }
 let current,signature=''
 function detail(){
  if(!current)return
  const {key,g}=current,raw=record(key)
  const r=raw&&window.ccMatch76?ccMatch76.eventsFor({...raw,teamStats:current.teamStats}):raw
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
  if(!newer)delivery96(digits,key,r)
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
  const sig=JSON.stringify([key,conflict,status(r),r])
  if(sig===signature)return
  signature=sig
  if(r.form?.some(Boolean)||r.h2h?.length||r.out?.length||r.state!=='pre')$('.local46')?.remove()
  const old=$('#report38'),box=node('section','day38')
  box.id='report38'
  if(!conflict)summary(r,box)
  else box.append(node('p','muted38','최신 스코어에 맞춰 경기 기록을 확인하고 있습니다.'))
  if(r.state!=='pre'){
   if(!conflict){periods(r,box);window.ccMatch76?.build(r,box,key)}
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
   if(d.classList.contains("match76"))continue
   const btn=prev?.querySelector('button[aria-pressed=true]')
   if(btn)d.querySelectorAll('button')[[...btn.parentNode.children].indexOf(btn)]?.click()
  }
  const focused=old?.contains(document.activeElement)&&document.activeElement
  const slot=focused&&focused.closest('details')?.dataset.slot
  if(old)old.replaceWith(box)
  else hero.after(box)
  if(slot){
   const controls=box.querySelectorAll('[data-slot="'+slot+'"] :is(select,button,summary)')
   const twin=[...controls].find(x=>x.tagName===focused.tagName&&(focused.hasAttribute('aria-label')?x.getAttribute('aria-label')===focused.getAttribute('aria-label'):x.textContent===focused.textContent))
   twin?.focus({preventScroll:true})
  }
  const archive=$('#recap47')
  if(archive)archive.hidden=!!box.querySelector('.auto47')
  const fallback=$('#archive76')
  if(fallback)fallback.hidden=!!box.querySelector('[data-slot=analysis]')
  if(r.complete&&r.events.some(goal)&&!conflict)document.querySelectorAll('#events36').forEach(n=>n.hidden=true)
 }
 async function bind(key,g,teamStats){
  current={key,g,teamStats};detail();checkCups()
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
   const code=({'eng.1':'47','esp.1':'87','ger.1':'54','ita.1':'55','fra.1':'53','kor.1':'9080','kor.2':'9116'})[r.c]||String(r.c).replace(/^x/,'')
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
  if(x.stalled)return false
  if(!r)return true
  if(r.state==='post')return false
  // Let a confirmed cancellation propagate before accepting a conflicting score.
  if(x.score&&r.score?.length===2&&x.score!==score(r)){
   if(r.observations?.some(([at,kind])=>kind==='득점 취소'&&Date.now()-Date.parse(at)<90000))return false
   if(live(r)&&x.score.split(' – ').some((n,i)=>Number(n)<Number(r.score[i])))return false
  }
  if(x.state==='post')return true
  if(x.state==='pre')return r.state==='pre'&&!!x.lineup
  if(r.state!=='in')return true
  if(x.stamp<(Date.parse(r.collectedAt)||Date.parse(r.checked))&&live(r))return false
  const minute=v=>{
   const s=String(v||'').replace(/[\s\u200e\u200f]/g,'')
   if(s==='HT'||s==='하프타임')return 4599
   const m=/^(\d{1,3})(?:\+(\d{1,2}))?/.exec(s)
   return m?Number(m[1])*100+Number(m[2]||0):NaN
  }
  const a=minute(r.clock),b=minute(x.time)
  if(!Number.isFinite(b)&&Number.isFinite(a))return false
  if(b<a)return false
  return !r.clockDelayed||b>a
 }
 function snapshot(includeResults=false){
  const merged=new Map(all())
  for(const [key,row] of cupGames){
   const prior=merged.get(key)
   if(!prior||!same(prior,row.fixture))merged.set(key,row)
   else merged.set(key,{...prior,cupUrl:row.cupUrl,names:row.names,league:row.league})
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
   const verifiedEvents=!!r&&x.state===r.state&&x.score===score(r)
   merged.set(k,{fastEvents,late,a:g[1],b:g[2],t:g[0],c:g[4],names,league:x.league||window.ccClubs30[g[1]].league,kr:[],stats:[],...r,fastSource:true,verifiedEvents,scheduled:false,clockDelayed:false,...(r&&x.state!=='pre'&&x.score!==score(r)?{events:[],stats:[],complete:false}:{}),l:r?.l||x.lineup,score:x.state==='pre'?[]:x.score.split(' – '),state:x.state,clock:x.time,checked:new Date(x.stamp).toISOString()})
  }
  return merged
 }
 function uniqueFixtures(merged){
  // The same fixture may arrive under two ids. Keep home and away in order.
  const seen=new Map()
  const weight=r=>(r.state==='post'?6:live(r)?4:r.state==='in'?2:0)+(r.scheduled?0:1)
  for(const [key,r] of merged){
   const id=r.a&&r.b?[r.t,r.c,r.a,r.b].join('|'):key
   const prev=seen.get(id)?.[1]
   if(!prev||weight(r)>weight(prev)||(weight(r)===weight(prev)&&Date.parse(r.checked)>Date.parse(prev.checked)))seen.set(id,[key,r])
  }
  return [...seen.values()]
 }
 function shortlist(){
  const day=today()
  const entries=uniqueFixtures([...snapshot()].filter(([,r])=>{
   const age=mins(r)
   return age<7200&&age>=-4320&&(r.state==='post'||age<=300||r.t.startsWith(day))
  }))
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
  const points=r=>r.stats.reduce((sum,p)=>r.kr.some(x=>x[1]===p[1])?sum+(p[8]||0)+(p[9]||0):sum,0)
  const todayKR=recent.filter(([,r])=>r.kr.length&&r.t.startsWith(day))
    .sort((a,b)=>points(b[1])-points(a[1])||byTime(b,a))
  const focus=[...on,...urgent,...next.filter(([,r])=>r.l),...(nextCup?[nextCup]:[]),...todayKR,...(latest?[latest]:[]),
    ...next.filter(([,r])=>priority(r)===0),...korean,...next,...delayed,...recent]
  const unique=[...new Map(focus).entries()]
  return {on,next,recent,waiting:delayed,korean,unique,nextCup}
 }
 function card([k,r]){
  const a=node('a','tile38')
  delivery96(a,k,r)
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
  const key=JSON.stringify(sets.map(list=>list.map(([k,r])=>[k,r.t,r.state,status(r),score(r),penalties(r),r.kr,r.checked,r.scheduled,r.cupUrl,r.observations?.at(-1)])))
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
 // Reuse the same KST dates, deduplication and freshness checks as the live rail.
 // The featured game is selected from the same verified KST feed as the date rail.
 const reports117=new Map()
 function gamePanel117([key,r],link){
  const panel=node('div','panel117')
  const pitch=link
  for(const img of pitch.querySelectorAll('img'))img.loading='eager'
  pitch.classList.add('pitch117')
  const scoreBox=pitch.querySelector('.teams38')
  const total=scoreBox.querySelector('strong')
  const statusNode=pitch.querySelector('.head38 b')
  const centre=node('div','total117')
  centre.append(statusNode)
  if(total){
   total.replaceChildren(node('span','',r.score[0]),node('i','',' : '),node('span','',r.score[1]))
   centre.append(total)
  }else{
   statusNode.textContent=status(r)
   centre.append(node('span','kick117',r.t.slice(11,16)))
  }
  scoreBox.firstElementChild.after(centre)
  const note=node('div','note117')
  const goals=r.events?.filter(goal)||[]
  if(r.kr?.length)note.textContent=r.kr.map(p=>playerText(r,p)).join(' · ')
  else if(goals.length&&r.complete){
   const list=[]
   for(const e of goals.slice(-3)){
    const last=list.at(-1)
    if(last&&last.team===e[2]&&last.name===e[4])last.times.push(minute(e))
    else list.push({team:e[2],name:e[4],times:[minute(e)]})
   }
   note.textContent=list.map(g=>g.name+' '+g.times.join(', ')).join(' · ')
  }
  else note.textContent=r.t.slice(5,10).replace('-','.')+'　'+r.t.slice(11,16)+' KST'
  pitch.append(note)
  const stats=node('div','stats117')
  const head=node('div','statsHead117')
  const detail=node('a','','상세 보기 ›')
  detail.href=link.href
  const keyTeams=node('span','key117')
  for(const name of r.names){
   const label=node('span','',name)
   label.title=name
   keyTeams.append(label)
  }
  head.append(node('b','','경기 기록'),keyTeams,detail)
  const body=node('div','metrics117')
  stats.append(head,body)
  const masked=node('p','masked117','경기 결과를 가렸습니다.')
  panel.append(pitch,stats,masked)
  function paint(values){
   const rows=[]
   for(const [title,pair] of Object.entries(values)){
    if(!Array.isArray(pair)||pair.length!==2||pair.some(v=>v==null||v===''||!Number.isFinite(+v)||+v<0))continue
    const [a,b]=pair.map(Number)
    const field=node('div','field117')
    const unit=title==='점유율'?'%':''
    const bar=node('div','bar117')
    bar.style.setProperty('--share',a+b?100*a/(a+b)+'%':'50%')
    if(!a&&!b)bar.classList.add('none117')
    field.setAttribute('role','img')
    field.setAttribute('aria-label',title+' '+r.names[0]+' '+pair[0]+unit+', '+r.names[1]+' '+pair[1]+unit)
    field.append(node('b','',pair[0]+unit),node('span','',title),node('b','',pair[1]+unit),bar)
    rows.push(field)
   }
   if(!rows.length)return
   body.replaceChildren(...rows)
   const observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting||!body.isConnected){body.classList.add('draw117');observer.disconnect()}
   })
   observer.observe(body)
  }
  const both=fn=>[fn(0),fn(1)]
  const events=r.events||[]
  const fallback={}
  if(r.l?.[0]?.[0]&&r.l?.[1]?.[0])body.append(node('p','summary117',r.l[0][0]+'　·　'+r.l[1][0]))
  if(r.state!=='pre'&&r.complete&&goals.length===r.score.reduce((a,b)=>a+b,0)){
   fallback['전반 득점']=both(i=>goals.filter(e=>e[2]===i&&e[0]<=45).length)
   if(r.state==='post'||events.some(e=>e[0]>45))fallback['후반 득점']=both(i=>goals.filter(e=>e[2]===i&&e[0]>45&&e[0]<=90).length)
  }
  if(r.shots?.length)fallback['슈팅']=both(i=>r.shots.filter(e=>e[0]===i).length)
  if(r.complete&&events.length)fallback['경고']=both(i=>events.filter(e=>e[2]===i&&e[3]==='경고').length)
  if(Object.keys(fallback).length)paint(fallback)
  else if(!body.children.length)body.append(node('p','summary117',r.state==='pre'?status(r)+' · '+r.t.slice(11,16)+' (한국시간)':'세부 기록 확인 중'))
  if(r.state==='post'&&/^\d+$/.test(key)&&!r.c.startsWith('x')&&!r.scheduled){
   const show=report=>{
    if(!report?.s)return
    const s=report.s
    paint({'점유율':s['점유율'],'슈팅':s['슈팅'],'유효 슈팅':s['유효 슈팅'],'기대 득점':s['기대 득점']})
   }
   if(reports117.has(key))show(reports117.get(key))
   else fetch('/pulse/reports/'+key+'.json').then(res=>res.ok?res.json():null).then(report=>{
    if(report)reports117.set(key,report)
    if(panel.isConnected)show(report)
   }).catch(()=>{})
  }
  return panel
 }
 let offset91=0
 // Keep the user's chosen date and match through automatic refreshes.
 const homePriority=window.ccHomePriority
 function spotlight(games){
  if(!homePriority)return
  const rank=([key,r])=>({
   key,phase:homePriority.phase(r.state,mins(r),live(r)),t:r.t,
   favorite:favorite(r),kr:!!r.kr?.length
  })
  const sorted=games.map(rank).filter(g=>['live','soon','waiting','result'].includes(g.phase))
  sorted.sort((a,b)=>a.phase===b.phase?
   Number(b.favorite)-Number(a.favorite)||Number(b.kr)-Number(a.kr)||homePriority.compare(a,b):homePriority.compare(a,b))
  return sorted[0]?.key
 }
 function quietHome(quiet){
  const home=$('#sg-home')
  if(!home||!homePriority||home.classList.contains('quiet129')===quiet)return
  if(quiet&&document.readyState==='loading')return
  home.classList.toggle('quiet129',quiet)
  // Move existing sections together so keyboard order matches the presentation.
  const lead=$('#lead42')
  if(!lead)return
  const sections=['sg-newslinks-sec','analysis21','moreHome42','sg-videos-sec','sg-mag-sec','sg-tools-sec']
   .map(id=>document.getElementById(id)).filter(x=>x?.parentNode===home)
  if(!sections.length)return
  if(quiet){
   for(const section of sections){
    const anchor=document.createComment('home section')
    section.before(anchor)
    section._place129=anchor
   }
   lead.after(...sections)
  }else{
   for(const section of sections){
    section._place129?.replaceWith(section)
    delete section._place129
   }
  }
 }
 function dateStrip(entries,selected){
  const region=$('#ticker91')
  if(!region)return
  const date=new Date(today()+'T00:00:00Z')
  date.setUTCDate(date.getUTCDate()+offset91)
  const iso=date.toISOString().slice(0,10)
  const games=entries.filter(([,r])=>r.t.startsWith(iso))
  const best=spotlight(games)
  const signature=JSON.stringify([iso,best,games.map(([k,r])=>[k,r.names,r.league,r.t,status(r),score(r),penalties(r),r.kr,r.scheduled,live(r)||waiting(r)?stamp(r):null,r.complete,r.events?.length,r.shots?.length,r.l?.[0]?.[0],r.observations?.at(-1)])])
  if(!selected&&region.dataset.date===iso&&region._signature===signature)return
  const remembered=selected||(region.dataset.date===iso?region.dataset.pick:'')
  const match=games.find(([id])=>String(id)===remembered)||games.find(([id])=>id===best)||games.find(([,r])=>live(r))||
   games.find(([,r])=>r.state==='pre'&&!waiting(r))||games.find(([,r])=>r.state==='post'&&!r.c.startsWith('x'))||games[0]
  if(selected)region.dataset.pick=selected
  else if(!games.some(([id])=>String(id)===remembered))delete region.dataset.pick
  let featured
  const old=region.querySelector('.tickets91')
  const pos=region.dataset.date===iso&&old?old.scrollLeft:0
  const focused=region.contains(document.activeElement)?document.activeElement:null
  region.dataset.date=iso
  region._signature=signature
  const day=node('div','day91'),dateLink=node('h2','',offset91?'주요 경기':'오늘의 경기')
  const dayURL='/live/?date='+iso
  if(window.ccIcon42)dateLink.prepend(window.ccIcon42('matches',16))
  const controls=node('div','date91')
  const change=by=>{
   const b=node('button','',by<0?'‹':'›')
   b.type='button';b.dataset.by=by
   b.setAttribute('aria-label',by<0?'이전 날짜':'다음 날짜')
   b.disabled=Math.abs(offset91+by)>2
   b.onclick=()=>{offset91+=by;lists()}
   return b
  }
  const label=node('time','',iso.slice(5).replace('-','.')+' ('+'일월화수목금토'[date.getUTCDay()]+')')
  label.dateTime=iso
  label.setAttribute('aria-live','polite')
  controls.append(change(-1),label,change(1))
  if(games.length){
   const count=node('small','count111',String(games.length))
   dateLink.append(count)
  }
  const schedule=node('a','all117','전체 일정 ↗')
  schedule.href=dayURL
  day.append(dateLink,controls,schedule)
  const rail=node('div','tickets91')
  for(const game of games){
   const r=game[1],link=card(game)
   const badge=link.querySelector('.head38 b')
   badge.textContent=badge.textContent.split(' · ').slice(1).join(' · ')
   if(r.state==='pre')badge.textContent=r.t.slice(11,16)+' '+badge.textContent
   const total=link.querySelector('.teams38 strong')
   if(r.score.length)total.replaceChildren(...r.score.map(n=>node('span','',n)))
   else total.remove()
   link.querySelector('.who38')?.remove()
   if(r.state==='post')link.querySelector('.stale44')?.remove()
   const shortNames={'하이두크 스플리트':'하이두크','츠르베나 즈베즈다':'즈베즈다','플리트우드 타운':'플리트우드'}
   for(const side of link.querySelectorAll('.side38')){
    const name=side.lastChild.textContent
    const label=node('span','',shortNames[name]||name)
    label.title=name
    side.lastChild.replaceWith(label)
   }
   if(game===match){
    featured=gamePanel117(game,link)
   }else{
    link.dataset.select=game[0]
    link.onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
     e.preventDefault()
     dateStrip(shortlist().unique,String(game[0]))
     const pitch=region.querySelector('.pitch117')
     pitch?.focus({preventScroll:true})
     if(pitch&&pitch.getBoundingClientRect().top<64)region.scrollIntoView({block:'start',behavior:'instant'})
    }
    rail.append(link)
   }
  }
  if(!games.length){
   const empty=node('a','empty91','표시할 주요 경기가 없습니다. 전체 일정 보기 ›')
   empty.href=dayURL
   rail.append(empty)
  }
  // Mouse users can page through fixtures without a horizontal wheel.
  const lane=node('div','lane91')
  const step=dir=>{
   const b=node('button','page91',dir<0?'‹':'›')
   b.type='button'
   b.setAttribute('aria-label',dir<0?'앞 경기 보기':'뒤 경기 보기')
   b.onclick=()=>rail.scrollBy({left:dir*rail.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   return b
  }
  const prev=step(-1),next=step(1)
  const edges=()=>{
   prev.hidden=rail.scrollLeft<1
   next.hidden=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<2
  }
  rail.onscroll=edges
  lane.onpointerenter=edges
  lane.addEventListener('focusin',edges)
  lane.append(rail,prev,next)
  region.replaceChildren(day)
  if(featured)region.append(featured)
  if(games.length!==1)region.append(lane)
  region.classList.toggle('single117',games.length<2)
  region.classList.toggle('empty117',!games.length)
  region.hidden=false
  rail.scrollLeft=pos
  edges()
  if(focused){
   const target=[...region.querySelectorAll('a,button:enabled')].find(el=>focused.href?el.href===focused.href:el.getAttribute('aria-label')===focused.getAttribute('aria-label')&&!el.hidden)
   ;(target||schedule).focus({preventScroll:true})
  }
 }
 function lists(){
  for(const row of document.querySelectorAll('[data-day-cup]'))cup(row)
  const {on,next,recent,waiting:delayed,korean,unique,nextCup}=shortlist()
  dateStrip(unique)
  if(homePriority){
   const date=today()
   const available=unique.length>0||!!api.records()._meta?.form
   const quiet=available&&!unique.some(([,r])=>r.t.startsWith(date)||live(r)||waiting(r)||
    r.kr.length&&['soon','result'].includes(homePriority.phase(r.state,mins(r))))
   quietHome(quiet)
  }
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
   const pinned=[...on,...delayed,...next,...recent].filter(([,r])=>favorite(r))
   pinned.push(...later(pinned))
   const upcoming=!on.length&&!pinned.length&&!delayed.length&&next.length>=4
   let picks
   if(upcoming){
    // Show different competitions and overseas players in the next 24 hours.
    const near=next.filter(([,r])=>mins(r)>=-1440)
    const leagues=new Map()
    for(const game of near)if(!leagues.has(game[1].league))leagues.set(game[1].league,game)
    const korea=near.find(([,r])=>r.kr.length)
    const priority=[nextCup,korea,...near.filter(([,r])=>r.l),...leagues.values(),...next].filter(Boolean)
    picks=[...new Map(priority)].slice(0,4).sort((a,b)=>a[1].t.localeCompare(b[1].t))
   }else picks=[...new Map([...pinned,...unique])].slice(0,3)
   if(!picks.length){top.remove();$('#board38')?.remove();$('#korean38')?.remove();return}
   if(picks.length===3&&!pinned.length&&!picks.some(([,r])=>r.kr.length)&&korean.length&&!live(picks[2][1])&&!delayed.length)picks[2]=korean[0]
   // The date panel already shows these kickoffs. Retain live, saved and cup coverage.
   if(!pinned.length&&!on.length&&$('#ticker91')?.dataset.date){
    const dayShown=$('#ticker91').dataset.date
    picks=picks.filter(([k,r])=>!r.t.startsWith(dayShown)||r.state!=='pre'||waiting(r)||r.cupUrl||k===nextCup?.[0])
   }
   const matchRail=$('#matchrail42')
   if(matchRail)matchRail.classList.toggle('duplicate129',!picks.length)
   const signature=picks.map(([k,r])=>k+r.t+status(r)+score(r)+penalties(r)+r.kr.join()+stamp(r)+(r.cupUrl||'')+JSON.stringify(r.observations?.at(-1))).join()+'-'+on.length+'-'+pinned.length
   if(signature!==top._key){
    top._key=signature
    const heading=node('div','head38'),go=node('a','jump38',upcoming?'일정 보기 ›':'실시간 경기 ›')
    go.href=upcoming&&picks.length?'/live/?date='+picks[0][1].t.slice(0,10):'/live/'
    if(!on.length&&!pinned.length&&window.ccIcon42)heading.append(window.ccIcon42('live'))
    heading.append(node('b',on.length?'live38':'',on.length?'● LIVE  '+on.length+'경기':pinned.length?'★ 관심 경기':upcoming?'다가오는 경기':'주요 경기 · 해외파'),go)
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
   feed(board,[[...on,...delayed,...next],korean,recent,pinned],['진행·예정','해외파','최근 결과','★ 관심'])
  }
  const target=$('.extra112 #analysis102')||$('.rank-tools')||$('section.fx[aria-label="해외파 일정과 결과"]')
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
 window.ccDay={record,status,waiting,pending,stamp,review,favorite,shortlist,uniqueFixtures,snapshot,cupFailed:()=>cupFailed,refreshCups:()=>checkCups(true),preferFast,cupRecord,registerResults,card,href,live,byPlayer,lookup,bind,cup,hasScore:k=>{const r=record(k);return r?.state==='post'||r&&live(r)}}
 let reportLinks={},reportsChecked=-Infinity
 function hasReport(player,key){
  if(Date.now()-reportsChecked>=180000){
   reportsChecked=Date.now()
   fetch('/records/report-links127.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)})
    .then(res=>{if(!res.ok)throw Error();return res.json()})
    .then(data=>{
     if(!data||typeof data!=='object')return
     reportLinks=data
     document.dispatchEvent(new Event('cc-report-links'))
    }).catch(()=>{})
  }
  return Array.isArray(reportLinks[player])&&reportLinks[player].includes(String(key))
 }
 Object.assign(window.ccDay,{role97,calendar97,hasReport})
 let cupCheck=0,cupFailed=false,cupLoading=false
 function dueCup(){
  for(const [key,r] of cupGames){
   const elapsed=mins(r)
   if(r.state==='post'||elapsed<0||elapsed>300)continue
   const match=record(key)
   if(!match||match.state!=='post'&&!live(match))return true
  }
  return false
 }
 async function checkCups(manual=false){
  const book=window.ccCupBook
  if(!book||document.hidden||cupLoading||$('#domesticCups'))return
  if(manual!==true&&cupCheck&&Date.now()-cupCheck<(cupFailed||dueCup()?60000:300000))return
  const needed=current&&book.ids.includes(api.records()[current.key]?.c?.slice(1))||$('#tv,#scores24,#hub39[data-mode="live"]')||Object.values(api.records()).some(r=>r?.state&&r.state!=='post'&&book.ids.includes(r.c?.slice(1))&&mins(r)>=0&&mins(r)<7200)
  if(!needed)return
  const force=!!cupCheck
  cupCheck=Date.now()
  cupLoading=true
  try{
   const data=await book.load(force)
   registerResults(data)
   cupFailed=!book.ids.every(id=>data[id]?.games?.length)
  }catch{cupFailed=true}
  finally{
   cupLoading=false
   document.dispatchEvent(new Event('cc-day'))
  }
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
