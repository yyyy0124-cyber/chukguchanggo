;(()=>{
 'use strict'
 const root=document.querySelector('#hub39[data-mode="live"]'),params=new URLSearchParams(location.search)
 if(!root||!params.has('cup'))return
 const book=window.ccCupBook
 const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  return n
 }
 const a=(href,text,cls)=>{
  const n=el('a',text,cls);n.href=href
  if(n.origin!==location.origin){n.target='_blank';n.rel='noopener noreferrer'}
  return n
 }
 const button=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b}
 const panel=root.querySelector('#match-centre'),reload=root.querySelector('#refresh39')
 panel.id='domesticCups'
 root.querySelector('.nav39 [aria-current]')?.removeAttribute('aria-current')
 root.querySelector('[href="/live/?cup=all"]').setAttribute('aria-current','page')
 const heading=root.querySelector('h1')
 heading.textContent='컵대회 일정·결과'
 root.querySelector('#day39').textContent='잉글랜드 · 스페인 · 독일 · 이탈리아 · 한국'
 root.querySelector('.info39')?.remove()
 root.querySelector('.guide46')?.remove()
 if(!book){
  panel.replaceChildren(el('p','새 컵대회 화면을 적용하려면 새로고침해 주세요.'))
  reload.onclick=()=>location.reload()
  return
 }
 const {titles,ids}=book
 // Old competition links return to the current cup fixtures.
 if(params.get('cup')!=='all'&&!ids.includes(params.get('cup'))){
  params.set('cup','all')
  params.delete('match')
  history.replaceState(history.state,'',location.pathname+'?'+params+location.hash)
 }
 const controls=el('div',null,'tools39'),select=el('select'),search=el('input')
 select.setAttribute('aria-label','컵대회 선택')
 select.add(new Option('전체 컵대회','all'))
 for(const id of ids)select.add(new Option(titles[id],id))
 select.value=ids.includes(params.get('cup'))?params.get('cup'):'all'
 search.type='search';search.maxLength=60;search.placeholder='구단 검색'
 search.setAttribute('aria-label','컵대회 구단 검색')
 search.value=(params.get('club')||'').slice(0,60)
 let mine=params.get('mine')==='1'
 const only=button('☆ 관심 구단',()=>{mine=!mine;reset()})
 controls.append(select,search,only)
 const tabs=el('div',null,'switch39'),list=el('div'),note=el('p',null,'muted38'),source=el('div',null,'cupSources')
 note.setAttribute('role','status')
 panel.replaceChildren(controls,tabs,note,list,source)
 const views=['upcoming','results','bracket','history'],labels=['예정','결과','대진표','역대 우승']
 let data={},all=[],active=Math.max(0,views.indexOf(params.get('view'))),limit=18,version=0
 const buttons=labels.map((label,i)=>button(label,()=>{active=i;limit=18;draw()}))
 tabs.append(...buttons)
 const clean=s=>s.normalize('NFC').replace(/\s+/g,'').toLowerCase().replace('아스날','아스널')
 const date=t=>t.slice(0,10).replaceAll('-','.')+' ('+'일월화수목금토'[new Date(t.slice(0,10)).getUTCDay()]+')'
 const clock=g=>g.t.slice(11)||'시간 미정'
 const pending=g=>!g.score&&g.t.length===16&&Date.parse(g.t+':00+09:00')<=Date.now()
 function side(name){
  const n=el('span',null,'side38')
  if(window.ccMark)n.innerHTML=window.ccMark.match(name)
  n.append(document.createTextNode(name))
  return n
 }
 function link(g){
  const url=new URL(location.href)
  url.searchParams.set('match',g.mid)
  return url.pathname+url.search
 }
 function game(g){
  const {names,score,decision:d}=g
  const card=a(link(g),null,'tile38'),line=el('div',null,'head38'),sides=el('div',null,'teams38')
  card.dataset.kick=g.t
  const status=d.pens?'승부차기 '+d.pens.join('–'):d.shootout?'승부차기':d.extra?'연장 종료':'종료'
  const label=g.local?window.ccDay.status(g.local):pending(g)?window.ccDay.pending(g.t):clock(g)
  line.append(el('small',[g.league,g.stage].filter(Boolean).join(' · ')),el('b',score?status:label))
  sides.append(side(names[0]),el('strong',score?score.replace('-',' – '):g.local?.score.join(' – ')||'VS'),side(names[1]))
  card.dataset.phase=score?'post':g.local?.state||'pre'
  card.append(line,sides)
  const box=el('article',null,'game39')
  box.append(card)
  return box
 }
 const stages=['64강','32강','16강','8강','준결승','결승']
 function bracket(rows){
  const id=select.value,board=el('div',null,'cupRounds')
  board.setAttribute('role','region');board.setAttribute('aria-label','라운드별 대진');board.tabIndex=0
  const stagesHere=stages.slice(rows.some(g=>g.stage==='64강')?0:1)
  const groups=stagesHere.map(stage=>rows.filter(g=>g.stage===stage))
  const nav=el('nav',null,'cupSteps')
  nav.setAttribute('aria-label','라운드 이동')
  const from=groups.findIndex(g=>g.some(x=>!x.score))
  const focus=from>=0?from:groups.reduce((prev,g,i)=>g.length?i:prev,0)
  list.append(el('h2',titles[id]+' · '+(data[id]?.season||'')),nav,board)
  for(const [i,group] of groups.entries()){
   const col=el('section',null,'cupRound')
   col.append(el('h3',stagesHere[i]+(group.length?' · '+group.length+'경기':'')))
   board.append(col)
   const jump=button(stagesHere[i],()=>{
    for(const b of nav.children)b.setAttribute('aria-pressed',String(b===jump))
    board.scrollLeft=col.offsetLeft
   })
   nav.append(jump);jump.setAttribute('aria-pressed',String(i===focus))
   if(!group.length)col.append(el('p','대진 발표 전','muted38'))
   for(const g of group){
    const card=a(link(g),null,'cupTie'),score=g.score.split('-').map(Number)
    card.dataset.kick=g.t
  const next=groups[i+1]||[]
    const advance=g.row.slice(1,3).map(team=>next.filter(h=>h.row.slice(1,3).includes(team)))
    const d=g.decision
    const result=d.pens||score
    const winner=result.length===2&&result[0]!==result[1]?Number(result[1]>result[0]):-1
    card.append(el('small',g.t.slice(5,10).replace('-','.')+' · '+(g.score?d.shootout?'승부차기':d.extra?'연장 종료':'종료':clock(g))))
    g.names.forEach((name,j)=>{
     const team=el('div',null,winner===j?'cupWon':'')
     team.append(side(name),el('b',g.score?score[j]+(d.pens?' ('+d.pens[j]+')':''):'–'))
     card.append(team)
    })
    col.append(card)
    const found=advance.findIndex((v,j)=>v.length&&!advance[1-j].length)
    if(found>=0)col.append(a(link(advance[found][0]),g.names[found]+' → '+stagesHere[i+1],'cupAdvance'))
   }
  }
  requestAnimationFrame(()=>{if(board.isConnected)board.scrollLeft=board.children[focus].offsetLeft})
  list.append(el('p','가로로 넘겨 라운드를 확인하세요. 다음 대진에 같은 구단이 확인되면 화살표로 연결합니다. 괄호는 승부차기 득점입니다.','muted38'))
 }
 async function honours(selected,token){
  list.append(el('p','우승 기록을 불러오고 있습니다.'))
  try{
   const archive=await book.request('/pulse/cup-honours.json')
   if(token!==version)return
   list.replaceChildren(el('p','결승 연도 기준 · 우승팀이 없는 해는 제외했습니다.','muted38'))
   for(const id of selected){
    const {years,source}=archive[id],counts=new Map()
    for(const [,club] of years)counts.set(club,(counts.get(club)||0)+1)
    const max=Math.max(...counts.values()),leaders=[...counts].filter(([,n])=>n===max).map(x=>x[0])
    const card=el('section',null,'cupArchive'),details=el('details')
    card.append(el('h2',titles[id]),el('small',years.at(-1)[0]+' – '+years[0][0]+' · '+years.length+'회'),el('h3',leaders.join(' · ')+'  '+max+'회'),el('p',leaders.length>1?'공동 최다 우승':'최다 우승'))
    const annual=([year,club])=>{const line=el('div',null,'cupAnnual');line.append(el('time',year),el('b',club));return line}
    card.append(...years.slice(0,3).map(annual))
    details.append(el('summary','이전 우승팀 '+(years.length-3)+'건'),...years.slice(3).map(annual))
    card.append(details,a(source,'연도별 기록 출처 ↗'))
    list.append(card)
   }
  }catch{if(token===version)list.replaceChildren(el('p','우승 기록을 불러오지 못했습니다.'),button('다시 시도',()=>draw()))}
 }
 function draw(auto=false){
  const token=++version
  if(active===2&&select.value==='all')select.value='133'
  const selected=select.value==='all'?ids:[select.value],q=clean(search.value)
  const saved=window.ccFollowing?.chosen()||[]
  const sets=[[],[]],missing=[],times=[]
  search.hidden=only.hidden=active>=2
  only.setAttribute('aria-pressed',String(mine))
  source.replaceChildren()
  for(const id of selected){
   const d=data[id]
   source.append(a('https://www.fotmob.com/ko/leagues/'+id+'/fixtures',titles[id]+(d?' '+d.season:'')+' ↗'))
   if(!d?.games?.length){missing.push(titles[id]);continue}
   times.push(d.checked)
  }
  for(const g of all){
   if(!selected.includes(g.id))continue
   if(active<2&&mine&&!g.teams.some(t=>saved.includes(t[1])))continue
   if(active<2&&q&&!g.teams.some(team=>team.some(str=>clean(str||'').includes(q))))continue
   sets[g.score?1:0].push(g)
  }
  if(selected.includes('9551'))source.append(a('https://www.kfa.or.kr/competition/korea_cup.php','대한축구협회 코리아컵 일정 ↗'))
  if(active<2&&auto&&!sets[active].length&&sets[1-active].length)active=1-active
  buttons.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(active===i));b.textContent=labels[i]+(i<2?' '+sets[i].length:'')
  })
  const url=new URL(location.href)
  url.searchParams.set('cup',select.value)
  for(const [k,v] of [['club',search.value],['mine',mine?'1':'']]){
   if(v)url.searchParams.set(k,v)
   else url.searchParams.delete(k)
  }
  url.searchParams.set('view',views[active])
  history.replaceState(history.state,'',url)
  const checked=times.sort()[0]
  note.textContent=(checked?'풋몹 · '+checked.slice(0,16).replace('T',' ')+' 기준 (한국시간)':'일정을 불러오지 못했어요.')+(missing.length?' · 자료 확인 중 '+missing.join(', '):'')
  list.replaceChildren()
  note.hidden=active===3
  heading.textContent=active===2?'컵대회 대진표':active===3?'역대 우승팀':'컵대회 일정·결과'
  document.title=heading.textContent+' | 축구창고'
  if(active===2)return bracket(sets.flat().sort((a,b)=>a.t.localeCompare(b.t)))
  if(active===3)return honours(selected,token)
  const rows=sets[active]
  if(active)rows.reverse()
  if(!rows.length){
   if(mine&&!saved.length)list.append(a('/teams/','관심 구단을 먼저 선택해 주세요 →'))
   else list.append(el('p',q||mine?'조건에 맞는 경기가 없습니다.':active?'아직 종료된 경기가 없습니다.':'등록된 예정 경기가 없습니다.'))
  }
  let last='',group
  for(const item of rows.slice(0,limit)){
   if(item.t.slice(0,10)!==last){
    last=item.t.slice(0,10);group=el('section',null,'group39')
    group.append(el('h2',date(last)));list.append(group)
   }
   group.append(game(item))
  }
  if(rows.length>limit){
   const next=button('경기 더 보기 · '+(rows.length-limit)+'경기 남음',()=>{
    const i=limit;limit+=18;draw();list.querySelectorAll('.tile38')[i]?.focus({preventScroll:true})
   })
   next.className='more38';list.append(next)
  }
 }
 function reset(){limit=18;draw(true)}
 select.onchange=()=>{if(active===2&&select.value==='all')active=0;reset()}
 search.oninput=reset
 const openSlots=new Map()
 function renderReport(host,g,report){
  host.replaceChildren()
  const d={...g.decision,...report},scores=el('div',null,'cupScores')
  const score=(title,value)=>{
   const row=el('div',null,'cupStat')
   row.append(el('b',value[0]),el('span',title),el('b',value[1]))
   scores.append(row)
  }
  if(g.score){
   if(d.regular)score('정규시간',d.regular)
   score(d.extra?'연장 종료':d.shootout?'승부차기 전':'종료',g.score.split('-'))
   if(d.pens){
    score('승부차기',d.pens)
    scores.append(el('strong',g.names[Number(d.pens[1]>d.pens[0])]+' 승부차기 승리','cupDecision'))
   }
   else if(d.shootout)scores.append(el('p','승부차기 세부 점수 확인 중','muted38'))
   if(d.extra&&!d.regular)scores.append(el('p','정규시간 점수는 아직 확인되지 않았습니다.','muted38'))
   host.append(scores)
  }
  const name=n=>{const value=window.ccDay?.eventName?.(n)??n;return value?window.ccPlayerName?.(value)||value:""}
  if(window.ccMatch76&&(d.events?.length||g.local?.stats?.length)){
   const local=g.local
   const events=(d.events||[]).map(e=>[...e.slice(0,4),name(e[4]),name(e[5])])
   const r=ccMatch76.eventsFor({names:g.names,decision:d,events,teamStats:d.stats,stats:local?.stats||[],kr:local?.kr||[],shots:local?.shots,
    state:g.score?'post':local?.state,score:g.score?g.score.split('-').map(Number):local?.score})
   const box=el('section',null,'day38 cupFacts report76')
   ccMatch76.build(r,box,g.mid)
   for(const item of box.querySelectorAll('details')){
    const id=item.dataset.slot
    item.open=openSlots.has(id)?openSlots.get(id):id==='events'
    item.ontoggle=()=>{if(item.isConnected)openSlots.set(id,item.open)}
   }
   host.append(box)
  }else if(d.events?.length){
   const box=el('section',null,'cupFacts')
   box.append(el('h2','주요 장면'))
   for(const [m,add,j,type,player,other] of d.events){
    const row=el('div',null,'cupEvent')
    const who=type==='교체'&&other?name(other)+' → '+name(player):name(player)+(other?' · 도움 '+name(other):'')
    const label=el('span',who)
    label.append(el('small',g.names[j]))
    row.append(el('time',m+(add?'+'+add:'')+'′'),el('b',type),label)
    if(['득점','PK 득점','자책골'].includes(type))row.classList.add('cupGoal')
    box.append(row)
   }
   host.append(box)
  }
  if(d.stats&&Object.keys(d.stats).length){
   const box=el('section',null,'cupFacts')
   box.append(el('h2','경기 기록'))
   for(const [metric,values] of [['구단',g.names],...Object.entries(d.stats)]){
    const row=el('div',null,'cupStat')
    const unit=metric==='점유율'?'%':''
    row.append(el('b',values[0]+unit),el('span',metric),el('b',values[1]+unit))
    box.append(row)
   }
   host.append(box)
  }
  const sides=d.lineup||d.partialXI
  if(sides?.length===2){
   const line=el('section',null,'cupSquads')
   for(const [i,side] of sides.entries()){
    const squad=el('div')
    squad.append(el('h3',g.names[i]))
    if(!side){
     squad.append(el('small','선발 명단을 확인하지 못했습니다.'))
     line.append(squad)
     continue
    }
    const [shape,players]=side
    squad.append(el('small',shape))
    for(const [no,n] of players){
     const row=el('div',name(n))
     row.prepend(el('b',no||'–'));squad.append(row)
    }
    line.append(squad)
   }
   host.append(el('h2','선발 명단'),line)
  }
  if(!sides&&!d.events?.length&&!d.stats)host.append(el('p',g.score?'이 경기의 세부 기록은 아직 제공되지 않았습니다.':'선발 명단과 경기 기록은 확인 후 표시됩니다.','muted38'))
 }
 async function detail(mid){
  const g=all.find(x=>x.mid===mid)
  const back=new URL(location.href);back.searchParams.delete('match')
  if(g&&!params.has('view'))back.searchParams.set('view',g.score?'results':'upcoming')
  const returnLink=a(back.pathname+back.search,'← 컵대회로 돌아가기','cupBack')
  heading.textContent='컵경기 상세'
  panel.replaceChildren(returnLink)
  if(!g){panel.append(el('p','이 경기의 정보를 찾을 수 없습니다.'));return}
  const d=data[g.id]
  document.title=g.names.join(' vs ')+' · '+g.league+' | 축구창고'
  const top=el('section',null,'cupMain'),row=el('div',null,'teams38')
  top.dataset.kick=g.t
  const local=g.local
  const verified=!!local
  const score=g.score?g.score.replace('-',' – '):local?.score.join(' – ')||'VS'
  top.dataset.phase=g.score?'post':local?.state||'pre'
  row.append(side(g.names[0]),el('strong',score),side(g.names[1]))
  const label=g.score?'종료':local?window.ccDay.status(local):pending(g)?window.ccDay.pending(g.t):'예정'
  top.append(el('small',[g.league,g.stage,d.season].filter(Boolean).join(' · ')),row,el('span',date(g.t)+' '+clock(g)+' 한국시간 · '+label))
  if(local&&local.state==='in')top.append(el('small',window.ccDay.stamp(local)))
  panel.append(top)
  const nav=el('nav',null,'cupNav')
  nav.append(a('/live/?cup='+g.id+'&view=bracket','대진표'),a('/live/?cup='+g.id+'&view=history','역대 우승'))
  if(verified)nav.append(a('/match/?day='+mid,'경기 센터'))
  for(const [name,slug] of g.teams)if(slug&&window.ccClubs30?.[slug])nav.append(a('/teams/'+slug+'/',name+' 일정'))
  const report=el('div')
  report.className='cupReport'
  panel.append(nav,report)
  const past=el('section',null,'cupPaths')
  for(const [j,team] of g.row.slice(1,3).entries()){
   const items=all.filter(x=>x.id===g.id&&x.mid!==mid&&x.row.slice(1,3).includes(team))
   const col=el('div')
   col.append(el('h3',g.names[j]))
   for(const x of items){
    const opponent=x.names[x.row[1]===team?1:0]
    const other=a(book.url(x.id,x.mid))
    other.dataset.kick=x.t
    other.append(el('small',x.t.slice(5,10).replace('-','.')+' · '+x.stage),el('b',opponent),el('span',x.score?(x.row[1]===team?'홈 ':'원정 ')+book.scoreText(x):clock(x)))
    col.append(other)
   }
   if(!items.length)col.append(el('p','다른 경기 없음','muted38'))
   past.append(col)
  }
  panel.append(el('h2','이번 대회 일정·결과'),el('small','점수는 홈팀이 먼저 표시됩니다. 한국시간 기준입니다.','muted38'),past)
  const foot=el('div',null,'cupSources')
  foot.append(el('span','일정·결과 확인 '+d.checked.slice(0,16).replace('T',' ')))
  if(/^\/matches\/[a-zA-Z0-9/-]+#\d+$/.test(g.row[6]))foot.append(a('https://www.fotmob.com/ko'+g.row[6],'풋몹 원문 ↗'))
  panel.append(foot)
  let rec={}
  if(verified&&(!g.score||g.score===local.score.join('-')))rec={lineup:local.l,partialXI:local.partialXI,events:local.events}
  if(g.score){
   report.append(el('p','경기 기록 확인 중…','muted38'))
   try{
    const reports=await book.request('/teams/data41/cup-reports/'+g.id+'.json')
    const stored=reports[mid]
    if(stored&&stored.fixture.join('|')===g.row.slice(0,4).join('|'))rec={...rec,...stored}
   }catch{}
  }
  renderReport(report,g,rec)
 }
 let signature=''
 async function sync(force=false){
  if(!Object.keys(data).length)return
  const games=book.fixtures(data)
  const changes=[]
  for(const g of games){
   const r=window.ccDay?.cupRecord?.(g.mid,g)
   if(!r){
    if(pending(g))changes.push([g.mid,window.ccDay?.pending(g.t)])
    continue
   }
   g.local=r
   if(r.state==='post'){
    g.score=r.score.join('-')
    if(r.decision)g.decision={...g.decision,...r.decision}
   }
   changes.push([g.mid,r.checked,window.ccDay.status(r),r.score,params.get('match')===g.mid?r:null])
  }
  const sig=JSON.stringify(changes)
  if(!force&&signature===sig)return
  signature=sig
  all=games
  if(params.has('match'))await detail(params.get('match'))
  else draw(force&&!params.has('view'))
 }
 async function refresh(force=false){
  reload.disabled=true;note.textContent='컵대회 일정을 확인하고 있어요.'
  try{
   data=await book.load(force)
   window.ccDay?.registerResults?.(data)
   await sync(true)
  }catch{
   if(params.has('match'))panel.replaceChildren(el('p','경기 자료를 불러오지 못했습니다.'),a('/live/?cup=all','컵대회 목록으로'))
   else{draw();if(all.length)note.textContent+=' · 새로고침 지연'}
  }finally{reload.disabled=false}
 }
 reload.onclick=()=>refresh(true)
 document.addEventListener('cc-day',()=>sync())
 setInterval(()=>{if(!document.hidden)sync()},60000)
 setInterval(()=>{if(!document.hidden&&!reload.disabled)refresh(true)},300000)
 refresh()
})()
