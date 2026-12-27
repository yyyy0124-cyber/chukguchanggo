// Render the same deduplicated KST feed in both views. No independent score polling.
window.ccToday144=function(feed){
 'use strict'
 const {node,today,href,live,status,waiting,stamp,playerText,goal,minute,favorite,nextSaved,delivery96,refresh}=feed
 const region=document.getElementById('ticker91')
 if(!region)return
 const paths={
  calendar:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2',
  moon:'M20.5 14.1A9 9 0 0 1 9.9 3.5a9 9 0 1 0 10.6 10.6Z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  star:'M12 2l3.1 6.6 7.3 1-5.3 5.1 1.3 7.1-6.4-3.5-6.4 3.5 1.3-7.1L1.6 9.6l7.3-1Z',
  tv:'M3 5h18v13H3zM9 21h6M10 9l4 2.5-4 2.5z',
  pin:'M12 22S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0C19.5 15 12 22 12 22ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  down:'M5 9l7 7 7-7',next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7'
 }
 function icon(id,size=16){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  for(const [key,value] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,'aria-hidden':true,fill:'none',stroke:'currentColor','stroke-width':1.85,'stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(key,value)
  const p=document.createElementNS(svg.namespaceURI,'path')
  p.setAttribute('d',paths[id]);svg.append(p)
  return svg
 }
 // Palette uses the homepage's Korean names and the existing club register.
 // Match the displayed name, never a common prefix or a provider-specific numeric ID.
 const tones144=new Map()
 for(const [base,trim,names] of [
  ['#145fae','#179ee9','클럽브뤼헤'],
  ['#23272f','#fff','스포르팅샤를루아'],
  ['#872243','#92d1f1','애스턴빌라 아스톤빌라'],
  ['#13549c','#ffdc00','리즈 리즈유나이티드'],
  ['#007346','#007346','셀틱'],
  ['#ab6005','#ffb42f','마더웰'],
  ['#143dc5','#ffffff','블랙번로버스'],
  ['#16447a','#4268c4','버밍엄시티'],
  ['#aa1334','#ffffff','스토크시티'],
  ['#c5142d','#e6b843','렉섬'],
  ['#a15e00','#fdb913','울버햄프턴 울버햄튼'],
  ['#212935','#212935','스완지시티'],
  ['#11429b','#11429b','에버턴'],
  ['#b72132','#b72132','선덜랜드'],
  ['#20232a','#ffffff','풀럼'],
  ['#1455a0','#1455a0','브라이턴 브라이튼'],
  ['#1649a3','#1649a3','입스위치'],
  ['#bb2334','#bb2334','브렌트퍼드'],
  ['#1c3452','#ffffff','토트넘 토트넘홋스퍼'],
  ['#a31230','#a31230','본머스'],
  ['#047226','#047226','oh뢰번'],
  ['#986700','#ffd046','베스테를로'],
  ['#a14c0c','#ffad29','헐시티'],
  ['#be142b','#be142b','리버풀'],
  ['#0642d3','#0642d3','킬마녹'],
  ['#133567','#133567','레인저스'],
  ['#212935','#eceff1','뉴캐슬 뉴캐슬유나이티드'],
  ['#156a98','#77bde7','맨체스터시티 맨시티'],
  ['#186d9e','#186d9e','코번트리'],
  ['#123d8e','#123d8e','첼시'],
  ['#c31822','#c31822','맨유 맨체스터유나이티드'],
  ['#9d1937','#fafafa','노팅엄포리스트'],
  ['#152e57','#152e57','크리스털팰리스'],
  ['#c12435','#c12435','아스널 아스날'],
  ['#b51e35','#fff','아틀레티코 아틀레티코마드리드 아우크스부르크 바이에른뮌헨 마인츠05 츠르베나즈베즈다 세비야 아틀레틱빌바오 오사수나 라요바예카노 라이프치히 슈투트가르트 쾰른 우니온베를린 몬차 모나코 릴 브레스트 김천상무 부천fc 부산 경남 김해 마인츠 대한민국'],
  ['#152e57','#e4354c','바르셀로나 fc바르셀로나 레반테 볼로냐 제노아 칼리아리 psg 수원fc 서울이랜드 파리생제르맹'],
  ['#212935','#fff','베식타시 lafc 엘버스베르크 유벤투스 우디네세 앙제 성남 로스앤젤레스fc'],
  ['#007346','#fff','묀헨글라트바흐 레알베티스 라싱산탄데르 엘체 베르더브레멘 사수올로 전북현대 김포'],
  ['#1653ad','#fff','그라스호퍼 fc포르투 샬케04 레알소시에다드 알라베스 데포르티보 에스파뇰 헤타페 호펜하임 함부르크 파더보른 인터밀란 코모 아탈란타 파리fc 리옹 트루아 스트라스부르 인천 수원삼성 충북청주 용인 포르투'],
  ['#23262f','#e02e47','미트윌란 레버쿠젠 프라이부르크 프랑크푸르트 ac밀란 렌 니스 fc서울 포항'],
  ['#243c61','#f3f6f8','cd나시오날 레알마드리드 발렌시아 파르마 오세르'],
  ['#976000','#ffd046','비야레알 도르트문트 프로시노네 레체 랑스 르망 광주fc 파주 전남'],
  ['#116897','#a7dfff','셀타비고 말라가 라치오 나폴리 마르세유 르아브르 대구fc 천안'],
  ['#84223e','#9edaff','as로마 토리노 대전하나'],
  ['#6541a0','#fff','피오렌티나 툴루즈 fc안양'],
  ['#ab480e','#ffa75c','베네치아 로리앙 강원fc 제주sk 화성fc'],
  ['#1957a1','#ffd643','울산hd 충남아산'],
  ['#05716e','#c2fff1','안산'],
 ]){
  const tone={base,trim}
  for(const name of names.split(' '))tones144.set(name,tone)
 }
 function clubTone144(team){
  if(typeof team!=='string')return null
  const roster=window.ccClubs30
  const club=roster&&Object.hasOwn(roster,team)?roster[team]:null
  const name=club?.short||club?.name||team
  return tones144.get(name.normalize('NFC').replace(/\s+/g,'').toLowerCase())||null
 }
 const venues=new Map([
  ['클럽 브뤼헤','얀 브레이델 스타디온'],['애스턴 빌라','빌라 파크'],['셀틱','셀틱 파크'],
  ['블랙번 로버스','이우드 파크'],['스토크 시티','베트365 스타디움'],['울버햄프턴','몰리뉴 스타디움'],
  ['에버턴','힐 디킨슨 스타디움'],['풀럼','크레이븐 코티지'],['입스위치','포트먼 로드'],
  ['토트넘','토트넘 홋스퍼 스타디움'],['OH 뢰번','덴 드레이프'],['헐시티','MKM 스타디움'],
  ['킬마녹','럭비 파크'],['뉴캐슬','세인트 제임스 파크'],['코번트리','코번트리 빌딩 소사이어티 아레나'],
  ['맨유','올드 트래퍼드'],['크리스털 팰리스','셀허스트 파크']
 ])
 const picks=window.ccMatchPicks,folds=new Map(),viewKey='cc.matchView152'
 let offset=0,night=false,krFirst=false,filter='all',guide,revision=0,previous='',frame
 // Only the layout preference survives a fresh visit. The rest belongs to
 // the history entry so opening a new home tab never resumes an old date.
 const validView=value=>value==='grid'||value==='list'
 let preferred
 const returning=window.ccReturn66?.list?.home138?.matches
 try{
  const value=localStorage.getItem(viewKey)
  if(validView(value))preferred=value
 }catch{}
 function queue(){
  revision++
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh()})
 }
 document.addEventListener('cc-home-guide',e=>{guide=e.detail;queue()})
 document.addEventListener('cc-home-photos',queue)
 document.addEventListener('cc-alerts128',queue)
 window.addEventListener('storage',e=>{if(!e.key||e.key==='cc.events93')queue()})
 function button(text,key,val,on,run){
  const b=node('button','',text)
  b.type='button';b.dataset[key]=val
  if(on!=null)b.setAttribute('aria-pressed',String(on))
  b.onclick=run
  return b
 }
 // The night belongs to its starting date, even after midnight in Korea.
 const shift=(iso,days)=>new Date(Date.parse(iso+'T00:00Z')+days*86400000).toISOString().slice(0,10)
 const short=iso=>iso.slice(5,10).replace('-','.')
 function period(){
  const day=today()
  const dawn=new Date(Date.now()+32400000).getUTCHours()<6
  const date=shift(day,night&&dawn?-1:offset)
  const end=shift(date,1)
  const from=date+(night?'T18:00':'T00:00'),to=end+(night?'T06:00':'T00:00')
  const key=night?'night:'+date:date
  const url=night?'/live/?night=1'+(krFirst?'&kr=1':''):'/live/?date='+date
  return {date,end,from,to,key,url}
 }
 if(returning){
  const diff=(Date.parse(returning.date)-Date.parse(today()))/86400000
  if(Number.isInteger(diff)&&Math.abs(diff)<=2){
   night=returning.night===true
   offset=night?0:diff
   if(period().date===returning.date){
    krFirst=returning.priority===true
    if(['kr','saved'].includes(returning.filter))filter=returning.filter
    if(validView(returning.view))preferred=returning.view
    if(Array.isArray(returning.folds))for(const item of returning.folds.slice(0,80)){
     if(Array.isArray(item)&&typeof item[0]==='string'&&typeof item[1]==='boolean')folds.set(item[0],item[1])
    }
   }else night=false
  }
 }
 window.ccToday144.snapshot=()=>({
  date:region.dataset.date,night,priority:krFirst,filter,
  view:region.querySelector('.view144 [aria-pressed=true]')?.dataset.view,folds:[...folds]
 })
 function select(by,evening=false){
  offset=by;night=evening;filter='all';refresh()
 }
 function header(range,total,visible){
  const {date,end,url}=range
  const heading=night?'오늘 밤 경기':offset===0?'오늘의 경기':offset===1?'내일의 경기':'주요 경기'
  const day=node('div','day91'),h=node('h2','',heading)
  if(total){
   const count=node('small','count111',filter==='all'?total:visible+' / '+total+'경기')
   count.setAttribute('aria-label',filter==='all'?total+'경기':'전체 '+total+'경기 중 '+visible+'경기')
   if(filter!=='all')count.classList.add('filtered152')
   h.append(count)
  }
  const controls=node('div','date91')
  const step=by=>{
   const b=button('', 'by',by,null,()=>select(offset+by))
   b.append(icon(by<0?'back':'next',18));b.setAttribute('aria-label',by<0?'이전 날짜':'다음 날짜')
   b.disabled=Math.abs(offset+by)>2
   return b
  }
  const weekday='일월화수목금토'[new Date(date+'T00:00Z').getUTCDay()]
  const label=node('time','',short(date)+' ('+weekday+')')
  label.dateTime=date;label.setAttribute('aria-live','polite')
  const dateLink=node('button','fullDate144'),all=node('a','all117','전체 일정')
  all.href=url+(filter==='saved'?'&mine=1':'');all.prepend(icon('calendar',17))
  dateLink.type='button'
  dateLink.onclick=()=>all.click()
  dateLink.setAttribute('aria-label',label.textContent+' 전체 일정')
  dateLink.append(label);controls.append(step(-1),dateLink,step(1))
  const ranges=node('div','range151')
  ranges.setAttribute('role','group');ranges.setAttribute('aria-label','경기 시간대')
  for(const [key,text,by] of [['today','오늘',0],['night','오늘 밤',0],['tomorrow','내일',1]]){
   const evening=key==='night'
   const active=evening?night:!night&&offset===by
   const b=button(text,'period',key,active,()=>{if(!active)select(by,evening)})
   if(evening)b.prepend(icon('moon',16))
   ranges.append(b)
  }
  day.append(h)
  if(night){
   const meta=node('div','nightMeta151')
   const span=node('span','hours151',short(date)+' 18:00 – '+short(end)+' 06:00')
   span.title='한국시간'
   const first=button('해외파 우선','priority','kr',krFirst,()=>{krFirst=!krFirst;refresh()})
   first.className='priority151'
   first.title='해외파 경기가 있는 시간대를 먼저 보기'
   first.disabled=filter==='kr'||!total
   meta.append(span,first)
   day.append(meta)
  }else day.append(controls)
  day.append(ranges,all)
  return day
 }
 function toolbar(view){
  const tools=node('div','tools144')
  for(const [key,label,items] of [
   ['filter','경기 필터',[['all','전체'],['kr',night?'해외파만':'해외파'],['saved','관심','star']]],
   ['view','경기 보기',[['grid','카드','grid'],['list','목록','list']]]
  ]){
   const group=node('div',key+'144')
   group.setAttribute('role','group');group.setAttribute('aria-label',label)
   for(const [val,text,id] of items){
    const b=button(text,key,val,val===(key==='view'?view:filter),()=>{
     if(key==='view'){
      preferred=val
      try{localStorage.setItem(viewKey,val)}catch{}
     }else filter=val
     refresh()
    })
    if(id)b.prepend(icon(id))
    if(key==='view')b.setAttribute('aria-label',text+' 보기')
    group.append(b)
   }
   tools.append(group)
  }
  return tools
 }
 function countdown(row){
  if(row.state!=='pre')return ''
  const minutes=Math.ceil((Date.parse(row.t+':00+09:00')-Date.now())/60000)
  if(!(minutes>0&&minutes<=1440))return ''
  const h=Math.floor(minutes/60),m=minutes%60
  return [h?h+'시간':'',m?m+'분':''].filter(Boolean).join(' ')+' 후'
 }
 function nightGroups(shown){
  const groups=new Map()
  for(const game of shown){
   const r=game[1]
   if(!groups.has(r.t))groups.set(r.t,{kick:r.t,games:[],kr:false,phase:2})
   const group=groups.get(r.t)
   group.games.push(game)
   group.kr||=!!r.kr.length
   group.phase=Math.min(group.phase,r.state==='in'?0:r.state==='pre'?1:2)
  }
  // Keep simultaneous fixtures together. Prioritising a player never hides another game.
  const sorted=[...groups.values()].sort((a,b)=>a.phase-b.phase||
    (krFirst&&Number(b.kr)-Number(a.kr))||a.kick.localeCompare(b.kick))
  if(krFirst)for(const g of sorted)g.games.sort((a,b)=>Number(!!b[1].kr.length)-Number(!!a[1].kr.length))
  return sorted
 }
 function slotHeading({kick,games}){
  const h=node('h3','slot151')
  const time=node('time','',short(kick)+' · '+kick.slice(11,16))
  time.dateTime=kick+':00+09:00'
  h.append(time)
  if(games.length>1)h.append(node('span','',games.length+'경기 동시 킥오프'))
  const next=games.find(([,r])=>countdown(r))
  if(next)h.append(node('strong','',countdown(next[1])+' 시작'))
  return h
 }
 function broadcaster(key,r){
  const {data,guide:tv,saved:cached,failed}=guide||{}
  const api=window.ccBroadcast
  if(cached||failed||!api||!data?.events||!tv)return '중계 미확인'
  const code=api.resolve(data,key,r.t,r.names.join(' vs '))
  const f=data.events[code],info=tv.get(code)
  if(!f||f[0]!==r.t||f[4]||!info)return '중계 미확인'
  if(api.badge)return api.badge(info)
  if(info.withdrawn||info.unlisted||!info.name)return api.description(info,true)
  if(info.type==='official')return info.name
  if(info.type==='guide')return info.name+' 예상'
  return api.description(info,true)
 }
 function form(r,side){
  const seq=Array.from(r.form?.[side]||'').filter(x=>'WDL'.includes(x)).slice(-5)
  const div=node('div','form144')
  div.title=r.names[side]+' 최근 경기 · 오른쪽이 최신'
  if(!seq.length)div.append(node('span','muted144','기록 없음'))
  for(const f of seq)div.append(node('i','form'+f,({W:'승',D:'무',L:'패'})[f]))
  return div
 }
 const pair=x=>Array.isArray(x)&&x.length===2&&x.every(n=>(typeof n==='number'||typeof n==='string'&&n.trim())&&Number.isFinite(+n)&&+n>=0)
 function history(r,list){
  const past=(r.h2h||[]).filter(pair).slice(0,5)
  const box=node('div','past144')
  if(!past.length){box.append(node('span','muted144','맞대결 기록 없음'));return box}
  const w=past.filter(([a,b])=>+a>+b).length,d=past.filter(([a,b])=>+a===+b).length,l=past.length-w-d
  const row=node('div','wins144')
  row.setAttribute('aria-label',r.names[0]+' 기준 최근 맞대결 '+w+'승 '+d+'무 '+l+'패')
  if(list)row.append(node('b','',w+'승'),node('span','',d+'무'),node('b','',l+'패'))
  else{
   const tie=node('span','','맞대결')
   tie.append(node('b','',d+'무'))
   row.append(node('b','',w+'승'),tie,node('b','',l+'승'))
  }
  const bar=node('div','ratio144')
  bar.setAttribute('aria-hidden','true')
  for(const [i,v] of [w,d,l].entries())if(v){
   const block=node('i','part'+i)
   block.style.flex=v;bar.append(block)
  }
  box.append(row)
  if(!list)box.append(bar)
  return box
 }
 function formation(side,reverse){
  const shape=side?.[0],players=side?.[1]
  if(!Array.isArray(players)||players.length!==11||!/^([1-6]-){2,4}[1-6]$/.test(shape))return
  const lines=[1,...shape.split('-').map(Number)]
  if(lines.reduce((a,b)=>a+b)!==11||players.some(p=>!p?.[1]))return
  const field=node('div','xi144'+(reverse?' reverse144':''))
  field.setAttribute('role','img');field.setAttribute('aria-label',shape+' 선발 '+players.map(p=>p[1]).join(', '))
  let at=0
  for(const count of lines){
   const col=node('div')
   for(let i=0;i<count;i++){
    const [number,name]=players[at++]
    const shirt=node('span','',number||'·');shirt.title=name;col.append(shirt)
   }
   field.append(col)
  }
  return field
 }
 function preview(r,list){
  const box=node('div','before144')
  const sides=r.l||r.partialXI
  if(sides){
   const pitches=[0,1].map(i=>formation(sides[i],i))
   if(pitches.every(Boolean)){
    box.classList.add('lineups144')
    const names=node('div','shapes144')
    names.append(node('b','',sides[0][0]),node('span','','포메이션'),node('b','',sides[1][0]))
    box.append(pitches[0],names,pitches[1]);return box
   }
  }
  if(r.form?.some(Boolean)){
   const formRow=node('div','forms144')
   formRow.append(form(r,0),node('span','','최근 5경기'),form(r,1));box.append(formRow)
  }
  if(r.h2h?.length||r.form?.some(Boolean))box.append(history(r,list))
  if(!box.childElementCount){
   const note=sides?'선발 명단 보기':r.out?.length?'결장 정보 보기':'경기 정보 보기'
   box.append(node('span','muted144',note+' ›'))
  }
  return box
 }
 const reports=new Map()
 const watch=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   watch.unobserve(e.target)
   e.target.loadStats?.()
  }
 },{rootMargin:'240px'})
 function metrics(key,r){
  const box=node('div','metrics144')
  const events=r.events||[],goals=events.filter(goal)
  const both=fn=>[fn(0),fn(1)]
  const basics={}
  if(r.shots?.length)basics['슈팅']=both(i=>r.shots.filter(e=>e[0]===i).length)
  if(r.complete&&events.length)basics['경고']=both(i=>events.filter(e=>e[2]===i&&e[3]==='경고').length)
  if(r.complete&&goals.length===r.score.reduce((a,b)=>a+Number(b),0)){
   basics['전반 득점']=both(i=>goals.filter(e=>e[2]===i&&e[0]<=45).length)
   if(r.state==='post'||events.some(e=>e[0]>45))basics['후반 득점']=both(i=>goals.filter(e=>e[2]===i&&e[0]>45&&e[0]<=90).length)
  }
  function paint(data){
   const rows=[]
   for(const title of ['점유율','슈팅','유효 슈팅','기대 득점','경고','전반 득점','후반 득점']){
    const values=pair(data?.[title])?data[title]:basics[title]
    if(!pair(values))continue
    const [a,b]=values.map(Number),unit=title==='점유율'?'%':''
    const row=node('div','stat144'),name=node('span','',title)
    const bar=node('i','ratio144')
    if(a+b){
     const left=node('i','part0'),right=node('i','part2')
     left.style.flex=a;right.style.flex=b
     if(a)bar.append(left)
     if(b)bar.append(right)
    }else bar.append(node('i','part1'))
    name.append(bar);row.append(node('b','',a+unit),name,node('b','',b+unit));rows.push(row)
    if(rows.length===2)break
   }
   if(!rows.length){
    const shapes=r.l?.map(s=>s?.[0]).filter(Boolean)
    rows.push(node('span','muted144',shapes?.length===2?shapes.join('　·　'):'세부 기록 확인 중'))
   }
   box.replaceChildren(...rows)
  }
  paint(r.teamStats)
  if(r.state==='post'&&!r.scheduled&&!r.c.startsWith('x')&&/^\d+$/.test(key)&&watch){
   box.loadStats=()=>{
    if(!reports.has(key))reports.set(key,fetch('/pulse/reports/'+key+'.json')
     .then(res=>res.ok?res.json():null).then(report=>report?.s).catch(()=>null))
    reports.get(key).then(data=>{if(data&&box.isConnected)paint(data)})
   }
   watch.observe(box)
  }
  return box
 }
 function detailNote(r,list){
  const info=node('div','info144')
  if(r.kr.length){
   for(const p of r.kr){
    const text=playerText(r,p)
    const person=node('span','player144')
    const img=window.ccHomePhotos59?.portrait(p[4])
    if(img){img.setAttribute('aria-hidden','true');person.append(img)}
    person.append(node('b','',p[2]),node('span','',text.slice(p[2].length).trim()))
    info.append(person)
   }
  }
  if(r.state!=='pre'&&(r.complete||r.fastSource)&&(!list||!r.kr.length)){
   const events=r.fastSource&&!r.verifiedEvents?r.fastEvents:r.events
   const last=events?.filter(goal).at(-1)
   if(last&&Number.isInteger(last[0])){
    const event=node('span','goal144')
    event.append(node('b','',minute(last)),document.createTextNode(' '+(last[4]||r.names[last[2]])+' '+(last[4]&&last[3]==='득점'?'골':last[3])))
    info.append(event)
   }
  }
  if(!info.childElementCount){
   const ground=(typeof r.venue==='string'&&r.venue)||(!r.neutral&&!r.c.startsWith('x')&&!r.cupUrl&&venues.get(r.names[0]))
   const place=node('span','place144',ground||r.t.slice(5,10).replace('-','.')+'　'+r.t.slice(11,16)+' KST')
   if(ground)place.prepend(icon('pin',15))
   info.append(place)
  }
  return info
 }
 function club(name,side,wing){
  const team=node('div','club144 '+side+'144'),badge=node('span','badge144')
  if(window.ccMark)badge.innerHTML=window.ccMark.match(name)
  else badge.textContent=name.slice(0,2)
  const img=badge.querySelector('img')
  // Use native lazy loading for this scrollable section, including a fast
  // jump down the schedule. Both layers share the same cached local asset.
  if(img?.dataset.logo101){
   img.src=img.dataset.logo101
   delete img.dataset.logo101
  }
  if(wing&&img){
   const watermark=img.cloneNode()
   watermark.onerror=()=>watermark.remove()
   wing.append(watermark)
  }
  team.append(badge,node('b','',name))
  return team
 }
 function centre(r){
  const center=node('div','teams38 center144')
  const label=status(r)
  const badge=node('span','state144',label==='예정'?(!night&&countdown(r)||'경기 전'):label==='종료'?'경기 종료':label==='예정 · 선발 확정'?'선발 공개':label)
  if(live(r))badge.classList.add('live38')
  center.append(badge)
  if(r.score.length===2){
   const score=node('strong')
   score.append(node('span','',r.score[0]),node('i','',' : '),node('span','',r.score[1]))
   center.append(score)
  }else center.append(node('span','kick144',r.t.slice(11,16)))
  if(waiting(r)||live(r)){
   const checked=stamp(r)
   badge.title=checked
   if(waiting(r)&&r.state==='in'){
    const stampText=checked.match(/\d{2}:\d{2}/)?.[0]
    if(stampText)center.append(node('small','stamp144',stampText+' 기준'))
   }
  }
  return center
 }
 function fixture([key,r,starred],list){
  const card=node('article','fixture144')
  const link=node('a','tile38 match144')
  delivery96(link,key,r)
  link.href=href(key,r);link.dataset.matchId=key
  link.dataset.kick=r.t;link.dataset.phase=r.state;link.dataset.roster=r.kr.map(p=>p[4]).join(' ')
  const save=button('','save',key,starred,()=>picks.set(picks.ids(key,r),!starred))
  save.setAttribute('aria-label',r.names.join(' 대 ')+' 관심 경기');save.append(icon('star',20))
  const league=node('div','league144',r.league)
  const carry=!night&&live(r)&&r.t.slice(0,10)<today()
  const channel=r.state!=='post'&&broadcaster(key,r)
  const hasTV=channel&&(r.state==='pre'||!['중계 확인 중','중계 미확인'].includes(channel))
  const tv=node('span','tv144',(carry?'전날 · ':'')+(hasTV?channel:r.t.slice(11,16)+' 킥오프'))
  if(hasTV)tv.prepend(icon('tv'))
  const name=r.state==='post'?'결과 보기':r.state==='in'?'경기 기록':r.l||r.partialXI?'선발 명단':'경기 프리뷰'
  const cta=node('span','open144',name)
  cta.append(icon('next',15))
  const info=detailNote(r,list)
  const data=r.state==='pre'?preview(r,list):metrics(key,r)
  const wings=node('div','wings144')
  wings.setAttribute('aria-hidden','true')
  const teams=r.names.map((n,i)=>{
   const side=i?'away':'home',tone=clubTone144(n)||clubTone144(i?r.b:r.a)
   if(tone){
    card.style.setProperty('--'+side,tone.base)
    card.style.setProperty('--'+side+'-trim',tone.trim)
   }
   const wing=list?null:node('div','wing144')
   if(wing)wings.append(wing)
   return club(n,side,wing)
  })
  if(list){
   const pair=node('div','opponents144'),channel=node('div','channel144')
   pair.append(league,...teams)
   channel.append(info,tv)
   link.append(centre(r),pair,data,channel,icon('next',18))
  }else{
   const pitch=node('div','pitch144'),duo=node('div','duo144'),foot=node('div','foot144')
   duo.append(teams[0],centre(r),teams[1])
   pitch.append(wings,league,duo,info)
   foot.append(tv,cta);link.append(pitch,data,foot)
  }
  link.append(node('span','hidden144','경기 결과를 가렸습니다'))
  card.append(link,save)
  if(starred||picks.alertOn(key)){
   const alert=picks.alarm(key,r,true)
   if(alert)card.append(alert)
  }
  return card
 }
 function dayGroups(shown){
  const groups=new Map()
  for(const game of shown){
   const t=game[1].t,hour=Number(t.slice(11,13))
   const part=hour<2?'자정':hour<6?'새벽':hour<12?'오전':hour<18?'오후':hour<22?'저녁':'밤'
   const id=t.slice(0,10)+'-'+part
   if(!groups.has(id))groups.set(id,{id,part,kick:t,games:[]})
   groups.get(id).games.push(game)
  }
  return [...groups.values()]
 }
 function appendGroup(target,group,view,canFold,preferOpen,date){
  const {kick,games,part}=group
  const first=kick.slice(11,16),last=games.at(-1)[1].t.slice(11,16)
  const heading=night?slotHeading(group):node('h3','slot151')
  if(!night){
   const when=(kick.slice(0,10)===date?'':short(kick)+' · ')+part
   heading.append(node('b','',when),node('span','time152',first+(first===last?'':' – '+last)))
   heading.append(node('span','',games.length+'경기'))
  }
  if(!canFold){
   target.append(heading)
   for(const game of games)target.append(fixture(game,view==='list'))
   return
  }
  const id=(night?'night-'+kick:group.id)
  const section=node('div','games152')
  section.id='fixtures-'+id.replace(':','')
  const toggle=button('','slot',id,null,()=>{
   folds.set(id,!section.hidden)
   sync()
  })
  toggle.setAttribute('aria-controls',section.id)
  const arrow=icon('next',16)
  toggle.append(...heading.childNodes,arrow)
  heading.classList.add('fold152');heading.append(toggle)
  // Derive defaults from the latest scores. Only explicit choices survive an update.
  const autoFold=!preferOpen&&games.every(([,r])=>r.state==='post')
  function sync(){
   section.hidden=folds.get(id)??autoFold
   arrow.firstChild.setAttribute('d',section.hidden?paths.next:paths.down)
   toggle.setAttribute('aria-expanded',String(!section.hidden))
  }
  sync()
  target.append(heading,section)
  for(const game of games)section.append(fixture(game,view==='list'))
 }
 function nextLink([id,r]){
  const target=node('a','next153')
  target.href=href(id,r)
  const label=filter==='saved'?'다음 관심 경기':'다음 경기'
  const names=r.kr.map(p=>p[2]).join(' · ')
  target.append(node('b','',label),node('span','',short(r.t)+' '+r.t.slice(11,16)),
   node('span','',r.names.join(' vs ')+(names?' · '+names:'')),icon('next',16))
  return target
 }
 return function render(entries,next){
  const range=period(),{date,from,to,key}=range
  if(region.dataset.periodKey&&region.dataset.periodKey!==key)filter='all'
  const games=entries.filter(([,r])=>r.t>=from&&r.t<to||(!night&&offset===0&&live(r)))
    .map(([id,r])=>[String(id),r,favorite(r,id)])
  const view=preferred||(games.length>=5?'list':'grid')
  const shown=games.filter(([,r,picked])=>filter==='all'||(filter==='kr'?r.kr.length:picked))
  shown.sort((a,b)=>a[1].t.localeCompare(b[1].t))
  const fallback=!shown.length&&!night&&offset===0&&(
    filter==='saved'?nextSaved(entries):!games.length?next:null)
  const signature=JSON.stringify([key,offset,krFirst,revision,view,filter,games.length,
   fallback&&[fallback[0],fallback[1].t,fallback[1].names,fallback[1].kr,href(...fallback)],shown.map(([k,r,picked])=>[
   countdown(r),
   k,r.t,r.c,r.names,r.league,status(r),r.score,r.kr,r.l,r.partialXI,r.form,r.h2h,r.complete,r.teamStats,r.shots?.length,
   r.fastEvents,r.events,r.observations?.at(-1),r.scheduled,r.venue,href(k,r),r.kr.map(p=>playerText(r,p)),waiting(r)||live(r)?stamp(r):'',picked
  ])])
  if(signature===previous)return
  const focused=region.contains(document.activeElement)?document.activeElement:null
  watch?.disconnect()
  const board=node('div',view+'Board144'+(shown.length>2?' many144':''))
  if(shown.length){
   if(view==='list'){
    const head=node('div','cols144')
    for(const text of ['한국시간','대회 / 구단','최근 5경기','홈팀 상대 전적','경기 정보'])head.append(node('span','',text))
    if(shown.some(([,r])=>r.state!=='pre'||r.l||r.partialXI)){
     head.children[2].textContent='전력 비교 · 경기 기록';head.children[3].remove();head.classList.add('mixed144')
    }
    board.append(head)
   }
   const busy=shown.length>=8
   if(night||busy){
    const groups=night?nightGroups(shown):dayGroups(shown)
    const openAll=shown.every(([,r])=>r.state==='post')
    for(const group of groups){
     const target=!night||view==='list'?board:node('div','batch151'+(group.games.length===1?' single151':''))
     if(target!==board)board.append(target)
     appendGroup(target,group,view,busy&&(!night||group.games.length>1),openAll,date)
    }
   }else for(const game of shown)board.append(fixture(game,view==='list'))
  }else if(!games.length){
   const empty=node('a','empty91','표시할 주요 경기가 없습니다. 전체 일정 보기 ›')
   empty.href=range.url;board.append(empty)
  }else{
   const empty=node('div','empty144',filter==='kr'?'이날은 해외파 경기가 없어요.':'관심 경기가 없어요.')
   empty.append(button('전체 경기 보기','reset','all',null,()=>{filter='all';refresh()}))
   board.append(empty)
  }
  region.dataset.date=date
  region.dataset.periodKey=key
  region.toggleAttribute('data-night',night)
  region.replaceChildren(header(range,games.length,shown.length))
  if(games.length)region.append(toolbar(view))
  region.append(board)
  if(fallback)region.append(nextLink(fallback))
  previous=signature
  region.hidden=false
  if(focused){
   const target=[...region.querySelectorAll('a,button:enabled')].find(el=>focused.href?el.href===focused.href:
    ['view','filter','by','save','matchAlert','period','priority','slot'].some(k=>focused.dataset[k]!=null&&el.dataset[k]===focused.dataset[k]))
   ;(target||region.querySelector('.filter144 [aria-pressed=true],.all117')).focus({preventScroll:true})
  }
 }
}
