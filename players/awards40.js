// Keep the analysis rail in view alongside the table on wide screens.
;(()=>{
 const rail=document.querySelector('details.extra112')
 if(!rail)return
 const wide=matchMedia('(min-width: 1024px)')
 function layout(){rail.open=wide.matches||rail.contains(document.activeElement)}
 layout()
 wide.addEventListener('change',layout)
})()

;(()=>{
 const spot=document.querySelector('main>.hero')
 if(!spot)return
 const host=document.createElement('details')
 host.className='insight40';host.id='awards40'
 const day=ms=>new Date(ms+32400000).toISOString().slice(0,10)
 const mk=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
 let month=false,signature
 function draw(){
  const data=window.ccLineups?.records()?._meta?.form
  if(!data)return
  const end=day(Date.now()),start=month?end.slice(0,8)+'01':day(Date.now()-6*86400000)
  const token=JSON.stringify(data)+start+end+month
  if(token===signature)return
  signature=token
  const rows=[]
  for(const p of Object.values(data)){
   if(!/^(?:atlas\/\d+|[a-z-]+)$/.test(p.slug))continue
   let g=0,a=0,m=0,n=0
   for(const [date,min,goals,assists] of Object.values(p.rows)){
    if(date<start||date>end)continue
    m+=min;g+=goals;a+=assists;n++
   }
   if(n)rows.push({...p,g,a,m,n,score:3*g+2*a+m/90})
  }
  rows.sort((a,b)=>b.score-a.score||b.g-a.g||b.a-a.a||b.m-a.m||a.name.localeCompare(b.name,'ko'))
  const top=mk('summary',month?'이달의 해외파':'해외파 주간 활약 순위')
  if(rows.length)top.append(mk('strong',rows[0].name+'  '+rows[0].score.toFixed(1)+'점'))
  const tabs=mk('div','');tabs.className='toggle40'
  for(const [i,label] of ['최근 7일','이번 달'].entries()){
   const button=mk('button',label);button.type='button';button.setAttribute('aria-pressed',String(!!i===month))
   button.onclick=()=>{month=!!i;draw();host.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
   tabs.append(button)
  }
  host.replaceChildren(top,tabs,mk('small',start.slice(5).replace('-','.')+' – '+end.slice(5).replace('-','.')+' · 한국시간 · '+rows.length+'명 출전'))
  for(const [i,p] of rows.slice(0,month?5:11).entries()){
   const row=mk('a','');row.href='/players/'+p.slug+'/'
   const info=mk('span',p.name);info.append(mk('small',p.n+'경기 · '+p.m+'분 · '+p.g+'골 '+p.a+'도움'))
   row.append(mk('b',i+1),info,mk('strong',p.score.toFixed(1)))
   host.append(row)
  }
  const last=Object.values(data).map(x=>x.at).sort()[0]
  host.append(mk('small','축구창고 선정 기준 · 골 3점, 도움 2점, 출전 90분당 1점. 풋몹에서 확인한 소속팀 경기만 집계합니다. 친선경기는 제외하며 포지션 구분 없이 순위를 매깁니다.'+(last?' '+last.slice(5,16).replace('T',' ')+' 이후 확인.':'')))
  if(!host.isConnected){
   const panel=document.getElementById('analysis102')
   if(panel)panel.before(host)
   else spot.after(host)
  }
 }
 document.addEventListener('cc-day',draw);draw()
})()

;(()=>{
 const target=document.querySelector('#results[data-id=korean]')
 if(!target)return
 const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n}
 const host=el('section',null,'insight40')
 host.id='trend43'
 let selected='',metric=0
 document.addEventListener('cc-players',e=>{
  const pool=e.detail.filter(p=>p.form?.games?.length&&/^[\da-z-]+$/.test(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'ko'))
  if(!pool.length)return
  const games=p=>p.form.games.slice(0,5)
  const score=p=>games(p).reduce((s,g)=>s+(g.goals||0)+(g.assists||0),0)
  const ranked=pool.filter(p=>games(p).length===5&&games(p).every(g=>Number.isInteger(g.goals)&&Number.isInteger(g.assists))).sort((a,b)=>score(b)-score(a))
  const head=el('div',null,'trendHead43'),pick=el('select')
  pick.setAttribute('aria-label','최근 경기 선수 선택')
  for(const p of pool)pick.add(new Option(p.name,p.id))
  pick.value=pool.find(p=>p.id===selected)?.id||ranked[0]?.id||pool[0].id
  const tabs=el('div',null,'toggle40'),bars=el('div',null,'plot43'),caption=el('p'),info=el('a'),list=el('details')
  caption.setAttribute('aria-live','polite')
  head.append(el('h2','최근 5경기'),pick)
  const labels=['평점','출전 시간','공격포인트']
  let index=-1
  function draw(){
   selected=pick.value
   const p=pool.find(v=>v.id===selected)
   const data=games(p).reverse()
   if(index<0||index>=data.length)index=data.length-1
   Array.from(tabs.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===metric)))
   bars.replaceChildren()
   const values=data.map(g=>[g.rating>0?g.rating:null,g.minutes,Number.isInteger(g.goals)&&Number.isInteger(g.assists)?g.goals+g.assists:null][metric])
   const max=Math.max([10,90,1][metric],...values.filter(Number.isFinite))
   data.forEach((g,i)=>{
    const b=el('button'),track=el('span'),v=values[i],fill=el('i')
    b.type='button'
    const label=Number.isFinite(v)?metric===0?v.toFixed(1):v+['','분','P'][metric]:'–'
    b.setAttribute('aria-label',g.date+' '+(window.ccKo44?.(g.opponent)||g.opponent)+'전 '+labels[metric]+' '+label)
    fill.style.height=(Number.isFinite(v)?100*v/max:0)+'%'
    track.append(fill)
    b.append(el('b',label),track,el('small',g.date.slice(5).replace('-','.')))
    b.onclick=()=>{
     index=i
     Array.from(bars.children).forEach(child=>child.setAttribute('aria-pressed',String(child===b)))
     caption.dataset.kick=g.date;caption.dataset.roster=pick.value
     caption.textContent=[(window.ccKo44?.(g.opponent)||g.opponent)+'전 '+g.score,g.status+(g.minutes?' '+g.minutes+'분':''),Number.isInteger(g.goals)&&Number.isInteger(g.assists)?g.goals+'골 '+g.assists+'도움':'',g.rating?'평점 '+g.rating.toFixed(1):''].filter(Boolean).join(' · ')
    }
    bars.append(b)
   })
   bars.children[index].click()
   info.href='/players/'+(p.extra?'atlas/':'')+p.id+'/'
   info.textContent=p.name+' · '+p.club+' 상세 보기 →'
  }
  pick.onchange=()=>{index=-1;draw()}
  labels.forEach((v,i)=>{
   const b=el('button',v);b.type='button';b.onclick=()=>{metric=i;draw()};tabs.append(b)
  })
  list.append(el('summary','최근 5경기 공격포인트 순위'),el('small','소속팀 공식전 5경기 · 골과 도움 합계 · 미출전 포함'))
  for(const p of ranked){
   const b=el('button'),g=games(p).reduce((s,x)=>s+x.goals,0)
   b.type='button';b.append(el('b',(1+ranked.findIndex(v=>score(v)===score(p)))+'위'),el('span',p.name),el('small',g+'골 '+(score(p)-g)+'도움'),el('strong',score(p)+'P'))
   b.onclick=()=>{pick.value=p.id;metric=2;pick.onchange();list.open=false;host.scrollIntoView({block:'center'});pick.focus({preventScroll:true})}
   list.append(b)
  }
  host.replaceChildren(head,tabs,bars,caption,info)
  if(ranked.length)host.append(list)
  const panel=document.querySelector('.extra112 summary')
  if(panel)panel.after(host)
  else document.querySelector('.rank-tools').before(host)
  draw()
 })
})()
