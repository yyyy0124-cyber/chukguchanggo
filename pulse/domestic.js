;(()=>{
 'use strict'
 const root=document.querySelector('#hub39[data-mode="live"]')
 const params=new URLSearchParams(location.search)
 if(!root||!params.has('cup'))return
 const cups=new Map([['132','잉글랜드 FA컵'],['133','잉글랜드 리그컵'],['138','스페인 국왕컵'],['209','독일 DFB 포칼'],['141','코파 이탈리아'],['134','프랑스컵'],['9551','코리아컵']])
 const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  return n
 }
 const panel=root.querySelector('#match-centre')
 root.querySelector('.nav39 [aria-current]')?.removeAttribute('aria-current')
 root.querySelector('[href="/live/?cup=all"]').setAttribute('aria-current','page')
 root.querySelector('h1').textContent='컵대회 일정·결과'
 document.title='컵대회 일정·결과 | 축구창고'
 root.querySelector('#day39').textContent='유럽 5대 리그 · 코리아컵'
 root.querySelector('.info39')?.remove()
 root.querySelector('.guide46')?.remove()
 const controls=el('div',null,'tools39'),select=el('select'),search=el('input')
 select.setAttribute('aria-label','컵대회 선택')
 select.add(new Option('전체 컵대회','all'))
 for(const [id,title] of cups)select.add(new Option(title,id))
 select.value=cups.has(params.get('cup'))?params.get('cup'):'all'
 search.type='search';search.maxLength=60;search.placeholder='구단 검색'
 search.setAttribute('aria-label','컵대회 구단 검색')
 search.value=(params.get('club')||'').slice(0,60)
 controls.append(select,search)
 const tabs=el('div',null,'switch39'),list=el('div'),note=el('p',null,'muted38'),source=el('div',null,'cupSources')
 note.setAttribute('role','status')
 panel.replaceChildren(controls,tabs,note,list,source)
 panel.id='domesticCups'
 const labels=['예정','결과'],buttons=labels.map(text=>el('button',text))
 tabs.append(...buttons)
 let data={},active=params.get('view')==='results'?1:0,limit=18
 const clean=s=>s.normalize('NFC').replace(/\s+/g,'').toLowerCase()
 const stage=(s,id)=>({'Preliminary Round':'예선','Final':'결승','Semi-Finals':'준결승','Quarter-Finals':'8강','Round of 16':'16강','Round of 32':'32강','Round of 64':'64강','Round of 128':'128강'}[s]||(id==='138'&&s==='16'?'32강':id==='9551'&&s==='8'?'16강':id==='134'&&s==='1'?'64강':/^\d{1,2}$/.test(s)&&+s>0?s+'라운드':''))
 function game({id,row,names}){
  const [t,,,score,mid,round,path]=row
  const local=window.ccDay?.record?.(mid)
  const card=el('a',null,'tile38'),line=el('div',null,'head38'),sides=el('div',null,'teams38')
  const internal=local&&local.t===t&&local.c.startsWith('x')
  if(internal)card.href='/match/?day='+mid
  else{
   card.href='https://www.fotmob.com/ko'+(/^\/matches\/[a-zA-Z0-9/-]+#\d+$/.test(path)?path:'/leagues/'+id+'/fixtures')
   card.target='_blank';card.rel='noopener noreferrer'
  }
  const time=t.slice(11)||'시간 미정'
  const pending=!score&&t.length===16&&Date.parse(t+':00+09:00')<=Date.now()
  line.append(el('small',[cups.get(id),stage(round,id)].filter(Boolean).join(' · ')),el('b',(score?'종료':pending?'결과 확인 중':time)+(internal?'':' ↗')))
  const side=name=>{
   const n=el('span',null,'side38')
   if(window.ccMark)n.innerHTML=window.ccMark.match(name)
   n.append(document.createTextNode(name))
   return n
  }
  sides.append(side(names[0]),el('strong',score?score.replace('-',' – '):'VS'),side(names[1]))
  card.append(line,sides)
  const box=el('article',null,'game39')
  box.append(card)
  return box
 }
 function draw(auto=false){
  const all=select.value==='all',q=clean(search.value)
  const ids=[...cups.keys()].filter(id=>all||id===select.value)
  const sets=[[],[]],missing=[],times=[]
  source.replaceChildren()
  for(const id of ids){
   const d=data[id],a=el('a',cups.get(id)+(d?' '+d.season:'')+' ↗')
   a.href='https://www.fotmob.com/ko/leagues/'+id+'/fixtures';a.target='_blank';a.rel='noopener noreferrer'
   source.append(a)
   if(!d?.games?.length){missing.push(cups.get(id));continue}
   times.push(d.checked)
   for(const row of d.games){
    const teams=[d.teams[row[1]],d.teams[row[2]]]
    const names=teams.map(([n])=>window.ccKo44?.(n)||n)
    if(q&&!teams.some(([n,s],i)=>[n,s,names[i]].some(str=>clean(str||'').includes(q))))continue
    sets[row[3]?1:0].push({id,row,names})
   }
  }
  if(ids.includes('9551')){
   const kfa=el('a','대한축구협회 코리아컵 일정 ↗');kfa.href='https://www.kfa.or.kr/competition/korea_cup.php';kfa.rel='noopener noreferrer';kfa.target='_blank';source.append(kfa)
  }
  if(auto&&!sets[active].length&&sets[1-active].length)active=1-active
  buttons.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(active===i));b.textContent=labels[i]+' '+sets[i].length
   b.onclick=()=>{active=i;limit=18;draw()}
  })
  const url=new URL(location.href)
  url.searchParams.set('cup',select.value)
  if(search.value)url.searchParams.set('club',search.value)
  else url.searchParams.delete('club')
  url.searchParams.set('view',active?'results':'upcoming')
  history.replaceState(history.state,'',url)
  const rows=sets[active].sort((a,b)=>(active?-1:1)*a.row[0].localeCompare(b.row[0]))
  const checked=times.sort()[0]
  note.textContent=(checked?'풋몹 · '+checked.slice(0,16).replace('T',' ')+' 기준 (한국시간)':'일정을 불러오지 못했어요.')+(missing.length?' · 원문에서 확인할 대회 '+missing.join(', '):'')
  list.replaceChildren()
  if(!rows.length)list.append(el('p',q?'검색 조건에 맞는 경기가 없습니다.':active?'아직 종료된 경기가 없습니다.':'등록된 예정 경기가 없습니다.'))
  let last='',group
  for(const item of rows.slice(0,limit)){
   const date=item.row[0].slice(0,10)
   if(date!==last){
    last=date;group=el('section',null,'group39')
    const dow='일월화수목금토'[new Date(date).getUTCDay()]
    group.append(el('h2',date.replaceAll('-','.')+' ('+dow+')'))
    list.append(group)
   }
   group.append(game(item))
  }
  if(rows.length>limit){
   const next=el('button','경기 더 보기 · '+(rows.length-limit)+'경기 남음','more38')
   next.onclick=()=>{const i=limit;limit+=18;draw();list.querySelectorAll('.tile38')[i]?.focus({preventScroll:true})}
   list.append(next)
  }
 }
 select.onchange=search.oninput=()=>{limit=18;draw(true)}
 const reload=root.querySelector('#refresh39')
 async function refresh(){
  reload.disabled=true;note.textContent='컵대회 일정을 확인하고 있어요.'
  try{
   const r=await fetch('/teams/data41/domestic.json',{cache:'no-cache',signal:AbortSignal.timeout(9000)})
   if(!r.ok)throw Error()
   const latest=await r.json()
   if(![...cups.keys()].some(k=>latest[k]?.games?.length))throw Error()
   data=latest;draw(!params.has('view'))
  }catch{
   draw()
   if(Object.keys(data).length)note.textContent+=' · 새로고침 지연'
  }finally{reload.disabled=false}
 }
 reload.onclick=refresh
 refresh()
})()
