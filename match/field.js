(()=>{
 const el=(tag,cls,t)=>{const n=document.createElement(tag);n.className=cls;if(t!=null)n.textContent=t;return n}
 const query=new URLSearchParams(location.search),key=query.get('day')||query.get('game')
 const norm=v=>String(v).normalize('NFKC').trim().toLowerCase()
 function grades(){
  const r=window.ccLineups?.records()[key]
  if(!r||r.source!=='FotMob'||r.state==='pre'||!Array.isArray(r.stats)||
     r.state==='in'&&(Date.now()-Date.parse(r.checked)>900000||!Number.isFinite(Date.parse(r.checked))))return []
  const live=window.ccLive?.active?.get(key)
  if(live&&live.stamp>Date.parse(r.checked)&&live.score!==r.score.join(' – '))return []
  return r.stats
 }
 let redraw=()=>{}
 function draw(panel,teams){
  if(!panel||!teams?.length||!panel.querySelector('.squad33'))return
  const list=panel.querySelector('.squad33')
  const selected=panel.querySelector('.switch36 [aria-pressed=true]')?.dataset.side||'0'
  panel.querySelector('.board36')?.remove()
  const top=el('div','board36'),tabs=el('div','switch36'),pitch=el('div','pitch36')
  pitch.append(el('i','circle36'),el('i','goal36'),el('i','goal36 back36'))
  const desc=el('p','player36','등번호를 눌러 선수 이름을 확인하세요.')
  const buttons=[],units=el("div","units76")
  desc.setAttribute("aria-live","polite")
  function show(i){
   pitch.querySelectorAll('button').forEach(b=>b.remove())
   for(const b of buttons)b.setAttribute('aria-pressed',i===+b.dataset.side)
   units.replaceChildren()
   const [formation,players,points,label]=teams[i]
   const shape=[1,...formation.split('-').map(Number)]
   if(!points&&(shape.some(n=>!(n>=1&&n<=6))||shape.reduce((a,b)=>a+b,0)!==11)){pitch.hidden=true;desc.textContent='선발 명단에서 선수를 확인하세요.';return}
   pitch.hidden=false;desc.textContent=label+' · '+formation+'　등번호를 눌러보세요.'
   const rows=points||shape.flatMap((n,j)=>Array.from({length:n},(_,k)=>[(k+.5)*100/n,10+78*j/(shape.length-1)]))
   const stats=grades(),pins=[],marks=[]
   let count=0
   players.forEach(([number,full],idx)=>{
    const found=stats.filter(x=>x[0]===i&&norm(x[2])===norm(full))
    const row=found.length===1&&players.filter(x=>norm(x[1])===norm(full)).length===1?found[0]:null
    const rating=Number.isFinite(row?.[3])&&row[3]>0&&row[3]<=10?row[3]:null
    full=window.ccPlayerName?.(full)||full
    const [x,y]=rows[idx],btn=el('button','pin36'),short=full.split(' ').at(-1)
    btn.type='button';btn.title=full;btn.setAttribute('aria-label',number+' '+full)
    btn.style.left=Math.max(9,Math.min(91,100-x))+'%';btn.style.bottom=y+'%'
    btn.append(el('b','',number||'–'),el('span','',short))
    const detail=[number+' '+full]
    if(rating){
     const badge=el('em','grade48',rating.toFixed(1))
     badge.dataset.level=rating>=8?'high':rating>=7?'good':'normal'
     btn.append(badge);detail.push('평점 '+rating.toFixed(1));count++
    }
    if(row?.[4]!=null)detail.push(row[4]+'분')
    if(row?.[8])detail.push(row[8]+'골')
    if(row?.[9])detail.push(row[9]+'도움')
    btn.title=detail.join(' · ');btn.setAttribute('aria-label',btn.title)
    btn.onclick=()=>{pitch.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',n===btn));desc.textContent=btn.title}
    pins.push(btn);marks.push(rating)
    btn.addEventListener('click',()=>{
     for(const b of units.children)b.setAttribute('aria-pressed','false')
     for(const p of pins)p.classList.remove('dim76')
    })
    pitch.append(btn)
   })
   if(shape.every(n=>Number.isInteger(n)&&n>0&&n<=6)&&shape.reduce((a,b)=>a+b,0)===11){
    let start=0
    shape.forEach((n,j)=>{
     const from=start,to=start+=n
     const label=!j?'GK':j===1?'수비':j===shape.length-1?'공격':shape.length===4?'중원':'중원 '+(j-1)
     const b=el('button','',label),rated=marks.slice(from,to).filter(Boolean)
     b.type='button';b.setAttribute('aria-pressed','false')
     b.append(el('small','',n+'명'))
     b.onclick=()=>{
      const active=b.getAttribute('aria-pressed')!=='true'
      for(const t of units.children)t.setAttribute('aria-pressed',active&&b===t)
      pins.forEach((pin,k)=>{pin.setAttribute('aria-pressed','false');pin.classList.toggle('dim76',active&&(k<from||k>=to))})
      const names=players.slice(from,to).map(p=>window.ccPlayerName?.(p[1])||p[1])
      const avg=rated.length?' · '+rated.length+'명 평균 평점 '+(rated.reduce((x,y)=>x+y,0)/rated.length).toFixed(1):''
      desc.textContent=active?names.join(' · ')+avg:formation+' · 선발 배치'
     }
     units.append(b)
    })
   }
   desc.textContent=formation+' · '+(count?'풋몹 평점 '+count+'명 · 선수 선택 시 상세 기록':'선수를 누르면 이름과 기록이 표시됩니다.')
  }
  for(const [i,t] of teams.entries()){
   if(!t)continue
   const b=el('button','',t[3]+' · '+t[0]);b.type='button';b.dataset.side=i;b.onclick=()=>show(i);tabs.append(b);buttons.push(b)
  }
  if(!buttons.length)return
  top.append(tabs,units,pitch,desc)
  list.before(top);show(teams[selected]?Number(selected):+buttons[0].dataset.side)
  let stamp=JSON.stringify(grades())
  redraw=()=>{
   const next=JSON.stringify(grades())
   if(!top.isConnected||stamp===next)return
   const index=[...pitch.querySelectorAll('button')].findIndex(b=>b.getAttribute('aria-pressed')==='true')
   const unit=[...units.children].findIndex(b=>b.getAttribute('aria-pressed')==='true')
   stamp=next;show(+tabs.querySelector('[aria-pressed=true]').dataset.side)
   if(unit>=0)units.children[unit]?.click()
   if(index>=0)pitch.querySelectorAll('button')[index]?.click()
  }
 }
 for(const e of ['cc-day','cc-live-tick'])document.addEventListener(e,()=>redraw())
 window.ccField36=(panel,squads,names,xy)=>{if(squads?.length===2)draw(panel,squads.map((side,i)=>side&&[...side.slice(0,2),xy?.[i],names[i]]))}
 window.ccReport36=(d,a,b)=>{
  const main=document.querySelector('#detail33'),sections=[...main.querySelectorAll('section.box')],find=t=>sections.find(s=>s.querySelector('h2')?.textContent===t)
  const panel=find('경기 기록')||find('리그 비교')
  if(panel&&d.goals){
   const time=el('section','box');time.id='events36'
   time.append(el('h2','','득점 시간표'))
   const score=[0,0]
   for(const [min,side,n,t] of d.goals){
    score[side]++
    const row=el('div','goalrow36'),name=(window.ccPlayerName?.(n)||n)+(t?' · '+t:'')
    row.append(el('span','',side?'':name),el('b','',score.join(' – ')),el('span','',side?name:''));row.children[1].prepend(el('small','',min+'′'));time.append(row)
   }
   if(!d.goals.length)time.append(el('p','','득점 없이 경기가 끝났습니다.'))
   panel.before(time)
  }
  window.ccField36(find('선발 명단'),d.l,[a,b],d.xy)
 }
})()
