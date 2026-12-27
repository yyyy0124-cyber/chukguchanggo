(()=>{
 'use strict'
 const main=document.querySelector('main[data-team]')
 if(!main)return
 const id=main.dataset.team,hero=main.querySelector('.intro')
 const el=(tag,cls='',s)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(s!=null)e.textContent=s;return e}
 function button(label,fn,cls=''){const e=el('button',cls,label);e.type='button';e.onclick=fn;return e}
 function link(label,url,cls=''){
  const e=el('a',cls,label)
  if(/^\/(?!\/)[^\\]*$/.test(url)||/^https:\/\/[\w.-]+\//.test(url)){
   e.href=url
   if(e.origin!==location.origin){e.target='_blank';e.rel='noopener noreferrer'}
  }
  return e
 }
 const ko=n=>window.ccKo44?.(n)||n
 const name=n=>window.ccPlayerName?.(n)||n
 const requests=new Map()
 function load(path,ttl=600000){
  const before=requests.get(path)
  if(before&&Date.now()-before.time<ttl)return before.job
  const job=fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(8500)}).then(r=>{
   if(!r.ok)throw Error('unavailable')
   return r.json()
  }).catch(()=>{requests.delete(path);return null})
  requests.set(path,{time:Date.now(),job})
  return job
 }
 const date=t=>t.slice(5,10).replace('-','.')+' '+t.slice(11,16)
 const names=k=>clubs[k]?.short||clubs[k]?.name||ko(k)
 const crest=n=>{
  const e=el('span','crest71')
  if(window.ccMark?.match)e.innerHTML=ccMark.match(n)
  e.setAttribute('aria-hidden','true')
  return e
 }
 const clubUrl=k=>'/teams/'+encodeURIComponent(k)+'/'
 const kst=t=>Date.parse(t.slice(0,16)+':00+09:00')
 let clubs
 function directory(){
  const search=main.querySelector('#club-search'),select=main.querySelector('#league33'),board=main.querySelector('.directory')
  if(!search||!select||!board)return
  const filters=el('div','filters71'),shortcuts=el('div','quick71'),extras=el('section','extra71')
  board.classList.add('finder71')
  search.placeholder='구단·선수·리그·초성 검색'
  select.add(new Option('관심 구단','saved'),1)
  select.add(new Option('추가 대회 구단','extra'))
  select.before(filters);filters.append(search,select)
  const clear=button('초기화',()=>{search.value='';select.value='';apply();search.focus()})
  filters.append(clear);filters.after(shortcuts)
  const apply=()=>search.dispatchEvent(new Event('input'))
  for(const [v,s] of [['','전체'],['saved','★ 관심 구단'],['players','해외파'],['kor.1','K리그1'],['kor.2','K리그2'],['eng.1','프리미어리그'],['extra','추가 대회']]){
   const b=button(s,()=>{select.value=v;apply()})
   b.dataset.filter=v;shortcuts.append(b)
  }
  const sort=el('select','sort71');sort.setAttribute('aria-label','리그별 구단 정렬')
  for(const [k,s] of [['rank','순위순'],['name','가나다순'],['next','경기 임박순']])sort.add(new Option(s,k))
  const group=el('div','tools71')
  main.querySelector('#matches').before(group);group.append(main.querySelector('#matches'),sort)
  const cards=[...board.querySelectorAll('a[data-terms]')]
  for(const a of cards){
   const key=a.pathname.split('/')[2],c=clubs[key]
   if(!c)continue
   const n=c.next?.find(x=>Date.parse(x[0])>Date.now())
   if(n)a.append(el('small','next71',date(n[0])+' · '+n[1]+'전'))
   a.dataset.next=n?n[0]:'9999'
   a.dataset.rank=c.rank?.[0]||9999
  }
  sort.onchange=()=>{
   for(const sec of board.querySelectorAll('[data-group] .cards')){
    const rows=[...sec.querySelectorAll('a[data-terms]')]
    const value=a=>sort.value==='next'?a.dataset.next:sort.value==='name'?(clubs[a.pathname.split('/')[2]]?.name||a.querySelector('b').textContent):a.dataset.rank
    rows.sort((a,b)=>String(value(a)).localeCompare(String(value(b)),'ko',{numeric:true}))
    for(const a of rows)sec.append(a.closest('.club-tile30')||a)
   }
  }
  // The embedded HTML order can predate the latest standings.
  sort.onchange()
  board.append(extras)
  let list=[],index=null,failed=false,loading=true
  let target=new URLSearchParams(location.search).get('club')
  search.addEventListener('input',e=>{if(e.isTrusted)target=null},true)
  function showExtras({detail:{term,count,league,initials}}){
   for(const b of shortcuts.children)b.setAttribute('aria-pressed',String(b.dataset.filter===league))
   extras.replaceChildren()
   if(target&&list.length&&(league!=='extra'||search.value!==list.find(t=>t.key===target)?.name))target=null
   const all=!league||league==='extra',members=window.ccSeason34?.[league]?.members
   const more=all||members&&Object.keys(members).some(slug=>/^club-\d+$/.test(slug))
   const found=more?list.filter(t=>all||members['club-'+t.key]).filter(t=>target?t.key===target:!term||t.words.includes(term)||/^[ㄱ-ㅎ]+$/.test(term)&&[t.name,ko(t.name),...t.leagues].some(s=>initials(s.replace(/\s/g,'')).startsWith(term))):[]
   const total=count+found.length
   group.firstChild.textContent=total?total+'개 구단':league==='saved'?'별표를 눌러 관심 구단을 추가하세요.':loading&&more?'추가 구단 확인 중…':'검색 결과가 없습니다.'
   if(!more)return
   if(failed){extras.append(button('추가 구단 다시 불러오기',read));return}
   if(!found.length)return
   extras.append(el('h2','','대회별 참가 구단'),el('p','hint71','구단 이름을 누르면 등록된 일정과 경기 결과가 열립니다.'))
   const grid=el('div','extraGrid71');extras.append(grid)
   let limit=0
   const next=button('구단 더 보기',()=>append(true),'more71')
   function append(focus){
    const start=limit
    for(const t of found.slice(start,start+18)){
     const d=el('details'),h=el('summary'),box=el('div')
     h.append(el('strong','',ko(t.name)),el('small','',t.leagues.join(' · ')))
     d.append(h,box)
     d.ontoggle=async()=>{
      if(!d.open||box.dataset.done)return
      box.textContent='경기 확인 중…'
      const calendar=await load('/teams/data41/season47/calendar.json')
      const scores=new Map()
      for(const league of Object.values(calendar||{}))for(const g of league.games)if(g[3])scores.set(String(g[4]),g[3])
      box.replaceChildren()
      const fixtures=t.events.sort((a,b)=>a[1][0].localeCompare(b[1][0]))
      const ahead=fixtures.filter(([,g])=>kst(g[0])>Date.now()).slice(0,4)
      const past=fixtures.filter(([,g])=>kst(g[0])<=Date.now()).reverse().slice(0,5)
      for(const [mid,g] of [...ahead,...past]){
       const a=link('',g[6],'story71')
       a.append(el('small','',g[0].slice(0,16).replace('T',' ')+' · '+index.leagues[g[3]]),
        el('b','',g[5].replace(' vs ',' '+(scores.get(mid)||'vs')+' ')))
       if(scores.has(mid)){a.dataset.kick=g[0];a.classList.add('spTeamRow')}
       box.append(a)
      }
      if(!box.children.length)box.textContent='등록된 경기 일정이 없습니다.'
      if(calendar)box.dataset.done='1'
     }
     grid.append(d);limit++
     if(t.key===target){
      d.open=true
      requestAnimationFrame(()=>{
       // A late response must not take focus back from a new search.
       if(document.activeElement===document.body&&h.isConnected)h.focus()
      })
     }
    }
    next.remove()
    if(limit<found.length)extras.append(next)
    if(focus)grid.children[start]?.querySelector('summary')?.focus()
   }
   append(false)
  }
  async function read(){
   index=await load('/teams/data41/subscriptions/index.json')
   loading=false;failed=!index?.teams
   if(!failed){
    if(window.ccOverseas166){
     const registered=index.teams[target]?.[1]
     if(clubs[registered]?.team166===target&&target){
      location.replace(clubUrl(registered))
      return
     }
     load('/teams/data41/overseas166.json').then(data=>{
      if(!data)return
      for(const a of cards){
       const key=a.pathname.split('/')[2],d=data[key]
       if(!d||d.id!==clubs[key]?.team166||d.line?.[1]!==d.id)continue
       const upcoming=window.ccOverseas166.schedule(d,index,Date.now()).find(g=>!g.state)
       const rank=[d.line[0],d.line[3],d.line[8],d.line[7]]
       if(!rank.every(Number.isInteger)||rank[0]<1)continue
       clubs[key].rank=rank
       a.dataset.rank=rank[0]
       a.querySelector('.next71')?.remove()
       if(upcoming){
        a.dataset.next=upcoming.t
        a.append(el('small','next71',date(upcoming.t)+' · '+upcoming.name+'전'))
       }
      }
      if(!board.contains(document.activeElement))sort.onchange()
     })
    }
    const byId=new Map(Object.entries(index.teams).filter(([,t])=>!t[1]).map(([key,t])=>[key,{key,name:t[0],events:[],leagues:[]}]))
    for(const [mid,g] of Object.entries(index.events)){
     for(const key of [g[1],g[2]]){
      const team=index.teams[key]
      if(!team||team[1])continue
      const t=byId.get(key),label=index.leagues[g[3]]
      t.events.push([mid,g])
      if(label&&!t.leagues.includes(label))t.leagues.push(label)
     }
    }
    list=[...byId.values()].sort((a,b)=>a.name.localeCompare(b.name,'ko'))
    const selected=list.find(t=>t.key===target)
    if(selected){search.value=selected.name;select.value='extra'}
    else target=null
    for(const t of list)t.words=[t.name,ko(t.name),...t.leagues].join('').toLowerCase().replace(/[\s.-]/g,'')
   }
   apply()
  }
  document.addEventListener('cc-team-filter',showExtras)
  const saved=window.ccReturn66?.list?.league
  if(['saved','extra'].includes(saved))select.value=saved
  apply();read()
 }

 const rivalPairs=[['man-utd','man-city'],['man-utd','liverpool'],['arsenal','tottenham'],['chelsea','arsenal'],['liverpool','everton'],['real-madrid','barcelona'],['real-madrid','atletico'],['bayern-munich','dortmund'],['ac-milan','inter'],['roma','lazio'],['juventus','inter'],['psg','marseille'],['fc-seoul','suwon-samsung'],['ulsan','jeonbuk'],['suwon-fc','suwon-samsung']]
 function profile(c){
  const shell=el('div','hub71'),nav=el('div','nav71'),panels={},buttons={}
  const home=el('div','home71')
  let active='home',squad
  const tabs={home:'구단 홈',analysis:'팀 분석',games:'일정·결과',squad:'선수단',rank:'개인 기록',xi:'베스트 11',absent:'결장 정보',moves:'이적시장',news:'뉴스'}
  nav.setAttribute('role','group');nav.setAttribute('aria-label','구단 메뉴')
  shell.append(nav)
  for(const [key,label] of Object.entries(tabs)){
   const section=panels[key]=el('div','pane71')
   section.id='club71-'+key;section.hidden=true
   const b=buttons[key]=button(label,()=>select(key,true));b.dataset.view71=key
   b.setAttribute('aria-controls',section.id)
   nav.append(b);shell.append(section)
  }
  const box=(title,cls='')=>{const b=el('section','sheet71 '+cls);b.append(el('h2','',title));return b}
  hero.classList.add('hero71')
  hero.after(shell)
  const next=el('div','nextMatch71')
  const upcoming=c.next?.find(n=>Date.parse(n[0])>Date.now()&&/^\d+$/.test(n[3]))
  const showNext=(when,opponent,venue,url,league)=>{
   const a=link('',url,'nextLink71')
   const day='일월화수목금토'[new Date(when.slice(0,10)).getUTCDay()]
   a.append(el('small','','다음 경기  ·  '+league),el('strong','',date(when).slice(0,5)+' ('+day+') '+when.slice(11,16)),el('b','',ko(opponent)+(venue?'전 · '+venue:'')),el('span','','경기 보기 →'))
   next.replaceChildren(a)
  }
  if(upcoming)showNext(...upcoming.slice(0,3),'/match/?game='+upcoming[3],c.league)
  else next.append(link('경기 일정 확인 →','/live/'))
  hero.append(next)
  function nextGame(){
   const g=main.nextClubGame
   if(!g||upcoming&&kst(g.t)>Date.parse(upcoming[0]))return
   const found=g.names.findIndex(n=>[c.short,c.name,ko(c.name)].includes(n))
   if(found>=0)showNext(g.t,g.names[1-found],found?'원정':'홈',g.href,g.league)
   else if(!upcoming||kst(g.t)<Date.parse(upcoming[0]))showNext(g.t,g.names.join(' vs '),'',g.href,g.league)
  }
  main.addEventListener('cc-next-game',nextGame)
  nextGame()
  panels.home.append(home)
  document.dispatchEvent(new Event('cc-club-home'))
  const recent=box('최근 리그 5경기','form71'),versus=box('구단 비교','versus71')
  home.append(recent,versus)
  const played=window.ccPulse?.played(id)?.slice().reverse()||[]
  const summary=el('div','outcomes71')
  let gf=0,ga=0,w=0,l=0
  for(const [mid,[t,a,b,score]] of played){
   const host=a===id,[x,y]=host?score:score.slice().reverse()
   const out=x>y?'승':x<y?'패':'무'
   gf+=x;ga+=y;w+=+(x>y);l+=+(x<y)
   const row=link('','/match/?game='+mid,'result71 spResult');row.dataset.kick=t
   const opp=host?b:a
   row.append(el('small','',date(t).slice(0,5)),el('span','',host?'홈':'원정'),crest(clubs[opp]?.name||opp),el('b','',names(opp)),el('strong','',x+' – '+y),el('em','',out))
   row.lastChild.dataset.out=out
   summary.append(row)
  }
  if(played.length){
   recent.firstChild.textContent='최근 리그 '+played.length+'경기'
   const line=el('div','formLine71 spResult');line.dataset.kick=played[0][1][0]
   line.append(el('strong','',w+'승 '+(played.length-w-l)+'무 '+l+'패'),el('small','',gf+'득점 · '+ga+'실점'))
   recent.append(line,summary)
  }else recent.append(el('p','hint71','아래 일정·결과에서 대회별 기록을 확인하세요.'))
  recent.append(button('전체 일정·결과 →',()=>select('games',true),'go71'))
  const comparisons=el('div','compare71')
  const rivals=rivalPairs.filter(p=>p.includes(id)).map(p=>p.find(k=>k!==id))
  const near=Object.keys(clubs).filter(k=>k!==id&&clubs[k].code===c.code).sort((a,b)=>Math.abs(clubs[a].rank[0]-c.rank[0])-Math.abs(clubs[b].rank[0]-c.rank[0]))
  const targetList=[...new Set([...rivals,...near,...window.ccFollowing.chosen(),...Object.keys(clubs)])].filter(k=>k!==id&&clubs[k]&&!/^club-\d+$/.test(k))
  for(const k of targetList.slice(0,3)){
   const rival=clubs[k],compare=link('','/teams/?left='+id+'&right='+k+'#compare48','compareLink71')
   compare.append(crest(rival.name),el('b','',names(k)),el('small','',rivals.includes(k)?'라이벌':rival.league),el('span','','→'));comparisons.append(compare)
  }
  versus.append(el('p','hint71','시즌 기록과 상대 전적을 나란히 보세요.'),comparisons)
  const selector=el('select');selector.setAttribute('aria-label','비교할 구단')
  for(const k of targetList)selector.add(new Option(clubs[k].name,k))
  const custom=el('div','custom71')
  const compare=link('비교','/teams/?left='+id+'&right='+selector.value+'#compare48')
  selector.onchange=()=>compare.href='/teams/?left='+id+'&right='+selector.value+'#compare48'
  custom.append(selector,compare);versus.append(custom)
  const notice=el('p','hint71','구단 기록 확인 중…')
  panels.home.append(notice)
  const storyBox=box('최신 구단 소식')
  const newsList=el('div')
  storyBox.append(newsList);panels.news.append(storyBox)
  const transfer=box('협상·이적 보도')
  panels.moves.append(transfer)
  const missing=el('p','hint71','선수단 자료를 확인하고 있습니다.')
  const shellHint=()=>{
   for(const key of ['squad','rank','absent','xi'])if(!panels[key].children.length)panels[key].append(missing.cloneNode(true))
  }
  shellHint()
  let ready=false
  function route(){
   const names={'.profileTransfers33':'moves','.season33':'games','.scheduleCup':'games','.club-time30':'games','.pair30':'games','.members30':'home','.club-news30':'news','.lesson':'home','.board':'games'}
   for(const child of [...main.children]){
    for(const [sel,k] of Object.entries(names))if(child.matches(sel)){
     if(sel==='.scheduleCup'||sel==='.profileTransfers33')panels[k].prepend(child)
     else if(sel==='.lesson'){
      const notes=el('details','sheet71 notes71')
      notes.append(el('summary','','이번 경기 관전 포인트'),child);panels[k].append(notes)
     }else panels[k].append(child)
     break
    }
   }
   const data=main.querySelector('.club41')
   if(data?.clubData&&!ready){
    ready=true;squad=data.clubData.d
    if(active==='analysis')analyse()
    const xi=data.querySelector('.team43')
    if(xi){panels.xi.replaceChildren(xi);xi.querySelector('summary').textContent='포메이션과 최근 선발 기록'}
    data.querySelector('.tabs41').hidden=true
    data.querySelector('.header41 h2').textContent='시즌 팀 기록'
    panels.home.insertBefore(data,home.nextSibling)
    notice.remove()
    const lead=box('선수단')
    const records=box('팀 내 순위')
    panels.squad.replaceChildren(lead)
    panels.rank.replaceChildren(records)
    rosterViews(lead,records)
    absences(data.clubData)
    const moves=box('최근 선수 이동')
    for(const [day,mode,player,club] of squad.moves||[]){
     moves.append(el('p','line71',day.slice(0,10).replaceAll('-','.')+' · '+(mode?'방출':'영입')+' · '+name(player)+(club?' · '+ko(club):'')))
    }
    if(squad.moves?.length)panels.moves.append(moves)
    panels.moves.append(link('이적시장 전체 보기 →','/transfer/?squad='+id,'go71'))
    if(active==='xi'&&xi)xi.open=true
   }
  }
  function analyse(){
   const host=panels.analysis
   if(host.dataset.ready)return
   host.textContent='팀 기록을 불러오고 있어요.'
   host.dataset.ready='1'
   import('/insights/analysis102.js?v=102').then(()=>window.ccAnalysis102.club(host,id,()=>squad,k=>select(k,true),load)).catch(()=>{
    delete host.dataset.ready
    host.replaceChildren(button('팀 기록 다시 불러오기',analyse))
   })
  }
  function select(k,remember=false){
   active=Object.hasOwn(tabs,k)?k:'home'
   for(const key in panels){
    panels[key].hidden=active!==key
    buttons[key].setAttribute('aria-pressed',String(active===key))
   }
   if(remember){
    const url=new URL(location.href)
    if(active==='home')url.searchParams.delete('tab')
    else url.searchParams.set('tab',active)
    url.hash=''
    history.pushState(history.state,'',url)
    if(nav.getBoundingClientRect().top<85)nav.scrollIntoView({block:'start'})
   }
   if(active==='xi'){const xi=panels.xi.querySelector('details');if(xi)xi.open=true}
   if(active==='news')stories()
   if(active==='analysis')analyse()
   if(active==='moves')market()
  }
  const state=()=>select(new URLSearchParams(location.search).get('tab'))
  const observer=new MutationObserver(route)
  observer.observe(main,{childList:true})
  window.addEventListener('popstate',state)
  function dataNote(section){
   section.append(link('풋몹 선수단 · '+squad.day.replaceAll('-','.')+' 기준 ↗','https://www.fotmob.com/teams/'+squad.id+'/squad','note71'))
  }

  function rosterViews(lead,records){
   const players=squad.roster.filter(p=>p[0]!=='coach')
   const roles={keepers:'골키퍼',defenders:'수비수',midfielders:'미드필더',attackers:'공격수'}
   const filter=el('div','quick71'),search=el('input','find71'),roster=el('div','roster71')
   const coach=squad.roster.find(p=>p[0]==='coach')
   lead.firstChild.textContent='선수단 · '+players.length+'명'
   if(coach)lead.append(el('p','hint71','감독  '+name(coach[2])))
   search.type='search';search.placeholder='선수 이름 또는 등번호';search.setAttribute('aria-label',search.placeholder)
   lead.append(search,filter,roster);dataNote(lead)
   let role='',catalog={},photos
   const label=p=>name(p[2])
   const wanted=new URLSearchParams(location.search).get('member')
   let chosen=wanted&&players.find(p=>p[4]&&String(p[4])===wanted)
   if(chosen){
    search.value=label(chosen)
    requestAnimationFrame(()=>{
     if(active==='squad'&&chosen)search.scrollIntoView({block:'center'})
    })
   }else if(wanted)lead.prepend(el('p','hint71','현재 선수단에서 이 선수를 찾을 수 없어 전체 명단을 표시합니다.'))
   function player(p){
    const [,no,original,,pid]=p
    const ident=c.players?.find(key=>catalog[key]?.name===label(p))
    const card=ident?link('','/players/'+ident+'/','person71'):/^\d+$/.test(pid)?link('','/players/atlas/?player='+pid,'person71'):el('div','person71')
    const portrait=photos?.portrait(ident||pid)
    const info=el('div')
    info.append(el('b','',label(p)),el('small','',(portrait&&no!=null?no+'번 · ':'')+roles[p[0]]))
    card.append(portrait||el('span','number71',no??'–'),info)
    return card
   }
   function draw(){
    roster.replaceChildren()
    const term=search.value.trim().toLowerCase().replace(/\s/g,'')
    const matches=chosen?[chosen]:players.filter(p=>!term||[p[2],label(p)].some(s=>s.toLowerCase().replace(/\s/g,'').includes(term))||String(p[1])===term)
    for(const b of filter.children)b.setAttribute('aria-pressed',String(b.dataset.role===role))
    for(const [k,s] of Object.entries(roles)){
     const group=matches.filter(p=>p[0]===k)
     if(!group.length||role&&role!==k)continue
     const grid=el('div','players71')
     roster.append(el('h3','',s+' '+group.length),grid)
     for(const p of group)grid.append(player(p))
    }
    if(!roster.children.length)roster.append(el('p','hint71','조건에 맞는 선수가 없습니다.'))
   }
   search.oninput=()=>{chosen=null;draw()}
   for(const [k,s] of Object.entries({'':'전체',...roles})){
    const b=button(s,()=>{if(chosen){chosen=null;search.value=''}role=k;draw()});b.dataset.role=k;filter.append(b)
   }
   const metrics=['득점','도움','평점','경고','퇴장']
   const options=el('div','quick71'),rows=el('div','leaders71')
   let key=0
   records.append(el('p','hint71','시즌 기록이 있는 선수만 표시합니다. 평점은 집계 기준을 충족한 선수에 한합니다.'),options,rows)
   dataNote(records)
   function rank(){
    for(const b of options.children)b.setAttribute('aria-pressed',String(+b.dataset.metric===key))
    rows.replaceChildren()
    const list=players.filter(p=>Number.isFinite(p[5]?.[key])).sort((a,b)=>b[5][key]-a[5][key])
    let place=0
    for(const [i,p] of list.entries()){
     const value=p[5][key]
     if(i===0||value!==list[i-1][5][key])place=i+1
     const row=el('div','leader71')
     row.append(el('span','',place+'위'),player(p),el('strong','',key===2?value.toFixed(2):value+(['골','도움','','회','회'][key])))
     rows.append(row)
    }
    if(!list.length)rows.append(el('p','hint71','아직 공개된 '+metrics[key]+' 기록이 없습니다.'))
   }
   metrics.forEach((s,i)=>{
    const b=button(s,()=>{key=i;rank()});b.dataset.metric=i;options.append(b)
   })
   function render(){draw();rank()}
   function portraits(){
    photos=window.ccClubPhotos
    window.ccPhotoCatalog?.then(d=>{catalog=d;render()})
   }
   render()
   if(window.ccClubPhotos)portraits()
   else document.addEventListener('cc-home-photos',portraits,{once:true})
  }
  async function absences({when}){
   const section=box('부상·징계와 복귀 전망')
   panels.absent.replaceChildren(section)
   const list=el('div')
   section.append(el('p','hint71','복귀 시점은 예상입니다. 실제 출전 여부는 경기 당일 명단에서 확인하세요.'),list)
   dataNote(section)
   const out=new Map()
   for(const p of squad.roster)if(p[0]!=='coach'&&p[3])out.set(p[4]||p[2],[p[2],p[6]||'부상',p[3]])
   function paint(){
    list.replaceChildren()
    for(const [n,type,v] of out.values()){
     const row=el('div','line71')
     const status=({'A few days':'며칠 이내','About a week':'약 1주'})[v]||when(v||'Unknown')
     row.append(el('b','',name(n)),el('span','',type+' · '+(/[a-z]/i.test(status)?'복귀 미정':status)))
     list.append(row)
    }
    if(!out.size)list.append(el('p','hint71','현재 등록된 결장 정보가 없습니다.'))
   }
   paint()
   const lineups=await load('/pulse/lineups.json')
   const game=Object.values(lineups||{}).filter(g=>[g.a,g.b].includes(id)&&kst(g.t)>Date.now()&&g.state!=='post').sort((a,b)=>a.t.localeCompare(b.t))[0]
   if(!game?.out?.length||!game.out.some(r=>[game.a,game.b][r[0]]===id))return
   for(const [side,pid,n,type,v] of game.out)if([game.a,game.b][side]===id)out.set(pid||n,[n,type,v])
   paint()
   section.append(el('p','hint71',date(game.t)+' 경기의 결장 정보 포함'))
  }
  const terms=[c.name,c.short,ko(c.name),...({'man-utd':['맨유','맨체스터 유나이티드'],'man-city':['맨시티'],'psg':['PSG','파리 생제르맹'],'real-madrid':['레알 마드리드'],'barcelona':['바르사'],'tottenham':['토트넘']}[id]||[])].filter(Boolean)
  function matches(s){
   const clean=v=>v.replace(/\s/g,'').toLowerCase()
   return terms.some(t=>clean(s).includes(clean(t)))
  }
  function item(title,url,info){
   const a=link('',url,'story71')
   a.append(el('small','',info),el('b','',title+' ↗'))
   return a
  }
  async function stories(){
   const d=await load('/news/wire.json',290000)
   if(!d?.rows){
    if(!newsList.children.length)newsList.append(button('최신 기사 다시 불러오기',stories))
    return
   }
   newsList.replaceChildren()
   const seen=new Set()
   for(const [,iso,title,url,source] of d.rows){
    if(!title||!Number.isFinite(Date.parse(iso))||!matches(title)||seen.has(title)||!/^https:\/\//.test(url))continue
    seen.add(title)
    const published=new Date(Date.parse(iso)+32400000).toISOString()
    newsList.append(item(window.ccNewsTitle?.(title)||title,url,date(published)+' · '+source))
    if(seen.size>=12)break
   }
   if(!seen.size)newsList.append(el('p','hint71','최근 수집한 기사에 구단 이름이 언급된 소식이 없습니다.'))
   newsList.append(link('축구 뉴스 더 보기 →','/news/','go71'))
  }
  const reports=el('div')
  transfer.append(reports)
  async function market(){
   const data=await load('/transfer/records.json')
   reports.replaceChildren()
   if(!data?.reports){reports.append(button('이적 보도 다시 불러오기',market));return}
   for(const r of data.reports){
    if(![r.srcId,r.toId].includes(id)&&![r.src,r.to].some(t=>terms.includes(t)))continue
    reports.append(item(r.name+' · '+r.src+' → '+r.to+' / '+r.details,r.url,r.day+' · '+r.site+' · '+r.stage))
   }
   if(!reports.children.length)reports.append(el('p','hint71','최근 등록된 이적 보도가 없습니다.'))
  }
  const refresh=()=>{if(!document.hidden&&active==='news')stories()}
  setInterval(refresh,300000)
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('online',refresh)
  route();state()
  setTimeout(()=>{
   if(ready)return
   notice.remove()
   for(const k of ['squad','absent','rank','xi'])panels[k].replaceChildren(button('선수단 자료 다시 불러오기',()=>location.reload(),'go71'))
  },15000)
 }
 function start(){
  clubs=window.ccClubs30
  if(!clubs||!window.ccFollowing||!hero)return
  if(id==='directory')directory()
  else if(clubs[id])profile(clubs[id])
 }
 if(document.readyState==='loading'||document.readyState!=='complete'&&!main.querySelector('.club-tile30,.club-head30'))document.addEventListener('DOMContentLoaded',start,{once:true})
 else start()
})()
