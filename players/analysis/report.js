// All values come from the same verified game. A missing stat is never a zero.
;(()=>{
 'use strict'
 const $=id=>document.getElementById(id)
 const root=$('report127'),players=$('player127'),games=$('game127'),choose=$('choose127')
 const el=(tag,txt,cls)=>{
  const e=document.createElement(tag)
  if(txt!=null)e.textContent=txt
  if(cls)e.className=cls
  return e
 }
 const link=(title,href,cls)=>{
  const a=el('a',title,cls)
  a.href=href
  return a
 }
 const page=(id,game)=>'/players/analysis/?'+new URLSearchParams(game?{player:id,game}:{player:id})
 const profile=p=>'/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/'
 const local=href=>typeof href==='string'&&/^\/(?:match\/\?|records\/matches\/\d+\/)[^\\\s]*$/.test(href)
 function external(title,href){
  try{
   const u=new URL(href)
   if(u.protocol!=='https:'||u.username||u.password)return
   if(u.origin==='https://chukguchanggo.com'&&u.pathname.startsWith('/news/'))return link(title+' ›',u.pathname+u.search+u.hash)
   const a=link(title+' ↗',u.href)
   a.target='_blank'
   a.rel='noopener noreferrer'
   return a
  }catch{}
 }
 const opt=(title,value)=>new Option(title,value)
 const fmt=(v,d=2)=>v.toLocaleString('ko-KR',{maximumFractionDigits:d})
 const date=s=>s.slice(0,10).replaceAll('-','.')
 const kst=t=>new Date(Date.parse(t)+32400000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','.')
 const played=g=>['선발','교체','교체 출전','출전'].includes(g.status)
 const valid=v=>Number.isFinite(v)&&v>=0
 const records=[
  ['minutes','출전 시간','분'],['goals','골'],['assists','도움'],['rating','평점'],
  ['shots','슈팅'],['onTarget','유효 슈팅'],['xg','기대 득점 (xG)'],['chances','기회 창출'],
  ['passPct','패스 성공률','%'],['completed','패스 성공'],['passes','패스 시도'],
  ['touches','볼 터치'],['boxTouches','상대 박스 터치'],
  ['defensiveActions','수비 행동'],['tackles','태클'],['interceptions','가로채기'],
  ['clearances','걷어내기'],['recoveries','볼 회수']
 ]
 let data=[],current=null,shown=false,mode='previous',archiveEnabled=false
 const dated=id=>/^\d{4}-\d\d-\d\d$/.test(id)
 const compactSeason=year=>String(year||'').replace(/\/20/,'/')
 const allResults=p=>p.archive135||p.games
 const localized=g=>({...g,opponent:window.ccKo44?.(g.opponent)||g.opponent})
 const findGame=(rows,id)=>{
  const exact=rows.filter(g=>g.id===id||g.aliases?.includes(id))
  if(exact.length)return exact
  return dated(id)?rows.filter(g=>g.date===id):[]
 }
 async function history135(p){
  if(p.wait135)return
  p.wait135=true
  try{
   const response=await fetch('/records/players/'+p.id+'/games135.json',{cache:'no-cache',signal:AbortSignal.timeout(6500)})
   if(!response.ok)throw Error()
   const book=await response.json()
   if(book.version!==1||book.id!==p.id||book.name!==p.name||!Array.isArray(book.games))throw Error()
   const rows=book.games.filter(g=>g&&(/^\d+$/.test(g.id)||dated(g.id))&&dated(g.date)&&g.opponent&&g.status)
   if(rows.length!==book.games.length)throw Error()
   // During a publishing rollover the recent panel may be newer than the archive.
   for(const fresh of p.games){
    const hits=findGame(rows,fresh.id)
    if(hits.length===1&&hits[0].date===fresh.date){
     const item=hits[0]
     const same=item.status===fresh.status&&item.score===fresh.score&&
      (!item.kickoff||!fresh.kickoff||item.kickoff===fresh.kickoff)&&
      ['minutes','goals','assists'].every(k=>item.stats?.[k]==null||fresh.stats?.[k]==null||item.stats[k]===fresh.stats[k])
     if(same){
      const href=item.href||fresh.href
      // Preserve richer archived statistics when today's short panel is incomplete.
      Object.assign(item,{...fresh,id:item.id,href,stats:{...item.stats,...fresh.stats},
       previous:item.previous||fresh.previous,summary:fresh.summary||item.summary,
       articles:fresh.articles?.length?fresh.articles:item.articles})
     }else Object.assign(item,{...fresh,id:item.id,href:fresh.href})
    }else if(!hits.length)rows.push(fresh)
   }
   p.pos=book.pos||p.pos
   p.archive135=rows.map(localized).sort((a,b)=>b.date.localeCompare(a.date))
  }catch{p.failed135=true}
  finally{p.wait135=false}
  if(data.includes(p)&&players.value===p.id)render()
 }
 function retry135(p){
  return action('지난 경기 다시 불러오기',()=>{delete p.failed135;render()})
 }
 function choices135(rows){
  const nodes=[],groups=new Map()
  for(const g of rows){
   const option=opt(date(g.date).slice(5)+' · '+g.opponent,g.id)
   if(!g.season){nodes.push(option);continue}
   const label=compactSeason(g.season)+' · '+g.club
   if(!groups.has(label)){
    const group=el('optgroup')
    group.label=label;groups.set(label,group);nodes.push(group)
   }
   groups.get(label).append(option)
  }
  return nodes
 }
 function protectedGame(p,g){
  if(shown)return false
  let prefs
  try{prefs=JSON.parse(localStorage.getItem('cc.spoiler.v1'))}catch{}
  if(!prefs?.on)return false
  if(prefs.hours&&[6,12,24].includes(prefs.hours)){
   const kickoff=Date.parse(g.kickoff||g.date+'T21:59:59+09:00')
   if(Date.now()>kickoff+(2+prefs.hours)*3600000)return false
  }
  return window.ccSpoiler?.protects?.(g.id,{kr:[[0,'',p.name,p.club,p.id]],names:[p.club,g.opponent]})??true
 }
 function face(){
  const slot=root.querySelector('.face127')
  if(!slot)return
  const photo=window.ccHomePhotos59?.portrait(slot.dataset.id)
  if(photo)slot.replaceChildren(photo)
 }
 document.addEventListener('cc-home-photos',face)
 function action(title,handler){
  const b=el('button',title)
  b.type='button';b.onclick=handler
  return b
 }
 function block(title,cls){
  const s=el('section',null,'box127 '+cls)
  s.append(el('h2',title))
  return s
 }
 function message(text){
  const box=el('div',null,'box127 message127')
  const p=el('p',text)
  p.setAttribute('role','status')
  box.append(p);root.replaceChildren(box)
  return box
 }
 function hero(p,g,hidden){
  const s=el('section',null,'cover127')
  const top=el('div',null,'identity127'),avatar=el('span',p.name.slice(0,1),'face127')
  avatar.dataset.id=p.id;avatar.setAttribute('aria-hidden','true')
  const label=el('div')
  const name=el('h2')
  name.append(link(p.name+' ›',profile(p)))
  label.append(name,el('p',p.club))
  top.append(avatar,label)
  const fixture=el('div',null,'fixture127')
  fixture.append(el('small',[date(g.date),g.competition].filter(Boolean).join('  ·  ')))
  const score=el('div',null,'score127')
  const result=el('b',hidden?'VS':g.score||'–')
  score.append(el('span',p.club),result,el('span',g.opponent))
  fixture.append(score)
  top.append(fixture);s.append(top)
  if(hidden){
   const prompt=el('div',null,'shield127')
   prompt.append(el('p','스포일러 방지 설정으로 이 경기의 결과와 분석을 가렸어요.'),action('이 경기 결과 보기',()=>{
    shown=true;render()
    root.querySelector('h2 a')?.focus({preventScroll:true})
   }))
   s.append(prompt)
  }else{
   const metrics=el('dl',null,'totals127')
   const metric=(label,value)=>{
    const box=el('div')
    box.append(el('dt',label),el('dd',value));metrics.append(box)
   }
   const stats=g.stats||{}
   metric('출전 여부',g.status==='교체'?'교체 출전':g.status)
   if(played(g)){
    if(valid(stats.minutes))metric('출전 시간',stats.minutes+'분')
    if(valid(stats.goals))metric('골',stats.goals)
    if(valid(stats.assists))metric('도움',stats.assists)
    if(valid(stats.rating))metric('평점',stats.rating.toFixed(1))
   }
   metrics.dataset.count=metrics.children.length
   s.append(metrics)
   const bottom=el('div',null,'source127')
   if(local(g.href))bottom.append(link('경기 상세 보기 ›',g.href))
   const source=external(g.statsSource&&g.statsSource!==g.source?'경기 원문':'기록 출처',g.source)
   if(source)bottom.append(source)
   if(bottom.children.length)s.append(bottom)
  }
  return s
 }
 function comparison(p,g){
  const stats=g.stats||{},rows=records.filter(([k])=>valid(stats[k]))
  if(!played(g)||!rows.length){
   const s=block('출전 기록','empty127')
   let text='개인 세부 기록이 아직 공개되지 않았어요.'
   if(g.status==='명단 제외')text='경기 명단에 들지 않아 개인 기록 비교에서 빠졌어요.'
   if(g.status==='벤치 미출전'||g.status==='벤치')text='교체 명단에 올랐지만 그라운드를 밟지 않았어요.'
   s.append(el('p',text),link(p.name+' 시즌 기록 ›','/players/season/?player='+p.id))
   return s
  }
  const s=block('경기별 기록 비교','compare127')
  const prior=g.previous||{}
  const hasPrev=rows.some(([k])=>valid(prior[k]?.avg)&&prior[k].n>0)
  const hasSeason=p.regular?.n>0&&rows.some(([k])=>valid(p.regular[k]))
  if(!hasSeason)mode='previous'
  else if(!hasPrev)mode='regular'
  const available=hasPrev||hasSeason
  if(!available)s.querySelector('h2').textContent='이번 경기 세부 기록'
  const switcher=el('div',null,'switch127'),wrap=el('div')
  if(hasPrev&&hasSeason){
   switcher.setAttribute('role','group')
   switcher.setAttribute('aria-label','비교할 기록')
   for(const [id,label] of [['previous','직전 경기'],['regular','시즌 평균']]){
    const b=action(label,()=>{mode=id;draw()})
    b.dataset.mode=id;switcher.append(b)
   }
   s.append(switcher)
  }
  s.append(wrap)
  function draw(){
   wrap.replaceChildren()
   const season=mode==='regular',prevCounts=new Set()
   for(const b of switcher.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
   const table=el('table'),head=table.createTHead().insertRow(),body=table.createTBody()
   const details=el('dl',null,'details127')
   table.setAttribute('aria-label',season?'정규리그 평균과 비교':available?'직전 출전 기록과 비교':'이번 경기 기록')
   const headings=['항목','이번 경기']
   if(available)headings.push(season?'시즌 평균':'직전 평균','차이')
   for(const h of headings){const th=el('th',h);th.scope='col';head.append(th)}
   const categories={minutes:'기본 기록',goals:'기본 기록',assists:'기본 기록',rating:'기본 기록',
    shots:'공격',onTarget:'공격',xg:'공격',chances:'공격',passPct:'패스와 터치',completed:'패스와 터치',
    passes:'패스와 터치',touches:'패스와 터치',boxTouches:'패스와 터치'}
   let group=''
   for(const [key,title,unit=''] of rows){
    const v=stats[key]
    const value=(key==='rating'?v.toFixed(1):fmt(v))+unit
    const avg=season?p.regular[key]:prior[key]?.avg
    const count=season?p.regular.n:prior[key]?.n
    if(!valid(avg)||!count){
     const stat=el('div')
     stat.dataset.stat=key
     stat.append(el('dt',title),el('dd',value))
     details.append(stat)
     continue
    }
    const next=categories[key]||'수비'
    if(next!==group&&rows.length>7){
     group=next
     const divider=el('th',group)
     divider.colSpan=headings.length
     divider.scope='colgroup'
     body.insertRow().append(divider)
    }
    const tr=body.insertRow(),label=el('th',title)
    tr.dataset.stat=key
    label.scope='row';tr.append(label)
    tr.append(el('td',value,'value127'))
    if(!season)prevCounts.add(count)
    const mean=el('td',fmt(avg)+unit)
    if(!season)mean.append(el('small',count+'경기'))
    const delta=Number((v-avg).toFixed(2))
    const difference=delta?(delta>0?'+':'−')+fmt(Math.abs(delta))+(unit==='%'?'%p':unit):'같음'
    tr.append(mean,el('td',difference,delta>0?'up127':''))
   }
   if(prevCounts.size===1)for(const small of table.querySelectorAll('small'))small.remove()
   const caption=el('p',null,'caption127')
   if(season)caption.textContent=[p.season,p.league].filter(Boolean).join(' ')+' · 정규리그 '+p.regular.n+'경기 출전당 평균'+(p.checked?' ('+date(p.checked)+' 기준)':'')
   else if(hasPrev)caption.textContent=prevCounts.size===1?'이전 출전 '+[...prevCounts][0]+'경기의 평균이에요.':'이전 최대 5경기 중 출전하고 해당 기록이 있는 경기만 평균에 포함했어요.'
   else caption.textContent='이전 기록이 부족해 이번 경기 수치만 표시했어요.'
   caption.setAttribute('aria-live','polite')
   wrap.append(caption)
   if(available)wrap.append(table)
   if(details.children.length){
    if(available)wrap.append(el('h3','이번 경기 세부 기록'))
    wrap.append(details)
   }
   const source=external('기록 출처',g.statsSource)
   const foot=el('p','비교할 기록이 있는 항목만 평균을 표시해요.','caption127')
   if(source&&g.statsSource!==g.source)foot.append(' ',source)
   if(available)wrap.append(foot)
   else if(source)wrap.append(source)
  }
  draw()
  return s
 }
 function upcoming(p){
  const next=(p.next||[]).filter(x=>Date.parse(x.kickoff)>Date.now()).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff))[0]
  if(!next)return
  const opponent=window.ccKo44?.(next.opponent)||next.opponent
  const box=block('다음 경기','next127')
  box.append(el('p',kst(next.kickoff)+' (한국시간)'),el('strong',next.venue==='원정'?opponent+' vs '+p.club:p.club+' vs '+opponent))
  const details=[next.competition,next.venue].filter(Boolean).join(' · ')
  if(details)box.append(el('p',details))
  if(local(next.href))box.append(link('일정과 중계 보기 ›',next.href))
  return box
 }
 function articles(items,title){
  const box=block(title,'press127')
  for(const item of items||[]){
   const a=external(item.title,item.url)
   if(!a)continue
   a.prepend(el('small',[item.source,item.date&&date(item.date)].filter(Boolean).join(' · ')))
   box.append(a)
  }
  return box.children.length>1?box:null
 }
 function list(p,g){
  const rows=allResults(p),start=Math.max(0,Math.min(rows.length-5,rows.indexOf(g)-2))
  const box=block(start?'전후 경기':'최근 경기','games127')
  for(const item of rows.slice(start,start+5)){
   const a=link('',page(p.id,item.id))
   a.append(el('time',date(item.date).slice(5)),el('span',item.opponent),el('b',item===g?'선택':'›'))
   if(item===g)a.setAttribute('aria-current','page')
   box.append(a)
  }
  const query=new URLSearchParams({player:p.id})
  if(g.team&&g.season)query.set('period',g.team+'@'+g.season)
  const more=link((g.season?compactSeason(g.season)+' ':'')+'시즌 기록 전체 보기 ›','/players/season/?'+query,'season135')
  box.append(more)
  if(p.failed135)box.append(retry135(p))
  return box
 }
 function render(){
  if(!data.length)return
  const query=new URLSearchParams(location.search)
  const pid=query.get('player'),gid=query.get('game')
  const active=pid===null&&!gid?data.find(x=>x.games.length):data.find(x=>x.id===pid)
  const p=active||null
  players.value=p?.id||''
  if(archiveEnabled&&p&&!p.archive135&&!p.failed135){
   current=null;games.disabled=true;games.replaceChildren()
   root.setAttribute('aria-busy','true')
   message(p.name+' 경기 기록을 불러오는 중입니다.')
   history135(p)
   return
  }
  const matches=p?allResults(p):[]
  games.replaceChildren(...choices135(matches))
  const hits=gid===null?matches.slice(0,1):findGame(matches,gid)
  const g=hits.length===1?hits[0]:null
  games.disabled=!matches.length
  if(!g){games.prepend(opt(matches.length?'경기 선택':'경기 기록 없음',''));games.firstChild.disabled=true}
  games.value=g?.id||''
  choose.hidden=false;root.setAttribute('aria-busy','false')
  current=p&&g?page(p.id,g.id):null
  if(!p||!g){
   if(p?.failed135){message('지난 경기 기록을 불러오지 못했어요.').append(retry135(p));return}
   const msg=!p?'선수를 다시 선택해 주세요.':!matches.length?'아직 분석할 경기가 없어요.':'선택한 경기 기록이 없어요.'
   document.title='해외파 한 경기 분석 | 축구창고'
   message(msg).append(p&&matches.length?link(p.name+' 최신 경기 보기',page(p.id)):link('오늘의 해외파 보기','/players/today/'))
   return
  }
  document.title=p.name+' · '+g.opponent+'전 분석 | 축구창고'
  const team=g.club||p.club
  const sameSeason=(!g.season||compactSeason(g.season)===compactSeason(p.season))&&team===p.club
  const person={...p,club:team,regular:sameSeason?p.regular:null}
  const hidden=protectedGame(person,g),article=el('div',null,'analysisGrid127')
  const right=el('div',null,'side127'),next=upcoming(p),body=el('div',null,'body127')
  if(!hidden){
   if(g.summary){
    const summary=block('경기 장면','summary127')
    summary.append(el('p',g.summary))
    body.append(summary)
   }
   body.append(comparison(person,g))
   if(played(g)&&p.archive135){
    const sample=window.ccAverages161?.profile(p.archive135,p.pos,g.team,g.season,g)
    if(sample){
     const form=el('details',null,'box127')
     window.ccAverages161.renderProfile(form,sample,p.pos,g)
     body.append(form)
    }
   }
   article.append(body)
   if(next)right.append(next)
   const press=articles(g.articles,'경기 관련 보도')
   if(press)(played(g)?right:body).append(press)
  }
  right.append(list(p,g))
  if(!hidden){
   const seen=new Set((g.articles||[]).map(a=>a.url))
   const coverage=articles((p.coverage||[]).filter(item=>!seen.has(item.url)).slice(0,3),'선수 관련 소식')
   if(coverage)(Object.keys(g.stats||{}).length>7?right:body).append(coverage)
  }else article.classList.add('hidden127')
  article.append(right)
  const cover=hero(person,g,hidden)
  root.replaceChildren(cover,article);face()
 }
 function navigate(href){
  if(current===href)return
  history.pushState(null,'',href)
  shown=false;mode='previous';render()
 }
 players.onchange=()=>{if(players.value)navigate(page(players.value))}
 games.onchange=()=>{if(games.value)navigate(page(players.value,games.value))}
 root.addEventListener('click',e=>{
  const a=e.target.closest('.games127 a')
  if(!a||a.pathname!=='/players/analysis/'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)return
  e.preventDefault();navigate(a.pathname+a.search)
  root.querySelector('h2 a')?.focus({preventScroll:true})
  window.scrollTo(0,0)
 })
 function reset(){shown=false;render()}
 addEventListener('popstate',reset)
 addEventListener('pageshow',e=>{if(e.persisted)reset()})
 document.addEventListener('cc-spoiler',reset)
 addEventListener('storage',e=>{if(!e.key||e.key.startsWith('cc.spoiler.v1'))reset()})
 async function requestedArchive(){
  const requested=new URLSearchParams(location.search)
  const id=requested.get('player')
  if(!id||!/^[a-z0-9-]+$/.test(id)||!requested.has('game'))return
  try{
   const file=await fetch('/records/players/'+id+'/games135.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
   if(!file.ok)return
   const book=await file.json()
   if(book.id!==id||book.version!==1||!Array.isArray(book.games)||!book.name)return
   return {...book,archive135:book.games.map(localized)}
  }catch{}
 }
 async function load(){
  root.setAttribute('aria-busy','true')
  message('선수 기록을 불러오는 중입니다.')
  try{
   const r=await fetch('/records/reports127.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)})
   if(!r.ok)throw Error()
   const feed=await r.json()
   if(feed?.version!==1||!Array.isArray(feed.players))throw Error()
   archiveEnabled=feed.history135===true
   data=feed.players.filter(p=>/^[a-z0-9-]+$/.test(p?.id)&&p.name&&Array.isArray(p.games))
   for(const p of data)p.games=p.games.map(localized)
   if(!data.length)throw Error()
   const requested=new URLSearchParams(location.search)
   if(archiveEnabled&&requested.has('game')&&!data.some(p=>p.id===requested.get('player'))){
    const former=await requestedArchive()
    if(former)data.push(former)
   }
   data.sort((a,b)=>(b.games[0]?.kickoff||b.games[0]?.date||'').localeCompare(a.games[0]?.kickoff||a.games[0]?.date||''))
   players.replaceChildren(opt('선수 선택',''),...[...data].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(p=>opt(p.name,p.id)))
   players.firstChild.disabled=true
   render()
  }catch{
   const book=await requestedArchive()
   if(book){
    data=[book];players.replaceChildren(opt(book.name,book.id))
    render();return
   }
   data=[];choose.hidden=true;root.setAttribute('aria-busy','false')
   message('경기 기록을 불러오지 못했어요.').append(action('다시 불러오기',load))
  }
 }
 load()
})()
