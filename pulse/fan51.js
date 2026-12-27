(()=>{
 'use strict'
 const names={47:'프리미어리그',87:'라리가',54:'분데스리가',55:'세리에 A',53:'리그 1',9080:'K리그1',9116:'K리그2',42:'챔피언스리그',73:'유로파리그',130:'MLS',223:'J1리그'}
 const codes={'eng.1':'47','esp.1':'87','ger.1':'54','ita.1':'55','fra.1':'53','kor.1':'9080','kor.2':'9116'}
 const leagues=Object.entries(names),key='cc.favoriteLeagues.v1'
 const read=k=>{try{const a=JSON.parse(localStorage.getItem(k));if(Array.isArray(a))return [...new Set(a.filter(x=>typeof x==='string'))]}catch{}return []}
 const selected=()=>read(key).filter(x=>Object.hasOwn(names,x))
 const notify=()=>document.dispatchEvent(new Event('cc-leagues'))
 const toggle=k=>{
  if(!Object.hasOwn(names,k))return false
  const a=selected()
  try{localStorage.setItem(key,JSON.stringify(a.includes(k)?a.filter(i=>i!==k):[k,...a]))}catch{return false}
  notify();return true
 }
 addEventListener('storage',e=>{if(!e.key||e.key===key)notify()})
 const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n}
 const link=(url,t)=>{const a=el('a',t);a.href=url;return a}
 const btn=(t,fn,on)=>{const b=el('button',t);b.type='button';b.onclick=fn;if(on!=null)b.setAttribute('aria-pressed',on);return b}
 const select=(label,options,v)=>{const s=el('select');s.setAttribute('aria-label',label);for(const [k,t] of options)s.add(new Option(t,k));if(options.some(x=>x[0]===v))s.value=v;return s}
 const note=t=>el('p',t,'note49')
 const nav=(...a)=>{const n=el('nav',null,'jump51');n.append(...a);return n}
 const cache=new Map()
 function load(url){
  if(window.ccBroadcast&&window.ccPlayers44&&/^\/players\/(?:overseas|coverage)\.json$/.test(url)){
   return window.ccPlayers44(url.slice(9,-5)).then(players=>players.length?{players}:null)
  }
  if(!cache.has(url))cache.set(url,fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{cache.delete(url);throw e}))
  return cache.get(url)
 }
 const stamp=t=>Date.parse(t+':00+09:00')
 const calendar=()=>load('/teams/data41/season47/calendar.json'),cups=()=>window.ccCups48?window.ccCups48():load('/pulse/cups.json')
 const state=code=>window.ccSeason34?.[Object.keys(codes).find(k=>codes[k]===code)]
 const isScore=v=>/^\d{1,2}-\d{1,2}$/.test(v)
 const q=new URLSearchParams(location.search)
 const day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
 function slugs(code,d,extra){
  const map=new Map(),games=state(code)?.games
  if(state(code)?.season===d.season)for(const [slug,[id]] of Object.entries(state(code)?.members||{})){
   if(d.teams[id])map.set(String(id),slug)
  }
  if(games)for(const g of d.games){
   const record=games[g[4]]
   if(record&&record[0]===g[0])for(const i of [1,2])map.set(String(g[i]),record[i])
  }
  for(const [i,team] of Object.entries(extra?.teams||{}))if(window.ccClubs30?.[team[1]])map.set(i,team[1])
  return map
 }
 async function find(key){
  const all=await calendar()
  for(const [code,d] of Object.entries(all)){
   const g=d.games.find(g=>String(g[4])===key)
   if(g)return {code,g,d,slugs:slugs(code,d,state(code)?null:(await cups().catch(()=>null))?.[code])}
  }
 }
 function url(code,g,extra){
  if(state(code)?.games?.[g[4]])return '/match/?game='+g[4]
  if(extra?.games?.some(a=>a[5].split('#').pop()===String(g[4])))return '/match/?game='+g[4]+'&cup='+code
  return '/match/?fixture='+g[4]
 }
 function forecast(x,y,previous){
  const box=el('div',null,'forecast52')
  box.append(el('h3','승부 전망'))
  if(x.n!==5||y.n!==5||previous.length<20){
   box.append(note('양 팀 각각 5경기와 같은 대회 종료 기록 20경기가 모이면 계산해요.'))
   return box
  }
  const totals=[0,0]
  for(const g of previous)g[3].split('-').forEach((v,i)=>totals[i]+=Number(v))
  const mean=(a,b,i)=>.65*(a.f+b.c)/10+.35*totals[i]/previous.length
  const h=mean(x,y,0),v=mean(y,x,1)
  function poisson(lambda){
   const values=[Math.exp(-lambda)]
   for(let k=1;k<=Math.max(20,Math.ceil(lambda+10*Math.sqrt(lambda)));k++)values.push(values[k-1]*lambda/k)
   return values
  }
  const p=[0,0,0],home=poisson(h),away=poisson(v)
  home.forEach((a,i)=>away.forEach((b,j)=>p[i>j?0:i===j?1:2]+=a*b))
  const total=p.reduce((a,b)=>a+b,0)
  const amounts=p.map(n=>n/total*100),ints=amounts.map(Math.floor)
  const order=[0,1,2].sort((a,b)=>amounts[b]-ints[b]-(amounts[a]-ints[a]))
  for(let k=0,left=100-ints[0]-ints[1]-ints[2];k<left;k++)ints[order[k]]++
  const meter=el('div',null,'forecastBar52'),legend=el('div',null,'probs52')
  for(const [i,title] of ['홈 승','무승부','원정 승'].entries()){
    const seg=el('i');seg.style.width=ints[i]+'%';meter.append(seg)
    const stat=el('span',title);stat.append(el('b',ints[i]+'%'));legend.append(stat)
  }
  const how=el('details')
  how.append(el('summary','산출 근거와 한계'),note('팀별 예상 득점은 최근 5경기에서 본인 팀의 경기당 득점과 상대의 경기당 실점을 평균한 값에 65%, 이 대회 종료 '+previous.length+'경기의 홈·원정별 평균 득점에 35%를 적용했어요.'),note('홈 '+h.toFixed(2)+'골 · 원정 '+v.toFixed(2)+'골을 각각 독립적인 포아송 분포에 넣어 스코어별 확률을 합산했어요. 가중치는 축구창고에서 정한 값이며 선발·부상·상대 강도는 반영하지 않아요.'))
  box.append(meter,legend,note('최근 기록 기반 추정치 · 예측 정확도는 검증 전이에요.'),how)
  return box
 }
 async function preview(key,main,item){
  try{
   const found=item||await find(String(key))
   if(!found)return

   const {code,g,d}=found,[t,a,b,score]=g,home=d.teams[a],away=d.teams[b],future=!score&&stamp(t)>Date.now()
   const root=el('section',null,'preview51 fan51')
   const hero=main.querySelector('.hero33')
   if(!hero)return
   if(future&&hero.querySelector('#state44')?.textContent.includes('LIVE'))return
   const query='?league='+code+'&a='+a+'&b='+b
   const links=nav(link('/tools/form-compare/'+query,'두 팀 비교'),link('/my/','내 일정'))
   if(future){
    links.prepend(link('/tools/predict/?game='+key,'승부예측'))
    if(code!=='130')links.append(link('/tools/table-lab/?league='+code+'&game='+key,'가상 순위'))
   }
   root.append(el('h2',future?'경기 프리뷰':'경기 전 기록'))
   const prev=d.games.filter(x=>x[0]<t&&stamp(x[0])<Date.now()&&isScore(x[3])).sort((x,y)=>y[0].localeCompare(x[0]))
   const contains=(x,k)=>x[1]===k||x[2]===k
   const rows=el('div',null,'form51')
   const calc=k=>{
    let w=0,l=0,f=0,c=0,clean=0,scored=0
    const list=prev.filter(x=>contains(x,k)).slice(0,5)
    const card=el('div'),dots=el('div',null,'dots51')
    for(const x of list){
     const pair=x[3].split('-').map(Number)
     if(x[2]===k)pair.reverse()
     const [u,v]=pair
     f+=u;c+=v;if(u>v)w++;if(u<v)l++;if(!v)clean++;if(u)scored++
     const dot=el('span',u>v?'승':u<v?'패':'무',u>v?'win51':u<v?'loss51':'')
     dot.title=x[0].slice(0,10)+' · '+d.teams[x[1]]+' '+x[3]+' '+d.teams[x[2]]
     dots.prepend(dot)
    }
    const n=list.length
    card.append(el('b',d.teams[k]),dots,el('small',n?w+'승 '+(n-w-l)+'무 '+l+'패':'결과 확인 전'),el('small',n?f+'득점 · '+c+'실점':''))
    rows.append(card);return {n,clean,scored,f,c}
   }
   const x=calc(a),y=calc(b)
   root.append(rows,note(names[code]+' · 같은 대회에서 경기 전 최대 5경기, 오른쪽이 최신 경기'))
   if(x.n&&y.n){
    const flip=x.scored<y.scored,[att,def,off,back]=flip?[y,x,away,home]:[x,y,home,away]
    const topic=s=>/[가-힣]$/.test(s)?s+((s.charCodeAt(s.length-1)-44032)%28?'은':'는'):s
    const run=att.scored===att.n?' 모두':att.scored?' 중 '+att.scored+'경기에서':'에서 한 번도'
    root.append(el('p',topic(off)+' 최근 '+att.n+'경기'+run+(att.scored?' 득점했어요. ':' 득점하지 못했어요. ')+topic(back)+' 최근 '+def.n+'경기 중 '+(def.clean?def.clean+'경기를 무실점으로 마쳤어요.':'무실점 경기가 없었어요.')))

   }
   const h=prev.filter(x=>contains(x,a)&&contains(x,b))
   root.append(el('b','이번 시즌 맞대결'))
   if(!h.length)root.append(note('이 대회에서 확인된 이전 맞대결이 없어요.'))
   for(const x of h.slice(0,5))root.append(link('/match/?fixture='+x[4],x[0].slice(0,10)+' · '+d.teams[x[1]]+' '+x[3]+' '+d.teams[x[2]]))
   if(future)root.append(forecast(x,y,prev))
   root.append(links)
   hero.after(root)
   if(future){
    const remaining=stamp(t)-Date.now()
    if(remaining<2147483647)setTimeout(()=>{root.querySelector('.forecast52')?.remove();root.querySelector('h2').textContent='경기 전 기록';links.querySelector('a[href*="predict"]')?.remove();links.querySelector('a[href*="table-lab"]')?.remove()},remaining)
   }
  }catch{}
 }
 async function upcoming(){
  const all=await calendar()
  return leagues.flatMap(([code,name])=>{
   const d=all[code]
   if(!d)return []
   return d.games.filter(g=>!g[3]&&stamp(g[0])>Date.now()).map(g=>[String(g[4]),{t:g[0],names:[d.teams[g[1]],d.teams[g[2]]],score:[],kr:[],state:'pre',league:name,c:code,calendar:true}])
  }).sort((a,b)=>a[1].t.localeCompare(b[1].t))
 }
 window.ccFan51={names,codes,selected,toggle,find,preview,upcoming,calendar}
 const stage=document.querySelector('main[data-tool] #stage49')
 if(!stage)return
 const mode=stage.closest('main').dataset.tool
 function fail(){stage.replaceChildren(note('자료를 불러오지 못했어요.'),btn('다시 시도',()=>location.reload()))}
 async function lab(){
  const [all,extra]=await Promise.all([calendar(),cups().catch(()=>({}))])
  const league=select('대회',leagues.filter(([k])=>all[k]),codes[q.get('league')]||q.get('league')||'47')
  const area=el('div'),drafts=new Map()
  stage.replaceChildren(league,area)
  function draw(){
   area.replaceChildren()
   const code=league.value,d=all[code],s=state(code),cup=extra[code]
   if(!s&&!cup){area.append(note('대회 순위 자료를 확인할 수 없어요.'));return}
   if((s||cup).season&&(s||cup).season!==d.season){area.append(note('새 시즌 순위를 확인하고 있어요.'));return}
   const slug=slugs(code,d,cup),bySlug=new Map([...slug].map(([i,k])=>[k,i]))
   const groups=s?[[names[code],Object.entries(s.table).sort((a,b)=>a[1][0]-b[1][0]).map(([k,r])=>[bySlug.get(k),...r.slice(1,4)])]]:cup.groups
   const base=groups.map(([title,rows])=>[title,rows.map(([id,played,pts,gd],i)=>({id:String(id),played,pts,gd,rank:i+1}))])
   const teams=base.flatMap(group=>group[1]),ids=new Set(teams.map(x=>x.id))
   if(ids.size!==teams.length||ids.size!==Object.keys(d.teams).length||teams.some(r=>!d.teams[r.id]||![r.played,r.pts,r.gd].every(Number.isInteger))){
    area.append(note('순위와 대진의 팀 정보가 달라 계산을 보류했어요.'));return
   }
   const current=new Map(cup?.games.map(g=>[g[5].split('#').pop(),g])||[])
   const matches=d.games.filter(([t,a,b,score,k])=>{
    if(score||stamp(t)<=Date.now()||!ids.has(String(a))||!ids.has(String(b))||a===b)return false
    const event=s?.games[k]||current.get(String(k))
    if(event&&(event[0]!==t||event[3]?.length))return false
    if(code==='130')return !!event&&/^(?:\d+|regular)$/.test(event[4])&&!d.tentative?.includes(String(k))&&!d.interruptions?.[k]
    if(d.season==='2026'&&(code==='9080'||code==='9116')&&teams.every(r=>r.played>=(code==='9080'?38:32)))return false
    if(cup&&['42','73'].includes(code)&&(!event||!/^[1-8]$/.test(event[4])))return false
    return !event||/^(?:\d+|regular)$/.test(String(event[s?5:4]))
   }).sort((a,b)=>a[0].localeCompare(b[0]))
   const fav=q.get('team')?[q.get('team')]:read('cc.favoriteClubs.v1'),initial=matches.find(g=>String(g[4])===q.get('game'))
   const best=initial||matches.find(g=>fav.some(id=>g.slice(1,3).some(team=>slug.get(String(team))===id)))||matches[0]
   const sort=select('구단 필터',[['','모든 구단'],...teams.map(v=>[v.id,d.teams[v.id]])],'')
   const menu=select('가상 점수를 넣을 경기',[]),scores=el('div',null,'score51'),list=el('div'),table=el('div'),msg=note('')
   const edits=drafts.get(code)||new Map();drafts.set(code,edits)
   const input=label=>{
    const x=el('input');x.type='number';x.min=0;x.max=99;x.step=1;x.required=true;x.inputMode='numeric';x.setAttribute('aria-label',label);return x
   }
   const x=input('홈 득점'),y=input('원정 득점'),form=el('form'),go=el('button','가상 결과 적용','primary49')
   go.type='submit'
   msg.setAttribute('role','status')
   const game=()=>matches.find(g=>String(g[4])===menu.value)
   function reset(){
    const g=game();form.hidden=!g
    if(!g)return
    const pair=edits.get(menu.value)?.pair||[1,0]
    x.value=pair[0];y.value=pair[1]
    scores.replaceChildren(el('strong',d.teams[g[1]]),x,el('b','–'),y,el('strong',d.teams[g[2]]))
    go.textContent=edits.has(menu.value)?'점수 수정':'가상 결과 적용'
    msg.textContent=''
   }
   function filter(){
    const options=matches.filter(g=>!sort.value||g.slice(1,3).map(String).includes(sort.value))
    menu.replaceChildren(...options.map(g=>new Option(g[0].slice(5).replace('T',' ')+' '+d.teams[g[1]]+' vs '+d.teams[g[2]],g[4])))
    if(options.includes(best))menu.value=best[4]
    menu.hidden=!options.length;reset()
    if(!options.length)msg.textContent='해당 구단의 남은 경기가 없어요.'
    else msg.textContent=''
   }
   function project(){
    const calculated=new Map(teams.map(r=>[r.id,{...r}]))
    list.replaceChildren();table.replaceChildren()
    for(const [key,{g,pair}] of edits){
     const [u,v]=pair
     for(const [id,delta] of [[g[1],u-v],[g[2],v-u]]){
      const row=calculated.get(String(id))
      row.played++;row.pts+=delta>0?3:delta===0?1:0;row.gd+=delta
     }
     const line=el('div',null,'edit51')
     line.append(btn(d.teams[g[1]]+' '+u+' – '+v+' '+d.teams[g[2]],()=>{sort.value='';filter();menu.value=key;reset();x.focus()}),btn('삭제',()=>{edits.delete(key);reset();project()}))
     list.append(line)
    }
    if(edits.size>1)list.append(btn('모두 초기화',()=>{edits.clear();reset();project()}))
    const preseason=teams.every(r=>r.played===0)
    table.append(el('h2',edits.size?'가상 순위 · '+edits.size+'경기 반영':preseason?'참가 구단':'현재 순위'))
    for(const [label,rows] of base){
     const values=rows.map(r=>calculated.get(r.id))
     const unranked=values.every(r=>r.played===0)
     if(edits.size)values.sort((a,b)=>b.pts-a.pts||b.gd-a.gd||a.rank-b.rank)
     const t=el('table'),body=el('tbody'),head=el('tr')
     t.append(el('caption',label==='Eastern'?'동부':label==='Western'?'서부':names[code]))
     for(const h of ['순위','구단','경기','득실','승점','변동'])head.append(el('th',h))
     t.createTHead().append(head);t.append(body)
     values.forEach((r,i)=>{
      const line=el('tr'),diff=preseason?0:r.rank-i-1,club=slug.get(r.id),title=el('td')
      title.append(club?link(window.ccPulse?.clubURL?.(club)||'/teams/'+club+'/',d.teams[r.id]):d.teams[r.id])
      if(diff)line.className=diff>0?'up51':'down51'
      line.append(el('td',unranked?'–':i+1),title,el('td',r.played),el('td',r.gd),el('td',r.pts),el('td',diff?(diff>0?'↑':'↓')+Math.abs(diff):'–'))
      body.append(line)
     })
     table.append(t)
    }
   }
   form.onsubmit=e=>{
    e.preventDefault()
    const g=game()
    if(!g||stamp(g[0])<=Date.now()){msg.textContent='경기 시각이 지났어요. 새로고침해 주세요.';return}
    edits.set(menu.value,{g,pair:[+x.value,+y.value]})
    reset();project()
    msg.textContent='가상 순위에 반영했어요. 다른 경기도 추가할 수 있어요.'
   }
   menu.onchange=reset;sort.onchange=filter
   form.append(scores,go)
   area.append(note((s||cup).day+' 기준 · '+d.season+' 시즌'))
   if(matches.length){area.append(sort,menu,form,msg,list);filter()}
   else area.append(note('남은 정규리그 경기가 없어요. 플레이오프와 결선은 순위 계산에서 제외해요.'))
   area.append(note('승리 3점, 무승부 1점으로 계산해요. 동률은 득실차, 기존 순위 순으로 정렬해 대회 규정과 다를 수 있어요. 실제 기록은 바뀌지 않아요.'),table)
   project()
  }
  league.onchange=draw;draw()
 }
 function agenda(){
  const clubData=window.ccClubs30||{}
  const choices=()=>({
   comps:selected(),clubs:read('cc.favoriteClubs.v1').filter(k=>Object.hasOwn(clubData,k)),
   players:read('cc.favoritePlayers.v1').concat(read('cc.favoriteAtlas.v1'))
  })
  let plan,refreshList,clock,signature,revision=0
  const pref='cc.scheduleView61'
  // Keep the editor, its keyboard focus and the plan intact when picks change.
  function syncChoices(){
   const current=choices(),calendar=plan?.data
   const registration=calendar&&current.players.map(k=>[calendar.players?.[k],calendar.playerSince?.[k],calendar.playerUntil?.[k]])
   const key=JSON.stringify([current,!!window.ccMatchPicks?.any(),registration])
   if(signature===key)return
   signature=key
   refreshList=clock=null
   const serial=++revision
   build(current,serial).catch(()=>{if(serial===revision)fail()})
  }
  document.addEventListener('cc-plan145',e=>{plan=e.detail;syncChoices();refreshList?.()})
  for(const type of ['cc-favorites','cc-clubs','cc-leagues'])document.addEventListener(type,syncChoices)
  addEventListener('pageshow',e=>{if(e.persisted)syncChoices()})
  addEventListener('storage',e=>{if(!e.key||e.key.startsWith('cc.favorite'))syncChoices()})
  setInterval(()=>{if(!document.hidden)clock?.()},60000)
  syncChoices()
  async function build({comps,clubs,players},serial){
  stage.replaceChildren()
  if(!comps.length&&!clubs.length&&!players.length&&!window.ccMatchPicks?.any()){
   try{localStorage.removeItem(pref)}catch{}
   stage.append(el('h2','첫 관심 경기를 골라 보세요'),note('경기 옆 별을 누르거나 관심 선수·구단·대회를 선택해 보세요.'))
   return
  }
  const loading=note('관심 경기 확인 중…');stage.append(loading)
  const [all,extra,regular,more]=await Promise.all([calendar(),cups(),load('/players/overseas.json'),load('/players/coverage.json')].map(x=>x.catch(()=>null)))
  if(serial!==revision)return
  loading.remove()
  if(!all||!extra||!regular||!more)stage.append(note('일부 자료를 불러오지 못해 확인된 경기만 표시해요.'),btn('다시 확인',()=>location.reload()))
  const roster=[...(regular?.players||[]),...(more?.players||[])]
  const clubFor=p=>plan?.data.teams?.[plan.data.players?.[p.id]]?.[1]||Object.keys(clubData).find(k=>clubData[k].name===p.club)
  const followed=roster.filter(p=>players.includes(p.id))
  const active=(p,t)=>window.ccBroadcast?.eligible?.(plan?.data,p.id,t,p.registration)??!['out_of_contract','pending'].includes(p.registration?.status)
  const chosen=followed.filter(p=>active(p)).map(p=>({p,club:clubFor(p),team:String(plan?.data.players?.[p.id]||p.registration?.clubId||p.team||'')}))
  const namesAt=(t,teams,sides)=>chosen.filter(({p,club,team})=>
   (club&&teams.includes(club)||team&&sides.some(id=>String(id)===team))&&active(p,t)).map(({p})=>p.name)
  const picks=el('div',null,'picks51')
  for(const p of followed)picks.append(link('/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/',p.name))
  for(const k of clubs)picks.append(link('/teams/'+k+'/',clubData[k].name))
  for(const k of comps)picks.append(link('/tools/table-lab/?league='+k,names[k]))
  stage.append(picks)
  const entries=new Map(),times=new Map(),scores=new Map()
  for(const [code,d] of Object.entries(all||{})){
   const ids=slugs(code,d,extra?.[code])
   for(const g of d.games){
    const [t,a,b,s,key]=g,teams=[ids.get(String(a)),ids.get(String(b))].filter(Boolean)
    if(isScore(s))scores.set(String(key),[t,s])
    const who=namesAt(t,teams,[a,b]),personal=teams.some(k=>clubs.includes(k))||who.length>0
    if(!personal&&!comps.includes(code)&&!window.ccMatchPicks?.has(String(key)))continue
    const row={t,code,personal,s,title:d.teams[a]+' vs '+d.teams[b],url:url(code,g,extra?.[code]),key,who}
    entries.set(String(key),row)
    for(const team of teams)times.set(team+'/'+t,row)
   }
  }
  for(const p of roster){
   if(!active(p))continue
   const club=clubFor(p),person=followed.includes(p)
   if(!person&&!clubs.includes(club))continue
   for(const f of p.fixtures||[]){
    if(!active(p,f.kickoff))continue
    const t=f.kickoff.slice(0,16),k=String(f.key||f.source?.match(/#(\d+)$/)?.[1]||[p.club,t,f.opponent].join('/'))
    let row=entries.get(k)||(club&&times.get(club+'/'+t))
    if(!row){
     const url='/match/?player='+encodeURIComponent(p.id)+'&date='+t.slice(0,10)
     row={t,s:'',title:(f.venue==='원정'?[f.opponent,p.club]:[p.club,f.opponent]).join(' vs '),league:f.competition||p.league,personal:true,player:p.id,url,who:[]}
     entries.set(k,row)
    }
    row.personal=true
    if(person&&!row.who.includes(p.name))row.who.push(p.name)
    if(typeof f.broadcast==='string')row.channel=f.broadcast
    else if(f.broadcast?.name)row.channel=(f.broadcast.type==='official'?'중계':f.broadcast.type==='guide'?'예상 중계':'리그 중계사')+' · '+f.broadcast.name
   }
  }
  if(window.ccCupBook&&(clubs.length||players.length)){
   try{
    const book=window.ccCupBook
    const fixtures=book.fixtures(await book.load())
    if(serial!==revision)return
    for(const g of fixtures){
     const ids=g.teams.map(a=>a[1]).filter(Boolean)
     const who=namesAt(g.t,ids,g.row.slice(1,3))
     if(!ids.some(id=>clubs.includes(id))&&!who.length)continue
     const key=String(g.mid),existing=entries.get(key)||ids.map(id=>times.get(id+'/'+g.t)).find(Boolean)
     if(existing)for(const [k,v] of entries)if(v===existing)entries.delete(k)
     entries.set(key,{key,t:g.t,code:g.id,title:g.names.join(' vs '),league:g.league,s:g.score,personal:true,url:g.href,channel:existing?.t===g.t?existing.channel:undefined,who:[...new Set([...(existing?.who||[]),...who])]})
    }
   }catch{if(serial!==revision)return;stage.append(note('컵대회 일정을 불러오지 못했어요.'))}
  }
  // Use the calendar's canonical IDs and latest kickoffs, keeping scores and
  // links from the season feed for fixtures outside the subscription window.
  function agendaRows(){
   const merged=new Map(),tv=window.ccBroadcast,data=plan?.data
   for(const [key,x] of entries){
    const id=data&&x.player?tv?.resolve(data,key,x.t,x.title,x.player):key
    const ids=data&&id?(tv?.savedIds||tv?.fixtureIds)?.(data,id):null
    if((ids||/^\d+$/.test(key))&&window.ccMatchPicks?.override(ids||key)===false)continue
    const primary=ids?.[0]||key,old=merged.get(primary)
    if(!old)merged.set(primary,x)
    else merged.set(primary,{...old,who:[...new Set([...old.who,...x.who])]})
   }
   for(const row of plan?.rows||[]){
    const {id,t,code,league,title,url,personal}=row
    if(row.state){merged.delete(id);continue}
    const old=merged.get(id),score=scores.get(id)
    if(old?.t===t)continue
    merged.set(id,{t,code,league,title,url,personal,key:/^\d+$/.test(id)?id:undefined,
     who:old?.who||[],s:score?.[0]===t?score[1]:''})
   }
   return [...merged.values()].sort((a,b)=>a.t.localeCompare(b.t))
  }
  let items=agendaRows()
  function scopes(){
   const options=[['','모든 관심 경기']]
   if(clubs.length||players.length)options.push(['only','선수·구단만'])
   return options.concat(leagues.filter(([k])=>comps.includes(k)||items.some(x=>x.code===k)))
  }
  const options=scopes()
  stage.append(el('h2','관심 경기 목록'))
  const sections=['예정','오늘','결과'],buttons=nav(),out=el('div'),info=note('')
  let saved
  try{saved=JSON.parse(localStorage.getItem(pref))}catch{}
  const direct=options.find(([k])=>k&&k===q.get('league'))
  const filter=select('내 경기 범위',options,direct?.[0]||saved?.scope)
  let tab=!direct&&[1,2].includes(saved?.tab)?saved.tab:0,count=12
  const reset=btn('보기 초기화',()=>{
   filter.value=''
   tab=0
   update()
  })
  const view=el('div',null,'view61'),hint=el('small','')
  view.append(hint,reset)
  let message=direct?'대회 링크로 열었어요.':'이 브라우저에 저장된 보기예요.'
  hint.setAttribute('role','status')
  function update(){
   count=12
   try{
    if(tab||filter.value)localStorage.setItem(pref,JSON.stringify({scope:filter.value,tab}))
    else localStorage.removeItem(pref)
    message='이 브라우저에 저장했어요.'
   }catch{message='이번 화면에서만 적용돼요.'}
   // An explicit choice supersedes a link filter, including on refresh.
   if(q.has('league')){
    const address=new URL(location.href)
    address.searchParams.delete('league')
    history.replaceState(history.state,'',address)
   }
   render()
  }
  sections.forEach((title,i)=>buttons.append(btn(title,()=>{tab=i;update()})))
  stage.append(filter,buttons,view,info,out)
  function render(){
   const base=items.filter(x=>!filter.value||(filter.value==='only'?x.personal:x.code===filter.value))
   const views=[base.filter(x=>!x.s&&stamp(x.t)>Date.now()),base.filter(x=>x.t.startsWith(day())),base.filter(x=>isScore(x.s)).reverse()]
   const list=views[tab]
   ;[...buttons.children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(tab===i));b.textContent=sections[i]+' '+views[i].length})
   view.hidden=!tab&&!filter.value
   if(hint.textContent!==message)hint.textContent=message
   info.textContent='한국시간 · 소속팀 일정이며 선수의 출전이 확정된 것은 아니에요.'
   out.replaceChildren()
   if(!list.length)out.append(note('이 조건에 맞는 등록 경기가 없어요.'))
   let prev=''
   for(const x of list.slice(0,count)){
    if(x.t.slice(0,10)!==prev){
     prev=x.t.slice(0,10)
     out.append(el('h3',prev.replaceAll('-','.')+' ('+'일월화수목금토'[new Date(prev).getUTCDay()]+')'))
    }
    const card=el('div',null,'event51'),a=link(x.url,'')
    card.dataset.kick=x.t
    a.append(el('small',[x.t.slice(11),names[x.code]||x.league,...x.who,x.channel].filter(Boolean).join(' · ')),el('b',window.ccBroadcast?.title(x.title)||x.title))
    card.append(a)
    if(x.s)card.append(el('strong',x.s))
    else if(x.key&&stamp(x.t)>Date.now())card.append(link('/tools/predict/?game='+x.key,'예측'))
    else card.append(link(x.url,stamp(x.t)<=Date.now()?'확인':'상세'))
    out.append(card)
   }
   if(count<list.length)out.append(btn('12경기 더 보기',()=>{count+=12;render()}))
  }
  refreshList=()=>{
   items=agendaRows()
   const scope=filter.value
   filter.replaceChildren(...scopes().map(([id,name])=>new Option(name,id,false,id===scope)))
   render()
  }
  filter.onchange=update;render()
  clock=render
  }
 }
 if(mode==='table-lab')lab().catch(fail)
 if(mode==='my')agenda()
})()
