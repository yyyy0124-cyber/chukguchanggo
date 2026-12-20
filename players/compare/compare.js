(() => {
'use strict'
function comparisonTools(){
 const h=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const path=p=>p.international?'/players/atlas/#'+p.id:'/players/'+(p.extra?'atlas/':'')+p.id+'/'
 const valid=n=>Number.isInteger(n)&&n>=0
 const slug=id=>typeof id==='string'&&/^[a-z-]+$/.test(id)
 function roster(players){
   if(!Array.isArray(players)||players.length<2||new Set(players.map(p=>p.id)).size!==players.length||
     !players.every(p=>slug(p.id)&&p.name&&p.club&&p.season&&[p.starts,p.subs,p.goals,p.assists].every(valid)))throw Error('roster')
   return players
 }
 const href=(a,b)=>'/players/compare/?left='+a.id+'&right='+b.id
 function pair(ps,query){
   const get=id=>ps.find(p=>p.id===id)
   const left=get(query.get('left'))||get('son-heung-min')||ps[0]
   let right=get(query.get('right'))
   if(!right||left===right)right=[get('lee-kang-in'),get('son-heung-min'),...ps].find(p=>p&&p!==left)
   return [left,right]
 }
 function form(p){
   const games=p.form?.games
   if(!Array.isArray(games)||!games.length||games.length>5||!games.every((g,i)=>g&&/^\d{4}-\d{2}-\d{2}$/.test(g.date)&&g.opponent&&(!i||games[i-1].date>g.date)))return null
   const last=p.latest
   if(last&&(games[0].date!==last.date||games[0].opponent!==last.opponent||games[0].score!==last.score))return null
   const played=g=>['선발','교체','출전'].includes(g.status)
   const apps=games.filter(played)
   const sum=k=>apps.every(g=>valid(g[k]))?apps.reduce((s,g)=>s+g[k],0):null
   const ratings=apps.filter(g=>Number.isFinite(g.rating)&&g.rating>0&&g.rating<=10)
   const avg=ratings.length?Math.round(ratings.reduce((s,g)=>s+Math.round(g.rating*10),0)*10/ratings.length)/100:null
   return {games,played,rated:g=>ratings.includes(g),n:ratings.length,avg,apps:apps.length,minutes:sum('minutes'),goals:sum('goals'),assists:sum('assists')}
 }
 function season(p){
   const apps=p.extra?p.apps:p.starts+p.subs,points=valid(p.goals)&&valid(p.assists)?p.goals+p.assists:null,minutes=valid(p.minutes)?p.minutes:null
   return {apps,starts:p.starts,subs:p.subs,minutes,goals:p.goals,assists:p.assists,points,
    perGame:apps&&points!=null?Math.round(points*100/apps)/100:null,per90:minutes&&points!=null?Math.round(points*9000/minutes)/100:null}
 }
 function atlas(p){
   const [apps,goals,assists,minutes]=p.stats,starts=p.profile?.starts
   const registered=Array.isArray(p.form?.games)&&p.form.games.length>0
   const games=registered?p.form.games:p.recent.slice(0,5).map(([date,opponent,score,minutes,goals,assists,key])=>({
    date,opponent,score:score.join('–'),minutes,goals,assists,rating:Number(p.profile?.ratings?.[key])||null,competition:'공식전',status:'출전'
   }))
   return {id:p.id,extra:true,international:!p.kr,registered,name:p.name,club:p.clubKo||globalThis.ccKo44?.(p.club)||p.club,league:p.league||'',season:p.season||'시즌 미확인',checked:p.checked,pos:p.profile?.pos||'–',apps,starts:valid(starts)?starts:null,subs:valid(starts)&&valid(apps)&&apps>=starts?apps-starts:null,minutes,goals,assists,form:{games}}
 }
 function radar(a,b,players){
   const data=players.map(season),pair=[season(a),season(b)]
   const axes=[['apps','출전'],['starts','선발'],['minutes','출전 시간'],['goals','골'],['assists','도움'],['points','공격P']]
   const scale=axes.map(([key])=>Math.max(1,...data.map(row=>row[key]).filter(Number.isFinite)))
   const point=(i,r)=>[168+Math.sin(i*Math.PI/3)*r,145-Math.cos(i*Math.PI/3)*r]
   const pos=(i,r)=>point(i,r).map(v=>v.toFixed(1)).join(',')
   const ring=r=>axes.map((_,i)=>pos(i,r)).join(' ')
   const lines=[24,48,72,96].map(r=>'<polygon points="'+ring(r)+'"/>').join('')
   const labels=axes.map(([key,label],i)=>{
    const [x,y]=point(i,130)
    return '<text x="'+x+'" y="'+y+'">'+label+'</text><text class="max39" x="'+x+'" y="'+(y+14)+'">'+scale[i].toLocaleString('ko-KR')+'</text>'
   }).join('')
   const polys=pair.map((row,j)=>{
    const values=axes.map(([key],i)=>Number.isFinite(row[key])?pos(i,96*row[key]/scale[i]):null)
    const points=values.map((v,i)=>v?'<circle cx="'+v.split(',')[0]+'" cy="'+v.split(',')[1]+'" r="3.2"/>':'').join('')
    const edges=values.every(Boolean)?'<polygon points="'+values.join(' ')+'"/>':values.map((v,i)=>v&&values[(i+1)%6]?'<path d="M'+v+' L'+values[(i+1)%6]+'"/>':'').join('')
    return '<g class="side'+j+'">'+edges+points+'</g>'
   }).join('')
   const missing=pair.some(row=>axes.some(([key])=>!Number.isFinite(row[key])))
   if(pair.every(row=>!axes.some(([k])=>Number.isFinite(row[k]))))return ''
   return '<section class="radar39"><div class="rhead39"><h2>시즌 기록 비교</h2><button type="button" aria-expanded="true" aria-controls="chart39">접기</button></div><div id="chart39"><div class="key39"><b>'+h(a.name)+'</b><b>'+h(b.name)+'</b></div>'+
    '<svg viewBox="0 0 336 300" role="img" aria-label="시즌 정규리그 6개 항목 비교. 실제 수치는 아래 표에서 확인할 수 있습니다."><g class="wire39">'+lines+axes.map((_,i)=>'<path d="M168,145 L'+pos(i,96)+'"/>').join('')+'</g>'+polys+labels+'</svg>'+
    '<p>바깥 숫자는 비교 가능한 '+players.length+'명 중 항목별 최댓값입니다. 각 선수의 시즌 누적 기록을 이 값에 맞춰 표시합니다.'+(missing?' 자료가 없는 항목은 점과 연결선을 생략합니다.':'')+'</p></div></section>'
 }
 function render(a,b,players=[a,b]){
   const side=[a,b],forms=side.map(form),stats=side.map(season)
   const date=d=>h(d).replace(/-/g,'.')
   const profile=(p,idx)=>`<div class="bio"><span>${h(p.club)} · ${{FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}[p.pos]||h(p.pos)}</span><small>${h(p.season)} ${h(p.league)}</small><a href="${path(p)}">${h(p.name)} 상세 →</a></div>`
   const legend=()=>`<div class="legend"><b>${h(a.name)}</b><b>${h(b.name)}</b></div>`
   function row(arr,key,name,unit='',decimal=false){
     const values=arr.map(s=>s?.[key]??null),available=values.every(Number.isFinite),max=Math.max(...values)
     const cell=i=>{
       const v=values[i],width=available&&max>0?Math.round(v/max*1000)/10:0
       const value=v==null?'—':(decimal?v.toFixed(2):v.toLocaleString('ko-KR'))+unit
       return `<td><strong>${value}</strong>${key==='avg'?`<small>${arr[i]?.n??0}경기 반영</small>`:''}${available?`<div class="rail" aria-hidden="true"><i style="width:${width}%"></i></div>`:''}</td>`
     }
     return `<tr${key==='points'||key==='avg'?' class="emphasis"':''}>${cell(0)}<th scope="row">${name}</th>${cell(1)}</tr>`
   }
   function table(title,body){
     return `<table aria-label="${title}"><thead><tr><th scope="col">${h(a.name)}</th><th scope="col">항목</th><th scope="col">${h(b.name)}</th></tr></thead><tbody>${body}</tbody></table>`
   }
   const league=table('시즌 정규리그 기록',[
    ['apps','출전','경기'],['starts','선발','경기'],['subs','교체 출전','경기'],['minutes','출전 시간','분'],['goals','골'],['assists','도움'],['points','공격포인트'],['perGame','경기당 공격P','',true],['per90','90분당 공격P','',true]
   ].map(args=>row(stats,...args)).join(''))
   const recent=table('최근 공식전 기록',[['apps','출전','경기'],['minutes','출전 시간','분'],['goals','골'],['assists','도움'],['avg','풋몹 평점','',true]].map(args=>row(forms,...args)).join(''))
   const game=(f,g)=>{
     if(!g)return '<div class="result">—</div>'
     const status=h(g.status)+(f.played(g)&&valid(g.minutes)?' '+g.minutes+'분':'')
     const contributions=f.played(g)?[valid(g.goals)&&g.goals?g.goals+'골':'',valid(g.assists)&&g.assists?g.assists+'도움':''].filter(Boolean).join(' '):''
     const score=f.rated(g)?`<b>${g.rating.toFixed(1)}</b>`:`<small>${f.played(g)?'평점 없음':'미출전'}</small>`
     return `<div class="result"><small>${date(g.date.slice(5))} · ${h(g.competition)}</small><strong>${h(g.opponent)} <span>${h(g.score)}</span></strong><div>${status}${contributions?' · '+contributions:''} ${score}</div></div>`
   }
   const history=Array.from({length:Math.max(...forms.map(f=>f?.games.length||0))},(_,i)=>`<div class="match">${forms.map(f=>game(f,f?.games[i])).join('')}</div>`).join('')
   const links=side.map(p=>`<a href="${path(p)}${p.extra?'':'#form'}">${h(p.name)} 선수 기록 →</a>`).join('')
   const seasonNote=a.season!==b.season?'두 선수의 시즌 기간이 달라요. 경기당 수치도 함께 확인하세요.':'리그와 팀에 따라 치른 경기 수가 달라요.'
   return {bio:side.map(profile).join(''),content:`<section class="quick48"><div><button type="button">이번 시즌</button><button type="button">최근 5경기</button><button type="button">90분당</button></div><div class="totals48"></div><small></small></section>${radar(a,b,players)}<section id="season"><h2>시즌 정규리그</h2>
   <p class="hint">${seasonNote}</p><div class="panel">${league}</div>
   <p class="hint">공격P는 골과 도움의 합이에요. 90분당 수치는 공격포인트를 출전 시간으로 나눈 뒤 90을 곱해 계산해요. 막대 길이는 각 항목의 큰 값에 맞췄어요. 미확인 값은 —로 표시해요.</p>
   <p class="stamp">${side.map(p=>h(p.name)+' '+date(p.checked)).join('　·　')} 기준</p></section>
   <section id="recent"><h2>최근 5경기</h2><p class="hint">${side.some(p=>p.extra)?side.map(p=>h(p.name)+(p.extra&&!p.registered?' · 최근 출전 경기':' · 소속팀 최근 경기')).join(' · ')+' 기준입니다.':'소속팀의 최근 공식전 기준으로 컵대회도 포함해요.'} 평점은 풋몹이 점수를 제공한 경기만 평균을 냈어요.</p>
   ${forms.some(f=>!f||f.games.length<5)?'<p class="hint">일부 경기 기록을 확인하고 있어요.</p>':''}
   <div class="panel">${recent}</div>
   <h3>경기별 출전과 평점</h3><p class="hint">최근 경기부터 소속팀 점수를 먼저 표시해요.</p>
   <div class="panel">${legend()}${history}<nav class="links" aria-label="선수별 상세 기록">${links}</nav></div></section>`}
 }
 return {roster,pair,href,render,season,form,h,atlas}
}
function trends(host,tools,players){
 const forms=players.map(tools.form)
 if(!forms.some(f=>f?.games.length))return
 const create=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n}
 const chart=create('div',null,'trend46'),head=create('div',null,'trendKeys46')
 const tabs=create('div',null,'trendTabs46'),bars=create('div',null,'trendBars46'),info=create('div',null,'trendInfo46')
 const keys=['평점','출전 시간','공격포인트']
 let metric=0,slot=4
 info.setAttribute('role','status')
 players.forEach(p=>head.append(create('b',p.name)))
 const gamesAt=i=>forms.map(f=>f?.games[4-i])
 const value=(g,f)=>!g||!f?.played(g)?null:metric===0?(f.rated(g)?Number(g.rating.toFixed(1)):null):metric===1?g.minutes:Number.isInteger(g.goals)&&Number.isInteger(g.assists)?g.goals+g.assists:null
 const unit=()=>['점','분','개'][metric]
 function label(g,i){
  const n=value(g,forms[i])
  return !g?'기록 없음':!forms[i]?.played(g)?g.status:n==null?'기록 없음':n+unit()
 }
 function select(j){
  slot=j
  Array.from(bars.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===j)))
  info.replaceChildren()
  gamesAt(j).forEach((g,i)=>{
   const line=create('div')
   line.append(create('b',players[i].name),create('span',g?g.date.slice(5).replace('-','.')+' '+(window.ccKo44?.(g.opponent)||g.opponent)+'전':'–'),create('strong',label(g,i)))
   info.append(line)
  })
 }
 function draw(m){
  metric=m
  Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)))
  const max=Math.max([10,90,1][m],...forms.flatMap(f=>f?.games.map(g=>value(g,f)??0)||[]))
  bars.replaceChildren()
  for(let i=0;i<5;i++){
   const b=create('button'),duo=create('span'),games=gamesAt(i)
   b.type='button';b.onclick=()=>select(i)
   const when=i===4?'최신':(4-i)+'경기 전'
   b.setAttribute('aria-label',when+' · '+games.map((g,j)=>players[j].name+' '+label(g,j)).join(', '))
   games.forEach((g,j)=>{
    const n=value(g,forms[j]),bar=create('i')
    if(Number.isFinite(n)){bar.style.height=(n*100/max)+'%';if(n===0)bar.className='zero46'}
    else bar.className='missing46'
    duo.append(bar)
   })
   b.append(duo,create('small',when))
   bars.append(b)
  }
  select(slot)
 }
 keys.forEach((k,i)=>{const b=create('button',k);b.type='button';b.onclick=()=>draw(i);tabs.append(b)})
 chart.append(head,tabs,bars,info,create('small','각 선수의 경기 순서대로 비교해요. 점선은 미출전 또는 기록 없음, 짧은 실선은 0입니다.'))
 host.querySelector('.panel').before(chart);draw(metric)
}
function startComparison(){
 const tools=comparisonTools(),el=id=>document.getElementById(id)
 const left=el('left'),right=el('right'),copy=el('copy'),swap=el('swap'),message=el('message'),manual=el('manual'),problem=el('error')
 let players=[],pair=[],last='',pending=false,checked=0
 const position=el('position99')
 const positions={FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}
 function positionView(){
   const pos=pair[0].pos===pair[1].pos?pair[0].pos:''
   if(position.value!==pos)position.value=''
   const out=el('peer99')
   out.replaceChildren()
   if(!positions[pos]){out.hidden=true;return}
   out.hidden=false
   const pool=players.filter(p=>p.pos===pos)
   const note=document.createElement('p')
   note.textContent=positions[pos]+' '+pool.length+'명 중 시즌 기록 순위 · 같은 값은 공동 순위'
   out.append(note)
   const values=pool.map(p=>tools.season(p))
   for(const [key,label] of [['minutes','출전 시간'],['starts','선발'],['goals','득점'],['assists','도움']]){
     const row=document.createElement('div')
     const scores=values.map(v=>v[key]).filter(Number.isFinite)
     for(const p of pair){
       const n=tools.season(p)[key]
       const cell=document.createElement('b')
       cell.textContent=Number.isFinite(n)?n+(key==='minutes'?'분':'')+' · '+(1+scores.filter(s=>s>n).length)+'위':'–'
       row.append(cell)
     }
     const title=document.createElement('span')
     title.textContent=label
     row.firstChild.after(title);out.append(row)
   }
   const info=document.createElement('small')
   info.textContent='정규리그 기준입니다. 미제공 항목은 순위에서 빼고, 리그별 경기 수 차이는 보정하지 않습니다.'
   out.append(info)
 }
 position.onchange=()=>{
   if(!position.value){choices();return}
   const pool=players.filter(p=>p.pos===position.value)
   const preferred=[...new Set([...pair.filter(p=>pool.includes(p)),...pool])]
   if(preferred.length>=2)change(preferred[0],preferred[1],'position')
 }
 const track=action=>{if(typeof window.gtag==='function')window.gtag('event','player_compare_'+action,{player_left:pair[0].id,player_right:pair[1].id})}
 function choices(){
   if(!players.length)return
   const saved=window.ccFavorites?.chosen(players)||[]
   const all=players.filter(p=>!position.value||p.pos===position.value).sort((a,b)=>Number(saved.includes(b))-Number(saved.includes(a))||a.name.localeCompare(b.name,'ko'))
   const chips=el('presets48')
   chips.replaceChildren()
   const sets=[['손흥민 · 이강인','son-heung-min','lee-kang-in'],['홀란 · 음바페','737066','701154'],['메시 · 호날두','30981','30893']]
   if(saved.length>=2)sets.unshift(['★ 관심 선수',saved[0].id,saved[1].id])
   for(const [label,first,second] of sets){
    const a=players.find(p=>p.id===first),b=players.find(p=>p.id===second)
    if(!a||!b)continue
    const btn=document.createElement('button');btn.type='button';btn.textContent=label
    btn.setAttribute('aria-pressed',String(pair[0]===a&&pair[1]===b))
    btn.onclick=()=>change(a,b,'preset');chips.append(btn)
   }
   ;[left,right].forEach((select,i)=>{
     select.replaceChildren()
     for(const [title,items] of [['한국 해외파',all.filter(p=>!p.international)],['해외 선수',all.filter(p=>p.international)]]){
      if(!items.length)continue
      const group=document.createElement('optgroup');group.label=title+' '+items.length+'명'
      for(const p of items){
       const option=new Option((saved.includes(p)?'★ ':'')+p.name,p.id)
       option.disabled=p===pair[1-i];group.append(option)
      }
      select.append(group)
     }
     select.value=pair[i].id
   })
 }
 function paint(action){
   if(!players.length)return
   const q=new URLSearchParams(location.search)
   pair=tools.pair(players,q)
   const [a,b]=pair
   if((q.has('left')&&q.get('left')!==a.id)||(q.has('right')&&q.get('right')!==b.id)){
     history.replaceState(null,'',tools.href(a,b)+location.hash)
   }
   const html=tools.render(a,b,players)
   for(const option of position.options)if(option.value)option.disabled=players.filter(p=>p.pos===option.value).length<2
   position.disabled=false
   positionView()
   choices()
   el('bios').innerHTML=html.bio
   el('stats').innerHTML=html.content
   const quick=el('stats').querySelector('.quick48')
   const show=i=>{
    const list=i===1?pair.map(tools.form):pair.map(tools.season)
    if(i===2)for(const row of list)for(const k of ['goals','assists','points'])
     row[k]=row.minutes>0&&Number.isFinite(row[k])?Math.round(row[k]*9000/row.minutes)/100:null
    const box=quick.querySelector('.totals48');box.replaceChildren()
    const items=i===2?[['goals','골',''],['assists','도움',''],['points','공격P',''],['minutes','표본','분']]:i?[['minutes','출전 시간','분'],['goals','골',''],['assists','도움',''],['avg','평균 평점','']]:[['minutes','출전 시간','분'],['goals','골',''],['assists','도움',''],['per90','90분당 공격P','']]
    for(const [key,name,unit] of items){
     const row=document.createElement('div')
     const values=list.map(p=>p?.[key])
     for(const [j,value] of [values[0],name,values[1]].entries()){
      const cell=document.createElement(j===1?'span':'b')
      cell.textContent=j===1?name:Number.isFinite(value)?value.toLocaleString('ko-KR',{maximumFractionDigits:2})+unit:'–'
      row.append(cell)
     }
     if(i===2&&key!=='minutes'&&values.every(Number.isFinite)){
       const sum=values[0]+values[1]
       if(sum){
        row.classList.add('ratio51')
        row.style.setProperty('--cut',100*values[0]/sum+'%')
       }
     }
     box.append(row)
    }
    Array.from(quick.querySelectorAll('button')).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
    quick.querySelector('small').textContent=i===2?'정규리그 기록 ÷ 출전 시간 × 90 · 막대는 두 수치의 비율입니다. 출전 시간이 짧으면 변동 폭이 커요.':i?'소속팀 최근 경기 기준 · 평점이 있는 경기만 평균에 반영':'각 선수의 정규리그 기록 · 대회와 시즌이 다를 수 있어요.'
   }
   quick.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{show(i);const url=new URL(location.href);url.searchParams.set('mode',['season','recent','90'][i]);history.replaceState(null,'',url)});show(q.get('mode')==='90'?2:q.get('mode')==='recent'?1:0)
   trends(el('recent'),tools,pair)
   const btn=document.querySelector('.radar39 button')
   if(btn)btn.onclick=()=>{
     const chart=el('chart39')
     chart.hidden=!chart.hidden;btn.setAttribute('aria-expanded',String(!chart.hidden));btn.textContent=chart.hidden?'펼치기':'접기'
   }
   document.title=a.name+' vs '+b.name+' 기록 비교 | 축구창고'
   message.textContent=action?a.name+' · '+b.name+' 비교 중':''
   manual.hidden=true
   if(action)track(action)
 }
 function compared(a,b){
   const mode=new URLSearchParams(location.search).get('mode')
   return tools.href(a,b)+(['90','recent'].includes(mode)?'&mode='+mode:'')
 }
 function change(a,b,action){
   if(!a||!b||a===b)return
   history.pushState(null,'',compared(a,b))
   paint(action)
 }
 left.onchange=()=>change(players.find(p=>p.id===left.value),pair[1],'select')
 right.onchange=()=>change(pair[0],players.find(p=>p.id===right.value),'select')
 swap.onclick=()=>change(pair[1],pair[0],'swap')
 copy.onclick=async()=>{
   const url=new URL(compared(...pair),location.origin).href
   try{
     await navigator.clipboard.writeText(url)
     if(!url.endsWith(compared(...pair)))return
     message.textContent='비교 링크를 복사했어요.'
     manual.hidden=true
     track('copy')
   }catch{
     if(!url.endsWith(compared(...pair)))return
     manual.value=url
     manual.hidden=false
     manual.focus()
     manual.select()
     message.textContent='아래 주소를 길게 눌러 복사하세요.'
   }
 }
 window.addEventListener('popstate',()=>paint())
 document.addEventListener('cc-favorites',choices)
 async function load(force=false){
   if(pending||(!force&&Date.now()-checked<900000))return
   pending=true
   try{
     const poolRequest=fetch('/players/atlas/pool.json',{cache:'no-cache',signal:AbortSignal.timeout(5500)}).then(r=>r.ok?r.json():null).catch(()=>null)
     const response=await fetch('/players/overseas.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)})
     if(!response.ok)throw Error()
     const raw=await response.text()
     let more=[]
     try{
       const pool=await poolRequest
       more=pool.players.filter(p=>/^\d+$/.test(p.id)&&Array.isArray(p.stats)&&Array.isArray(p.recent)).map(tools.atlas)
     }catch{
       more=players.filter(p=>p.extra)
       if(['left','right'].some(k=>/^\d+$/.test(new URLSearchParams(location.search).get(k)))&&!more.length)throw Error()
     }
     const token=raw+JSON.stringify(more)
     if(token!==last){
       players=[...tools.roster(JSON.parse(raw).players),...more]
       paint()
       last=token
     }
     for(const node of [left,right,swap,copy])node.disabled=false
     problem.hidden=true
     el('comparison').hidden=false
     if(!checked&&['#recent','#season'].includes(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView()
     checked=Date.now()
   }catch{
     problem.hidden=false
     if(!last&&location.search)el('comparison').hidden=true
   }finally{pending=false}
 }
 if(location.search)el('comparison').hidden=true
 el('retry').onclick=()=>load(true)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})
 window.addEventListener('pageshow',e=>{if(e.persisted){paint();load()}})
 setInterval(()=>{if(!document.hidden)load()},900000)
 load()
}
startComparison()
})()
