(()=>{
 'use strict'
 const api=window.ccAtlas75,root=document.getElementById('atlas34')
 const $=id=>document.getElementById(id)
 const list=$('list34'),input=root.querySelector('input'),status=root.querySelector('[role=status]')
 const role=$('role75'),league=$('league75'),sort=$('sort75'),more=$('more75'),pair=$('pair75'),detail=$('profile75')
 const tabs=[...root.querySelectorAll('.filters34 button')]
 const labels={GK:'골키퍼',DF:'수비수',MF:'미드필더',FW:'공격수'}
 const esc=x=>String(x??'–').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const join=parts=>parts.filter(x=>x!=null&&x!=='').map(esc).join(' · ')
 const query=new URLSearchParams(location.search)
 const resume=window.ccReturn66?.list
 const initial=[...list.querySelectorAll('a')].map(a=>({name:a.textContent.trim(),url:a.getAttribute('href'),own:!a.pathname.startsWith('/players/atlas/')}))
 const retry=document.createElement('button')
 retry.type='button';retry.className='retry68';retry.hidden=true;retry.textContent='다시 시도'
 status.after(retry)
 let tab=tabs[resume?.tab]?resume.tab:0,limit=resume?.limit||24
 let rows=[],byId=new Map(),k,pool,busy=false,missing=[],first=true,partial=true
 let chosen=(resume?.chosen||query.get('pick')?.split(',')||[]).filter(s=>/^\d+$/.test(s)&&s!=='1').slice(0,2)
 const code=p=>p.key||p.id
 const url=p=>'/players/atlas/?player='+encodeURIComponent(p.id)
 const item=id=>byId.get(id)
 input.value=resume?.term||query.get('q')||''
 role.value=resume?.role||''
 sort.value=resume?.sort||''
 window.ccReturn66?.bind(()=>({tab,term:input.value,limit,role:role.value,league:league.value,sort:sort.value,chosen}))
 const form=(s,classes='')=>'<span class="'+classes+'">'+s+'</span>'
 const paused=p=>['out_of_contract','pending'].includes(p.registration?.status)
 const affiliation=p=>paused(p)?p.registration.label||'소속팀 확인 중':p.club
 const club=p=>join([affiliation(p),labels[p.pos],!paused(p)&&p.no!=null?p.no+'번':''])
 function badge(p){
  const mark=!paused(p)&&p.club&&window.ccMark?.match(p.club)
  return '<span class="badge75" aria-hidden="true">'+(mark||esc(p.pos||'⚽'))+'</span>'
 }
 function stats(p){
  const which=sort.value
  if(which==='rating')return '평점 '+esc(p.rating?.toFixed(2))
  if(which==='goals'||which==='assists')return esc(p[which])+(which==='goals'?'골':'도움')
  if(p.pos==='GK'&&p.rating!=null)return '평점 '+esc(p.rating.toFixed(2))
  return join([p.goals!=null?p.goals+'골':'',p.assists!=null?p.assists+'도움':''])||'기록 보기'
 }
 function row(p){
  const selected=chosen.includes(p.id)
  const link=esc(p.detail||url(p))
  return '<div class="row75" data-player-id="'+esc(p.id)+'"><a href="'+link+'">'+badge(p)+
    '<span class="identity75"><b>'+esc(p.name)+'</b><small>'+club(p)+'</small></span>'+
    form(stats(p),'stat75')+'</a><div class="actions75">'+
    (p.detail?'<a href="'+url(p)+'" aria-label="'+esc(p.name)+' 상세 기록">기록</a>':'')+
    '<button data-pick="'+esc(p.id)+'" aria-label="'+esc(p.name)+' 비교" aria-pressed="'+selected+'">'+(selected?'선택됨':'비교')+'</button></div></div>'
 }
 function tray(){
  const picked=chosen.map(item).filter(Boolean)
  pair.hidden=!picked.length&&!query.has('pick')
  pair.innerHTML=picked.map(p=>'<button data-pick="'+esc(p.id)+'" aria-label="'+esc(p.name)+' 비교 해제">'+esc(p.name)+' ×</button>').join('')+
   (picked.length===2?'<a href="/players/atlas/?compare='+picked.map(p=>p.id).join(',')+'">두 선수 비교 →</a>':
    '<span>'+(picked.length?'비교할 선수를 한 명 더 골라 주세요.':'선수 옆의 비교 버튼을 눌러 두 명을 골라 주세요.')+'</span>')
 }
 function draw(){
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
  const q=api.norm(input.value),tokens=input.value.split(/\s+/).map(api.norm).filter(Boolean)
  const fallback=(tab===0||tab===1)&&!role.value&&!league.value?initial.filter(a=>(a.own?!k:!pool)&&api.norm(a.name).includes(q)):[]
  const matches=[]
  for(const p of rows){
   const local=p.code?.startsWith('kor.')
   if(tab===1&&!p.kr||tab===2&&!local||tab===3&&local)continue
   if(league.value&&p.league!==league.value||role.value&&p.pos!==role.value)continue
   const rank=api.rank(p,q,tokens)
   if(rank)matches.push({p,rank})
  }
  const key=sort.value
  matches.sort((a,b)=>key==='name'?a.p.name.localeCompare(b.p.name,'ko'):key?((b.p[key]??-1)-(a.p[key]??-1))||b.rank-a.rank:b.rank-a.rank)
  const total=matches.length+fallback.length
  status.textContent=total.toLocaleString('ko-KR')+'명'+(busy?' · 선수단 불러오는 중…':partial?' · 일부 자료를 불러오지 못했어요.':'')
  list.setAttribute('aria-busy',busy)
  list.innerHTML=matches.slice(0,limit).map(x=>row(x.p)).join('')+fallback.map(x=>'<a href="'+esc(x.url)+'">'+esc(x.name)+'</a>').join('')
  if(!total&&!busy)list.innerHTML='<p class="empty75">조건에 맞는 선수가 없어요. 구단명이나 검색 조건을 바꿔 보세요.</p>'
  more.hidden=matches.length<=limit
  more.textContent='선수 더 보기 · '+Math.min(matches.length,limit)+' / '+matches.length.toLocaleString('ko-KR')
  tray()
 }
 function rebuild(){
  rows=api.build(k,pool,initial)
  byId=new Map()
  for(const p of rows){byId.set(p.id,p);byId.set(code(p),p)}
  const current=league.value||(first?resume?.league:'')
  const opts=[...new Set(rows.map(p=>p.league).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'))
  league.replaceChildren(new Option('전체 리그',''),...opts.map(k=>new Option(k,k)))
  if(opts.includes(current))league.value=current
  draw()
 }
 function choose(id){
  const active=document.activeElement
  if(chosen.includes(id))chosen=chosen.filter(v=>v!==id)
  else if(chosen.length<2)chosen.push(id)
  else{pair.querySelector('a')?.focus();status.textContent='비교할 선수를 바꾸려면 선택한 이름을 눌러 해제해 주세요.';return}
  tray()
  const button=list.querySelector('button[data-pick="'+id+'"]')
  if(button){
   button.textContent=chosen.includes(id)?'선택됨':'비교'
   button.setAttribute('aria-pressed',chosen.includes(id))
  }
  if(chosen.length===2)pair.querySelector('a')?.focus()
  else if(!active?.isConnected)(button||input).focus()
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-pick]')
  if(b)choose(b.dataset.pick)
 })
 function reset(){limit=24;draw()}
 tabs.forEach((b,i)=>b.onclick=()=>{tab=i;league.value='';reset()})
 input.oninput=reset
 role.onchange=league.onchange=sort.onchange=reset
 $('reset75').onclick=()=>{input.value=league.value=role.value=sort.value='';tab=0;reset();input.focus()}
 more.onclick=()=>{const n=limit;limit+=24;draw();list.children[n]?.querySelector('a')?.focus({preventScroll:true})}

 const statFields=[['출전','apps'],['선발','starts'],['출전 시간','minutes'],['골','goals'],['도움','assists'],['평점','rating'],['경고','yellow'],['퇴장','red']]
 const value=(p,key)=>p[key]==null?'–':key==='rating'?p[key].toFixed(2):p[key]+(key==='minutes'?'분':'')
 const fact=p=>join([p.season,p.league])||'구단 선수단 기준'
 const source=p=>/^\d+$/.test(p.id)?'<a target="_blank" rel="noopener noreferrer" href="https://www.fotmob.com/players/'+p.id+'">FotMob 선수 기록 ↗</a>':''
 const back='<a class="back75" href="/players/atlas/">← 선수 목록</a>'
 function nameplate(p){
  return '<div class="name75">'+badge(p)+'<div><h2>'+esc(p.name)+'</h2>'+
    (p.raw&&p.raw!==p.name?'<small>'+esc(p.raw)+'</small>':'')+
    '<p>'+club(p)+'</p></div></div>'
 }
 async function compare(a,b){
  const group=(label,x,y)=>'<tr><td>'+esc(x)+'</td><th scope="row">'+esc(label)+'</th><td>'+esc(y)+'</td></tr>'
  let table=group('소속',affiliation(a),affiliation(b))+group('리그',a.league,b.league)+group('시즌',a.season,b.season)+group('포지션',labels[a.pos],labels[b.pos])
  for(const [label,key] of statFields)if(a[key]!=null||b[key]!=null)table+=group(label,value(a,key),value(b,key))
  const title=p=>'<th scope="col"><a href="'+esc(!p.kr&&p.detail||url(p))+'">'+badge(p)+esc(p.name)+'</a></th>'
  const detailed=a.key&&b.key?'<a href="/players/compare/?left='+a.key+'&amp;right='+b.key+'">최근 경기와 90분당 기록 비교 →</a>':''
  detail.innerHTML=back+'<h2>선수 비교</h2><table class="compare75" aria-label="선수별 시즌 기록"><thead><tr>'+title(a)+'<th>항목</th>'+title(b)+'</tr></thead><tbody>'+table+
    '</tbody></table><p class="hint75">시즌과 대회가 다를 수 있어요. 평점과 카드는 구단 선수단 기준이며, –는 제공되지 않은 기록이에요.</p>'+
    '<div class="links75"><a href="?pick='+a.id+'">두 번째 선수 바꾸기</a><a href="?pick='+b.id+'">첫 번째 선수 바꾸기</a>'+detailed+'</div>'
  document.title=a.name+' vs '+b.name+' · 선수 비교 | 축구창고'
  const box=document.createElement('section')
  detail.append(box)
  const [left,right]=await Promise.all([a,b].map(p=>api.history(p).catch(()=>null)))
  if(!left?.rows?.length||!right?.rows?.length)return
  const seasons=[...new Set(left.rows.map(r=>r[0]).filter(s=>right.rows.some(r=>r[0]===s)))]
  if(!seasons.length)return
  box.innerHTML='<h3>같은 시즌 비교</h3><select aria-label="비교 시즌">'+seasons.map(s=>'<option>'+esc(s)+'</option>').join('')+
   '</select><p class="hint75">해당 시즌에 기록된 성인팀 경기를 구단과 대회별로 합산했어요.</p><table class="compare75" aria-label="시즌 합산 비교"><thead><tr><th>'+esc(a.name)+'</th><th>기록</th><th>'+esc(b.name)+'</th></tr></thead><tbody></tbody></table>'
  const select=box.querySelector('select')
  select.onchange=()=>{
   const totals=h=>{
    const rows=h.rows.filter(r=>r[0]===select.value)
    return [[...new Set(rows.map(r=>api.ko(r[1])))].join(' · '),...[2,3,4].map(i=>rows.every(r=>Number.isFinite(r[i]))?rows.reduce((s,r)=>s+r[i],0):null)]
   }
   const x=totals(left),y=totals(right)
   box.querySelector('tbody').innerHTML=['소속','출전','골','도움'].map((label,i)=>group(label,x[i],y[i])).join('')
  }
  select.onchange()
 }
 function recordTable(history){
  const rows=history.rows.map(([s,c,n,g,a])=>'<tr><th scope="row">'+esc(s)+'<small>'+esc(api.ko(c))+'</small></th><td>'+esc(n)+'</td><td>'+esc(g)+'</td><td>'+esc(a)+'</td></tr>')
  return '<h3>시즌별 기록</h3><p class="hint75">성인팀 소속으로 치른 각 시즌의 대회 합산 기록이에요.</p><table aria-label="시즌별 기록"><thead><tr><th>시즌 · 소속팀</th><th>출전</th><th>골</th><th>도움</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'
 }
 async function profile(p){
  document.title=p.name+' · 선수 기록 | 축구창고'
  const links=[p.detail&&'<a href="'+esc(p.detail)+'">'+(p.kr?'해외파 프로필':'선수 프로필')+' →</a>',
   p.slug&&'<a href="/teams/'+esc(p.slug)+'/?tab=squad&amp;member='+p.id+'">구단 선수단 →</a>',
   '<a class="primary75" href="?pick='+p.id+'">다른 선수와 비교</a>'].filter(Boolean)
  const stats=statFields.filter(([,key])=>p[key]!=null).map(([label,key])=>'<div><dt>'+label+'</dt><dd>'+esc(value(p,key))+'</dd></div>')
  const recent=(p.recent||[]).map(([date,opp,,n,g,a])=>'<li><time>'+esc(date)+'</time><span>'+esc(api.ko(opp))+'</span><b>'+join([n!=null?n+'분':'',g?g+'골':'',a?a+'도움':''])+'</b></li>').join('')
  detail.innerHTML=back+nameplate(p)+'<p id="bio75"></p><div class="links75">'+links.join('')+'</div>'+
   '<h3>'+fact(p)+'</h3>'+(stats.length?'<dl>'+stats.join('')+'</dl>':'<p>아직 시즌 기록이 없어요.</p>')+
   '<p class="hint75">'+join([p.checked||p.day,p.key?'리그 기록':'구단 선수단 기준'])+'</p>'+
   (recent?'<h3>최근 출전</h3><ul>'+recent+'</ul>':'')+
   '<div id="career75" role="status">시즌별 기록을 확인하고 있어요.</div>'+source(p)
  const box=$('career75')
  const videos=document.createElement('div')
  videos.dataset.videoPlayer=p.key||p.id
  box.before(videos)
  document.dispatchEvent(new Event('cc-video-slot'))
  let h,moves,failed=false
  try{h=await api.history(p)}catch{failed=true}
  moves=h?.moves||[]
  if(!moves.length)try{moves=await api.transfers(p,rows)}catch{failed=true}
  if(!box.isConnected)return
  const height=h?.height||p.height,foot={left:'왼발',right:'오른발',both:'양발'}[h?.foot||p.foot]
  $('bio75').innerHTML=join([height?height+'cm':'',foot])
  window.ccStories?.playerStory?.(detail,p.id,p.name)?.catch(()=>{})
  const timeline=moves.map(([day,from,to,loan])=>'<li><time>'+esc(day)+'</time><span>'+esc(api.ko(from))+' → '+esc(api.ko(to))+'</span><b>'+(loan?'임대':'')+'</b></li>').join('')
  box.innerHTML=(h?.rows?.length?recordTable(h):'')+
   (timeline?'<h3>이적 이력</h3><ul>'+timeline+'</ul>':'')+
   (h?'<p class="hint75">'+esc(h.day)+' 확인</p>':'')+
   (!failed&&!h?.rows?.length&&!timeline?'<p class="hint75">아직 확인된 시즌별 기록과 이적 이력이 없어요.</p>':'')
  if(failed){
   const b=document.createElement('button');b.textContent='기록 다시 불러오기';b.onclick=()=>profile(p)
   box.append(b)
  }
 }
 function route(){
  let id=query.get('player')
  if(!id&&/^#\d+$/.test(location.hash))id=location.hash.slice(1)
  const ids=(query.get('compare')||'').split(',')
  const a=item(ids[0]),b=item(ids[1]),p=item(id)
  detail.hidden=!id&&!query.has('compare')
  $('directory75').hidden=!detail.hidden&&!partial
  if(detail.hidden)return
  if(id&&p)profile(p)
  else if(a&&b&&a!==b)compare(a,b)
  else detail.innerHTML=back+'<p>'+(partial?'일부 기록을 아직 불러오지 못했어요.':'등록된 선수를 다시 선택해 주세요.')+'</p>'
 }
 async function refresh(){
  if(busy)return
  busy=true;retry.hidden=true
  const load=async path=>{
   if(window.ccPlayers44)return window.ccPlayers44(path)
   const r=await fetch('/players/'+path+'.json',{cache:'no-cache',signal:AbortSignal.timeout(7500)})
   if(!r.ok)throw Error(path)
   return (await r.json()).players
  }
  const primary=async path=>{
   if(path==='overseas'?k:pool)return
   try{
    const data=await load(path)
    if(!Array.isArray(data)||!data.length)return
    if(path==='overseas')k=data
    else pool=data
    if(!k||!pool)rebuild()
   }catch{}
  }
  list.setAttribute('aria-busy','true')
  await Promise.all([primary('overseas'),primary('atlas/pool'),api.load().then(v=>{missing=v})])
  busy=false
  partial=!k||!pool||missing.length>0
  retry.hidden=!partial
  rebuild();route()
  if(first)window.ccReturn66?.ready()
  first=false
 }
 retry.onclick=refresh
 addEventListener('hashchange',route)
 addEventListener('online',()=>{if(partial)refresh()})
 refresh()
})()
