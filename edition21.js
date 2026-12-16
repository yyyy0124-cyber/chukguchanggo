(() => {
  'use strict'
  const byId = id => document.getElementById(id)
  const home = byId('sg-home')
  if (!home) return
  const stamp = ms => new Date(ms + 32400000).toISOString()
  const now = () => stamp(Date.now()).slice(0,10)
  const date = byId('press-date')
  function updateDate() {
    date.dateTime = now()
    date.textContent = now().replaceAll('-','.')
  }
  updateDate()
  home.addEventListener('click',e=>{
    const a = e.target.closest('a[href]')
    if(!a || !window.gtag)return
    const section = a.closest('.press,.expats21,#sg-newslinks-sec,#sg-videos-sec,#match-centre,#analysis21')
    if(section)window.gtag('event','edition_click',{section:section.id||section.className,link_type:a.host===location.host?'site':'external'})
  })
  const el=(tag,text,cls)=>{
    const n=document.createElement(tag)
    if(text!=null)n.textContent=text
    if(cls)n.className=cls
    return n
  }
  const link=(url,text)=>{
    const a=el('a',text)
    a.href=url
    if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}
    return a
  }
  // Compare the same number of appearances in five completed club matches.
  function updateMinutes(ps) {
    const lead=home.querySelector('.cc-minute-lead')
    if(!lead)return
    const bars=lead.querySelector('.cc-bars')
    const heading=lead.querySelector('strong')
    bars.hidden=true
    bars.replaceChildren()
    heading.textContent='같은 출전 횟수, 실제로 뛴 시간은?'
    lead.querySelector('small').textContent='축구창고 기록 분석'
    const sample=[]
    for(const p of ps) {
      const games=p.form?.games
      if(!Array.isArray(games)||games.length!==5||!/^\d{4}-\d\d-\d\d$/.test(p.checked)||p.checked>now())continue
      if(!games.every((g,i)=>g && /^\d{4}-\d\d-\d\d$/.test(g.date) && g.date<=p.checked &&
        (!i || games[i-1].date>g.date) && ['선발','교체','출전'].includes(g.status) &&
        Number.isInteger(g.minutes) && g.minutes>=0))continue
      sample.push({name:p.name,checked:p.checked,mins:games.reduce((sum,g)=>sum+g.minutes,0)})
    }
    const checked=sample.map(v=>v.checked).sort().at(-1)
    const fresh=sample.filter(x=>x.checked===checked)
    const first=fresh.find(x=>x.name==='이강인') || fresh[0]
    const second=fresh.find(x=>x.name==='이영준' && x!==first) || fresh.find(x=>x!==first)
    if(!first||!second)return
    const pair=[first,second].sort((a,b)=>b.mins-a.mins)
    const gap=pair[0].mins-pair[1].mins
    const max=Math.max(450,pair[0].mins)
    for(const row of pair){
      const bar=el('i')
      bar.style.setProperty('--w',(100*row.mins/max).toFixed(3)+'%')
      const line=el('span',row.name)
      line.append(bar,row.mins+'분')
      bars.append(line)
    }
    const date=first.checked.replaceAll('-','.')
    lead.querySelector('small').textContent='최근 공식전 5경기　/　'+date+' 기준'
    heading.textContent=gap?'둘 다 5경기 출전, 왜 '+gap+'분 차이 났을까?':'두 선수의 최근 5경기 출전 시간은?'
    bars.setAttribute('aria-label',date+' 기준 소속팀 최근 5경기 출전 시간')
    bars.hidden=false
  }
  // Reuse the fixture loader so this list, the schedule and favorites share one roster.
  const roster=byId('roster21')
  document.addEventListener('cc-home-players',async({detail})=>{
    if(!roster||!Array.isArray(detail))return
    const ps=detail.filter(p=>p?.name&&/^[a-z0-9-]+$/.test(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'ko'))
    if(!ps.length)return
    updateMinutes(ps)
    const pool=await window.ccExtraPlayers40?.().catch(()=>[])||[]
    for(const p of pool){
      if(!Array.isArray(p.stats)||ps.some(x=>x.id===p.id))continue
      const [apps,goals,assists]=p.stats
      ps.push({...p,apps,goals,assists})
    }
    ps.sort((a,b)=>a.name.localeCompare(b.name,'ko'))
    document.dispatchEvent(new CustomEvent('cc-roster42',{detail:ps}))
    const table=roster.querySelector('tbody')
    const count=n=>Number.isInteger(n)&&n>=0
    const cell=n=>count(n)?n:'–'
    const rows=ps.map(p=>{
      const tr=el('tr')
      const a=link('/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/','')
      a.append(el('strong',p.name),el('small',p.club))
      const th=el('th')
      th.scope='row'
      th.append(a)
      const apps=count(p.apps)?p.apps:count(p.starts)&&count(p.subs)?p.starts+p.subs:null
      const ga=count(p.goals)&&count(p.assists)?p.goals+p.assists:null
      tr.append(th,...[apps,p.goals,p.assists,ga].map(n=>el('td',cell(n))))
      return tr
    })
    table.replaceChildren(...rows)
    roster.querySelector('summary').textContent='해외파 '+ps.length+'명 출전·공격포인트'
    roster.hidden=false
  })
  const key=(label,pressed,action)=>{
    const b=el('button',label)
    b.type='button'
    b.setAttribute('aria-pressed',String(pressed))
    b.onclick=action
    return b
  }
  const data=window.ccLeagueData
  if(!data?.leagues?.length)return
  const group=byId('league-choices'),content=byId('score-content')
  const day=86400000
  const models=new Map()
  let league=data.leagues[0],mode='next',expanded=false
  const labels={'eng.1':'EPL','kor.1':'K리그1','kor.2':'K리그2','esp.1':'라리가','ger.1':'분데스리가','ita.1':'세리에 A','fra.1':'리그 1'}
  const icons={"eng.1":47,"esp.1":87,"ger.1":54,"ita.1":55,"fra.1":53,"kor.1":9080,"kor.2":9116,"42":42,"73":73,"130":130,"223":223}
  function icon(btn,id){
   if(!icons[id])return
   const img=el('img')
   img.alt='';img.width=22;img.height=22;img.decoding='async';img.loading='lazy'
   img.onerror=()=>img.remove()
   const url='/assets/competitions/'+icons[id]+'.png'
   if(window.ccNear59)window.ccNear59(img,url);else img.src=url
   btn.prepend(img)
  }
  for(const l of data.leagues){
    models.set(l.id,{checked:0})
    const b=key(labels[l.id],l===league,()=>{
      cup=null;epoch++
      league=l
      expanded=false
      for(const child of group.querySelectorAll('button'))child.setAttribute('aria-pressed',String(child===b))
      mode=games(l).next.length?'next':'results'
      render()
      refresh(l)
      if(typeof window.gtag==='function')window.gtag('event','league_select',{league:l.id})
    })
    icon(b,l.id);b.setAttribute('aria-label',l.name)
    group.append(b)
  }
  let cup=null,pending,epoch=0,groupIndex=0
  const competitions={'42':['챔스','챔피언스리그'],'73':['유로파','유로파리그'],'130':['MLS','메이저리그 사커'],'223':['J1리그','J1리그']}
  for(const [id,[abbr,title]] of Object.entries(competitions)){
   const b=key(abbr,false,async()=>{
    const ticket=++epoch
    cup={id,title}
    for(const child of group.querySelectorAll('button'))child.setAttribute('aria-pressed',String(child===b))
    name.textContent=title;rows.textContent='기록을 불러오는 중입니다.';ranks.replaceChildren();ft.replaceChildren();more.hidden=true
    try{
     pending??=window.ccCups48?window.ccCups48():fetch('/pulse/cups.json',{cache:'no-cache',signal:AbortSignal.timeout(9500)}).then(r=>r.json())
     const d=(await pending)[id]
     if(ticket!==epoch)return
     if(!d?.games?.length)throw Error()
     window.ccLineups?.registerCup(id,d)
     cup.data=d;groupIndex=0;expanded=false
     mode=d.games.some(g=>!g[3]&&Date.parse(g[0]+':00+09:00')>Date.now())?'next':'results'
     render()
    }catch{
     pending=null
     if(ticket===epoch)rows.replaceChildren(link('https://www.fotmob.com/leagues/'+id+'/overview','대회 원자료 확인 ↗'))
    }
   })
   icon(b,id);b.dataset.cup=id;b.setAttribute('aria-label',title);group.append(b)
  }
  function drawCup(){
   const {id,title,data:d}=cup
   if(!d)return
   const future=mode==='next'
   const list=future?d.games.filter(g=>!g[3]&&Date.parse(g[0]+':00+09:00')>Date.now()):d.games.filter(g=>g[3]).reverse()
   upcoming.setAttribute('aria-pressed',future);final.setAttribute('aria-pressed',!future)
   name.textContent=title;rows.replaceChildren();ranks.replaceChildren()
   const cell=(tag,k)=>{
    const [text,slug]=d.teams[k],item=el(tag)
    const local=window.ccClubs30?.[slug]?.name
    if(window.ccMark)item.innerHTML=ccMark.match(local||text)
    item.append(document.createTextNode(text));return item
   }
   for(const [when,h,a,y,r,u] of list.slice(0,expanded?list.length:5)){
    const row=el('a',null,'m-row')
    row.href='https://www.fotmob.com'+u;row.target='_blank';row.rel='noopener noreferrer'
    const date=el('span',when.slice(5,10).replace('-','.'))
    date.append(el('small',future?when.slice(11):'종료'))
    row.append(date,cell('b',h),el('strong',future?'VS':y.replace(' - ',' – ')),cell('b',a))
    row.dataset.dayCup=u.split('#').pop()
    row.dataset.kick=when
    if(future)window.ccLineups?.mark(row,row.dataset.dayCup,id)
    window.ccDay?.cup(row)
    if(r==='final')row.prepend(el('small','결승','final36'))
    rows.append(row)
   }
   if(!list.length)rows.append(el('p',future?'등록된 다음 경기가 없습니다.':'아직 종료된 경기가 없습니다.'))
   more.hidden=list.length<=5;more.textContent=expanded?'접기':'나머지 '+(list.length-5)+'경기 보기'
   more.setAttribute('aria-expanded',expanded)
   ft.replaceChildren(el('span',d.day+' · 한국시간'),link('https://www.fotmob.com/leagues/'+id+'/overview','풋몹 전체 일정 ↗'))
   const header=el('div',null,'m-head'),options=el('div',null,'m-options')
   if(d.groups.length>1)d.groups.forEach(([label],i)=>options.append(key(label==='Eastern'?'동부':'서부',i===groupIndex,()=>{groupIndex=i;drawCup()})))
   header.append(el('h3',d.season.replace('2026/2027','2026/27')+(['42','73'].includes(id)?' 리그 페이즈':' 정규리그')),options)
   const table=el('div',null,'cuptable36'),group=d.groups[groupIndex][1]
   const head=el('div');['순위','구단','경기','득실','승점'].forEach(v=>head.append(el('small',v)));table.append(head)
   group.forEach(([k,apps,points,gd,w,draw,l],i)=>{
    const row=el('a'),slug=d.teams[k][1]
    row.href=slug?'/teams/'+slug+'/':'https://www.fotmob.com/teams/'+k+'/overview'
    row.title=w+'승 '+draw+'무 '+l+'패'
    row.append(el('b',String(i+1)),cell('span',k),el('span',String(apps)),el('span',String(gd)),el('b',String(points)))
    table.append(row)
   })
   const show=key('전체 순위 보기',false,()=>{
    const on=table.classList.toggle('all36');show.textContent=on?'접기':'전체 순위 보기';show.setAttribute('aria-pressed',on)
   })
   show.classList.add('expand36');ranks.append(header,table,show)
   window.ccProject48?.(ranks,id,d,group)
  }
  const nt=link('#national','국가대표 ↗')
  nt.onclick=()=>window.navTo('national')
  group.append(nt)
  const box=el('div',null,'fixture21')
  const top=el('div',null,'m-head')
  const name=el('h3')
  const switchMode=next=>{mode=next;expanded=false;render()}
  const upcoming=key('예정',true,()=>switchMode('next'))
  const final=key('결과',false,()=>switchMode('results'))
  const controls=el('div',null,'m-options')
  controls.append(upcoming,final)
  top.append(name,controls)
  const rows=el('div',null,'m-rows')
  rows.setAttribute('aria-live','polite')
  const more=el('button')
  more.type='button'
  more.onclick=()=>{expanded=!expanded;render()}
  const ft=el('div',null,'m-proof')
  box.append(top,rows,more,ft)
  const ranks=el('div',null,'ranks21')
  content.replaceChildren(box,ranks)
  function games(l){
    const m=models.get(l.id)
    const limit=Date.now()
    const current=m.games && limit-m.gameAt<30*60000
    const nextFeed=current&&m.games.next.length>0
    const next=(nextFeed?m.games.next:l.next).filter(r=>Date.parse(r[0]+':00+09:00')>limit)
    const recent=current&&m.games.results.length>0
    return {next,results:recent?m.games.results:l.results,fromFeed:mode==='next'?nextFeed:recent}
  }
  function render(){
    if(cup)return drawCup()
    const l=league,m=models.get(l.id),k=l.id.startsWith('kor.')
    const {next,results,fromFeed}=games(l)
    const future=mode==='next', list=future?next:results
    const src='https://www.theguardian.com/football/'+l.path+'/'
    name.textContent=l.name
    upcoming.setAttribute('aria-pressed',String(future))
    final.setAttribute('aria-pressed',String(!future))
    rows.replaceChildren()
    for(const [when,h,a,hs,as,tag,mid] of list.slice(0,expanded?list.length:5)){
      const id=mid||[...l.next,...l.results].find(v=>v[1]===h&&v[2]===a&&v[0].slice(0,10)===when.slice(0,10))?.[6]
      const row=el(id?'a':'div',null,'m-row')
      if(id)row.href='/match/?game='+id
      const d=el('span',future?when.slice(5,10).replace('-','.'):when)
      d.append(el('small',future?when.slice(11,16):tag||'종료'))
      const teamCell=team=>{
        const b=el('b')
        if(window.ccMark?.match)b.innerHTML=window.ccMark.match(team)
        b.append(document.createTextNode(team))
        return b
      }
      row.append(d,teamCell(h),el('strong',future?'vs':hs+' – '+as),teamCell(a))
      if(future&&id)window.ccLineups?.mark(row,id)
      rows.append(row)
    }
    if(!list.length)rows.append(el('p',future?'확인된 예정 경기가 없습니다. 아래 일정에서 다음 경기를 확인하세요.':'확인된 경기 결과가 없습니다.'))
    more.hidden=list.length<=5
    more.textContent=expanded?'접기':'나머지 '+Math.max(0,list.length-5)+'경기 보기'
    more.setAttribute('aria-expanded',String(expanded))
    const old=Date.now()-Date.parse(data.checked+'T00:00:00+09:00')>7*day
    const archived=old?'보관 기록 · ':''
    const dayLabel=fromFeed?stamp(m.gameAt).slice(0,16).replace('T',' '):archived+(future?l.checked||data.checked:l.resultsChecked||data.checked)
    const source=fromFeed?'ESPN':l.fixtureSource?'풋몹':k?'K리그':'가디언'
    const gameURL=!fromFeed&&l.fixtureSource?l.fixtureSource:fromFeed?'https://www.espn.com/soccer/schedule/_/league/'+l.id:k?'https://portal.kleague.com/main/schedule/calendar.do':src+(future?'fixtures':'results')
    ft.replaceChildren(el('span',('한국시간')+' · '+dayLabel+' 확인'),link(gameURL,source+' '+(future?'일정':'결과')+' ↗'))
    const fresh=m.table&&Date.now()-m.tableAt<1800000
    if(window.ccStandings28?.(ranks,l,fresh?m.table:null,fresh?stamp(m.tableAt).slice(0,10):null,m.games?.formEvents))return
    const table=el('table')
    table.setAttribute('aria-label',l.name+' 상위 5팀')
    const head=table.createTHead().insertRow()
    for(const s of ['순위','구단','경기','득실','승점'])head.append(el('th',s))
    const tbody=table.createTBody()
    for(const [i,[team,games,gd,pts]] of (fresh?m.table:l.table).entries()){
      const row=tbody.insertRow()
      for(const value of [i+1,team,games,(gd>0?'+':'')+gd,pts]) row.insertCell().textContent=value
    }
    const footer=el('div',null,'m-proof')
    const rankURL=fresh?'https://www.espn.com/soccer/standings/_/league/'+l.id:k?'https://www.kleague.com/record/team.do':src+'table'
    footer.append(el('span',(fresh?'ESPN · '+stamp(m.tableAt).slice(0,16).replace('T',' '):archived+(k?'K리그':'가디언')+' · '+data.checked)+' 확인'),link(rankURL,'전체 순위 ↗'))
    ranks.replaceChildren(el('h3','리그 순위'),table,footer)
  }
  const ko=t=>window.fxName?.(t)||t
  const team=t=>Object.values(window.ccClubs30||{}).find(c=>c.uid===String(t?.id))?.short||(typeof t?.displayName==='string' && t.displayName.trim()?ko(t.displayName.trim()):'')
  const numeric=v=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^[+-]?\d+$/.test(v)?Number(v):NaN
  function standings(d,l){
    const groups=d.children||[]
    if(groups.length!==1)return
    const entries=groups[0]?.standings?.entries
    const archive=window.ccTables28?.rows[l.id]
    if(!Array.isArray(entries)||entries.length<5||archive&&entries.length!==archive.length)return
    const rows=entries.map(e=>{
      const stat=k=>numeric(e.stats.find(s=>s.name===k)?.value)
      const uid=String(e.team.id),prev=archive?.find(r=>r[5]===uid)
      return [stat('rank'),prev?.[0]||team(e.team),stat('gamesPlayed'),stat('pointDifferential'),stat('points'),'',uid,null,null,e.note?.description||'']
    }).sort((a,b)=>a[0]-b[0])
    if(rows.some(([rank,t,g,gd,p],i)=>rank!==i+1||!t||![g,gd,p].every(Number.isInteger)||g<0||g>50||p>g*3))return
    if(new Set(rows.map(r=>r[1])).size!==rows.length)return
    const date=now()
    const sameSeason=l.id==='kor.1'?date<'2027-01-01':date<'2027-07-01'
    if(sameSeason && rows.slice(0,5).reduce((s,r)=>s+r[2],0)<l.table.reduce((s,r)=>s+r[1],0)-2)return
    if(sameSeason&&archive&&rows.some(r=>{const old=archive.find(x=>x[5]===r[6]);return !old||old[1]>r[2]}))return
    return rows.map(r=>r.slice(1))
  }
  async function refresh(l,section=false){
    const m=models.get(l.id)
    if(l.id==='kor.2'||document.hidden||(!section&&home.hidden)||Date.now()-m.checked<600000)return
    m.checked=Date.now()
    const dayID=delta=>stamp(Date.now()+delta*day).slice(0,10).replaceAll('-','')
    const path='v2/sports/soccer/'+l.id+'/'
    const request=async p=>{
      const r=await fetch('https://site.api.espn.com/apis/'+p,{signal:AbortSignal.timeout(7500),referrerPolicy:'no-referrer',credentials:'omit'})
      if(!r.ok)throw Error('feed unavailable')
      return r.json()
    }
    await Promise.allSettled([
      request(path+'standings').then(d=>{
        const table=standings(d,l)
        if(table){m.table=table;m.tableAt=Date.now()}
      })
    ])
    if(league===l)render()
    document.dispatchEvent(new CustomEvent('cc-league-update',{detail:l.id}))
  }
  // The league tabs share the match centre cache without changing its selected league.
  window.ccLeaguePanel=(id,update=false)=>{
    const l=data.leagues.find(x=>x.id===id)
    if(!l)return
    if(update)refresh(l,true)
    const m=models.get(id)
    const fresh=m.table&&Date.now()-m.tableAt<1800000
    const recent=m.games?.results.length&&Date.now()-m.gameAt<1800000
    return {...l,...games(l),table:fresh?m.table.slice(0,5):l.table,fullTable:fresh?m.table:null,formEvents:m.games?.formEvents,
      checked:fresh?stamp(m.tableAt).slice(0,10):l.checked||data.checked,liveTable:!!fresh,liveResults:!!recent,liveNext:!!m.games?.next.length&&Date.now()-m.gameAt<1800000}
  }
  function tick(){
    if(document.hidden||home.hidden)return
    updateDate()
    render()
    refresh(league)
  }
  document.addEventListener('cc-live-final',render)
  mode=games(league).next.length?'next':'results'
  render()
  refresh(league)
  document.addEventListener('visibilitychange',tick)
  new MutationObserver(tick).observe(home,{attributes:true,attributeFilter:['hidden']})
  setInterval(tick,60000)
})()
