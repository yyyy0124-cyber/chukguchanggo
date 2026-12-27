(()=>{
 'use strict'
 const main=document.querySelector('main[data-team]'),clubs=window.ccClubs30,follow=window.ccFollowing
 if(!main||!clubs||!follow)return
 const node=(tag,cls='',text)=>{
  const n=document.createElement(tag);n.className=cls
  if(text!=null)n.textContent=text
  return n
 }
 const link=(href,label,cls='')=>{
  const a=node('a',cls,label);a.href=href
  if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 const mark=name=>{
  const wrap=node('span','shield30')
  if(window.ccMark)wrap.innerHTML=(ccMark.match||ccMark)(name)
  return wrap
 }
 const id=main.dataset.team,hero=main.querySelector('.intro')
 if(id==='directory'){
  const cards=[...main.querySelectorAll('a[data-terms]')]
  for(const card of cards){
   const key=card.pathname.split('/')[2],c=clubs[key]
   if(!c)continue
   const group=card.closest('[data-group]')?.dataset.group
   const current=c.departed?'other':c.code
   if(group!==current&&main.querySelector('[data-group="'+current+'"] .cards')){
    const old=main.querySelector('[data-group="'+group+'"] h2')?.textContent
    if(old)card.dataset.terms=card.dataset.terms.replace(old,c.departed?'':c.league)
    main.querySelector('[data-group="'+current+'"] .cards').append(card)
   }
   if(c.departed)card.querySelector('span').textContent='구단 기록'
   else if(c.day)card.querySelector('span').textContent=c.rank[1]?c.rank[0]+'위 · '+c.rank[2]+'점':c.league+' 개막 전'
   const wrap=node('div','club-tile30')
   card.before(wrap);wrap.append(card,follow.star(key,true));card.querySelector('b')?.prepend(mark(c.name))
  }
  const list=node('div','saved30')
  const render=()=>{
   list.replaceChildren();const saved=follow.chosen()
   list.hidden=!saved.length
   if(!list.hidden)list.append(node('strong','','관심 구단'),...saved.map(i=>link('/teams/'+i+'/',clubs[i].name)))
  }
  document.addEventListener('cc-clubs',render)
  hero.after(list);follow.update();return
 }
 const c=clubs[id]
 if(!c||!hero)return
 if(c.departed||c.rosterCode&&c.rosterCode!==c.code){
  const caption=c.departed?'구단 기록':c.league
  const crumb=hero.querySelector('span')
  if(crumb?.lastChild?.nodeType===Node.TEXT_NODE)crumb.lastChild.textContent='　 /　 '+caption
  const league=main.querySelector('.links a[href^="/teams/?league="]')
  if(league){
   league.href=c.departed?'/teams/':'/teams/?league='+c.code
   league.textContent=c.departed?'구단 찾기':caption+' 구단'
  }
  document.title=c.name+' 경기 일정·결과 · '+caption+' | 축구창고'
 }
 {
  const sheet=document.createElement('link'),script=document.createElement('script')
  sheet.rel='stylesheet';sheet.href='/transfer/market33.css?v=69r16'
  script.src='/transfer/market33.js?v=69r16'
  document.head.append(sheet,script)
 }
 const sign=mark(c.name)
 hero.querySelector('h1')?.prepend(sign)
 const line=node('div','club-head30'),record=node('div','club-record30')
 hero.append(record,line)
 const compare=link('/teams/?left='+encodeURIComponent(id)+'#compare48','구단 비교 →','clubCompare48')
 line.append(compare)
 if(!c.departed&&['eng.1','esp.1','ger.1','ita.1','fra.1','kor.1','kor.2'].includes(c.code)){
  line.append(link('/tools/table-lab/?league='+c.code+'&team='+id,'가상 순위 →','clubCompare48'))
 }
 const source=link(c.source,'','club-source30')
 line.append(follow.star(id),source);follow.update()
 function drawRank(values,day){
  const [rank,games,points,diff]=values
  const group=id==='lafc'?'MLS 서부':c.league
  source.textContent=group+' · '+day.replaceAll('-','.')+' 기준 ↗'
  record.replaceChildren()
  for(const [title,val] of [['순위',games?rank+'위':'–'],['경기',games],['승점',points],['득실',diff>0?'+'+diff:diff]]){
   const stat=node('span','',title);stat.append(node('b','',val));record.append(stat)
  }
 }
 if(c.departed)source.textContent='구단 기록 ↗'
 else drawRank(c.rank,c.day||'2026-12-15')
 window.ccPulse?.club(main,id)
 // Accept a newer table only when it belongs to the same regular season and identifies the same club.
 if(c.uid&&!c.departed&&id!=='lafc'&&!c.code.startsWith('kor.')){
  fetch('https://site.api.espn.com/apis/v2/sports/soccer/'+c.code+'/standings',{signal:AbortSignal.timeout(6000),credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():null).then(d=>{
   const season=window.ccSeason34?.[c.code]?.season?.slice(0,4)||'2026'
   if(String(d?.season?.year)!==season||d.children?.length!==1)return
   const row=d.children[0].standings.entries.find(x=>String(x.team.id)===c.uid)
   const v=['rank','gamesPlayed','points','pointDifferential'].map(k=>row?.stats.find(s=>s.name===k)?.value)
   if(!v.every(Number.isInteger)||v[0]<1||v[1]<=c.rank[1]||v[1]>50||v[2]>v[1]*3)return
   drawRank(v,new Date(Date.now()+32400000).toISOString().slice(0,10))
  }).catch(()=>{})
 }
 const board=main.querySelector('.board'),members=node('div','members30'),news=node('section','box club-news30')
 board.before(members);board.after(news);news.hidden=true
 let roster=window.ccTeamPlayers||[],photos
 function fill(){
  const players=roster.filter(p=>p.club===c.name&&/^[a-z-]+$/.test(p.id))
  members.replaceChildren()
  for(const p of players){
   const a=link('/players/'+p.id+'/','','profile30')
   const portrait=photos?.portrait(p.id)||node('span','pos30',p.pos)
   const stats=node('div')
   stats.append(node('b','',p.name),node('small','',p.season+' 정규리그 · '+(p.starts+p.subs)+'경기 '+p.goals+'골 '+p.assists+'도움'))
   a.append(portrait,stats,node('span','','↗'));members.append(a)
  }
  const seen=new Set(),stories=follow.stories(c,players)
  news.replaceChildren(node('h2','','관련 기사'))
  for(const n of stories){
   if(seen.has(n.url))continue
   seen.add(n.url)
   const a=link(n.url,'','club-story30')
   a.dataset.published=n.date
   a.append(node('small','',n.date.replaceAll('-','.')+' · '+n.source),node('strong','',window.ccNewsTitle(n.title)+' ↗'))
   news.append(a)
   if(seen.size===4)break
  }
  news.hidden=!seen.size
 }
 document.addEventListener('cc-home-photos',e=>{photos=e.detail;fill()})
 document.addEventListener('cc-club-players',e=>{roster=e.detail;fill()})
 fill()
 for(const side of main.querySelectorAll('[data-side]')){
  const other=clubs[side.dataset.side]
  if(other)side.prepend(mark(other.name))
 }
 if(c.form&&board.querySelector('.convert')){
  const wrap=node('details','club-time30')
  board.before(wrap);wrap.append(node('summary','','공식 일정과 한국시간 변환'),board)
 }
 if(c.recent){
  const fixtures=node('section','box club-games30'),results=node('section','box club-games30')
  const base='https://www.theguardian.com/football/'+c.path+'/'
  const render=()=>{
   fixtures.replaceChildren(node('h2','','다음 리그 경기 · 한국시간'))
   for(const [when,against,venue] of follow.next(c,[])){
    const r=node('div','next30')
    r.append(node('time','',when.slice(0,10).replaceAll('-','.')),node('b','',when.slice(11,16)),node('strong','',against),node('small','',venue))
    fixtures.append(r)
   }
   if(fixtures.childElementCount===1)fixtures.append(node('p','','다음 경기는 리그 일정에서 확인해 주세요.'))
   fixtures.append(link(base+'fixtures','일정 출처 ↗'))
  }
  render();window.addEventListener('pageshow',render);document.addEventListener('visibilitychange',render)
  results.append(node('h2','','최근 리그 5경기'),node('small','','현지 날짜 · '+c.name+' 점수 먼저'))
  for(const [date,opp,score] of c.recent){
   const [a,b]=score.split('–').map(Number),result=a>b?'승':a<b?'패':'무'
   const r=node('div','score')
   r.append(node('time','',date.slice(5).replace('-','.')),node('div','',opp),node('b','',score),node('em',a>b?'win':a<b?'loss':'draw',result))
   results.append(r)
  }
  results.append(link(base+'results','2026.12.15 기준 · 결과 출처 ↗'))
  const group=node('div','pair30');group.append(fixtures,results);board.before(group)
  const detail=node('details','club-time30');board.before(detail)
  detail.append(node('summary','','공식 일정과 한국시간 변환'),board)
 }
})()

;(async()=>{
 const main=document.querySelector('main[data-team]'),slug=main?.dataset.team,c=window.ccClubs30?.[slug]
 if(!c||!main.querySelector('.intro'))return
 const mk=(tag,value='',cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e}
 const file=/^(?:eng|ger|ita|esp|fra)\.1$|^kor\.[12]$/.test(c.code)?c.code:'other'
 const part=mk('section','','box club41')
 const data=async(group)=>{
  const path='teams/data41/'+group+'.json'
  for(const url of ['/'+path,'https://raw.githubusercontent.com/yyyy0124-cyber/chukguchanggo/main/'+path]){
   try{
    const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)})
    if(!r.ok)continue
    const d=(await r.json())[slug]
    if(d?.roster?.length&&/^\d+$/.test(d.id)&&(/githubusercontent/.test(url)||Date.now()-Date.parse(d.day+'T00:00:00+09:00')<36*36e5))return d
    if(d?.roster?.length)part._backup=d
   }catch{}
  }
  return part._backup
 }
 const d=await data(c.rosterCode||file)||file!=='other'&&await data('other')
 if(!d)return
 const groups={coach:'감독',keepers:'골키퍼',defenders:'수비수',midfielders:'미드필더',attackers:'공격수'}
 const members=d.roster.filter(p=>p[0]!=='coach'),injuries=members.filter(p=>p[3])
 const tabs=mk('div','','tabs41'),body=mk('div','','body41'),source=mk('a',d.day+' · 풋몹 ↗')
 source.href='https://www.fotmob.com/teams/'+d.id+'/squad';source.target='_blank';source.rel='noopener noreferrer'
 const heading=mk('div','','header41');heading.append(mk('h2','구단 정보'),source)
 part.append(heading,tabs,body)
 if(file!=='other'){
  const cup=mk('a','이 구단의 컵대회 일정·결과 →')
  cup.href='/live/?cup=all&club='+encodeURIComponent(window.ccKo44(c.name))
  part.append(cup)
 }
 function row(a,b,last){
  const e=mk('div','','row41')
  e.append(mk('small',a),mk('b',b),mk('span',last));body.append(e)
 }
 function when(v){
  const t=/^(Early|Mid|Late) (\w+) (\d{4})$/.exec(v)
  if(t)return t[3]+'년 '+(new Date(t[2]+' 1, 2026').getMonth()+1)+'월 '+({Early:'초',Mid:'중순',Late:'말'})[t[1]]
  return ({'About 1-2 weeks':'약 1~2주','Doubtful':'출전 불투명','A few weeks':'수 주','Back in training':'훈련 복귀','Out for season':'시즌 아웃','Day to day':'경과 관찰','Unknown':'미정'})[v]||v
 }
 function show(i){
  Array.from(tabs.children).forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
  body.replaceChildren()
  if(!i){
   const stats=mk('div','','stats41')
   const r=window.ccSeason34?.[file]?.table?.[slug]
   if(r?.length>=10&&r[1]===r[5]+r[6]+r[7]){
    const record=mk('div','','record47')
    record.append(mk('b',r[1]+'경기 · '+r[5]+'승 '+r[6]+'무 '+r[7]+'패'),mk('span',r[8]+'득점 '+r[9]+'실점'))
    body.append(record)
   }
   if(!c.departed&&r?.[1]!==0)d.stats.forEach((v,j)=>{
    if(!Number.isFinite(v))return
    const e=mk('div')
    e.append(mk('small',['경기당 득점','경기당 실점','평균 점유율','무실점 경기','기대득점','기대실점','경기당 유효슈팅','경기당 패스 성공'][j]),mk('b',v+(j===2?'%':'')))
    stats.append(e)
   })
   if(stats.childElementCount)body.append(stats, mk('small','소속 리그 기준 · 기대득점과 기대실점은 누적 수치'))
  }else if(i===1){
   const input=mk('input');input.type='search';input.placeholder='이름 또는 등번호';input.setAttribute('aria-label','선수단 검색')
   const filter=mk('div','','tabs41 roles47')
   filter.setAttribute('role','group');filter.setAttribute('aria-label','포지션 필터')
   let selected=''
   for(const [key,label] of Object.entries({'':'전체',keepers:'GK',defenders:'DF',midfielders:'MF',attackers:'FW'})){
    const count=key?members.filter(p=>p[0]===key).length:members.length
    const b=mk('button',label+(key?' '+count:''));b.type='button'
    b.setAttribute('aria-label',(groups[key]||'전체')+' '+count+'명')
    b.setAttribute('aria-pressed',String(!key))
    b.onclick=()=>{
     selected=key
     for(const item of filter.children)item.setAttribute('aria-pressed',String(item===b))
     input.oninput()
    }
    filter.append(b)
   }
   body.append(input,filter)
   const results=mk('div');body.append(results)
   input.oninput=()=>{
    const term=input.value.toLowerCase().trim()
    results.replaceChildren()
    for(const [group,title] of Object.entries(groups)){
     if(selected&&group!==selected)continue
     const squad=d.roster.filter(([role,no,name])=>role===group&&(!term||name.toLowerCase().includes(term)||window.ccPlayerName?.(name)?.includes(term)||String(no??'')===term))
     if(!squad.length)continue
     results.append(mk('h3',title+' · '+squad.length))
     for(const [,no,name,injury] of squad){
      const e=mk('div','','row41')
      e.append(mk('small',no??'–'),mk('b',window.ccPlayerName?.(name)||name),mk('span',injury?'부상 정보':''))
      results.append(e)
     }
    }
    if(!results.childElementCount)results.append(mk('p','일치하는 선수가 없습니다.'))
   }
   input.oninput()
  }else if(i===2){
   if(injuries.length)body.append(mk('p','자료 확인일 기준 예상 복귀 시점입니다. 실제 출전 여부는 경기 명단에서 확인하세요.'))
   else body.append(mk('p','등록된 부상 정보가 없습니다.'))
   for(const [,no,name,v] of injuries)row(no??'–',window.ccPlayerName?.(name)||name,when(v))
  }else{
   if(!d.moves.length)body.append(mk('p','제공된 최근 이적 기록이 없습니다.'))
   for(const [day,mode,name,club] of d.moves)row(mode?'방출':'영입',window.ccPlayerName?.(name)||name,day.slice(2).replaceAll('-','.')+(club?' · '+club:''))
   const a=mk('a','이적시장 보기 →');a.href='/transfer/?squad='+encodeURIComponent(slug);body.append(a)
  }
 }
 for(const [i,title] of ['기록','선수단 '+members.length,'부상 '+injuries.length,'이적'].entries()){
  const b=mk('button',title);b.type='button';b.onclick=()=>show(i);tabs.append(b)
 }
 const panel=mk('details','','team43')
 panel.append(mk('summary','선발 명단과 최근 전적'))
 part.append(panel)
 let ticket=0
 panel.ontoggle=async()=>{
  if(!panel.open)return
  const pass=++ticket
  const slot=mk('div','명단을 확인하고 있습니다.')
  panel.replaceChildren(panel.firstChild,slot)
  const load=url=>fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(5500)}).then(r=>r.ok?r.json():{}).catch(()=>({}))
  const league=window.ccPulse?.played(slug)||[]
  const [feed,history]=await Promise.all([load('/pulse/lineups.json'),league.length?load('/match/'+file+'.json'):{}])
  const side=r=>[r.a,r.b].findIndex(k=>k===slug||k===d.id)
  const records=Object.entries(feed).filter(([key,r])=>/^\d+$/.test(key)&&r?.source==='FotMob'&&side(r)>=0&&r.u?.endsWith('#'+key)).sort((a,b)=>b[1].t.localeCompare(a[1].t))
  const now=Date.now(),time=r=>Date.parse(r.t+':00+09:00')
  const starters=r=>(r.l||r.partialXI)?.[side(r)]
  const current=records.find(([,r])=>r.state!=='post'&&starters(r)&&time(r)>now-3*36e5&&time(r)<now+3*36e5&&now-Date.parse(r.checked)<20*60000)
  const teams=new Map()
  for(const [key,r] of records){
   if(r.state!=='post')continue
   const i=side(r)
   teams.set(key,{t:r.t,xi:starters(r),score:i?[...r.score].reverse():r.score,opp:r.names[1-i],url:'/match/?'+(r.c.startsWith('x')?'day='+key:'game='+key+(/^\d+$/.test(r.c)?'&cup='+r.c:''))})
  }
  for(const [key,[t,a,b,y]] of league){
   const i=+(b===slug),prev=teams.get(key)
   if(prev&&prev.t!==t)continue
   teams.set(key,{t,xi:prev?.xi||history[key]?.l?.[i],score:i?[...y].reverse():y,opp:window.ccClubs30[i?a:b].name,url:'/match/?game='+key})
  }
  const recent=[...teams.values()].sort((a,b)=>b.t.localeCompare(a.t)).slice(0,5)
  await Promise.all(recent.filter(x=>!x.xi&&/game=\d+$/.test(x.url)).map(async x=>{
   const key=x.url.split('=').pop()
   const g=window.ccPulse?.games[key]
   if(g&&!history[key])x.xi=(await load('/pulse/reports/'+key+'.json')).l?.[+(g[2]===slug)]
  }))
  if(pass!==ticket)return
  slot.replaceChildren()
  const valid=xi=>xi?.[1]?.length===11&&xi[1].every(v=>Array.isArray(v)&&v[1])
  const available=recent.filter(x=>valid(x.xi))
  const count=new Map()
  for(const x of available)for(const [,n] of x.xi[1])count.set(n,1+(count.get(n)||0))
  const injury=new Set(injuries.map(x=>x[2]))
  const value=x=>x.xi[1].reduce((sum,[,n])=>sum+(count.get(n)||0)-(injury.has(n)?6:0),0)
  const likely=available.slice().sort((a,b)=>value(b)-value(a))[0]
  const official=current&&starters(current[1])
  const confirmed=valid(official)
  const xi=confirmed?official:likely?.xi
  if(xi){
   const [shape,players]=xi
   const planned=available.length>=2&&now-Date.parse(available[0].t+':00+09:00')<21*86400000
   const label=confirmed?'확정 선발':planned?'예상 선발':'최근 선발'
   slot.append(mk('h3',label+' · '+shape))
   slot.append(mk('small',confirmed?current[1].names[1-side(current[1])]+'전 · '+current[1].t.replace('T',' '):planned?'최근 '+available.length+'경기의 선발 빈도와 부상 정보를 반영한 기존 조합입니다. 실제 선발은 달라질 수 있습니다.':likely.t.slice(0,10)+' · '+likely.opp+'전 기준'))
   const field=mk('div','','pitch43')
   const lines=[1,...shape.split('-').map(Number)]
   let index=0
   for(const size of (lines.every(x=>x>=1&&x<=5)&&lines.reduce((s,n)=>s+n,0)===11?lines:[1,4,4,2])){
    const line=mk('div')
    for(const [no,n] of players.slice(index,index+size)){
     const item=mk('span')
     const risk=!confirmed&&injury.has(n)
     item.append(mk('b',no||'–'),mk('small',window.ccPlayerName?.(n)||n))
     if(risk)item.append(mk('em','부상 정보'))
     line.append(item)
    }
    field.append(line);index+=size
   }
   slot.append(field)
    if(available.length){
     const counts=new Map(),shapes=mk('div','','shapes71')
     for(const {xi:[system]} of available)if(system)counts.set(system,(counts.get(system)||0)+1)
     for(const [system,total] of [...counts].sort((a,b)=>b[1]-a[1])){
      const row=mk('div'),meter=mk('meter')
      meter.max=available.length;meter.value=total;meter.setAttribute('aria-label',system+' 사용 횟수')
      row.append(mk('b',system),meter,mk('small',total+'경기'));shapes.append(row)
     }
     if(counts.size)slot.append(mk('h3','최근 '+available.length+'경기 선발 포메이션'),shapes)
    }
  }else slot.append(mk('p','확인된 선발 명단이 없습니다.'))
  if(recent.length){
   const win=recent.filter(x=>x.score[0]>x.score[1]).length,draw=recent.filter(x=>x.score[0]===x.score[1]).length
   slot.append(mk('h3','최근 수집 경기 · '+win+'승 '+draw+'무 '+(recent.length-win-draw)+'패'))
   for(const x of recent){
    const a=mk('a','','form43');a.href=x.url;a.classList.add('spResult');a.dataset.kick=x.t
    a.append(mk('small',x.t.slice(5,10).replace('-','.')),mk('span',x.opp),mk('b',x.score.join(' – ')),mk('strong',x.score[0]===x.score[1]?'무':x.score[0]>x.score[1]?'승':'패'))
    slot.append(a)
   }
  }else if(c.recent?.length){
   slot.append(mk('h3','최근 리그 경기'))
   for(const [date,opp,y] of c.recent.slice(0,5)){
    const row=mk('div','','form43');row.append(mk('small',date.slice(5)),mk('span',opp),mk('b',y));slot.append(row)
   }
  }
  if(injuries.length)slot.append(mk('small','부상 정보 · '+injuries.map(x=>window.ccPlayerName?.(x[2])||x[2]).join(', ')))
 }

 show(0);main.querySelector('.intro').after(part)
 part.clubData={d,show,when}
 document.dispatchEvent(new Event('cc-team-squad'))
 if(window.ccCupBook){
  const book=window.ccCupBook
  const holder=mk('section','','box scheduleCup'),tools=mk('div','','scheduleTools'),list=mk('div')
  const trend=mk('div','','club99')
  holder.append(mk('h2','구단 통합 일정'),tools,trend,list)
  let span=5,unmasked=false
  const guard=()=>{
   try{return JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on===true}catch{return false}
  }
  let protected99=guard(),snapshot=[]
  function summary(rows){
   snapshot=rows
   trend.replaceChildren()
   if(!rows.length)return
   if(protected99&&!unmasked){
    const reveal=mk('button','최근 경기 흐름 보기')
    reveal.onclick=()=>{unmasked=true;summary(rows)}
    trend.append(reveal);return
   }
   const menu=mk('div','','tabs41')
   for(const size of [5,10]){
    const b=mk('button','최근 '+size+'경기')
    b.setAttribute('aria-pressed',String(span===size))
    b.onclick=()=>{span=size;summary(rows);trend.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
    menu.append(b)
   }
   const games=rows.slice(-span)
   const win=games.filter(g=>g.gf>g.ga).length,draw=games.filter(g=>g.gf===g.ga).length
   const strip=mk('div')
   strip.style.cssText='display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:10px 0'
   for(const g of games){
    const label=g.gf>g.ga?'승':g.gf===g.ga?'무':'패'
    const a=mk('a',label)
    a.href=g.href;a.title=g.t.slice(0,10)+' · '+book.matchText(g)
    a.setAttribute('aria-label',a.title+' · '+label)
    a.style.cssText='display:grid;align-content:center;text-align:center;min-height:50px;font-size:14px;border-radius:9px;background:var(--cc-soft);font-weight:800;color:var(--cc-fg);border-bottom:3px solid '+({승:'#109667',무:'#899398',패:'#d36553'})[label]
    a.append(mk('small',g.gf+'–'+g.ga));strip.append(a)
   }
   const total=k=>games.reduce((s,g)=>s+g[k],0)
   trend.append(menu,mk('h3',games.length+'경기 · '+win+'승 '+draw+'무 '+(games.length-win-draw)+'패'),
    mk('p',total('gf')+'득점 · '+total('ga')+'실점 · 무실점 '+games.filter(g=>g.ga===0).length+'경기'),strip,
    mk('small','왼쪽 위부터 시간순 · '+c.name+' 기준 · 승부차기 제외'))
  }
  function cover(on){protected99=on;unmasked=false;summary(snapshot)}
  document.addEventListener('cc-spoiler',e=>cover(e.detail))
  addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')cover(guard())})
  part.after(holder)
  const leagues={'47':'프리미어리그','87':'라리가','54':'분데스리가','55':'세리에 A','53':'리그 1','9080':'K리그1','9116':'K리그2','42':'챔피언스리그','73':'유로파리그','130':'MLS','223':'J1리그'}
  async function load(){
   tools.replaceChildren()
   list.replaceChildren(mk('p','경기 일정을 확인하고 있어요.'))
   const [season,cups]=await Promise.all([book.request('/teams/data41/season47/calendar.json').catch(()=>null),book.load().catch(()=>null)])
   const rows=book.fixtures(cups||{},teams=>teams.some(t=>t[1]===slug))
   for(const [id,comp] of Object.entries(season||{})){
    for(const [t,home,away,score,mid] of comp.games){
     if(String(home)!==d.id&&String(away)!==d.id)continue
     const names=[home,away].map(key=>window.ccKo44(comp.teams[key]))
     rows.push({t,mid,id,score,names,homeSide:String(home)===d.id,league:leagues[id],href:'/match/?'+(window.ccPulse?.games?.[mid]?'game=':'fixture=')+mid})
    }
   }
   rows.sort((a,b)=>a.t.localeCompare(b.t))
   main.nextClubGame=rows.find(g=>!g.score&&g.t.length>=16&&Date.parse(g.t.slice(0,16)+':00+09:00')>Date.now())
   main.dispatchEvent(new Event('cc-next-game'))
   const select=mk('select'),up=mk('button','예정'),done=mk('button','결과')
   select.setAttribute('aria-label','통합 일정 대회 선택')
   select.add(new Option('전체 대회',''))
   for(const [id,league] of new Map(rows.map(x=>[x.id,x.league])))select.add(new Option(league,id))
   tools.append(select,up,done)
   let completed=false,limit=5
   function draw(auto){
    const subset=rows.filter(g=>!select.value||g.id===select.value)
    const seen=new Set(),past=[]
    for(const g of subset){
     if(!/^\d+[-–]\d+$/.test(g.score)||seen.has(String(g.mid)))continue
     const side=g.homeSide??(g.teams?.[0]?.[1]===slug?true:g.teams?.[1]?.[1]===slug?false:null)
     if(side==null)continue
     const [a,b]=g.score.split(/[-–]/).map(Number)
     past.push({...g,gf:side?a:b,ga:side?b:a});seen.add(String(g.mid))
    }
    summary(past)
    if(auto)completed=!subset.some(g=>!g.score)
    const selected=subset.filter(g=>!!g.score===completed)
    if(completed)selected.reverse()
    up.setAttribute('aria-pressed',String(!completed));done.setAttribute('aria-pressed',String(completed))
    list.replaceChildren()
    if(!season||!cups){
     const retry=mk('button','일부 일정 다시 불러오기')
     retry.onclick=load;list.append(retry)
    }
    for(const g of selected.slice(0,limit)){
     const row=mk('a')
     row.href=g.href
     row.append(mk('small',g.t.slice(0,10).replaceAll('-','.')+' '+(g.t.slice(11)||'시간 미정')+' · '+g.league+(g.stage?' '+g.stage:'')),mk('b',book.matchText(g)))
     row.dataset.kick=g.t;row.classList.add('spTeamRow')
     list.append(row)
    }
    if(!selected.length&&season&&cups)list.append(mk('p',completed?'등록된 결과가 없습니다.':'등록된 예정 경기가 없습니다.'))
    if(selected.length>limit){
     const more=mk('button','경기 더 보기')
     more.onclick=()=>{const old=limit;limit+=10;draw();list.querySelectorAll('a')[old]?.focus({preventScroll:true})}
     list.append(more)
    }
   }
   up.onclick=()=>{completed=false;limit=5;draw()}
   done.onclick=()=>{completed=true;limit=5;draw()}
   select.onchange=()=>{limit=5;draw(true)}
   if(!rows.length&&season&&cups){holder.remove();return}
   draw(true)
  }
  load()
 }

})()
