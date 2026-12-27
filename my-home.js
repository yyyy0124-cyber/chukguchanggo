(() => {
  'use strict'
  const root = document.getElementById('my-home')
  if (!root) return
  const front=document.getElementById('sg-home')
  const settingsPage=!!root.closest('main[data-tool="my"]')
  const query=new URLSearchParams(location.search)
  const layoutKey='cc.homeLayout99'
  function readLayout(){
    try{return JSON.parse(localStorage.getItem(layoutKey))||{}}catch{return {}}
  }
  function applyLayout(settings=readLayout()){
    for(const key of ['reports','videos'])front?.classList.toggle('hide99-'+key,settings[key]===false)
  }
  if(front){
    applyLayout()
    window.addEventListener('storage',e=>{if(!e.key||e.key===layoutKey)applyLayout()})
    window.addEventListener('pageshow',()=>applyLayout())
    // Existing favorites links open the personal dashboard. An ordinary visit
    // only needs the display preferences, reading position and alert hooks.
    if(query.get('favorites')!=='1'){root.hidden=true;return}
  }
  const el = (tag,text,cls) => {
    const node = document.createElement(tag)
    if (text != null) node.textContent = text
    if (cls) node.className = cls
    return node
  }
  const link = (url,text,cls) => {
    const a = el('a',text,cls)
    a.href = url
    return a
  }
  const button = (text,action) => {
    const b = el('button',text)
    b.type = 'button'
    b.dataset.action = action
    return b
  }
  const track = action => {
    if (typeof window.gtag === 'function') window.gtag('event','personal_home',{interaction:action})
  }
  let extra=[]
  let players = [], active = '', pending = ''
  const picked = () => window.ccFavorites?.chosen([...players,...extra]) || []
  const bar = el('div',null,'my-bar')
  const pick = button('☆ 관심 선수 선택','choose')
  const clubs=window.ccClubs30||{},follow=window.ccFollowing
  const team=button('☆ 관심 구단','teams')
  team.hidden=!follow
  const games=el('div',null,'my-games30')
  const league=button('☆ 관심 대회','leagues'),fan=window.ccFan51
  const selectedLeagues=()=>fan?.selected()||[]
  league.hidden=!fan
  const recent = button('최근 본 콘텐츠','history')
  const panel = el('div',null,'my-panel')
  panel.id = 'my-panel'
  for (const b of [pick,team,league,recent]) b.setAttribute('aria-controls',panel.id)
  const note = el('span','내 선수의 일정과 소식을 홈에서 만나보세요.','my-note')
  const news = el('div',null,'my-news')
  const spotlight=el('div',null,'feed129')
  spotlight.hidden=true
  document.getElementById('kr121')?.append(spotlight)
  const jump=button('맞춤 홈 ↓','panel129')
  jump.setAttribute('aria-controls','my-home')
  jump.onclick=()=>{
    const target=root.querySelector('.scope46 button[aria-pressed=true]:not([hidden])')
    ;(target?.offsetHeight?target:pick).focus({preventScroll:true})
    root.scrollIntoView({block:'start',behavior:'instant'})
  }
  const status = el('p',null,'my-status')
  status.setAttribute('role','status')
  const schedule = link('/players/today/?mine=1','경기 일정 ↗','my-schedule')
  bar.append(pick,team,league)
  if(!settingsPage)bar.append(note,link('/my/','내 일정 ↗','my-schedule'))
  bar.append(recent)
  root.append(bar,panel,status)
  if(!settingsPage)root.append(games,news)
  root.hidden = false

  // Search stays in this panel. Only the existing favorite buttons write selections.
  let refine=()=>{}
  function finder(group,hint){
    const tools=el('div',null,'finder61'),query=el('input',null,'finder33')
    query.type='search'
    query.placeholder=hint
    query.setAttribute('aria-label',hint)
    const only=button('선택만 보기','selected61')
    only.setAttribute('aria-pressed','false')
    const count=el('span',null,'count61')
    count.setAttribute('role','status')
    const empty=el('p',null,'empty61')
    tools.append(query,only)
    group.before(tools,count)
    group.after(empty)
    const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s.-]/g,'')
    refine=()=>{
      const term=clean(query.value),saved=only.getAttribute('aria-pressed')==='true'
      let shown=0,total=0
      for(const b of group.children){
        const selected=b.getAttribute('aria-pressed')==='true'
        if(selected)total++
        b.hidden=(saved&&!selected)||!clean(b.dataset.key).includes(term)
        if(!b.hidden)shown++
      }
      count.textContent='선택 '+total+'개 · '+(term||saved?'검색 결과 ':'전체 ')+shown+'개'
      empty.hidden=shown>0
      empty.textContent=saved&&!total?'선택한 항목이 없어요. 선택만 보기를 해제해 주세요.':'검색 결과가 없어요. 다른 이름으로 찾아보세요.'
      if(group.contains(document.activeElement)&&document.activeElement.hidden)only.focus({preventScroll:true})
    }
    query.oninput=()=>{group.scrollTop=0;refine()}
    only.onclick=()=>{
      only.setAttribute('aria-pressed',String(only.getAttribute('aria-pressed')!=='true'))
      group.scrollTop=0
      refine()
    }
  }
  function chooseTeams(){
    const head=el('div',null,'my-heading'),group=el('div',null,'my-grid club-grid30')
    head.append(el('h2','관심 구단 선택'),button('완료','close'))
    panel.replaceChildren(head,el('p','구단을 누르면 이 브라우저에 저장돼요. 다시 누르면 해제됩니다.'),group)
    finder(group,'구단명 또는 리그 검색')
    for(const [id,c] of Object.entries(clubs).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ko'))){
      const b=button('','club-star')
      b.dataset.teamId=id
      b.dataset.key=[c.name,c.short,c.league,id,id==='man-city'?'맨시티':''].join(' ')
      const i=el('i');i.setAttribute('aria-hidden','true')
      b.append(i,el('span',c.name));group.append(b)
    }
    favorites()
  }
  const cupBlock=el('section',null,'my-games30 cupPicks')
  games.after(cupBlock)
  let cupVersion=0
  async function cupMatches(ids){
   const version=++cupVersion
   cupBlock.hidden=true
   cupBlock.replaceChildren()
   if(!ids.length||!window.ccCupBook)return
   try{
    const book=window.ccCupBook
    const data=await book.load()
    if(version!==cupVersion)return
    const rows=book.fixtures(data,teams=>teams.some(t=>ids.includes(t[1])))
    const next=rows.filter(x=>!x.score&&x.t.slice(0,10)>=new Date(Date.now()+32400000).toISOString().slice(0,10))
    const recent=rows.filter(x=>x.score).reverse()
    if(!rows.length)return
    const head=el('div',null,'my-heading'),list=el('div',null,'games30')
    head.append(el('h2','관심 구단 컵대회'),link('/live/?cup=all&mine=1','전체 보기 →'))
    for(const g of [...next.slice(0,3),...recent.slice(0,next.length?1:2)]){
     const a=link(g.href,null,'my-next30'),info=el('div')
     a.dataset.kick=g.t
     const badge=el('span')
     if(window.ccMark)badge.innerHTML=window.ccMark.match(g.names[ids.includes(g.teams[0][1])?0:1])
     info.append(el('time',g.t.slice(5,10).replace('-','.')+' '+(g.t.slice(11)||'시간 미정')+' · '+g.league+' '+g.stage),el('strong',book.matchText(g)))
     a.append(badge,info);list.append(a)
    }
    if(list.childElementCount){cupBlock.append(head,list);cupBlock.hidden=false}
   }catch{if(version===cupVersion){cupBlock.append(link('/live/?cup=all&mine=1','관심 구단 컵대회 일정 확인 →'));cupBlock.hidden=false}}
  }
  let highlighted=new Set(),expanded129=false
  const showGames=button('일정 더 보기','more129')
  showGames.setAttribute('aria-expanded','false')
  showGames.onclick=()=>{
   expanded129=!expanded129
   games.classList.toggle('all129',expanded129)
   showGames.setAttribute('aria-expanded',String(expanded129))
   showGames.textContent=expanded129?'일정 접기':'일정 더 보기'
  }
  function matches(saved,teams){
    games.replaceChildren()
    const eligible=(p,t)=>window.ccBroadcast?.eligible?.(window.ccMatchPicks?.schedule,p.id,t,p.registration)??!['out_of_contract','pending'].includes(p.registration?.status)
    saved=saved.filter(p=>eligible(p))
    const names=new Set(saved.map(p=>p.club))
    const ids=new Set(teams)
    for(const [id,c] of Object.entries(clubs))if(names.has(c.name))ids.add(id)
    games.hidden=!ids.size&&!saved.some(p=>p.fixtures?.length)
    if(games.hidden)return
    const head=el('div',null,'my-heading'),list=el('div',null,'games30')
    head.append(el('h2','맞춤 경기 일정'),el('small','한국시간'))
    games.append(head,list)
    const all=[]
    for(const p of saved)for(const f of p.fixtures||[]){
      if(Date.parse(f.kickoff)<Date.now()||!eligible(p,f.kickoff))continue
      all.push({name:p.club,time:f.kickoff,opp:f.opponent,venue:f.venue,player:p.id,key:f.key})
    }
    for(const id of ids){
      const c=clubs[id]
      for(const [time,opp,venue,mid] of follow.next(c,players)){
        if(!teams.includes(id)&&!saved.some(p=>p.club===c.name&&eligible(p,time)))continue
        all.push({id,name:c.name,time,opp,venue,mid:mid||c.next?.find(v=>v[0]===time)?.[3]})
      }
    }
    const seen=new Set()
    for(const g of all.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time))){
      const normal=s=>s.replace(/\s/g,'').replace('맨체스터유나이티드','맨유').replace('맨체스터시티','맨시티').replace('아스널','아스날')
      const key=Date.parse(g.time)+'/'+[normal(g.name),normal(g.opp)].sort().join('/')
      if(seen.has(key)||highlighted.has(String(g.key||g.mid))||highlighted.has(key))continue
      seen.add(key)
      const row=link(g.player?(g.key&&window.ccLineups?.records()[g.key]?'/match/?day='+g.key:'/players/schedule/?player='+g.player):g.mid?'/match/?game='+g.mid:'/teams/'+g.id+'/',null,'my-next30')
      const info=el('div'),time=el('time',g.time.slice(5,10).replace('-','.')+'  '+g.time.slice(11,16)+' · '+g.venue)
      time.dateTime=g.time
      info.append(time,el('strong',g.name+' vs '+g.opp))
      const badge=el('span')
      if(window.ccMark)badge.innerHTML=(window.ccMark.match||window.ccMark)(g.name)
      row.append(badge,info);if(g.mid)window.ccLineups?.mark(row,g.mid);list.append(row)
      if(seen.size===3)break
    }
    if(list.childElementCount>1)games.append(showGames)
    if(!seen.size&&highlighted.size){games.hidden=true;return}
    if(!seen.size)list.append(link('/teams/','다음 일정이 등록되면 여기에 표시돼요. 구단 보기 →'))
  }
  function headlines(saved,teams) {
    const sources=[...saved,...teams.map(id=>({name:clubs[id].name,news:follow.stories(clubs[id],players)}))]

    news.replaceChildren()
    spotlight.hidden=true
    spotlight.replaceChildren()
    queueMicrotask(()=>document.dispatchEvent(new Event('cc-home-headlines')))
    news.hidden = !sources.length
    if (!sources.length) return
    let hidden=false
    try{hidden=!!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{}
    if(hidden){news.append(link('/my/#players128','관심 선수 소식 · 스포일러 방지 중 ›'));return}
    const muted=window.ccReader?.pref('hidden')||[]
    const stories = []
    const used=new Set()
    for(const id of new Set([...teams,...Object.keys(clubs).filter(i=>clubs[i].players.some(k=>saved.some(p=>p.id===k)))])){
      const c=clubs[id],g=c.last
      if(!g||used.has(g[0]))continue
      used.add(g[0])
      stories.push({name:c.name,title:g[2],source:c.league+' 결과',date:g[1].slice(0,10),url:new URL('/match/?game='+g[0],location.origin)})
    }
    for (const player of sources) {
      for (const n of player.news || []) {
        if (!n?.title || muted.includes(n.source) || window.SGNewsFilters?.blocked(n) || !/^\d{4}-\d{2}-\d{2}$/.test(n.date)) continue
        let url
        try { url = new URL(n.url,location.origin) } catch { continue }
        if (url.protocol !== 'https:' || url.username || url.password) continue
        stories.push({...n,url,name:player.name})
      }
    }
    stories.sort((a,b) => b.date.localeCompare(a.date))
    // Keep at least one headline per selection when there is room.
    const represented=new Set(), first=[], more=[]
    for(const story of stories){
      const group=story.name
      if(represented.has(group))more.push(story)
      else{first.push(story);represented.add(group)}
    }
    const titles48=new Set(), urls = new Set(), feed = el('div',null,'my-feed')
    const head = el('div',null,'my-heading')
    head.append(el('h2',teams.length?'최근 결과와 소식':'관심 선수 소식'),teams.length?link('/teams/','구단 보기 →'):link('/players/korean/?saved=1','기록·소식 전체 ↗'))
    news.append(head,feed,link('/news/?mine=1','MY 관심 뉴스 전체 보기 →'))
    const showTop=personal&&saved.length&&['news','all'].includes(root.dataset.display)
    for (const story of [...first,...more]) {
      if (urls.has(story.url.href)||window.SGNewsFilters?.duplicate(titles48,story.title)) continue
      urls.add(story.url.href)
      const a = link(story.url.href,null,'my-story')
      const external = story.url.origin !== location.origin
      if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer' }
      a.append(el('b',story.name),el('span',window.ccNewsTitle(story.title)),el('small',story.date.slice(5).replace('-','.')+' · '+(window.ccNewsSource?.(story.source || story.url.hostname)||story.source||story.url.hostname)+(external?' ↗':'')))
      // Surface one current headline alongside the fixture, never twice on this page.
      const age=Date.now()-Date.parse(story.date+'T00:00:00+09:00')
      if(showTop&&spotlight.hidden&&external&&age>=0&&age<7*86400000&&saved.some(p=>p.name===story.name)){
        a.querySelector('b').textContent='관심 뉴스'
        spotlight.append(a,jump)
        spotlight.hidden=false
      }else feed.append(a)
      if (feed.childElementCount === 3) break
    }
    if(spotlight.childElementCount&&!feed.childElementCount)news.hidden=true
    if (!urls.size) feed.append(el('p','새 소식을 확인하고 있어요.'))
    if(feed.children.length>1){
      const toggle=button('소식 더 보기','more129')
      toggle.setAttribute('aria-expanded','false')
      toggle.onclick=()=>{
        const on=feed.classList.toggle('all129')
        toggle.setAttribute('aria-expanded',String(on))
        toggle.textContent=on?'소식 접기':'소식 더 보기'
      }
      feed.after(toggle)
    }
  }
  function choose() {
    const intro = el('div',null,'my-heading')
    intro.append(el('h2','관심 선수 선택'),button('완료','close'))
    const group = el('div',null,'my-grid')
    const previous=panel.querySelector('.finder33')
    if(!previous)panel.replaceChildren(intro,el('p','선수를 누르면 이 브라우저에 저장돼요. 다시 누르면 해제됩니다.'),group)
    if ((!players.length&&!extra.length) || !window.ccFavorites?.toggle) {
      group.append(link('/players/korean/?edit=1','선수 페이지에서 선택하기 →'))
      return
    }
    // A late player feed should not reset a query or replace a focused option.
    const grid=previous?panel.querySelector('.my-grid'):group
    if(!previous)finder(grid,'선수명 또는 소속팀 검색')
    const existing=new Map([...grid.children].map(b=>[b.dataset.id,b]))
    let last=null
    for (const p of [...players,...extra].sort((a,b) => a.name.localeCompare(b.name,'ko'))) {
      const old=existing.get(p.id)
      const b=old||button('','star')
      b.dataset.key=[p.name,p.club,p.id,p.league].join(' ')
      if(old){existing.delete(p.id);last=b;continue}
      b.dataset.id = p.id
      const icon = el('i')
      icon.setAttribute('aria-hidden','true')
      b.append(icon,el('span',p.name))
      if(last)last.after(b)
      else grid.prepend(b)
      last=b
    }
    for(const b of existing.values())b.remove()
  }
  const choice=el('div',null,'choice41'),toggle=button('맞춤 홈 우선','personal41'),caps=el('div',null,'caps41')
  const home=root.parentNode,original=root.nextElementSibling
  choice.append(toggle,caps);bar.after(choice)
  let personal=true
  try{personal=localStorage.getItem('cc.personal41')!=='off'}catch{}
  function updatePriority(on){
    personal=on
    try{localStorage.setItem('cc.personal41',personal?'on':'off')}catch{}
    favorites()
    document.dispatchEvent(new Event('cc-home-priority'))
  }
  toggle.onclick=()=>{updatePriority(!personal);toggle.focus();track('personal_home')}
  const agenda=el('section',null,'agenda46')
  agenda.hidden=true;choice.after(agenda)
  const scope=el('div',null,'scope46'),stack=el('div',null,'stack46')
  const modes=['가까운 경기','최근 결과']
  let mode=0,stamp=''
  try{mode=localStorage.getItem('cc.agenda46')==='1'?1:0}catch{}
  const controls=modes.map((title,i)=>{
   const b=button(title,'agenda46')
   b.onclick=()=>{
    mode=i
    try{localStorage.setItem('cc.agenda46',String(i))}catch{}
    scheduleForMe()
   }
   scope.append(b);return b
  })
  scope.append(link('/my/','전체 일정 →'))
  agenda.append(scope,stack)
  bar.after(panel)
  let future51=null
  function scheduleForMe(){
   const api=window.ccDay
   const selected=picked(),teams=follow?.chosen()||[]
   const enabled=api&&personal&&(selected.length||teams.length||selectedLeagues().length)
   agenda.hidden=!enabled
   if(!enabled){stamp='';highlighted.clear();return}
   const data=api.shortlist()
   const upcoming=[...data.on,...data.waiting,...data.next].filter(([k,r])=>api.favorite(r,k))
   const leagueIds=selectedLeagues()
   if(leagueIds.length&&!future51&&fan){
    future51=[]
    fan.upcoming().then(rows=>{future51=rows;scheduleForMe()}).catch(()=>{})
   }
   if(leagueIds.length&&future51){
    const seen=new Set([...upcoming,...data.recent].map(([k])=>String(k)))
    for(const [k,r] of future51){
     if(!seen.has(k)&&leagueIds.includes(r.c)&&Date.parse(r.t+':00+09:00')>Date.now())upcoming.push([k,r])
    }
   }
   const done=data.recent.filter(([,r])=>api.favorite(r))
   // Live fixtures stay first. Within a day put followed players and clubs ahead of league-only picks.
   const direct=r=>Number(teams.includes(r.a)||teams.includes(r.b)||(r.kr||[]).some(k=>selected.some(p=>String(p.id)===k[4].replace('atlas/',''))))
   if(root.classList.contains('first99'))upcoming.sort(([,a],[,b])=>Number(api.live(b))-Number(api.live(a))||
    a.t.slice(0,10).localeCompare(b.t.slice(0,10))||direct(b)-direct(a)||a.t.localeCompare(b.t))
   const pairs=(mode?done:upcoming).slice(0,3)
   const sig=JSON.stringify([mode,selectedLeagues(),selected.map(p=>p.id),teams,upcoming.length,done.length,pairs.map(([k,r])=>[k,r.state,r.t,r.score,r.clock,r.kr,!!r.l,r.late,api.status(r)])])
   if(stamp===sig)return
   stamp=sig
   controls.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(i===mode))
    b.textContent=modes[i]+' '+(i?done:upcoming).length
   })
   stack.replaceChildren()
   highlighted=new Set()
   const normalize=s=>s.replace(/\s/g,'').replace('맨체스터유나이티드','맨유').replace('맨체스터시티','맨시티').replace('아스널','아스날')
   for(const [k,r] of pairs){
    highlighted.add(k)
    highlighted.add(Date.parse(r.t+':00+09:00')+'/'+r.names.map(normalize).sort().join('/'))
   }
   matches(selected,teams)
   if(!pairs.length&&(mode||games.hidden||!games.querySelector('.games30 time'))){
    const more=selected.length?'/players/schedule/?player=saved':'/teams/'
    stack.append(link(selectedLeagues().length?'/my/':mode?'/live/?mine=1':more,mode?'최근 5일간 확인된 결과가 없어요. 관심 경기 보기 →':'가까운 일정이 없어요. 다음 일정 찾기 →','empty46'))
   }
   for(const [k,r] of pairs){
    const a=link(r.calendar?'/match/?'+(window.ccPulse?.games?.[k]?'game=':'fixture=')+k:r.personal?'/players/schedule/?player='+encodeURIComponent(r.personal):api.href(k,r),null,'pick46')
    const when=api.live(r)?'LIVE '+r.clock:api.waiting(r)?api.status(r):r.t.slice(5,10).replace('-','.')
    a.dataset.kick=r.t;a.dataset.phase=r.state;a.dataset.roster=r.kr.map(p=>p[4]).join(' ')
    const side=el('span')
    side.append(el('strong',r.names.join(' vs ')))
    const who=r.kr.filter(p=>selected.some(s=>s.id===p[4].replace('atlas/',''))).map(p=>p[2]+' '+p[5])
    side.append(el('small',who.join(' · ')||r.league+(r.l&&r.state==='pre'?' · 선발 확정':'')))
    a.append(el('time',when),side,el('b',r.score.length?r.score.join(' – '):r.t.slice(11,16)))
    if(api.live(r))a.classList.add('playing46')
    stack.append(a)
   }
  }
  for(const event of ['cc-day','cc-live-tick'])document.addEventListener(event,scheduleForMe)
  const prefs=el('div',null,'prefs48'),links48=el('nav',null,'compareLinks48')
  const menu48=el('select');menu48.setAttribute('aria-label','맞춤 홈 표시 항목')
  for(const [id,name] of [['all','일정과 소식'],['games','경기만 보기'],['news','소식만 보기'],['compact','간단히 보기']])menu48.add(new Option(name,id))
  try{menu48.value=localStorage.getItem('cc.preference48')||'all'}catch{}
  if(!menu48.value)menu48.value='all'
  menu48.onchange=()=>{
   root.dataset.display=menu48.value
   try{localStorage.setItem('cc.preference48',menu48.value)}catch{}
   headlines(picked(),follow?.chosen()||[])
  }
  prefs.append(menu48,links48);choice.after(prefs)
  const layout=el('details',null,'layout99'),options=el('div'),notice=el('small')
  const areas=[['reports','축구창고 리포트'],['videos','축구창고 영상']]
  if(!settingsPage)areas.unshift(['agenda','관심 경기 먼저 보기'])
  const inputs=new Map()
  layout.append(el('summary','홈 구성'),options)
  notice.setAttribute('role','status')
  function arrange(settings){
   for(const [key,input] of inputs)input.checked=settings[key]!==false
   applyLayout(settings)
   if(settingsPage)return
   const first=inputs.get('agenda').checked
   root.classList.toggle('first99',first)
   const focus=root.querySelector('#personal93')
   if(first){
    root.prepend(agenda)
    if(focus)prefs.after(focus)
   }else{
    prefs.after(agenda)
    if(focus)agenda.before(focus)
   }
  }
  function saveLayout(){
   const value=Object.fromEntries([...inputs].map(([k,v])=>[k,v.checked]))
   const previous=readLayout()
   if(settingsPage&&typeof previous.agenda==='boolean')value.agenda=previous.agenda
   arrange(value)
   scheduleForMe()
   try{
    localStorage.setItem(layoutKey,JSON.stringify(value));notice.textContent='이 브라우저에 저장했어요.'
    promote(picked(),follow?.chosen()||[])
   }
   catch{notice.textContent='이번 화면에만 적용했어요.'}
  }
  for(const [key,name] of areas){
   const label=el('label'),input=el('input')
   input.type='checkbox';input.onchange=saveLayout
   label.append(input,el('span',name));options.append(label);inputs.set(key,input)
  }
  const reset=button('기본 구성으로','layout99'),sp=button('스포일러 방지 설정','layout99')
  reset.onclick=()=>{
   if(settingsPage&&!personal)updatePriority(true)
   arrange({})
   saveLayout()
  }
  sp.onclick=()=>{if(window.ccSpoiler)window.ccSpoiler.open();else document.querySelector('#sp-choice')?.click()}
  if(settingsPage){
    // The calendar, results and player news below already own these views.
    choice.remove()
    prefs.remove()
    agenda.remove()
    options.append(toggle)
    layout.id='home-settings'
  }
  options.append(sp,reset,notice)
  status.after(layout)
  arrange(readLayout())
  addEventListener('storage',e=>{
   if(!e.key||e.key===layoutKey){arrange(readLayout());promote(picked(),follow?.chosen()||[]);scheduleForMe()}
   if(!e.key||e.key==='cc.personal41'){
    try{personal=localStorage.getItem('cc.personal41')!=='off'}catch{}
    favorites()
   }
   if(!e.key||e.key==='cc.preference48'){
    try{menu48.value=localStorage.getItem('cc.preference48')||'all'}catch{}
    if(!menu48.value)menu48.value='all'
    favorites()
   }
  })
  function promote(saved,teams){
    if(settingsPage){
      toggle.textContent='관심 선수 먼저 보기 · '+(personal?'켜짐':'꺼짐')
      toggle.setAttribute('aria-pressed',String(personal))
      return
    }
    const selected=saved.length+teams.length+selectedLeagues().length>0,on=selected&&personal
    choice.hidden=!selected
    prefs.hidden=!on;links48.replaceChildren()
    root.dataset.display=on?menu48.value:'all'
    const params=ids=>ids.length?'?left='+ids[0]+(ids.length>1?'&right='+ids[1]:''):''
    for(const k of selectedLeagues())if(on){
      const a=link('/my/?league='+k,null,'leagueLink51')
      a.append(el('b',fan.names[k]),el('small','대회 일정 →'))
      links48.append(a)
    }
    if(saved.length)links48.append(link('/players/compare/'+params(saved.map(p=>p.id)),'선수 비교 →'))
    if(teams.length)links48.append(link('/teams/'+params(teams)+'#compare48','구단 비교 →'))
    if(on)links48.append(link('/tools/table-lab/?league='+(selectedLeagues()[0]||fan?.codes[clubs[teams[0]]?.code]||47),'가상 순위 →'))
    toggle.textContent=on?'★ 맞춤 홈 우선':'맞춤 홈 우선 보기'
    toggle.setAttribute('aria-pressed',String(on))
    caps.hidden=!on;caps.replaceChildren()
    if(on){
      for(const p of saved){
        const line=p.form?.games?.[0]
        const a=link('/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/',null,'capsule41')
        a.append(el('b',p.name),el('small',line?line.date.slice(5).replace('-','.')+' · '+line.status+(line.minutes?' '+line.minutes+'분':''):p.club))
        caps.append(a)
      }
      for(const id of teams){
        const c=clubs[id],a=link('/teams/'+id+'/',null,'capsule41')
        a.append(el('b',c.short||c.name),el('small',c.rank?.length?c.rank[0]+'위 · 승점 '+c.rank[2]:c.league));caps.append(a)
      }
    }
    // Reordering the parent while selecting detaches the focused control.
    if(active)return
    const compact=!!(on&&saved.length&&home.querySelector('#kr121')&&readLayout().agenda!==true)
    root.classList.toggle('summary129',compact)
    const anchor=on&&!compact?(home.querySelector('#lead42')||home.querySelector('.press')):original
    if(anchor&&anchor.parentNode===home&&root.nextElementSibling!==anchor)anchor.before(root)
    home.classList.toggle('personal41',!!on)
  }
  function favorites() {
    const saved = picked()
    schedule.hidden = true
    const ids = new Set(saved.map(p => p.id))
    for (const b of panel.querySelectorAll('[data-id]')) {
      const on = ids.has(b.dataset.id)
      b.setAttribute('aria-pressed',String(on))
      b.firstChild.textContent = on ? '★' : '☆'
    }
    const teams=follow?.chosen()||[]
    pick.textContent=saved.length?'★ 관심 선수 '+saved.length:'☆ 관심 선수'
    team.textContent=teams.length?'★ 관심 구단 '+teams.length:'☆ 관심 구단'
    const ids51=selectedLeagues()
    league.textContent=ids51.length?'★ 관심 대회 '+ids51.length:'☆ 관심 대회'
    for(const b of panel.querySelectorAll('[data-competition]')){
      const on=ids51.includes(b.dataset.competition)
      b.setAttribute('aria-pressed',String(on));b.firstChild.textContent=on?'★':'☆'
    }
    const names=[...ids51.map(k=>fan.names[k]),...saved.map(p=>p.name),...teams.map(id=>clubs[id].name)]
    note.textContent=names.length?names.join(' · '):'관심 선수와 구단의 일정과 소식을 모아 보세요.'
    for(const b of panel.querySelectorAll('[data-team-id]')){
      const on=teams.includes(b.dataset.teamId)
      b.setAttribute('aria-pressed',String(on));b.firstChild.textContent=on?'★':'☆'
    }
    refine()
    promote(saved,teams)
    if(settingsPage)return
    cupMatches(teams)
    scheduleForMe()
    matches(saved,teams)
    headlines(saved,teams)
  }
  const labels = {players:'선수',teams:'구단',mag:'매거진',news:'경기 해설',tools:'도구'}
  function history() {
    const state = window.ccHistory?.read()
    const items = state?.items || []
    recent.textContent = '최근 본 콘텐츠'+(items.length?' '+items.length:'')
    if (active !== 'history') return
    const head = el('div',null,'my-heading')
    head.append(el('h2','최근 본 콘텐츠'),button('닫기','close'))
    panel.replaceChildren(head)
    if (!state) { panel.append(el('p','기록을 불러오지 못했어요.')); return }
    const list = el('div',null,'my-list')
    for (const item of items) {
      const row = el('div',null,'my-row')
      const category = item.path.split('/')[1]
      const resume = ['mag','news'].includes(category) && item.progress > 0 && item.progress < 98
      const a = link(item.path+(resume?'#continue-reading':''))
      a.append(el('small',labels[category]),el('span',item.title),el('b',resume?item.progress+'% 이어 읽기':'다시 보기 →'))
      const remove = button('×','remove')
      remove.dataset.path = item.path
      remove.setAttribute('aria-label',item.title+' 기록 지우기')
      row.append(a,remove)
      list.append(row)
    }
    const actions = el('div',null,'my-actions')
    if (pending) {
      actions.append(el('span',pending==='clear'?'목록을 모두 지울까요?':'기록을 끄면 목록도 지워져요.'),button('취소','cancel'),button(pending==='clear'?'모두 지우기':'끄고 지우기','confirm'))
    } else {
      if (items.length) actions.append(button('전체 삭제','clear'))
      actions.append(button(state.enabled?'기록 끄기':'기록 켜기','toggle'))
    }
    panel.append(el('p',state.enabled?'이 브라우저에서 최근 30일 동안 본 콘텐츠를 최대 6개까지 보관해요.':'이 브라우저의 기록 저장이 꺼져 있어요.'),list,actions)
    if (!items.length && state.enabled) list.append(el('p','아직 본 콘텐츠가 없어요. 선수, 구단, 도구, 기사 페이지를 열면 여기에 표시돼요.'))
  }
  function open(next) {
    const closing=active&&(active===next||!next)
    active = active === next ? '' : next
    refine=()=>{}
    pending = ''
    status.textContent = ''
    panel.hidden = !active
    pick.setAttribute('aria-expanded',String(active==='choose'))
    league.setAttribute('aria-expanded',String(active==='leagues'))
    team.setAttribute('aria-expanded',String(active==='teams'))
    recent.setAttribute('aria-expanded',String(active==='history'))
    panel.replaceChildren()
    if(active==='leagues'&&fan){
      const head=el('div',null,'my-heading'),group=el('div',null,'my-grid')
      head.append(el('h2','관심 대회 선택'),button('완료','close'))
      for(const [k,name] of Object.entries(fan.names)){
       const b=button('','league-star');b.dataset.competition=k
       b.append(el('i','☆'),el('span',name));group.append(b)
      }
      panel.append(head,el('p','선택한 대회의 경기와 결과를 이 브라우저의 맞춤 홈과 내 일정에서 볼 수 있어요.'),group)
      favorites()
    }
    if (active==='teams') chooseTeams()
    if (active==='choose') { choose(); favorites() }
    if(closing){
      const top=bar.getBoundingClientRect().top
      promote(picked(),follow?.chosen()||[])
      const shift=bar.getBoundingClientRect().top-top
      if(shift)window.scrollBy({top:shift,behavior:'instant'})
    }
    history()
    if (active) track('open_'+active)
  }
  root.addEventListener('click',event => {
    const b = event.target.closest('button')
    if (!b) {
      if (event.target.closest('.my-story')) track('news_click')
      if (event.target.closest('.my-row a')) track('recent_click')
      return
    }
    const action = b.dataset.action
    if(['selected61','personal41','agenda46','more129'].includes(action))return
    if(action==='league-star'){
      const id=b.dataset.competition
      status.textContent=fan.toggle(id)?fan.names[id]+(selectedLeagues().includes(id)?' 저장 완료':' 해제 완료'):'저장 공간을 확인해 주세요.'
      return
    }
    if (action==='leagues'||action==='choose' || action==='history' || action==='teams') return open(action)
    if (action==='close') {
      const trigger = active==='choose'?pick:active==='teams'?team:active==='leagues'?league:recent
      open('')
      trigger.focus()
      return
    }
    if(action==='club-star'){
      const id=b.dataset.teamId,result=follow.toggle(id)
      status.textContent=result===null?'브라우저 저장 공간을 확인해 주세요.':clubs[id].name+(result?' 저장 완료':' 해제 완료')
      return
    }
    if (action==='star') {
      const result = window.ccFavorites.toggle(b.dataset.id,'home')
      status.textContent = result===null?'저장할 수 없어요. 브라우저의 사이트 데이터 설정을 확인하세요.':
        b.lastChild.textContent+(result?' 선수를 해제했어요.':' 선수를 저장했어요.')
      if(result===false&&window.ccFavorites.alertChoice)status.append(window.ccFavorites.alertChoice(b.dataset.id,b.lastChild.textContent))
      return
    }
    if (action==='cancel' || action==='clear' || (action==='toggle' && window.ccHistory.read().items.length)) {
      pending = action==='cancel'?'':action
      history()
      panel.querySelector('.my-actions button')?.focus()
      return
    }
    if(!['confirm','remove','toggle'].includes(action))return
    const command = action==='confirm'?pending:action
    pending = ''
    const ok = window.ccHistory.change(command,b.dataset.path)
    status.textContent = ok?'최근 본 콘텐츠 설정을 반영했어요.':'기록을 변경할 수 없어요. 브라우저 설정을 확인하세요.'
    panel.querySelector('.my-actions button')?.focus()
  })
  root.addEventListener('keydown',e => {
    if (e.key==='Escape' && active) panel.querySelector('[data-action=close]')?.click()
  })
  document.addEventListener('cc-history',history)
  document.addEventListener('cc-home-players',e => {
    players = e.detail
    if (active==='choose') choose()
    favorites()
  })
  document.addEventListener('cc-favorites',favorites)
  if(!settingsPage)document.addEventListener('cc-spoiler',()=>headlines(picked(),follow?.chosen()||[]))
  window.addEventListener('storage',e=>{
    if(!settingsPage&&(!e.key||['cc.spoiler.v1','cc.news.hidden'].includes(e.key)))headlines(picked(),follow?.chosen()||[])
  })
  document.addEventListener('cc-clubs',favorites)
  document.addEventListener('cc-leagues',favorites)
  window.addEventListener('pageshow',favorites)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)favorites()})
  if(!settingsPage)setInterval(()=>{if(!document.hidden&&!games.hidden)matches(picked(),follow?.chosen()||[])},60000)
  const extraLoad=()=>window.ccExtraPlayers40().then(d=>{
    extra=d
    if(active==='choose')choose()
    favorites()
  }).catch(()=>{})
  if(settingsPage){
    window.ccPlayers44?.('overseas').then(data=>{
      players=data
      if(active==='choose')choose()
      favorites()
    })
    const anchor=()=>{
      if(location.hash==='#home-settings')layout.open=true
    }
    window.addEventListener('hashchange',anchor)
    anchor()
  }
  if(window.ccExtraPlayers40)extraLoad();else document.addEventListener('DOMContentLoaded',extraLoad,{once:true})
  open('')
  favorites()
  if(query.get('favorites')==='1'){
    const focus=()=>requestAnimationFrame(()=>{root.scrollIntoView({block:'start'});(active==='leagues'?league:active==='teams'?team:active==='history'?recent:pick).focus({preventScroll:true})})
    window.addEventListener('load',focus,{once:true})
    document.addEventListener('cc-home-players',focus,{once:true})
    const section=query.get('select')
    if(['choose','teams','leagues','history'].includes(section))open(section)
    focus()
  }
})()

