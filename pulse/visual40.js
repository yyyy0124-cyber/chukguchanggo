(()=>{
 const el=(tag,value,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=value;return n}
 function preview(r,box){
  if(!r.form?.some(Boolean)&&!r.h2h?.length)return
  const p=el('section','','insight40')
  p.append(el('strong','경기 프리뷰'))
  const wins=[]
  for(const [side,f] of (r.form||[]).entries()){
   const row=el('div',r.names[side],'form40'),marks=el('span','')
   for(const v of f){
    const mark=el('i',({W:'승',L:'패',D:'무'})[v]);mark.dataset.v=v;marks.append(mark)
   }
   wins.push([...f].filter(x=>x==='W').length)
   row.append(marks);p.append(row)
  }
  if(wins.length)p.append(el('small','최근 경기 · 오른쪽이 최신'))
  let focus=''
  if(r.h2h?.length){
   const h=r.h2h,w=h.filter(([a,b])=>a>b).length,d=h.filter(([a,b])=>a===b).length
   p.append(el('p','최근 맞대결 '+h.length+'경기 · '+r.names[0]+' 기준 '+w+'승 '+d+'무 '+(h.length-w-d)+'패'))
   const [a,b]=h[0]
   focus=a===b?'직전 맞대결은 '+a+'–'+b+' 무승부였습니다. 이번에는 어느 팀이 승부를 가를까요?':r.names[+(a>b)]+'의 설욕전입니다. 지난 맞대결은 '+r.names[+(b>a)]+'의 '+Math.max(a,b)+'–'+Math.min(a,b)+' 승리였습니다.'
  }
  if(r.form?.every(f=>f.length>=3)){
   const i=+(wins[1]>wins[0]),f=r.form[i]
   if(f.endsWith('WW'))focus=r.names[i]+'의 연승이 이어질까요? 최근 '+f.length+'경기에서 '+wins[i]+'승을 거뒀습니다.'
   else if(!focus)focus=r.names[0]+'의 최근 '+r.form[0].length+'경기 성적은 '+wins[0]+'승입니다. 홈에서 승수를 더할 수 있을까요?'
  }
  if(focus)p.append(el('p','관전 포인트 · '+focus))
  box.append(p)
 }
 function chart(r,box){
  const shots=r.shots?.filter(s=>[0,1].includes(s[0])&&s[1]>=0&&s[1]<=105&&s[2]>=0&&s[2]<=68&&s[3]>=0&&s[3]<=150)
  if(!shots?.length)return
  const panel=el('details','','insight40');panel.dataset.slot='shots'
  const summary=el('summary','슈팅맵 · 경기 흐름'),tabs=el('div','','toggle40'),pitch=el('div','','pitch40')
  const pick=el('select',''),flow=el('div','','flow40')
  pick.setAttribute('aria-label','슈팅 시간과 선수')
  const title=el('small',''),legend=el('small','')
  const info=el('small','흰 테두리는 득점 · 점을 누르면 슈팅 기록을 볼 수 있어요.')
  const labels=['전체','홈','원정','득점']
  function paint(i){
   Array.from(tabs.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
   const list=shots.filter(s=>!i||(i===3?s[5]:s[0]===i-1)).sort((a,b)=>a[3]-b[3]||a[6]-b[6])
   pitch.innerHTML='<svg viewBox="0 0 105 68" fill="none" stroke="#b4e1cf" stroke-width=".45" aria-hidden="true"><path d="M0 0H105V68H0Z M52.5 0V68 M0 13.84H16.5V54.16H0 M105 13.84H88.5V54.16H105 M0 24.84H5.5V43.16H0 M105 24.84H99.5V43.16H105"/><circle cx="52.5" cy="34" r="9.15"/><path d="M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3 M88.5 26.7A9.15 9.15 0 0 0 88.5 41.3"/></svg>'
   pick.replaceChildren(new Option(list.length?'슈팅 '+list.length+'개 · 기록 선택':'해당 기록 없음',''))
   pick.disabled=!list.length
   for(const [j,[side,x,y,min,name,g,plus]] of list.entries()){
    const player=r.stats.find(p=>p[2]===name)
    const label=min+(plus?'+'+plus:'')+'′ '+(r.kr.find(p=>p[1]===player?.[1])?.[2]||name)+' · '+r.names[side]+(g?' 득점':' 슈팅')
    const dot=el('button','',(side?'away ':'')+(g?'goal':''))
    dot.type='button';dot.setAttribute('aria-label',label)
    dot.style.left=(side?105-x:x)/105*100+'%';dot.style.top=(side?y:68-y)/68*100+'%'
    dot.onclick=()=>{pick.value=String(j);pick.onchange()}
    pitch.append(dot);pick.add(new Option(label,j))
   }
   pick.onchange=()=>Array.from(pitch.querySelectorAll('button')).forEach((b,j)=>{b.style.outline=pick.value===String(j)?'2px solid #fff':'none';b.style.borderRadius='50%'})
  }
  labels.forEach((v,i)=>{const b=el('button',v);b.type='button';b.onclick=()=>paint(i);tabs.append(b)})
  const bins=Array.from({length:Math.max(6,Math.ceil(Math.max(...shots.map(x=>x[3]))/15))},()=>[0,0])
  for(const s of shots)bins[Math.max(0,Math.ceil(s[3]/15)-1)][s[0]]++
  const max=Math.max(...bins.flat())
  for(const [j,[a,b]] of bins.entries()){
   const span=el('span',''),up=el('i',''),down=el('i','')
   up.style.height=36*a/max+'px';up.style.marginTop=36-36*a/max+'px';down.style.height=36*b/max+'px'
   span.append(el('em',a),up,el('em',(j+1)*15+'′'),down,el('em',b));flow.append(span)
  }
  const total=shots.filter(s=>!s[0]).length
  title.textContent='민트 → '+r.names[0]+' '+total+'개 · 주황 ← '+r.names[1]+' '+(shots.length-total)+'개'
  legend.textContent='15분 구간별 전체 슈팅 수 · 위 홈 / 아래 원정'
  panel.append(summary,title,tabs,pitch,info,pick,legend,flow,el('small','위치가 제공된 슈팅만 집계 · 자책골과 승부차기 제외'))
  let ready=false
  panel.ontoggle=()=>{if(panel.open&&!ready){ready=true;if(!tabs.querySelector('[aria-pressed=true]'))paint(0)}}
  box.append(panel)
 }
 window.ccVisual40=(r,box)=>{
  if(r.state==='pre')preview(r,box)
  else chart(r,box)
  if(r.state==='post'&&!document.querySelector('.hero33 .save40'))window.ccCard40?.(box,{title:r.names[0],other:r.names[1],big:r.score.join('  –  '),sub:r.league,day:r.t.slice(0,10),line:r.kr.map(p=>p[2]+' '+p[5]).join(' · ')||'경기 종료',kind:'경기 결과'})
 }
})()
