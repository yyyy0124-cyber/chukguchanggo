(async()=>{
 'use strict'
 const main=document.getElementById('detail33'),params=new URLSearchParams(location.search),clubs=window.ccClubs30
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const fetchData=async path=>{
  const r=await fetch(path,{signal:AbortSignal.timeout(9500)})
  if(!r.ok)throw Error()
  return r.json()
 }
 const side=(id,name=clubs[id]?.name)=> (id?'<a href="'+esc(window.ccPulse?.clubURL?.(id)||'/teams/'+id+'/')+'">':'<span>')+window.ccMark.match(name)+'<strong>'+esc(name)+'</strong>'+(id?'</a>':'</span>')
 const line=(a,label,b)=>'<div class="compare33"><b>'+esc(a)+'</b><span>'+label+'</span><b>'+esc(b)+'</b></div>'
 const date=t=>t.slice(0,10).replaceAll('-','.')
 const block=(title,html)=>'<section class="box"><h2>'+title+'</h2>'+html+'</section>'
 const url=(s,t)=>/^https:\/\/[a-z0-9.-]+\//i.test(s)?'<a rel="noopener noreferrer" target="_blank" href="'+esc(s)+'">'+t+' ↗</a>':''
 const team=n=>n&&Object.keys(clubs).find(i=>[clubs[i].name,clubs[i].short].includes(n))
 const profile=id=>'/players/'+(/^\d+$/.test(id)?'atlas/':'')+id+'/'
 const broadcast=r=>typeof r.broadcast==='string'?r.broadcast:r.broadcast?.name?
  ({official:'중계 확인 · ',league:'리그 중계사 · ',guide:'예상 중계 · '}[r.broadcast.type]||'중계 정보 · ')+r.broadcast.name:''
 const recordLabel=r=>broadcast(r)?'<span class="record-tv"'+(r.broadcast?.type==='league'?' data-league':'')+'>'+esc(broadcast(r))+'</span>':esc(r.status||'')
 let selected
 const form=list=>list.map(([d,name,x,y])=>'<div class="r33"><time>'+d.slice(5).replace('-','.')+'</time><span>'+esc(name)+'</span><b>'+x+'–'+y+'</b><i data-out="'+(x>y?'승':x<y?'패':'무')+'">'+(x>y?'승':x<y?'패':'무')+'</i></div>').join('')
 const layout=(l,t,x,y,score,venue,matchId)=>{
  document.title=x[1]+' vs '+y[1]+' · '+l+' | 축구창고'
  main.innerHTML='<article class="hero33"><div class="league44">'+esc(l)+'<span id="state44" role="status">'+(score==='VS'?'경기 예정':'경기 종료')+'</span></div><div class="duo33">'+side(...x)+'<b>'+esc(score)+'</b>'+side(...y)+'</div><small>'+date(t)+(t.length>=16?' · '+t.slice(11,16)+' 한국시간':'')+(venue&&!(venue==='한국시간'&&t.length>=16)?' · '+esc(venue==='Stadio Giuseppe Meazza'?'주세페 메아차 스타디움':window.ccKo44?.(venue)||venue):'')+'</small></article>'
  const hero=main.querySelector('.hero33')
  hero.dataset.kick=t
  hero.dataset.pair=x[1]+' vs '+y[1]
  hero.dataset.phase=score==='VS'?'pre':'post'
  if(matchId)hero.dataset.matchId=matchId
  if(x[0]&&y[0]&&x[0]!==y[0]&&clubs[x[0]]&&clubs[y[0]]&&![x[0],y[0]].some(id=>/^club-\d+$/.test(id))){
   const nav=document.createElement('nav')
   nav.className='rivals140'
   nav.setAttribute('aria-label','두 팀의 맞대결')
   const link=(href,text)=>{const a=document.createElement('a');a.href=href;a.textContent=text;nav.append(a)}
   link('/teams/compare/?left='+encodeURIComponent(x[0])+'&right='+encodeURIComponent(y[0]),'홈·원정 성적 비교')
   hero.after(nav)
   if(matchId)fetchData('/records/rematches140.json').then(data=>{
    const prior=data.current?.[matchId],next=data.older?.[matchId]
    if(prior?.[0]===t&&prior[3]===[x[0],y[0]].sort().join('--')&&/^\/(?:news\/[\da-z-]+|records\/matches\/\d+)\/$/.test(prior[2])){
     link(prior[2],date(prior[1])+' 맞대결 '+(prior[2].startsWith('/news/')?'해설':'기록'))
    }
    if(next?.[0]===t&&/^\d+$/.test(next[1])&&Date.parse(next[2]+':00+09:00')>Date.now())link('/match/?fixture='+next[1],'다음 맞대결 · '+date(next[2]))
   }).catch(()=>{})
  }
  if(matchId)document.dispatchEvent(new Event('cc-match-hero'))
  if(selected)hero.dataset.roster=selected.id
  if(!matchId&&selected)window.ccMatchPicks?.detail?.()
  if(score==='VS'&&t.length>=16){
   const badge=main.querySelector('#state44')
   badge.dataset.start67=t.slice(0,16)
   badge.dataset.kind='pre'
   if(Date.parse(badge.dataset.start67+':00+09:00')<=Date.now()){
    badge.textContent=window.ccDay?.pending(badge.dataset.start67)||'결과 확인 중'
    badge.dataset.kind='wait'
   }
  }
  if(matchId)window.ccStories?.matchStory?.(main,{matchId,t,home:x[1],away:y[1],score})?.catch(()=>{})
 }
 const links='<nav class="near33"><a href="/#matches">일정·순위</a><a href="/players/schedule/">해외파 일정</a><a href="/teams/">구단 찾기</a></nav>'
 try{
  function watchExtra(key,r){
   const pair=(id,name)=>[Object.hasOwn(clubs,id)?id:
    Object.keys(clubs).find(s=>clubs[s].team166===String(id))||team(name),name]
   layout(r.league,r.t,pair(r.a,r.names[0]),pair(r.b,r.names[1]),r.score.join(' – ')||'VS','',key)
   main.querySelector('.hero33').dataset.matchId=key
   main.insertAdjacentHTML('beforeend',block('선발 명단','<p>'+(r.state==='post'?'선발 명단 자료가 없습니다.':'공식 선발 발표를 기다리고 있습니다.')+'</p>')+'<p class="note33">'+url('https://www.fotmob.com'+r.u,'풋몹 경기 정보')+'</p>'+links)
   window.ccLineups?.bind(key,[r.t,r.a,r.b,r.state==='post'?r.score:[],r.c,'',r.u],r.names)
   window.ccDay?.bind(key)
  }
  async function clubFixture(key){
   // A club can publish its fixtures before they reach the live or player feed.
   const picks=window.ccMatchPicks
   let book=picks?.schedule||await window.ccDates165?.load()
   if(!book?.clubFixtures?.includes(key)&&!picks?.schedule)
    book=await fetchData('/teams/data41/subscriptions/index.json').catch(()=>null)
   book=picks?.schedule||book
   if(!book?.clubFixtures?.includes(key)||!Array.isArray(book.events?.[key]))return false
   const [time,a,b,code,flag,title]=book.events[key]
   const names=title?.split(' vs '),day=time?.slice(0,10)
   const state=flag||(time?.length===10?'tbd':'')
   if(!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d)?$/.test(time)||state&&!window.ccDates165?.stateText(state)||
      !a||!b||a===b||names?.length!==2||!names.every(Boolean))return false
   const slug=id=>{const s=book.teams?.[id]?.[1];return s&&Object.hasOwn(clubs,s)?s:null}
   const sides=[a,b].map((id,i)=>[slug(id),names[i]])
   const clubsHere=[a,b].filter(id=>clubs[slug(id)]?.team166===id)
   if(!clubsHere.length)return false
   if(!picks?.schedule)picks?.calendar(book)
   const live=await window.ccDay?.lookup(key,!state&&Date.parse(time+':00+09:00')<=Date.now())
   const exact=live&&[a,slug(a)].includes(live.a)&&[b,slug(b)].includes(live.b)
   if(exact&&live.state!=='pre'){
    watchExtra(key,live)
    return true
   }
   layout(book.leagues?.[code]||code,state?day:time,...sides,'VS','',key)
   if(!state&&exact&&live.t===time){
    window.ccDay.bind(key)
    if(live.u)window.ccLineups?.bind(key,[time,a,b,[],live.c,'',live.u],names)
   }
   const nav=document.createElement('nav')
   nav.className='rivals140'
   nav.setAttribute('aria-label','구단과 선수 일정')
   const add=(href,text)=>{
    const link=document.createElement('a');link.href=href;link.textContent=text;nav.append(link)
   }
   for(const id of clubsHere)add('/records/schedule/'+slug(id)+'/',clubs[slug(id)].name+' 일정·결과')
   main.insertAdjacentHTML('beforeend',links)
   main.querySelector('.hero33').after(nav)
   const people=await fetchData('/players/coverage.json').catch(()=>null)
   for(const p of people?.players||[]){
    const team=book.players?.[p.id]
    if(!/^\d+$/.test(p.id)||!clubsHere.includes(team)||team!==String(p.team)||
       ['pending','out_of_contract'].includes(p.registration?.status)||
       (book.playerSince?.[p.id]||p.registration?.since||'')>day||
       (book.playerUntil?.[p.id]||p.registration?.until||'9999-12-31')<day)continue
    add('/players/schedule/?player='+p.id+'&date='+day+(state?'&view=changes':''),p.name+' 경기 일정')
   }
   return true
  }
  async function archivedMatch(key,competition){
   // Use the match index rather than guessing the season from today's date.
   const root='/teams/data41/season47/archive/'
   const index=await fetchData(root+'index.json')
   const matches=Object.keys(index).filter(k=>/^\d+-\d{4}(?:-\d{4})?$/.test(k)&&
    (!competition||k.startsWith(competition+'-'))&&Array.isArray(index[k])&&index[k].some(id=>String(id)===key))
   if(!matches.length&&params.has('fixture')&&/^\d{1,16}$/.test(key)){
    // The published club list rolls forward after full time. Preserve saved URLs.
    const r=await window.ccDay?.lookup(key,true)
    if(r&&r.state!=='pre'&&Object.values(clubs).some(c=>c.team166&&[r.a,r.b].includes(c.team166)))
     return watchExtra(key,r)
   }
   if(matches.length!==1)throw Error()
   const file=matches[0],code=file.split('-')[0],title=window.ccFan51.names[code]
   const {calendar:d,cup,state}=await fetchData(root+file+'.json')
   const g=d.games.find(row=>String(row[4])===key)
   if(!title||file!==code+'-'+d.season.replace('/','-')||!g||!/^\d{1,2}-\d{1,2}$/.test(g[3]))throw Error()
   const [t,a,b,score]=g
   if(!d.teams[a]||!d.teams[b]||String(a)===String(b))throw Error()
   const row=cup?.games.find(r=>r[5].endsWith('#'+key)&&r[0]===t&&r[1]===String(a)&&r[2]===String(b))
   const pair=id=>{
    const slug=cup?.teams[id]?.[1]||Object.keys(state?.members||{}).find(s=>String(state.members[s][0])===String(id))
    return [slug&&clubs[slug]?slug:team(d.teams[id]),d.teams[id]]
   }
   layout(title+' · '+d.season,t,pair(a),pair(b),score.replace('-',' – '),row?.[4]==='final'?'결승':'',key)
   if(row)main.insertAdjacentHTML('beforeend','<p class="note33">'+url('https://www.fotmob.com'+row[5],'풋몹 경기 정보')+'</p>')
   main.insertAdjacentHTML('beforeend',links)
   window.ccFan51?.preview(key,main,{code,d,g})
  }
  if(params.has('fixture')){
   const key=params.get('fixture')
   if(!/^\d+$/.test(key))throw Error()
   const item=await window.ccFan51.find(key).catch(()=>null)
   if(!item){
    if(await clubFixture(key))return
    return await archivedMatch(key)
   }
   const {g,d,code}=item
   if(window.ccPulse?.games?.[key]){
    location.replace('/match/?game='+key);return
   }
   if(['42','73','130','223'].includes(code)){
    const cup=(await fetchData('/pulse/cups.json').catch(()=>null))?.[code]
    if(cup?.games.some(x=>x[5].split('#').pop()===key)){location.replace('/match/?game='+key+'&cup='+code);return}
   }
   const slug=id=>item.slugs.get(String(id))||null
   layout(window.ccFan51.names[code],g[0],[slug(g[1]),d.teams[g[1]]],[slug(g[2]),d.teams[g[2]]],g[3]||'VS','한국시간',key)
   main.insertAdjacentHTML('beforeend',links)
   window.ccFan51.preview(key,main,item)
   return
  }
  if(params.has('day')){
   const k=params.get('day'),r=await window.ccDay?.lookup(k,true)
   if(!r)return await archivedMatch(k)
   return watchExtra(k,r)
  }
  if(params.has('cup')){
   const code=params.get('cup'),key=params.get('game')
   const title={'42':'챔피언스리그','73':'유로파리그','130':'MLS','223':'J1리그'}[code]
   if(!/^\d+$/.test(key)||!/^([0-9]+)$/.test(code)||!title)throw Error()
   const d=(await fetchData('/pulse/cups.json'))[code]
   const row=d.games.find(g=>g[5].split('#').pop()===key)
   if(!row){
    const item=await window.ccFan51.find(key)
    if(item?.code===code)return location.replace('/match/?fixture='+key)
    return await archivedMatch(key,code)
   }
   const [t,a,b,y,r,u]=row
   const pair=id=>[clubs[d.teams[id][1]]?d.teams[id][1]:null,d.teams[id][0]]
   layout(title,t,pair(a),pair(b),y||'VS',r==='final'?'결승':'',key)
   main.insertAdjacentHTML('beforeend',block('선발 명단','<p>'+(y?'선발 명단 자료가 없습니다.':'공식 선발 발표를 기다리고 있습니다.')+'</p>')+'<p class="note33">'+url('https://www.fotmob.com'+u,'풋몹 경기 정보')+'</p>'+links)
   if(y?.length)window.ccCard40?.(main.querySelector('.hero33'),{kind:'경기 결과',title:pair(a)[1],other:pair(b)[1],sub:title,big:Array.isArray(y)?y.join(' – '):y,day:t.slice(0,10),line:'경기 종료'})
   window.ccDay?.bind(key,[t,a,b,y,code])
   window.ccFan51?.preview(key,main)
   window.ccLineups?.registerCup(code,d)
   if(!y&&window.ccLive?.games?.[key])window.ccLive.watch(key,window.ccLive.games[key])
   window.ccLineups?.bind(key,[t,a,b,y,code,r,u],[d.teams[a][0],d.teams[b][0]])
   return
  }
  const games={...await fetchData('/match/games.json?v=33').catch(()=>({})),...window.ccPulse?.games}
  let key=params.get('game'),player,record
  if(params.has('player')){
   const idParam=params.get('player'),when=params.get('date')
   if(!/^(?:[a-z-]+|\d+)$/.test(idParam)||!/^\d{4}-\d{2}-\d{2}$/.test(when))throw Error()
   const atlas=/^\d+$/.test(idParam)
   const ps=atlas?await window.ccExtraPlayers40():(window.ccPlayers44?await window.ccPlayers44('overseas'):(await fetchData('/players/overseas.json')).players)
   player=ps.find(p=>p.id===idParam)
   if(!player)throw Error()
   selected=player
   record=player.form?.games?.find(g=>g.date===when)||(player.latest?.date===when?player.latest:player.fixtures?.find(g=>g.kickoff.slice(0,10)===when))
   key=null
   const slug=atlas?'atlas/'+player.id:player.id
   let item=await window.ccDay?.byPlayer(slug,when)
   // Before a squad is published, match both registered sides to the player's fixture.
   if(!item&&record?.key&&record.kickoff&&!record.score){
    const mid=String(record.key),r=window.ccDay?.calendar97?.(mid)
    const side=['홈','원정'].indexOf(record.venue)
    if(r&&side>=0&&r.t===record.kickoff.slice(0,16)&&r.a===String(record.homeId)&&r.b===String(record.awayId)&&
       r.kr.some(p=>p[0]===side&&p[4]===slug)&&r.kr.some(p=>p[0]===1-side&&p[4]!==slug))item=[mid,r]
   }
   if(item){
    if(games[item[0]])key=item[0]
    else return watchExtra(...item)
   }
   if(!record&&!key)throw Error()
   if(!record)player=null
   const id=team(selected.club)
   key=key||Object.keys(games).find(k=>{
    const [t,a,b]=games[k]
    return t.startsWith(when)&&id&&[a,b].includes(id)&&((record.kickoff&&t===record.kickoff.slice(0,16))||team(record.opponent)===(id===a?b:a))
   })
   if(!key){
    const opponent=window.ccKo44?.(record.opponent)||record.opponent
    const away=record.venue==='원정'&&!record.score,sides=[[id,player.club],[team(opponent),opponent]]
    if(away)sides.reverse()
    layout(record.competition||player.league,record.kickoff||when,...sides,record.score||'VS',record.score?'소속팀 점수 먼저':record.venue||'한국시간')
    const who='<a href="'+profile(player.id)+'">'+esc(player.name)+' · 선수 기록 →</a>'
    main.insertAdjacentHTML('beforeend',block('경기 정보','<p>'+who+'</p><p>'+recordLabel(record)+(record.minutes!=null?' · '+esc(record.minutes)+'분':'')+(record.rating?' · 평점 '+esc(record.rating):'')+'</p>'+url(record.source||player.form?.source,'원문 보기')))
    const prior=(player.form?.games||[]).filter(g=>g.date<when).map(g=>[g.date,window.ccKo44?.(g.opponent)||g.opponent,...g.score.split(/\s*[–:-]\s*/).map(Number)]).filter(g=>g.length===4&&g.slice(2).every(Number.isInteger))
    if(prior.length)main.insertAdjacentHTML('beforeend',block('경기 전 소속팀 기록',form(prior)))
    main.insertAdjacentHTML('beforeend',links)
    return
   }
  }
  // The embedded fallback includes a few originally scheduled matches that
  // have since finished. Never use those blank scores as next season's games.
  const staticGame=games[key]&&!window.ccPulse?.games?.[key]
  const oldSeason=staticGame&&Number(window.ccSeason34?.[games[key][4]]?.season?.slice(0,4))>2026
  if(!Object.hasOwn(games,key)||oldSeason&&!games[key][3].length){
   if(!/^\d+$/.test(key))throw Error()
   const archived=await window.ccDay?.lookup(key,true)
   if(archived?.state==='post')return watchExtra(key,archived)
   const item=await window.ccFan51?.find(key)
   if(item)return location.replace('/match/?fixture='+key)
   return await archivedMatch(key)
  }
  const [t,a,b,score,c,r,path]=games[key],home={...clubs[a]},away={...clubs[b]},done=score.length>0
  for(const side of [home,away])side.name=window.ccKo44?.(side.name)||side.name
  const name=window.ccFan51?.names?.[window.ccFan51?.codes?.[c]]||home.league
  const league=r==='PO'?'K리그 승강 플레이오프':name+(/^[0-9]+$/.test(r)?' · '+r+'라운드':r==='regular'?'':' · 승격 플레이오프')
  const records=await fetchData('/match/'+c+'.json?v=36').catch(()=>({})),detail=records[key]||{}
  if(done&&!detail.l&&/^\d+$/.test(key)){
   try{Object.assign(detail,await fetchData('/pulse/reports/'+key+'.json'))}catch{}
  }
  if(window.ccPulse&&(!done||!detail.prior)){
   detail.prior=[a,b].map(i=>ccPulse.played(i,t).map(([,g])=>[g[0].slice(0,10),i===g[1]?g[2]:g[1],...(i===g[1]?g[3]:g[3].slice().reverse())]))
   if(!detail.h?.length)detail.h=Object.values(games).filter(g=>g[0]<t&&g[3].length&&g.slice(1,3).includes(a)&&g.slice(1,3).includes(b)).sort((x,y)=>y[0].localeCompare(x[0])).slice(0,5).map(g=>[g[0].slice(0,10),g[1]===a,...g[3]])
  }
  layout(league,t,[a,home.name],[b,away.name],done?score.join(' – '):'VS',detail.venue,key)
  if(done)window.ccCard40?.(main.querySelector('.hero33'),{kind:'경기 결과',title:home.name,other:away.name,sub:league,big:score.join(' – '),day:t.slice(0,10),line:'경기 종료'})
  let content=''
  if(player)content+='<div class="note33"><a href="'+profile(player.id)+'">'+esc(player.name)+' 기록 →</a>　'+recordLabel(record)+'</div>'
  const panels=[]
  const stats=Object.entries(detail.s||{}).map(([name,[x,y]])=>{
   const pct=(Number(x)+Number(y))?Number(x)/(Number(x)+Number(y))*100:50
   const suffix=name==='점유율'?'%':''
   return line(x+suffix,esc(name),y+suffix)+'<div class="g33"><i style="width:'+pct+'%"></i></div>'
  }).join('')
  if(stats)panels.push(['경기 기록',stats])
  else if(!oldSeason&&c===away.code&&c===home.code&&!home.departed&&!away.departed&&(home.rank[1]||away.rank[1]))panels.push(['리그 비교',[[0,'순위'],[1,'경기'],[2,'승점'],[3,'득실차']].map(([i,n])=>line(home.rank[i],n,away.rank[i])).join('')+'<small>'+date(home.day||'2026-12-15')+' 정규리그 기준</small>'])
  if(detail.h?.length){
   const records=detail.h.map(([d,isHome,x,y])=>[d,isHome?x:y,isHome?y:x])
   if(done&&score.length===2&&!records.some(([d])=>d===t.slice(0,10)))records.unshift([t.slice(0,10),...score])
   const wins=records.filter(([,x,y])=>x>y).length,draw=records.filter(([,x,y])=>x===y).length
   const scope=(done?'이 경기 포함 ':'이 경기 전 ')+'최근 '+records.length+'경기'
   panels.push(['상대 전적',line(home.name,scope,away.name)+line(wins+'승',draw+'무',records.length-wins-draw+'승')+records.map(([d,x,y])=>line(x,date(d),y)).join('')])
  }else panels.push(['상대 전적','<p>이 경기 전 두 팀의 맞대결 기록을 확인하지 못했습니다.</p>'])
  if(detail.prior?.length)panels.push(['경기 전 최근 5경기','<div class="pairs33">'+detail.prior.map((v,j)=>'<div><h3>'+esc((j?away:home).name)+'</h3>'+form(v.slice().reverse().map(([d,i,x,y])=>[d,clubs[i].name,x,y]))+'</div>').join('')+'</div>'])
  if(detail.l)panels.push(['선발 명단','<div class="squad33">'+detail.l.map(([shape,players],j)=>'<div><h3>'+esc((j?away:home).name)+'</h3><strong>'+esc(shape)+'</strong>'+players.map(([no,name])=>'<div><b>'+esc(no)+'</b>'+esc(window.ccPlayerName?.(name)||name)+'</div>').join('')+'</div>').join('')+'</div>'])
  else panels.push(['선발 명단','<p>'+(done?'확인된 선발 명단이 없습니다.':'공식 선발 발표를 기다리고 있습니다.')+'</p>'])
  content+='<nav class="near33">'+panels.map(([label],i)=>'<a href="#panel'+i+'">'+(label==='경기 전 최근 5경기'?'최근 5경기':label)+'</a>').join('')+'</nav>'
  content+=panels.map(([label,html],i)=>'<section id="panel'+i+'" class="box"><h2>'+label+'</h2>'+html+'</section>').join('')
  content+='<p class="note33">'+date(window.ccPulse?.games[key]?ccPulse.days[c]:'2026-12-15')+' 기준 · '+[url('https://www.fotmob.com'+path,'풋몹 경기 정보'),...(detail.sources||[]).map(([n,u])=>url(u,n))].join(' · ')+'</p>'
  main.insertAdjacentHTML('beforeend',content+links)
  // Some fixtures lack team stats, so the head-to-head panel has no fixed number.
  const h2h=main.querySelector('#panel'+panels.findIndex(([label])=>label==='상대 전적')+' h2')
  if(h2h){
   h2h.id='h2h'
   h2h.style.scrollMarginTop='110px'
   if(location.hash==='#h2h')requestAnimationFrame(()=>{
    if(h2h.getClientRects().length)h2h.scrollIntoView({block:'start'})
   })
  }
  if(!done)window.ccFan51?.preview(key,main)
  if(done&&detail.goals){
   const note=window.ccDay?.review?.([home.name,away.name],score,detail.goals.map(([minute,side,name,kind])=>[minute+'′',side,window.ccPlayerName?.(name)||name,kind]),detail.s?.['슈팅'])
   if(note){note.id='recap47';main.querySelector('.hero33').after(note)}
   if(note&&window.ccMatch76){
    const archive=document.createElement('section')
    archive.className='day38 box';archive.id='archive76'
    const events=detail.goals.map(([at,side])=>{
     const [m,extra=0]=String(at).split('+').map(Number)
     return [m,extra,side,'득점']
    })
    if(events.every(e=>Number.isFinite(e[0])))ccMatch76.analysis({state:'post',score,names:[home.name,away.name],complete:true,events,teamStats:detail.s},archive)
    if(archive.childElementCount)note.after(archive)
   }
  }
  window.ccReport36?.(detail,home.name,away.name)
  window.ccLive?.watch(key,games[key])
  window.ccGameExtras?.(key,games[key],detail,games,records)
  window.ccDay?.bind(key,games[key],detail.s)
  if(!detail.l)window.ccLineups?.bind(key,games[key],[home.name,away.name])
 }catch{
  const playerLinks=selected?'<nav class="near33"><a href="'+profile(selected.id)+'">'+esc(selected.name)+' 선수 기록</a><a href="/players/schedule/?player='+selected.id+'">소속팀 일정</a></nav>':''
  const id=params.get('day')||params.get('game')||params.get('fixture')
  let archived=false
  if(/^\d{1,16}$/.test(id)){
   try{
    const response=await fetch('/records/archive.json',{signal:AbortSignal.timeout(2400)})
    archived=response.ok&&Array.isArray((await response.json())[id])
   }catch{}
  }
  const url=archived?'/records/matches/'+id+'/':'/records/'
  const label=archived?'기록실에서 보기 →':'전체 기록실 보기 →'
  main.innerHTML=block(archived?'경기 상세를 불러오지 못했어요':'경기 정보를 불러오지 못했어요',
   '<nav class="near33 recover155"><a href="'+url+'">'+label+'</a><a href="'+esc(location.pathname+location.search)+'">다시 시도</a></nav>'+playerLinks+links)
 }finally{
  if(selected&&main.querySelector('.hero33')){
   const extra=document.createElement('nav')
   extra.className='near33 player64'
   extra.setAttribute('aria-label',selected.name+' 관련 기록')
   for(const [href,label] of [[profile(selected.id),'선수 기록'],['/players/schedule/?player='+selected.id,'경기 일정']]){
    if([...main.querySelectorAll('a')].some(a=>a.getAttribute('href')===href))continue
    const a=document.createElement('a')
    a.href=href;a.textContent=selected.name+' '+label;extra.append(a)
   }
   if(extra.childElementCount)main.querySelector('.hero33').after(extra)
  }

 }
})()