// Reuse the existing six-item history. Dismissing a suggestion never deletes a saved position.
;(()=>{
  const home=document.getElementById('sg-home')
  if(!home||!window.ccHistory)return
  const card=document.createElement('aside')
  card.id='continue57'
  card.setAttribute('aria-label','읽던 글 이어보기')
  card.hidden=true
  card.innerHTML='<a><span class="ring57" aria-hidden="true"></span><span class="copy57"><small></small><strong></strong></span><b>이어 읽기 <span aria-hidden="true">→</span></b></a><button type="button" aria-label="이번 화면에서 이어 읽기 숨기기" title="이번 화면에서 숨기기">×</button>'
  const a=card.querySelector('a'),close=card.querySelector('button')
  let dismissed='',current=''
  function render(){
    const item=window.ccHistory.read().items.find(x=>/^\/(mag|news)\/[a-z0-9-]+\/$/.test(x.path)&&x.title&&x.progress>=5&&x.progress<98)
    current=item?item.path+'@'+item.time:''
    card.hidden=!current||current===dismissed
    if(card.hidden){
      a.removeAttribute('href')
      card.querySelector('strong').textContent=''
      return
    }
    a.href=item.path+'#continue-reading'
    card.querySelector('small').textContent=(item.path.startsWith('/mag/')?'매거진':'경기 해설')+' · '+item.progress+'% 읽음'
    card.querySelector('strong').textContent=item.title
    card.style.setProperty('--read57',item.progress+'%')
  }
  close.onclick=()=>{
    dismissed=current;render()
    const next=document.querySelector('#sg-newslinks-sec .hr-filters [aria-pressed=true],#sg-newslinks-sec .sg-sechead a')
    next?.focus({preventScroll:true})
  }
  function mount(){
    const news=home.querySelector('#sg-newslinks-sec')
    if(!news)return
    const head=news.querySelector('.sg-sechead')
    if(head)head.after(card)
    else news.prepend(card)
    render()
  }
  mount()
  document.addEventListener('cc-history',render)
  window.addEventListener('pageshow',render)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
  window.addEventListener('storage',e=>{
    if(!e.key||e.key==='cc.recent.v1')render()
  })
})()
// Keep the first homepage visit free of requests for unused personal features.
;(()=>{
 const root=document.querySelector('#sg-home #my-home')
 if(!root)return
 const loading=new Set()
 function load(name){
  if(loading.has(name))return
  loading.add(name)
  const script=document.createElement('script')
  script.async=false
  script.src='/pulse/'+name+'.js?v=152'
  script.onerror=()=>{loading.delete(name);script.remove()}
  script.onload=()=>{if(name==='alerts93')activate()}
  document.head.append(script)
 }
 function activate(){
  const has=k=>{try{return Object.keys(JSON.parse(localStorage.getItem(k))||{}).length>0}catch{return false}}
  const picked=['cc.favoritePlayers.v1','cc.favoriteAtlas.v1','cc.favoriteClubs.v1'].some(has)
  let alerts=false
  try{const o=JSON.parse(localStorage.getItem('cc.events93'));alerts=!!(Object.keys(o?.games||{}).length||o?.players?.length)}catch{}
  if((!picked||root.hidden)&&!alerts)return
  if(!document.getElementById('focus93-style')){
   const link=document.createElement('link')
   link.id='focus93-style';link.rel='stylesheet';link.href='/pulse/focus93.css?v=152'
   link.onerror=()=>link.remove()
   document.head.append(link)
  }
  if(!window.ccAlerts93){load('alerts93');return}
  load('notify93')
  if(picked&&!root.hidden)load('focus93')
 }
 for(const event of ['cc-favorites','cc-clubs','DOMContentLoaded'])document.addEventListener(event,activate)
 for(const event of ['online','storage','pageshow'])window.addEventListener(event,activate)
 activate()
})()
