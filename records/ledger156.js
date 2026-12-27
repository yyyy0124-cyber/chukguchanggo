// A shared match list on the season and appearances pages. Keep the static rows on failure.
;(()=>{
 'use strict'
 const route=location.pathname.match(/^\/records\/(players|appearances)\/([a-z0-9-]+)\/(?:index\.html)?$/)
 const results=document.querySelector('#book99 [data-results]')
 if(!route||!results)return
 const [,mode,id]=route
 const fallback=mode==='players'?results.querySelector('#recent99'):results.querySelector('section')
 if(!fallback)return
 const el=(tag,text,cls)=>{
  const node=document.createElement(tag)
  if(text!=null)node.textContent=text
  if(cls)node.className=cls
  return node
 }
 const params=new URLSearchParams(location.search)
 const isRated=g=>Number.isFinite(g.stats.rating)&&g.stats.rating>0&&g.stats.rating<=10
 const played=g=>['선발','교체','출전'].includes(g.status)
 const short=date=>date.slice(5).replace('-','.')
 function chart(rows){
  const panel=el('div',null,'trend156')
  const games=rows.slice().reverse(),rated=games.filter(isRated)
  if(!rated.length)return panel
  const values=rated.map(g=>g.stats.rating)
  const mean=values.reduce((a,b)=>a+b,0)/values.length
  const head=el('div')
  head.append(el('b','평점 추이'),el('span',rated.length+'경기 평균 '+mean.toFixed(2)))
  panel.append(head)
  const svg=(tag,attrs)=>{
   const n=document.createElementNS('http://www.w3.org/2000/svg',tag)
   for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
   return n
  }
  const plot=svg('svg',{viewBox:'0 0 600 88',preserveAspectRatio:'none','aria-hidden':'true'})
  const low=Math.min(6,Math.floor(Math.min(...values))),high=Math.max(9,Math.ceil(Math.max(...values)))
  const y=v=>6+76*(high-v)/(high-low)
  for(const v of [low,mean,high])plot.append(svg('line',{x1:0,x2:600,y1:y(v),y2:y(v),class:v===mean?'mean156':'grid156'}))
  const area=el('div',null,'plot156')
  area.append(plot)
  let path='',connect=false
  const dots=[]
  games.forEach((g,i)=>{
   if(!isRated(g)){connect=false;return}
   const x=games.length===1?300:6+588*i/(games.length-1),height=y(g.stats.rating)
   path+=(connect?'L':'M')+x+' '+height
   connect=true
   const dot=el('i')
   dot.title=g.date+' · '+g.opponent+'전 '+g.stats.rating.toFixed(1)
   dot.style.left=x/6+'%'
   dot.style.top=height/88*100+'%'
   if(g.stats.rating===Math.max(...values))dot.className='best156'
   dots.push(dot)
  })
  plot.append(svg('path',{d:path,fill:'none',stroke:'currentColor','stroke-width':2,'vector-effect':'non-scaling-stroke'}))
  area.append(...dots)
  const axis=el('div')
  axis.append(el('small',games[0].date.replaceAll('-','.')),el('small','최고 '+Math.max(...values).toFixed(1)))
  if(games.length>1)axis.append(el('small',games.at(-1).date.replaceAll('-','.')))
  panel.append(area,axis)
  return panel
 }
 function mount(games){
  const panel=el('section')
  panel.id='ledger156'
  const head=el('div',null,'title156'),reset=el('button','초기화')
  head.append(el('h2','경기별 기록'),reset)
  const filters=el('div',null,'filters156'),controls=new Map()
  const status=g=>played(g)?g.status:'결장'
  const specs=[['season','시즌',g=>g.season],['month','월',g=>g.date.slice(0,7)],
   ['competition','대회',g=>g.competition],['opponent','상대 팀',g=>g.opponent],['role','출전 구분',status]]
  for(const [key,label,value] of specs){
   const input=el('select')
   input.setAttribute('aria-label',label)
   input.name=key
   const options=[...new Set(games.map(value).filter(Boolean))]
   if(key==='opponent'||key==='competition')options.sort((a,b)=>a.localeCompare(b,'ko'))
   input.add(new Option(key==='role'?'출전 구분':key==='month'?'전체 기간':'전체 '+label,''))
   for(const item of options)input.add(new Option(key==='month'?item.replace('-','.') :item,item))
   if(options.includes(params.get(key)))input.value=params.get(key)
   controls.set(key,{input,value})
   input.onchange=()=>render(true)
   filters.append(input)
  }
  const detail=el('input'),label=el('label','', 'detail157')
  detail.type='checkbox'
  detail.checked=params.get('detail')==='1'
  detail.onchange=()=>render(true)
  label.append(detail,el('span','세부 기록만'))
  filters.append(label)
  const stats=el('div',null,'summary156'),body=el('div')
  stats.setAttribute('role','status')
  panel.append(head,filters,stats,body)
  reset.onclick=()=>{detail.checked=false;for(const {input} of controls.values())input.value='';render(true)}
  function render(save){
   const url=new URL(location.href)
   let rows=games
   for(const [key,{input,value}] of controls){
    if(input.value){
     rows=rows.filter(g=>value(g)===input.value)
     url.searchParams.set(key,input.value)
    }else url.searchParams.delete(key)
   }
   if(detail.checked){
    url.searchParams.set('detail','1')
    rows=rows.filter(g=>['touches','shots','passes','defensiveActions','chances'].some(k=>Number.isFinite(g.stats[k])))
   }else url.searchParams.delete('detail')
   if(save)history.replaceState(history.state,'',url)
   const active=rows.filter(played)
   const total=(attr,unit)=>active.length&&active.every(g=>Number.isInteger(g.stats[attr]))?
    active.reduce((sum,g)=>sum+g.stats[attr],0)+unit:''
   stats.replaceChildren(el('b',rows.length+'경기'),el('span',[active.length+'경기 출전',total('minutes','분'),total('goals','골'),total('assists','도움')].filter(Boolean).join(' · ')))
   body.replaceChildren()
   if(!rows.length){body.append(el('p','조건에 맞는 경기가 없어요. 다른 조건을 선택해 보세요.'));return}
   body.append(chart(rows))
   const list=el('div',null,'games156')
   body.append(list)
   let shown=0
   const more=el('button',null,'more156')
   function append(){
    const start=shown
    for(const g of rows.slice(start,start+10)){
     const link=el('a',null,'game156')
     link.href='/players/analysis/?player='+id+'&game='+encodeURIComponent(g.id)
     const who=el('span'),how=el('span'),rating=el('span',isRated(g)?g.stats.rating.toFixed(1):'–','rating156')
     who.append(el('b',g.club+' '+(g.score||'vs')+' '+g.opponent),el('small',g.date.replaceAll('-','.')+' · '+g.competition))
     const time=Number.isInteger(g.stats.minutes)?' '+g.stats.minutes+'분':''
     const points=[g.stats.goals>0?g.stats.goals+'골':'',g.stats.assists>0?g.stats.assists+'도움':''].filter(Boolean)
     how.append(el('b',g.status+time),el('small',points.join(' · ')||(g.home===true?'홈':g.home===false?'원정':'')))
     if(isRated(g)&&g.stats.rating>=8)rating.classList.add('high156')
     const arrow=el('span','›')
     arrow.setAttribute('aria-hidden','true')
     link.append(who,how,rating,arrow)
     link.setAttribute('aria-label',[g.date,g.club,g.score||'대',g.opponent+'전',g.competition,g.status+time,...points,isRated(g)?'평점 '+rating.textContent:'평점 미제공','경기 분석'].join(' · '))
     list.append(link)
     shown++
    }
    more.hidden=shown===rows.length
    more.textContent='더 보기 ('+shown+' / '+rows.length+')'
    if(start)list.children[start].focus({preventScroll:true})
   }
   more.onclick=append
   append()
   body.append(more)
  }
  render(false)
  fallback.replaceWith(panel)
  if(mode==='appearances'){
   const shortcuts=results.parentNode.querySelectorAll(':scope > a.entry99')
   results.after(...shortcuts)
  }
  if(mode==='players'){
   const first=results.firstElementChild
   results.prepend(panel)
   if(first!==panel){
    first.id='career156'
    const jump=el('a','시즌별 통산 기록 ↓')
    jump.href='#career156'
    head.insertBefore(jump,reset)
   }
  }
  const anchor=document.getElementById(location.hash.slice(1))
  if(anchor&&results.contains(anchor))anchor.scrollIntoView({block:'start'})
  else if(/^#(goals|apps|assists)$/.test(location.hash))results.querySelector('.bars99[open]')?.scrollIntoView({block:'start'})
 }
 async function load(){
  try{
   const res=await fetch('/records/players/'+id+'/games135.json',{cache:'no-cache',signal:AbortSignal.timeout(6500)})
   if(!res.ok)throw Error()
   const data=await res.json()
   if(data.id!==id||!Array.isArray(data.games)||!data.games.length||!data.games.every(g=>
    /^(\d+|\d{4}-\d\d-\d\d)$/.test(g.id)&&g.date&&g.opponent&&g.status&&g.stats))throw Error()
   mount(data.games)
  }catch{
   const retry=el('button','전체 경기 다시 불러오기')
   retry.onclick=()=>{retry.remove();load()}
   fallback.append(retry)
  }
 }
 load()
})()
