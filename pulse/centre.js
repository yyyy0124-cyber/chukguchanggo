(()=>{
 'use strict'
 const el=id=>document.getElementById(id),root=el('hub39'),day=window.ccDay,api=window.ccLineups
 if(!root||!day||!api||el('domesticCups'))return
 const kr=root.dataset.mode==='kr',tabs=root.querySelector('.switch39'),list=el('games39'),filter=el('league39'),mine=el('mine39'),reload=el('refresh39')
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
 const kst=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
 const labels=['진행 중','오늘','예정','종료']
 let active=kr?1:0,only=new URLSearchParams(location.search).get('mine')==='1',prev='',limit=12,loaded=false
 const known=new Map(),highlights=new Map()
 const important=e=>['득점','자책골','PK 득점','교체','퇴장','경고 누적 퇴장'].includes(e[3])
 const kind=e=>e[3]==='교체'?'sub':e[3].includes('퇴장')?'red':'goal'
 const describe=e=>e[0]+(e[1]?'+'+e[1]:'')+'′ '+e[3]
 // Scorer, minute and goal type can be corrected after the score changes.
 const eventKey=(e,i,events)=>kind(e)==='goal'&&important(e)
  ?'goal:'+e[2]+':'+events.slice(0,i+1).filter(x=>important(x)&&kind(x)==='goal'&&x[2]===e[2]).length
  :JSON.stringify(e.slice(0,5))
 const announcements=node('div',null,'announce46')
 announcements.setAttribute('role','status');announcements.setAttribute('aria-atomic','true')
 list.before(announcements)
 function observe(items){
  const messages=[]
  for(const [key,r] of items){
   if(!day.live(r)||window.ccSpoiler?.protects(key,r))continue
   const events=(r.fastEvents?.length?r.fastEvents:r.events||[]).filter(important)
   const old=known.get(key),keys=events.map(eventKey)
   const fresh=old?events.filter((e,i)=>!old.has(keys[i])):[]
   if(fresh.length){
    const last=fresh.at(-1)
    highlights.set(key,{until:Date.now()+45000,id:keys[events.indexOf(last)]})
    messages.push(r.names[last[2]]+' '+describe(last)+(last[4]?' '+last[4]:''))
   }
   const history=old?[...old]:[]
   // A verified rollback frees that goal number for a later, legitimate goal.
   const confirmed=r.complete&&(!r.fastSource||r.verifiedEvents)
   known.set(key,new Set([...history.filter(id=>!confirmed||!id.startsWith('goal:')),...keys]))
  }
  if(messages.length)announcements.textContent=messages.join(' · ')
 }
 function section(text,items,foldable=false){
  const group=node('section',null,'group39')
  if(foldable){
   const title=node('h2'),toggle=node('button',text)
   toggle.dataset.league=text
   toggle.append(node('small',items.length+'경기'))
   const sync=()=>{
    const open=!closed.has(text)
    toggle.setAttribute('aria-expanded',String(open))
    group.classList.toggle('folded92',!open)
   }
   toggle.onclick=()=>{if(closed.has(text))closed.delete(text);else closed.add(text);persist();sync()}
   sync();title.append(toggle);group.append(title)
  }else group.append(node('h2',text))
  for(const pair of items){
   const [k,r]=pair,a=day.card(pair)
   const box=node('article',null,'game39')
   if(foldable&&r.state!=='post'){
    const unknown=node('small','중계 미확인','unknown92')
    a.append(unknown)
   }
   box.append(a)
   const history=r.fastEvents?.length?r.fastEvents:r.events?.filter(e=>r.complete||!e[3].includes('득점')&&e[3]!=='자책골')||[]
   const last=history.filter(important).at(-1)||history.at(-1)
   if(last&&r.state!=='pre'){
    const line=node('div',null,'last43')
    const action=important(last)?kind(last):'card'
    line.dataset.action=action
    const who=last[3]==='교체'&&last[5]?last[5]+' → '+last[4]:last[4]
    line.append(node('b',describe(last)),node('span',r.names[last[2]]+(who?' · '+who:'')))
    if(day.live(r)){
     const h=highlights.get(k)
     if(h&&h.until>Date.now()&&h.id===eventKey(last,history.indexOf(last),history)){
      box.dataset.change=action
      const tag=node('small','새 소식','new46')
      line.prepend(tag)
      setTimeout(()=>{tag.remove();delete box.dataset.change},h.until-Date.now())
     }
    }
    a.append(line)
   }
   if(r.kr.length){
    a.querySelector('.who38')?.remove()
    for(const p of r.kr){
     const stat=r.stats.find(x=>x[1]===p[1]),line=node('div',null,'player39')
     const who=node('a',p[2]+' ↗')
     if(/^(atlas\/)?[a-z0-9-]+$/.test(p[4]))who.href='/players/'+p[4]+'/'
     const values=[day.role97(r,p),stat?.[4]!=null?stat[4]+'분':'',stat?.[8]?stat[8]+'골':'',stat?.[9]?stat[9]+'도움':''].filter(Boolean)
     line.append(who,node('span',values.join(' · ')))
     if(stat?.[3])line.append(node('b','평점 '+stat[3].toFixed(1)))
     box.append(line)
    }
   }
   if(!kr){box.dataset.match101=k;pinGame(box,k,r)}
   else{
    const foot=node('div',null,'foot101')
    if(!a.querySelector('.stale44')&&r.checked)foot.append(node('small',day.stamp(r)))
    const picks=window.ccMatchPicks
    if(picks)foot.append(picks.button(picks.ids(k,r),day.favorite(r,k),r.names.join(' 대 ')))
    if(foot.childElementCount)box.append(foot)
   }
   group.append(box)
  }
  list.append(group)
 }
 const brief=node('section',null,'digest46')
 if(kr)root.querySelector('.hero39').after(brief)
 function digest(records,today){
  const yesterday=new Date(Date.parse(today+'T00:00Z')-86400000).toISOString().slice(0,10)
  const todayGames=records.filter(([,r])=>r.t.startsWith(today)).sort((a,b)=>a[1].t.localeCompare(b[1].t))
  const prev=records.filter(([,r])=>r.t.startsWith(yesterday)&&r.state==='post')
  const next=records.find(([,r])=>r.state==='pre'&&r.t.slice(0,10)>today)
  function build(items){
   const picks=[]
   for(const [k,r] of items){
    for(const p of r.kr){
     const stats=r.stats.find(v=>v[1]===p[1]),opp=r.names[1-p[0]]
     const status=day.role97(r,p)
     const state=r.state==='pre'&&!day.waiting(r)?r.t.slice(11,16):day.status(r)
     const statsLine=[status,stats?.[4]!=null?stats[4]+'분':'',stats?.[8]?stats[8]+'골':'',stats?.[9]?stats[9]+'도움':''].filter(Boolean)
     const line=node('a',null,'drow46');line.href=day.href(k,r)
  line.dataset.kick=r.t;line.dataset.phase=r.state;line.dataset.roster=p[4]
     const main=node('span');main.append(node('b',p[2]),node('small',opp+'전'))
     line.append(node('time',state),main,node('span',statsLine.join(' · ')))
     if(day.live(r))line.dataset.live='yes'
     picks.push({line,weight:(stats?.[8]||0)*3+(stats?.[9]||0)*2+(stats?.[4]||0)/180})
    }
   }
   return picks
  }
  const now=build(todayGames),last=build(prev).sort((a,b)=>b.weight-a.weight)
  const expanded=brief.querySelector('details[open]')?.parentElement.dataset.group
  brief.replaceChildren()
  const head=node('div',null,'digestHead46')
  head.append(node('h2','해외파 브리핑'),node('small',today.slice(5).replace('-','.')+' · 한국시간'))
  brief.append(head)
  function group(title,items){
   const section=node('div',null,'digestGroup46')
   section.dataset.group=title
   section.append(node('strong',title))
   for(const item of items.slice(0,3))section.append(item.line)
   if(items.length>3){
    const more=node('details');more.open=expanded===title;more.append(node('summary','나머지 '+(items.length-3)+'명 보기'))
    for(const item of items.slice(3))more.append(item.line)
    section.append(more)
   }
   brief.append(section)
  }
  if(now.length)group('오늘 소속팀 경기 · '+now.length+'명',now)
  else{
   brief.append(node('p','오늘 등록된 소속팀 경기가 없습니다.'))
   if(next)group('다음 경기 · '+next[1].t.slice(5,10).replace('-','.'),build([next]))
  }
  if(last.length)group('어제 결과 · '+last.length+'명',last)
  else brief.append(node('p','어제 확인된 경기 결과가 없습니다.'))
  brief.hidden=!records.length
 }
 // A calendar day and a night are half-open KST intervals. Before 06:00
 // the ongoing night belongs to the previous evening, even across New Year.
 const query=new URLSearchParams(location.search)
 const shift=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)
 const validDate=v=>/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&shift(v,0)===v
 const nights=()=>shift(kst(),new Date(Date.now()+32400000).getUTCHours()<6?-1:0)
 const modes=['live','all','next','done']
 let chosen=validDate(query.get('date'))?query.get('date'):''
 let previousNight=!chosen&&query.get('night')==='last'
 let night=previousNight||(!chosen&&query.get('night')==='1'),first=query.get('kr')==='1',league=query.get('league')||''
 let season={},seasonFailed=false,loading,rangeKey=''
 // Only keep fixture IDs and collapsed competitions on this device.
 const prefs101='cc.centre.101'
 function readPrefs(){
  try{
   const v=JSON.parse(localStorage.getItem(prefs101))
   const valid=(a,n)=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.length<=90).slice(-n):[]
   return [valid(v.pins,30),valid(v.closed,70)]
  }catch{return [[],[]]}
 }
 const [savedPins,savedClosed]=kr?[[],[]]:readPrefs()
 const pins=new Set(savedPins),closed=new Set(savedClosed)
 const dock=node('div',null,'dock101'),jump=node('div',null,'jump101'),rail=node('div',null,'rail101')
 const compare=node('button','고정 경기'),notice=node('span',null,'announce46')
 let compact=!kr&&history.state?.compact101===true
 // Navigation Timing may be unavailable even though the browser restored this history entry.
 const navigationType=performance.getEntriesByType?.('navigation')?.[0]?.type
 const savedAnchor=history.state?.anchor101
 const returning=navigationType==='back_forward'||(!navigationType&&savedAnchor?.route===location.href)
 let anchor=!kr&&returning&&Number.isFinite(savedAnchor?.y)?savedAnchor:null
 const restore=anchor?new AbortController():null
 if(restore){
  const stop=()=>{anchor=null;restore.abort()}
  for(const type of ['wheel','touchstart','pointerdown','keydown','pagehide'])
   window.addEventListener(type,stop,{capture:true,passive:true,signal:restore.signal})
  setTimeout(stop,10000)
 }
 function persist(){
  try{localStorage.setItem(prefs101,JSON.stringify({pins:[...pins],closed:[...closed]}))}
  catch{notice.textContent='현재 화면에서만 설정을 유지합니다.'}
 }
 function changeMode(on){
  compact=on
  history.replaceState({...history.state,compact101:on},'')
 }
 function pinGame(box,k,r){
  const b=node('button',pins.has(k)?'고정 해제':'＋ 고정','pin101')
  b.dataset.pin=k
  b.setAttribute('aria-pressed',String(pins.has(k)))
  b.setAttribute('aria-label',r.names.join(' 대 ')+' 경기 '+b.textContent)
  b.onclick=()=>{
   if(pins.has(k))pins.delete(k)
   else{
    if(pins.size>=30)pins.delete(pins.values().next().value)
    pins.add(k)
   }
   persist()
   const y=b.getBoundingClientRect().top
   render(true)
   const after=[...list.querySelectorAll('[data-pin]')].find(n=>n.dataset.pin===k)
   if(after)window.scrollBy(0,after.getBoundingClientRect().top-y)
   else compare.focus({preventScroll:true})
   notice.textContent=pins.has(k)?'상단에 고정했습니다.':'고정을 해제했습니다.'
  }
  const foot=node('div',null,'foot101')
  if(r.checked&&!box.querySelector('.stale44'))foot.append(node('small',day.stamp(r)))
  const picks=window.ccMatchPicks
  if(picks)foot.append(picks.button(picks.ids(k,r),day.favorite(r,k),r.names.join(' 대 ')))
  foot.append(b)
  box.append(foot)
 }
 function goTo(target,focus=true){
  if(!target)return
  const group=target.closest('.group39')
  if(group?.classList.contains('folded92'))group.querySelector('[data-league]').click()
  target.scrollIntoView({block:'start',behavior:'instant'})
  if(focus)target.focus({preventScroll:true})
 }
 function navigation(groups,rows,selectedPins){
  const find=(attr,v)=>[...list.querySelectorAll('['+attr+']')].find(n=>n.getAttribute(attr)===v)
  const old=document.activeElement,offset=rail.scrollLeft,x=jump.scrollLeft
  const navFocus=old?.dataset?.jump101
  jump.replaceChildren();rail.replaceChildren()
  compare.hidden=!selectedPins.length
  compare.textContent=compact?'전체 목록':'고정 모아보기 '+selectedPins.length
  compare.setAttribute('aria-pressed',String(compact))
  const top=[...selectedPins,...rows.filter(([k,r])=>!pins.has(k)&&day.live(r)&&!compact)]
  dock.hidden=!top.length
  for(const [k,r] of top){
   const b=node('button'),state=node('small',day.live(r)?day.status(r):r.state==='post'?'종료':r.t.slice(11,16))
   b.append(state,node('span',r.names.join(' · ')))
   b.setAttribute('aria-label',r.names.join(' 대 ')+' 경기로 이동 · '+state.textContent)
   b.dataset.jump101=k
   if(day.live(r))b.classList.add('now101')
   if(pins.has(k))state.prepend('★ ')
   b.onclick=()=>goTo(find('data-match101',k)?.querySelector('a'))
   rail.append(b)
  }
  jump.hidden=groups.size<2||compact
  if(!jump.hidden)for(const [name,items] of groups){
   const b=node('button',name+' '+items.length)
   b.dataset.jump101=name
   b.onclick=()=>goTo(find('data-league',name))
   jump.append(b)
  }
  rail.scrollLeft=offset;jump.scrollLeft=x
  if(navFocus)[...root.querySelectorAll('[data-jump101]')].find(n=>n.dataset.jump101===navFocus)?.focus({preventScroll:true})
  if(anchor){
   const box=find('data-match101',anchor.id)
   if(box&&!loading&&loaded){
    const position=anchor.y,id=anchor.id
    anchor=null
    // Restoring scroll and inserting the alert controls can happen in either order.
    const align=()=>{
     if(restore.signal.aborted)return
     const restored=find('data-match101',id)
     if(!restored||!restored.getClientRects().length)return
     const shift=restored.getBoundingClientRect().top-position
     if(Math.abs(shift)>1)window.scrollBy({top:shift,behavior:'instant'})
    }
    requestAnimationFrame(()=>requestAnimationFrame(align))
    setTimeout(align,160)
    setTimeout(()=>{align();restore.abort()},450)
   }
  }
 }
 function setupDock(){
  jump.setAttribute('aria-label','대회 바로가기');jump.setAttribute('role','group')
  rail.setAttribute('aria-label','고정 및 진행 중인 경기');rail.setAttribute('role','group')
  dock.hidden=jump.hidden=true
  notice.setAttribute('role','status')
  compare.onclick=()=>{changeMode(!compact);render(true);list.scrollIntoView({block:'start'})}
  dock.append(compare,rail)
  list.before(jump,dock,notice)
  list.addEventListener('click',event=>{
   const target=event.target.closest('a')?.closest('[data-match101]')
   if(target)history.replaceState({...history.state,anchor101:{id:target.dataset.match101,y:target.getBoundingClientRect().top,route:location.href}},'')
  },true)
 }
 const names={'47':'프리미어리그','87':'라리가','54':'분데스리가','55':'세리에 A','53':'리그 1','9080':'K리그1','9116':'K리그2','42':'챔피언스리그','73':'유로파리그','130':'MLS','223':'J1리그'}
 const aliases={'Bundesliga':'분데스리가','Premier League':'프리미어리그','Liga Portugal':'포르투갈 프리메이라리가','프리메이라리가':'포르투갈 프리메이라리가'}
 const region=node('section',null,'dates92')
 const picker=node('input'),week=node('div',null,'week92'),tonight=node('button','오늘 밤'),back=node('button','‹'),forward=node('button','›'),reset=node('button','오늘'),korea=node('button','한국 선수 우선')
 const switchNight=node('button','지난밤')
 function selected(){return chosen||(previousNight?shift(nights(),-1):night?nights():kst())}
 function remember(){
  const u=new URL(location.href)
  for(const [key,value] of Object.entries({date:chosen,night:night?(previousNight?'last':'1'):'',kr:first?'1':'',mine:only?'1':'',league,view:modes[active]})){
   if(value)u.searchParams.set(key,value)
   else u.searchParams.delete(key)
  }
  history.replaceState(history.state,'',u)
 }
 function choose(date,evening=false,previous=false){
  previousNight=evening&&previous
  chosen=date;night=evening;active=1;limit=12
  remember();render()
 }
 function setup(){
  active=modes.includes(query.get('view'))?modes.indexOf(query.get('view')):1
  labels.splice(0,4,'진행 중','전체','예정','종료')
  const bar=node('div',null,'bar92')
  region.setAttribute('aria-label','경기 날짜 선택')
  picker.type='date';picker.setAttribute('aria-label','경기 날짜')
  picker.onchange=()=>validDate(picker.value)?choose(picker.value):picker.value=selected()
  back.setAttribute('aria-label','전날 경기');forward.setAttribute('aria-label','다음 날 경기')
  back.onclick=()=>choose(shift(selected(),-1));forward.onclick=()=>choose(shift(selected(),1))
  reset.onclick=()=>choose('')
  tonight.onclick=()=>choose('',!night||previousNight)
  switchNight.type='button'
  switchNight.className='night-switch154'
  switchNight.onclick=()=>choose('',true,!previousNight)
  const caption=node('div',null,'night-caption154')
  const status=el('status39')
  status.before(caption)
  caption.append(status,switchNight)
  korea.onclick=()=>{first=!first;limit=12;remember();render()}
  bar.append(back,picker,forward,reset,tonight)
  for(let i=-3;i<=3;i++){
   const b=node('button')
   b.append(node('span'),node('b'))
   b.onclick=()=>choose(b.dataset.date)
   week.append(b)
  }
  region.append(bar,week);tabs.before(region)
  mine.before(korea)
  const links=root.querySelector('.nav52')
  if(links)el('match-centre').after(links)
  root.classList.add('calendar92')
  setupDock()
  loadCalendar()
 }
 function loadCalendar(){
  if(loading)return loading
  loading=fetch('/teams/data41/season47/calendar.json',{cache:'no-cache',signal:AbortSignal.timeout(9000)})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(data=>{
    if(!Object.keys(names).every(code=>Array.isArray(data[code]?.games)&&data[code]?.teams))throw Error()
    season=data;seasonFailed=false
   }).catch(()=>{seasonFailed=true}).finally(()=>{loading=null;render(true)})
  return loading
 }
 function drawDates(date){
  picker.value=date
  const today=kst()
  reset.setAttribute('aria-pressed',String(!night&&date===today))
  tonight.setAttribute('aria-pressed',String(night&&!previousNight))
  switchNight.hidden=!night
  const other=previousNight?'오늘 밤 보기':'지난밤 보기'
  if(switchNight.textContent!==other)switchNight.textContent=other
  const watch=root.querySelector('.livebar111 .nav39 a[href^="/watch/"]')
  if(watch){
   const params=new URLSearchParams()
   if(night)params.set('view',previousNight?'lastnight':'night')
   else if(chosen)params.set('date',date)
   if(only)params.set('mine','1')
   if(first)params.set('kr','1')
   const href='/watch/'+(params.size?'?'+params:'')
   if(watch.getAttribute('href')!==href)watch.href=href
   const label=night?(previousNight?'지난밤 중계':'오늘 밤 중계'):chosen?'이날의 중계':'오늘의 중계'
   if(watch.textContent!==label)watch.textContent=label
  }
  korea.setAttribute('aria-pressed',String(first))
  const key=[date,today,night].join()
  if(key===rangeKey)return
  rangeKey=key
  Array.from(week.children).forEach((b,i)=>{
   const value=shift(date,i-3),d=new Date(value+'T00:00:00Z')
   const label='일월화수목금토'[d.getUTCDay()]
   b.firstChild.textContent=value===today?'오늘':label
   b.lastChild.textContent=d.getUTCDate()
   b.dataset.date=value
   b.setAttribute('aria-label',value+' '+label+'요일')
   b.setAttribute('aria-pressed',String(i===3))
  })
 }
 function calendarRows(date){
  const start=date+(night?'T18:00':'T00:00'),end=shift(date,1)+(night?'T06:00':'T00:00')
  const inRange=t=>t>=start&&t<end
  const items=new Map(),byTime=(a,b)=>a[1].t.localeCompare(b[1].t)
  for(const [key,r] of day.snapshot(true)){
   if(inRange(r.t)||(!night&&date===kst()&&day.live(r)))items.set(key,{...r,league:aliases[r.league]||r.league})
  }
  for(const [code,book] of Object.entries(season)){
   for(const [t,a,b,result,id] of book.games){
    const key=String(id)
    if(!inRange(t)||!/^\d+$/.test(key)||book.interruptions?.[key]||items.has(key))continue
    const sides=[book.teams[a],book.teams[b]]
    if(!sides.every(s=>typeof s==='string'&&s))continue
    const score=/^\d{1,2}-\d{1,2}$/.test(result)?result.split('-').map(Number):[]
    items.set(key,{t,a:String(a),b:String(b),c:code,league:names[code],names:sides,score,kr:[],events:[],stats:[],
      scheduled:true,state:score.length?'post':'pre',fixtureUrl:'/match/?fixture='+key})
   }
  }
  return day.uniqueFixtures(items).sort(byTime)
 }
 function calendarRender(force){
  const date=selected(),data=calendarRows(date)
  drawDates(date)
  const leagues=[...new Set(data.map(([,r])=>r.league))].sort((a,b)=>a.localeCompare(b,'ko'))
  if(league&&!leagues.includes(league))leagues.unshift(league)
  const key=JSON.stringify(leagues)
  if(filter.dataset.names!==key){
   filter.replaceChildren(new Option('전체 대회',''),...leagues.map(x=>new Option(x,x)))
   filter.dataset.names=key
  }
  filter.value=league
  const rows=data.filter(([k,r])=>(!league||league===r.league)&&(!only||day.favorite(r,k)))
  observe(rows)
  const sets=[rows.filter(([,r])=>day.live(r)),rows,rows.filter(([,r])=>r.state==='pre'&&!day.waiting(r)),rows.filter(([,r])=>r.state==='post')]
  const selectedPins=sets[active].filter(([k])=>pins.has(k))
  if(compact&&!selectedPins.length&&loaded&&!loading)changeMode(false)
  const showing=compact?selectedPins:sets[active]
  const signature=JSON.stringify([date,night,only,league,first,active,compact,seasonFailed,day.cupFailed(),!!loading,loaded,sets.map(a=>a.length),showing,showing.map(([,r])=>day.status(r))])
  if(!force&&prev===signature)return
  prev=signature
  el('day39').textContent=date.replaceAll('-','.')+(night?' 밤':'')+' · 한국시간'
  Array.from(tabs.children).forEach((b,i)=>{b.textContent=labels[i]+' '+sets[i].length;b.setAttribute('aria-pressed',String(active===i))})
  mine.setAttribute('aria-pressed',String(only));mine.textContent=(only?'★':'☆')+' 관심 경기'
  const focused=list.contains(document.activeElement)?document.activeElement:null
  list.replaceChildren();el('more39').replaceChildren()
  const groups=new Map()
  const order=([,r])=>day.live(r)?0:day.waiting(r)?1:r.state==='pre'?2:3
  const rank=pair=>first&&pair[1].kr.length?-4+order(pair):order(pair)
  for(const pair of [...showing].sort((a,b)=>rank(a)-rank(b))){
   const name=pair[1].league
   if(!groups.has(name))groups.set(name,[])
   groups.get(name).push(pair)
  }
  let msg=showing.length?groups.size+'개 대회 · '+showing.length+'경기':!loaded||loading?'일정을 확인하고 있어요.':only?'선택한 날짜에 관심 경기가 없습니다.':league?'선택한 대회의 경기가 없습니다.':active===0?'진행 중인 경기가 없습니다.':'해당하는 경기가 없습니다.'
  if(night)msg=(previousNight?'지난밤 · ':'')+date.slice(5).replace('-','.')+' 18:00 ~ '+shift(date,1).slice(5).replace('-','.')+' 06:00 · '+msg
  if(seasonFailed)msg+=' 시즌 일정을 불러오지 못해 확인된 경기만 표시합니다.'
  if(day.cupFailed())msg+=' 일부 컵대회 일정은 다시 확인하고 있어요.'
  el('status39').textContent=msg
  list.classList.toggle('compare101',compact)
  if(compact&&showing.length)section('고정 경기 · '+showing.length,showing,false)
  else for(const [name,items] of groups)section(name,items,true)
  navigation(groups,showing,selectedPins)
  if(!showing.length&&!loading&&loaded){
   const clear=node('button',only||league?'필터 해제':active!==1?'전체 경기 보기':'오늘 경기 보기')
   clear.onclick=()=>{if(only||league){league='';only=false;active=1;remember();render()}else choose(active===1?'':chosen,active!==1&&night,previousNight)}
   list.append(clear)
  }
  if(focused?.dataset.matchPick){
   const star=[...list.querySelectorAll('[data-match-pick]')].find(b=>b.dataset.matchPick===focused.dataset.matchPick)
   ;(star||mine).focus({preventScroll:true})
  }else if(focused){
   const next=[...list.querySelectorAll('a,button')].find(a=>focused.href?a.href===focused.href:focused.dataset.pin?a.dataset.pin===focused.dataset.pin:a.dataset.league===focused.dataset.league)
   next?.focus({preventScroll:true})
  }
 }
 function render(force=false){
  if(!kr)return calendarRender(force)
  const feed=day.shortlist(),today=kst()
  const data=[...feed.on,...feed.waiting,...feed.next,...feed.recent].filter(([,r])=>!kr||r.kr.length)
  const leagues=[...new Set(data.map(([,r])=>r.league))].sort((a,b)=>a.localeCompare(b,'ko'))
  if(filter.dataset.names!==JSON.stringify(leagues)){
   const old=filter.value
   filter.replaceChildren(new Option('전체 대회',''),...leagues.map(x=>new Option(x,x)))
   if(leagues.includes(old))filter.value=old
   filter.dataset.names=JSON.stringify(leagues)
  }
  const records=data.filter(([k,r])=>(!filter.value||filter.value===r.league)&&(!only||day.favorite(r,k)))
  observe(records)
  const sets=[records.filter(([,r])=>day.live(r)),records.filter(([,r])=>r.t.startsWith(today)).sort((a,b)=>a[1].t.localeCompare(b[1].t)),records.filter(([,r])=>r.state==='pre'&&Date.parse(r.t+':00+09:00')>Date.now()),records.filter(([,r])=>r.state==='post')]
  const delayed=active===0?records.filter(pair=>feed.waiting.includes(pair)):[]
  const show=sets[active],suggest=active===0&&!show.length&&!delayed.length?sets[2].slice(0,3):[]
  const stamp=kr?JSON.stringify([today,records.map(([key,r])=>[key,r.t,r.checked,day.status(r),r.kr,r.score])]):''
  if(kr&&brief._stamp!==stamp){digest(records,today);brief._stamp=stamp}
  const signature=JSON.stringify([today,loaded,active,filter.value,only,limit,sets.map(v=>v.length),show,suggest,delayed,records.map(([,r])=>day.status(r))])
  if(prev===signature&&!force)return
  prev=signature
  el('day39').textContent=today.replaceAll('-','.')+'　한국시간'
  Array.from(tabs.children).forEach((b,i)=>{b.textContent=labels[i]+' '+sets[i].length;b.setAttribute('aria-pressed',active===i)})
  mine.setAttribute('aria-pressed',only);mine.textContent=(only?'★':'☆')+' 관심 경기'
  list.replaceChildren();el('more39').replaceChildren()
  const ready=api.records()._meta||data.length
  el('status39').textContent=!loaded&&!ready?'경기 기록을 확인하고 있습니다.':!ready?'데이터를 불러오지 못했어요. 새로고침해 주세요.':!show.length?(only?'조건에 맞는 관심 경기가 없습니다.':active===0?'현재 확인된 진행 중 경기가 없습니다.':'선택한 조건에 맞는 경기가 없습니다.'):(kr?'해외파 소속팀':'경기')+' '+show.length+'건 · '+(active===3?'최근 5일':'한국시간 기준')
  if(!ready)return
  if(delayed.length&&!show.length)el('status39').textContent='최신 기록을 기다리고 있어요.'
  if(suggest.length)section('다음 킥오프',suggest)
  else if(!delayed.length&&!show.length&&only){
   const link=node('a','내 경기 일정과 관심 설정 →');link.href='/my/';list.append(link)
  }
  let group=[],last=''
  for(const p of show.slice(0,limit)){
   const date=p[1].t.slice(0,10).replaceAll('-','.')
   if(date!==last&&group.length){section(last,group);group=[]}
   last=date;group.push(p)
  }
  if(group.length)section(last,group)
  if(delayed.length)section('갱신 대기 · '+delayed.length+'경기',delayed)
  if(limit<show.length){
   const b=node('button','경기 더 보기 · '+(show.length-limit))
   b.onclick=()=>{limit+=12;render()};el('more39').append(b)
  }
 }
 if(!kr)setup()
 labels.forEach((label,i)=>{const b=node('button',label);b.onclick=()=>{active=i;limit=12;if(!kr)remember();render()};tabs.append(b)})
 mine.onclick=()=>{only=!only;limit=12;if(!kr)remember();render()}
 filter.onchange=()=>{limit=12;if(!kr){league=filter.value;remember()}render()}
 reload.onclick=async()=>{
  reload.disabled=true;reload.textContent='확인 중'
  try{await Promise.allSettled([api.refresh(),window.ccLive?.tick(true),!kr&&loadCalendar(),!kr&&day.refreshCups()]);render(true)}
  finally{reload.disabled=false;reload.textContent='새로고침'}
 }
 for(const e of ['cc-day','cc-live-tick','cc-fixtures67'])document.addEventListener(e,()=>render())
 for(const e of ['cc-match-picks','cc-favorites','cc-clubs'])document.addEventListener(e,()=>render(true))
 api.ready.then(()=>{loaded=true;render()})
 setInterval(()=>{if(!document.hidden)render()},60000)
 render()
})()
