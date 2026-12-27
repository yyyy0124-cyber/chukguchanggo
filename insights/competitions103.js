;(()=>{
 'use strict'
 const pairs=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]]
 // Without a competition-specific tie-break, bound the ranks of teams level on points.
 function scenarios(results,team){
  const points=[0,0,0,0],out=[0,0,0]
  function walk(i){
   if(i===pairs.length){
    const above=points.filter(n=>n>points[team]).length
    const tied=points.filter(n=>n===points[team]).length
    out[above>=2?2:above+tied<=2?0:1]++
    return
   }
   const [a,b]=pairs[i]
   for(const value of (results[i]?[results[i]]:['H','D','A'])){
    const x=value==='H'?3:value==='D'?1:0,y=value==='A'?3:value==='D'?1:0
    points[a]+=x;points[b]+=y;walk(i+1);points[a]-=x;points[b]-=y
   }
  }
  walk(0);return out
 }
 function remaining(book,teams,now){
  const next={},tentative=new Set((book.tentative||[]).map(String))
  for(const [t,h,a,score,key] of book.games){
   if(score||book.interruptions?.[key]||tentative.has(String(key))||
     !(Date.parse(t+':00+09:00')>now))continue
   for(const [id,op,venue] of [[h,a,'홈'],[a,h,'원정']]){
    const opponent=teams[op],pace=opponent?.played>0?opponent.pts/opponent.played:null
    ;(next[id]??=[]).push({t,op,key,venue,pace})
   }
  }
  for(const rows of Object.values(next))rows.sort((a,b)=>a.t.localeCompare(b.t))
  return next
 }
 function difficulty(list){
  if(!list.length||!list.every(x=>Number.isFinite(x.pace)))return null
  return list.reduce((n,x)=>n+x.pace,0)/list.length
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={scenarios,remaining,difficulty};return}
 const {el,div,note,card,link,button,select,tabs,load,protect,date,ko,hidden}=window.cc103
 const main=document.getElementById('center103'),root=document.getElementById('body103')
 const {mode,code}=main.dataset
 const big=['47','87','54','55','53']
 const names={'47':'프리미어리그','87':'라리가','54':'분데스리가','55':'세리에 A','53':'리그 1','9080':'K리그1','9116':'K리그2','42':'챔피언스리그','73':'유로파리그','130':'MLS','223':'J1리그',...window.ccCupBook.titles}
 const sections=[['국내·해외 리그',[...big,'9080','9116','130','223']],['유럽 클럽 대항전',['42','73']],['컵대회',window.ccCupBook.ids]]
 const line=(left,right)=>div('row103',el('span',left),el('strong',right))
 const go=id=>'/competitions/'+id+'/'
 function groups(){
  const names=['대한민국','B팀','C팀','D팀']
  const fields=div('four103'),matches=div('pairs103'),out=div('scenario103')
  const focus=select('진출 여부를 확인할 팀',names.map((n,i)=>[String(i),n]),'0',draw)
  const choices=pairs.map(([a,b],i)=>{
   const s=select((i+1)+'번째 경기 결과',[['','미정'],['H',names[a]+' 승'],['D','무승부'],['A',names[b]+' 승']],'',draw)
   matches.append(div('row103',el('span',names[a]+' vs '+names[b]),s))
   return s
  })
  names.forEach((name,i)=>{
   const input=el('input')
   input.value=name;input.maxLength=24;input.setAttribute('aria-label',(i+1)+'번째 팀 이름')
   input.oninput=()=>{
    names[i]=input.value.trim()||String.fromCharCode(65+i)+'팀'
    focus.options[i].textContent=names[i]
    pairs.forEach(([a,b],j)=>{
     choices[j].previousElementSibling.textContent=names[a]+' vs '+names[b]
     choices[j].options[1].textContent=names[a]+' 승'
     choices[j].options[3].textContent=names[b]+' 승'
    })
    draw()
   }
   fields.append(input)
  })
  function draw(){
   const results=choices.map(s=>s.value),who=Number(focus.value)
   const [yes,tie,no]=scenarios(results,who),sum=yes+tie+no
   out.replaceChildren(el('h2',names[who]+' · 남은 경우 '+sum+'가지'),
    line('승점으로 2위 이내',yes+'가지'),line('동률 기준에 따라 결정',tie+'가지'),line('승점상 3위 이하',no+'가지'))
   const next=pairs.findIndex(([a,b],i)=>!results[i]&&(a===who||b===who))
   if(next!==-1){
    const [a,b]=pairs[next]
    out.append(el('h3',names[who===a?b:a]+'전 결과에 따라'))
    for(const [i,label] of ['승리','무승부','패배'].entries()){
     const copy=results.slice();copy[next]=(who===a?['H','D','A']:['A','D','H'])[i]
     const [good,level,miss]=scenarios(copy,who)
     out.append(line(label,'진출 '+good+' · 동률 '+level+' · 탈락 '+miss))
    }
   }
   out.append(note('미정 경기마다 승·무·패를 한 번씩 세었어요. 경우의 수는 실제 확률과 다릅니다.'))
  }
  const reset=button('결과 초기화',()=>{for(const s of choices)s.value='';draw()})
  root.replaceChildren(card('직접 입력하는 가상 조별리그',note('4개 팀이 한 번씩 맞붙고 상위 두 팀이 진출하는 방식입니다. 승리 3점, 무승부 1점이며 대회별 동률 규정은 적용하지 않아요.'),fields),
   div('split103',card('경기 결과',matches,reset),card('응원하는 팀',focus,out)))
  draw()
 }
 async function cup(){
  const book=window.ccCupBook
  const [data,honours]=await Promise.all([book.load(),load('/pulse/cup-honours.json').catch(()=>null)])
  const d=data[code],archive=honours?.[code]
  const games=book.fixtures(data,(_,id,row)=>id===code&&!d.interruptions?.[row[4]])
  const area=div('rounds103'),content=div('')
  const stages=[...new Set(games.map(g=>g.stage))]
  const next=games.find(g=>!g.score&&Date.parse(g.t+':00+09:00')>Date.now())?.stage||stages.at(-1)
  function show(key){
   area.replaceChildren()
   for(const stage of stages.filter(s=>!key||s===key)){
    const rows=games.filter(g=>g.stage===stage)
    const list=div('tiles103')
    for(const g of rows)list.append(link(g.href,g.names.join(' vs '),date(g.t)+' · '+(g.score?book.scoreText(g):'예정')))
    area.append(card(stage+' · '+rows.length+'경기',list))
   }
  }
  const rounds=select('대진 라운드',[['','모든 라운드'],...stages.map(k=>[k,k])],next,show)
  content.append(card(d.season+' 대진표',link('/live/?cup='+code+'&view=bracket','라운드별 진출 경로'),rounds),area)
  show(rounds.value)
  if(archive?.years?.length){
   const past=el('details')
   past.append(el('summary','역대 우승팀 '+archive.years.length+'시즌'))
   for(const [y,n] of archive.years)past.append(line(y+'년',ko(n)))
   past.append(link(archive.source,'기록 출처'))
   content.append(card('시즌별 기록',past))
  }
  root.replaceChildren(content);protect(content)
 }
 function ranks(table,league){
  const source=window.ccTables28?.rows?.[league]
  const matches=source?.length===table.length&&source.every((r,i)=>r[8]!=null)
  const area=card('순위 경쟁')
  area.classList.add('race103')
  const gaps=(title,i)=>{
   const leader=table[i],chaser=table[i+1]
   if(leader&&chaser)area.append(line(title,leader.name+' · '+chaser.name+' / '+(leader.pts-chaser.pts)+'점 차'))
  }
  gaps('선두 경쟁',0)
  if(matches&&big.includes(code)){
   const euro=source.findLastIndex(r=>/champions league|europa league|conference league/i.test(r[8]))
   const relegation=source.findIndex(r=>/relegat/i.test(r[8]))
   if(euro>0)gaps('유럽 대항전권 '+(euro+1)+'위',euro)
   if(relegation>0)gaps('잔류 경계 '+relegation+'위',relegation-1)
   if(euro>0||relegation>0)area.append(note('컵대회 결과와 추가 배정에 따라 진출권이 달라질 수 있어요.'))
  }
  return area
 }
 async function league(){
  const fan=window.ccFan51
  const leagueId=Object.keys(fan.codes).find(k=>fan.codes[k]===code)
  const [cal,meta,cups,archive]=await Promise.all([fan.calendar(),load('/records/links103.json'),leagueId?null:load('/pulse/cups.json'),load('/records/seasons103.json').catch(()=>null)])
  const book=cal[code],state=window.ccSeason34[leagueId],other=cups?.[code]
  if(code==='130'&&book.season!==other.season)throw Error('MLS season mismatch')
  const groups=state?[[names[code],Object.entries(state.table).sort((a,b)=>a[1][0]-b[1][0]).map(([slug,[,played,pts,gd]])=>[slug,played,pts,gd])]]:other.groups
  const idBySlug=Object.fromEntries(Object.entries(meta.teams).map(([tid,slug])=>[slug,tid]))
  const all={}
  for(const [,rows] of groups)for(const [k,played,pts,gd] of rows){
   const id=state?idBySlug[k]:k
   all[id]={id,slug:state?k:other.teams[k]?.[1],name:ko(book.teams[id]||other?.teams[k]?.[0]||meta.clubs[k]?.[0]),played,pts,gd}
  }
  const controls=div('filters103'),area=div(''),wrap=div('',controls,area)
  const focus=button('',()=>{
   if(!fan.toggle(code)){focus.textContent='저장할 수 없어요';return}
   mark()
  })
  const mark=()=>{
   const on=fan.selected().includes(code)
   focus.textContent=on?'★ 관심 대회 해제':'☆ 관심 대회 추가'
   focus.setAttribute('aria-pressed',String(on))
  }
  mark();document.addEventListener('cc-leagues',mark)
  const target=new URL(location.href).searchParams.get('team')
  let selected=Object.values(all).find(x=>x.slug===target||x.id===target)?.id
  const requested=selected
  let pool=Math.max(0,groups.findIndex(([,rows])=>rows.some(([id])=>String(id)===String(selected))))
  const nav=select('대회 이동',sections.flatMap(([,ids])=>ids.map(id=>[id,names[id]])),code,id=>location.assign(go(id)))
  controls.append(nav,focus)
  if(groups.length>1)wrap.append(tabs('지역',groups.map(([s],i)=>[i,({Eastern:'동부',Western:'서부'})[s]||s]),pool,i=>{pool=i;selected=null;paint(true)}))
  const fixtures={}
  for(const [id,[t,a,b,score,,round]] of Object.entries(state?.games||{}))fixtures[id]=[t,a,b,score,round]
  if(!state)for(const [t,a,b,score,key] of book.games)if(!book.interruptions?.[key])fixtures[key]=[t,String(a),String(b),score?[1]:[],1]
  let signature
  function paint(force=false){
   const base=groups[pool][1]
   const live=Object.entries(window.ccLineups.records()).filter(([k,r])=>fixtures[k]&&window.ccDay.live(r)&&!r.fastSource&&
    (state?r.c===leagueId:[code,'x'+code].includes(String(r.c))))
   const result=window.ccProjectTable97(base,fixtures,live)
   const sig=JSON.stringify([pool,result.included.map(([k,r])=>[k,r.score])])
   if(!force&&signature===sig)return
   signature=sig
   const projected=result.included.length>0
   const preseason=code==='130'&&base.every(row=>row[1]===0)
   const unranked=preseason&&!projected
   const table=(projected?result.rows:base.map(([id,played,pts,gd],i)=>({id,played,pts,gd,rank:i+1}))).map(r=>{
    const id=state?idBySlug[r.id]:r.id
    return {...all[id],...r,id}
   })
   const left=remaining(book,all,Date.now()),details=div('team103')
   const list=div('table103')
   list.id='standings'
   list.tabIndex=-1
   list.setAttribute('role','region')
   list.setAttribute('aria-label',names[code]+(unranked?' 구단별 일정':' 순위표'))
   list.style.scrollMarginTop='1rem'
   const head=div('rank103',...['순위','구단','경기','승점','잔여','난도'].map(t=>el('span',t)))
   list.append(head)
   function show(id){
    selected=id
    const team=all[id],games=left[id]||[]
    for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.team===String(id)))
    const u=new URL(location.href);u.searchParams.set('team',team.slug||id);history.replaceState(history.state,'',u)
    details.replaceChildren(el('h2',team.name+' · 남은 일정'))
    if(team.slug&&meta.clubs[team.slug])details.append(link('/teams/'+team.slug+'/?tab=analysis','구단 분석'))
    if(!games.length)details.append(note('현재 시간 이후로 확정된 경기가 없어요.'))
    details.scrollTop=0
    const back=button('순위표로 돌아가기',()=>{
     const row=list.querySelector('[aria-pressed=true]')
     row?.scrollIntoView({block:'center'});row?.focus({preventScroll:true})
    })
    back.className='back103';details.append(back)
    for(const g of games)details.append(link('/match/?fixture='+g.key,date(g.t)+'  '+ko(book.teams[g.op])+' · '+g.venue,
     g.pace!=null?'상대 경기당 승점 '+g.pace.toFixed(2):'상대 기록 미집계'))
   }
   for(const [i,r] of table.entries()){
    const games=left[r.id]||[],d=difficulty(games)
    const b=button('',()=>{show(r.id);if(innerWidth<810)details.scrollIntoView({block:'start'})})
    b.className='rank103';b.dataset.team=r.id
    const delta=preseason?0:r.rank-i-1
    b.append(el('span',unranked?'–':i+1),el('strong',r.name+(delta?' '+(delta>0?'↑':'↓')+Math.abs(delta):'')),
     el('span',r.played),el('b',r.pts),el('span',games.length),el('span',d==null?'–':d.toFixed(2)))
    list.append(b)
   }
   const selectedId=table.find(r=>r.id===selected)?.id||table[0].id
   show(selectedId)
   const intro=card(book.season+' · '+(projected?'실시간 예상 순위':unranked?'구단별 일정':'순위표'),
    note((state?.day||other.day)+' 기준 · 한국시간'),
    note(unranked?'구단을 선택하면 홈·원정 일정을 볼 수 있어요. 첫 경기 결과가 나오면 순위가 표시돼요.':'구단을 누르면 남은 일정이 열려요. 난도는 남은 상대의 경기당 평균 승점이에요.'))
   if(projected){
    intro.append(note('진행 중인 경기의 현재 점수를 반영했어요. 승점, 득실차, 기존 순위 순으로 정렬해요.'))
    for(const [,r] of result.included)intro.append(line(r.names.join(' vs '),r.score.join(' – ')))
   }
   let top=intro
   if(unranked){
    const next=table.map(r=>left[r.id]?.[0]).filter(Boolean).sort((a,b)=>a.t.localeCompare(b.t))[0]
    const game=next&&book.games.find(g=>g[4]===next.key)
    if(game)top=div('split103',intro,card('다음 경기',
     link('/match/?fixture='+next.key,ko(book.teams[game[1]])+' vs '+ko(book.teams[game[2]]),date(next.t)+' · 한국시간')))
   }else top=div('split103',intro,ranks(table,leagueId))
   area.replaceChildren(top,div('split103',list,details),
    div('tiles103',link('/stats/?league='+code,'선수 기록'),link('/tools/table-lab/?league='+code,'가상 순위 계산')))
   const saved=archive?.[code]
   if(saved)for(const [year,rows] of Object.entries(saved).reverse()){
    const history=el('details')
    history.append(el('summary',year+' 정규리그 최종 순위'))
    for(const [name,rank,played,pts] of rows)history.append(line(rank+'위 '+name,played+'경기 · 승점 '+pts))
    area.append(card('시즌별 기록',history))
   }
  }
  if(groups.length>1)wrap.append(area)
  root.replaceChildren(wrap);protect(wrap)
  paint(true)
  // The browser has already tried to follow the fragment before the data arrived.
  if(location.hash==='#standings'&&!wrap.hidden)requestAnimationFrame(()=>{
   const table=area.querySelector('#standings')
   if(!table||wrap.hidden||location.hash!=='#standings'||document.activeElement!==document.body)return
   const row=requested&&[...table.querySelectorAll('button[data-team]')].find(b=>b.dataset.team===String(requested))
   const destination=row||table
   destination.scrollIntoView({block:row?'center':'start',behavior:'instant'})
   destination.focus({preventScroll:true})
  })
  for(const event of ['cc-day','cc-live-tick'])document.addEventListener(event,()=>paint())
  setInterval(()=>{if(!document.hidden)paint()},30000)
 }
 async function start(){
  try{await ({groups,cup,league})[mode]()}
  catch{root.replaceChildren(note('대회 자료를 불러오지 못했어요.'),button('다시 불러오기',()=>location.reload()),link('/live/','경기 일정 보기'))}
 }
 start()
})()