// Match shortcuts follow the available data, including late lineup releases.
;(()=>{
 const root=document.getElementById('detail33')
 if(!root)return
 const nav=document.createElement('nav')
 nav.className='jump44';nav.setAttribute('aria-label','경기 상세 바로가기')
 function refresh(){
  const hero=root.querySelector('.hero33'),report=root.querySelector('#report38')
  if(!hero)return
  const goals=root.querySelector('#events36')
  if(goals&&goals.hidden!==!!report?.querySelector('.scorer38'))goals.hidden=!!report?.querySelector('.scorer38')
  const old=root.querySelector('.near33 a[href^="#panel"]')?.parentElement
  if(old&&old.hidden!==!!report)old.hidden=!!report
  if(!report){nav.remove();return}
  const items=[]
  function add(label,el){
   if(!el)return
   if(!el.id)el.id='jump44-'+(el.dataset.slot||items.length)
   items.push([label,el.id])
  }
  const slot=k=>report.querySelector('[data-slot="'+k+'"]')
  add('요약',report)
  add('경기 분석',slot('analysis'))
  add('주요 장면',slot('events'))
  add('전술',root.querySelector('.board36')?.parentElement)
  add('평점',slot('ratings'))
  add('슈팅',slot('shots'))
  add('선수 기록',slot('individual'))
  add('결장',slot('out'))
  for(const link of old?.querySelectorAll('a')||[]){
   if(link.textContent==='선발 명단'&&(hero.querySelector('.link37')||root.querySelector('.board36')))continue
   add(link.textContent,document.getElementById(link.hash.slice(1)))
  }
  const key=JSON.stringify(items)
  if(key!==nav.dataset.key){
   nav.dataset.key=key
   nav.replaceChildren(...items.map(([label,id])=>{
    const a=document.createElement('a');a.href='#'+id;a.textContent=label
    a.onclick=()=>{
     const target=document.getElementById(id)
     if(!target)return
     if(target.tagName==='DETAILS')target.open=true
     for(const b of nav.children)b.removeAttribute('aria-current')
     a.setAttribute('aria-current','location')
     requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))
    }
    return a
   }))
  }
  if(items.length<2){nav.remove();if(old)old.hidden=false}
  else if(hero.nextElementSibling!==nav)hero.after(nav)
 }
 const observer=new MutationObserver(refresh)
 observer.observe(root,{childList:true,subtree:true})
 refresh()
})()
