(()=>{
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
  const top=mk('summary',month?'이달의 해외파':'주간 베스트 11')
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
  if(!host.isConnected)spot.after(host)
 }
 document.addEventListener('cc-day',draw);draw()
})()
