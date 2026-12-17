(()=>{
 const el=(tag,value,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=value;return n}
 function preview(r,box){
  if(!r.form?.some(Boolean)&&!r.h2h?.length&&!r.out?.length)return
  const p=el('section','','insight40 preview46')
  const header=el('div','','pvtitle46')
  header.append(el('strong','경기 프리뷰'),el('small',r.local?'최근 리그 기준':'경기 전 기록'))
  p.append(header)
  const streaks=[]
  for(const [i,name] of r.names.entries()){
   const seq=Array.from(r.form?.[i]||'').filter(x=>'WDL'.includes(x)).slice(-5)
   const row=el('div',name,'form40'),marks=el('span','')
   for(const v of seq){
    const mark=el('i',({W:'승',L:'패',D:'무'})[v]);mark.dataset.v=v;marks.append(mark)
   }
   if(!seq.length)marks.append(el('small','기록 대기'))
   const won=seq.filter(v=>v==='W').length,draw=seq.filter(v=>v==='D').length
   if(seq.length)marks.setAttribute('aria-label',won+'승 '+draw+'무 '+(seq.length-won-draw)+'패')
   row.append(marks);p.append(row)
   let length=0
   for(const v of seq.reverse()){if(v!==seq[0])break;length++}
   if(length>=2)streaks.push(name+' '+length+({W:'연승',D:'경기 연속 무승부',L:'연패'})[seq[0]])
  }
  if(r.form?.some(Boolean))p.append(el('small','최근 최대 5경기 · 오른쪽이 최신'))
  const games=(r.h2h||[]).slice(0,5)
  if(games.length){
   const wins=games.filter(([a,b])=>a>b).length,draws=games.filter(([a,b])=>a===b).length
   const row=el('div','','pvduel46')
   const bar=el('div','','pvbar46')
   for(const n of [wins,draws,games.length-wins-draws]){
    const seg=el('i','');seg.style.flexGrow=n;bar.append(seg)
   }
   row.append(el('b','최근 맞대결 '+games.length+'경기'),bar)
   const legends=el('div','','pvlegend46')
   legends.append(el('span',r.names[0]+' '+wins+'승'),el('span',draws+'무'),el('span',r.names[1]+' '+(games.length-wins-draws)+'승'))
   row.append(legends);p.append(row)
  }
  if(streaks.length)p.append(el('p',streaks.join(' · '),'pvnote46'))
  else if(games.length)p.append(el('p','직전 맞대결　'+r.names[0]+' '+games[0].join(' – ')+' '+r.names[1],'pvnote46'))
  if(r.out?.length){
   const a=el('button','부상·징계 정보 '+r.out.length+'명 보기 ↓','pvout46');a.type='button'
   a.onclick=()=>{
    const list=box.querySelector('[data-slot=out]')
    if(list){list.open=true;list.scrollIntoView({block:'start'});list.querySelector('summary')?.focus({preventScroll:true})}
   }
   p.append(a)
  }
  box.append(p)
 }
 window.ccPreview46=(names,d,host)=>{
  if(!host||document.getElementById('report38'))return
  const form=d.prior?.map(group=>group.slice(-5).map(([,,a,b])=>a>b?'W':a===b?'D':'L').join(''))
  const h2h=d.h?.slice().sort((a,b)=>b[0].localeCompare(a[0])).slice(0,5).map(([,isHome,a,b])=>isHome?[a,b]:[b,a])
  const shell=el('div','','local46')
  preview({names,form,h2h,local:true},shell)
  if(shell.childElementCount)host.before(shell)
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
    const label=min+(plus?'+'+plus:'')+'′ '+(r.kr.find(p=>p[1]===player?.[1])?.[2]||window.ccPlayerName?.(name)||name)+' · '+r.names[side]+(g?' 득점':' 슈팅')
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
 function individual(r,box){
  const rows=r.stats.filter(p=>p.length>=14&&p.slice(10).some(Number.isFinite))
  if(!rows.length)return
  const host=el('details','','insight40');host.dataset.slot='individual'
  const picker=el('select',''),view=el('div','','individual41')
  picker.setAttribute('aria-label','선수 세부 기록 선택')
  const identity=p=>p[1]==='0'||!p[1]?JSON.stringify([p[0],p[2]]):String(p[1])
  for(const p of rows){
   const name=r.kr.find(x=>x[1]===p[1])?.[2]||window.ccPlayerName?.(p[2])||p[2]
   picker.add(new Option(name+' · '+r.names[p[0]],identity(p)))
  }
  picker.value=identity(rows.find(p=>r.kr.some(k=>k[1]===p[1]))||rows[0])
  function draw(){
   const p=rows.find(p=>identity(p)===picker.value)
   if(!p)return
   const [side,id,name,rating,min,pct,shots,total,goals,ast,xg,inside,ok,tries]=p
   const metrics=el('div','','skills41')
   for(const [label,value] of [['패스 성공률',pct==null?'–':pct+'%'],['패스 성공 / 시도',ok!=null&&tries!=null?ok+' / '+tries:'–'],['기대득점 xG',xg==null?'–':xg.toFixed(2)],['터치',total??'–']]){
    const cell=el('div','')
    cell.append(el('small',label),el('strong',value))
    metrics.append(cell)
   }
   view.replaceChildren(metrics)
   if(Number.isFinite(total)&&Number.isFinite(inside)&&inside>=0&&total>=inside){
    const map=el('div','','zones41')
    const rest=el('span','그 외 구역'),area=el('span','상대 박스')
    rest.append(el('b',(total-inside)+'회'));area.append(el('b',inside+'회'))
    map.append(rest,area)
    view.append(map,el('small','공격 방향 →  ·  상대 페널티박스 안과 나머지 구역의 터치 수'))
   }else view.append(el('small','터치 구역 자료 미제공'))
   const attempts=(r.shots||[]).filter(s=>s[0]===side&&s[4]===name)
   if(attempts.length)view.append(el('p','슈팅 시각  '+attempts.map(s=>s[3]+(s[6]?'+'+s[6]:'')+'′'+(s[5]?' 득점':'')).join('  ·  ')))
  }
  picker.onchange=draw
  host.append(el('summary','선수별 터치 구역 · 패스 · xG'),picker,view)
  draw();box.append(host)
 }
 window.ccVisual40=(r,box)=>{
  if(r.state==='pre')preview(r,box)
  else {chart(r,box);individual(r,box)}
  if(r.state==='post'&&!document.querySelector('.hero33 .save40'))window.ccCard40?.(box,{title:r.names[0],other:r.names[1],big:r.score.join('  –  '),sub:r.league,day:r.t.slice(0,10),line:r.kr.map(p=>p[2]+' '+p[5]).join(' · ')||'경기 종료',kind:'경기 결과'})
 }
})()
