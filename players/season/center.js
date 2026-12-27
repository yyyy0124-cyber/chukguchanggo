(() => {
 'use strict'
 const root=document.getElementById('center')
 const views={rank:'시즌 순위',player:'선수 기록',form:'경기력 변화',xi:'베스트 11'}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const link=params=>'?'+new URLSearchParams(params)
 const display=s=>s==null?'–':s
 const year=s=>s.replace(/\/20/,'/')
 const club=(p,t)=>t===p.team?p.club:p.clubs[t]||'이전 소속팀'
 const key=g=>g.team+'@'+g.season
 const playing=g=>!['벤치','명단 제외'].includes(g.role)
 const total=(games,field)=>games.every(g=>Number.isFinite(g[field]))?games.reduce((a,g)=>a+g[field],0):null
 const avg=games=>{
   const valid=games.filter(g=>Number.isFinite(g.rating))
   return valid.length?total(valid,'rating')/valid.length:null
 }
 const fixed=v=>v==null?'–':v.toFixed(2)
 const group=(items,by)=>{
   const groups=new Map()
   for(const item of items){
     const k=by(item)
     if(!groups.has(k))groups.set(k,[])
     groups.get(k).push(item)
   }
   return [...groups]
 }
 const empty=msg=>`<p class="quiet">${msg}</p>`
 const select=(id,label,options,val)=>`<label>${label}<select id="${id}">${options.map(([v,t])=>`<option value="${esc(v)}"${v===val?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`
 const scopes={all:'공식전 전체',league:'정규리그',cup:'컵대회'}
 const scope=()=>['league','cup'].includes(value('scope'))?value('scope'):'all'
 const filter=()=>select('scope','대회',Object.entries(scopes),scope())
 const selectedScope=()=>scope()==='all'?{}:{scope:scope()}
 const matchesScope=g=>scope()==='all'||scope()===g.kind
 const explanation=()=>scope()==='cup'?'국내 컵과 대륙 대회를 포함합니다.':scope()==='league'?'플레이오프와 컵대회는 제외합니다.':''
 const name=(p,sub,period='')=>`<a class="person" href="${esc(link({player:p.id,...selectedScope(),...(period?{period}:{})}))}"><strong>${esc(p.name)}</strong><small>${esc(sub)}</small></a>`
 let players=[],day,params,revealed=false
 const value=k=>params.get(k)||''
 function parse(ledger,people,careers,supplement){
   const playoffs=new Set(supplement?.playoffs163||[])
   return Object.entries(ledger).flatMap(([id,row])=>{
     const meta=people[id],history=careers[id]
     if(!meta||row.id!==history?.id)return []
     const extra=supplement?.players?.[id]
     const saved=extra?.pid===row.id?extra:null
     const combined={...row.games}
     for(const [mid,r] of Object.entries(saved?.extra||{})){
       if(!Array.isArray(r)||r.length!==14||saved.dates?.[mid]!==r[0]?.slice(0,10))continue
       if(!combined[mid]||combined[mid][0].slice(0,10)===saved.dates[mid])combined[mid]=r
     }
     const games=Object.entries(combined).map(([mid,[time,season,team,oid,raw,league,home,gf,ga,role,min,goal,assist,rating]])=>{
       const date=time.slice(0,10),linked=saved?.dates?.[mid]===date
       const label=linked&&/^\d+$/.test(oid)&&supplement?.opponents?.[oid]
       const opponent=typeof label==='string'&&label||window.ccKo44?.(raw)||raw
       const kind=playoffs.has(mid)?'playoff':supplement?.kinds163?.[league]
       if(kind==='playoff'&&league==='MLS')league='MLS 플레이오프'
       return {mid,kind,linked,time,date,month:time.slice(0,7),season,team,oid,opponent,league,home,gf,ga,role,min,goal,assist,rating}
     }).sort((a,b)=>b.time.localeCompare(a.time))
     const active=key(row)
     return [{...row,id,scoped:saved?.scope163,coaches:supplement?.coaches||{},clubs:{...row.clubs,...saved?.clubs},name:meta.name,club:meta.club,pos:meta.pos,moves:history.moves,games,active,current:games.filter(g=>key(g)===active)}]
   }).sort((a,b)=>a.name.localeCompare(b.name,'ko'))
 }
 function stats(games){
   const apps=games.filter(playing)
   return [apps.length,total(apps,'goal'),total(apps,'assist')]
 }
 function seasonStats(p,period){
   const games=p.games.filter(g=>key(g)===period&&matchesScope(g))
   const raw=stats(games),summary=p.scoped
   const saved=summary?.period===period&&summary.day===p.day?summary[scope()]:null
   const official=scope()==='all'?p.totals[period]:null
   const source=official&&official[0]>=raw[0]?official:null
   const numbers=saved?.numbers||source||(games.length?raw:[null,null,null])
   const origin=saved?.source||(source?'season':'games')
   return {games,raw,numbers,origin,partial:origin==='games',asof:saved?.day||p.day}
 }
 function ranking(){
   const periodsFor=p=>[...new Set([p.active,...Object.keys(p.totals),...p.games.map(key)])]
   const years=[...new Set(players.flatMap(p=>periodsFor(p).map(x=>x.split('@')[1])))].sort().reverse()
   const y=years.includes(value('year'))?value('year'):''
   const col={goal:1,assist:2}[value('sort')]||3
   const labels=['출전','골','도움','공격P']
   const list=[]
   for(const p of players){
     const periods=y?periodsFor(p).filter(k=>k.endsWith('@'+y)):[p.active]
     if(!periods.length)continue
     const data=periods.map(k=>seasonStats(p,k))
     const included=data.filter(d=>d.numbers[0]!=null)
     const nums=[0,1,2].map(i=>included.length?total(included.map(d=>d.numbers),i):null)
     nums.push(nums[1]==null||nums[2]==null?null:nums[1]+nums[2])
     const sub=periods.map(k=>club(p,k.split('@')[0])).join(' · ')+(included.some(d=>d.partial)?' *':'')
     list.push({p,sub,nums,period:periods[0]})
   }
   list.sort((a,b)=>((b.nums[col]??-1)-(a.nums[col]??-1))||b.nums[1]-a.nums[1]||a.nums[0]-b.nums[0])
   let rank=0
   return `<section><h2>공격포인트 순위</h2>
     <div class="filters">${select('year','시즌',[['','현재 시즌'],...years.map(y=>[y,year(y)])],y)}
     ${select('sort','정렬 기준',[['','공격포인트'],['goal','득점'],['assist','도움']],value('sort'))}${filter()}</div>
     <p>${y?'해당 시즌이 확인된 해외 구단 기록을 합산했어요.':'현 소속팀 기준입니다. 유럽은 두 해에 걸친 시즌, 미국은 한 해 단위로 집계해요.'} ${explanation()} 공격포인트는 득점과 도움의 합입니다.</p>
     <table class="rank"><thead><tr><th>순위</th><th>선수</th>${labels.map((l,i)=>`<th class="${i===col?'key':''}">${l}</th>`).join('')}</tr></thead>
     <tbody>${list.map(({p,sub,nums,period},i)=>{
       if(!i||nums[col]!==list[i-1].nums[col])rank=i+1
       return `<tr><td>${nums[col]==null?'–':rank}</td><td>${name(p,sub,period)}</td>${nums.map((n,j)=>`<td class="${j===col?'key':''}">${display(n)}</td>`).join('')}</tr>`
     }).join('')}</tbody></table>
     <p>같은 기록은 공동 순위예요. * 표시는 확인된 경기별 내역으로 계산한 기록입니다. ‘–’는 확인되지 않은 수치예요.</p></section>`
 }
 function chart(games){
   const rows=group(games,g=>g.month).reverse().map(([month,rows])=>{
    const apps=rows.filter(playing)
    return [month,total(apps,'min'),avg(apps),apps.length,apps.filter(g=>Number.isFinite(g.rating)).length]
   })
   if(!rows.length)return ''
   const max=Math.max(1,...rows.map(r=>r[1]))
   const bar=(n,max,s,count)=>`<div class="metric"><i style="width:${100*n/max}%"></i><b>${s}</b><small>${count}경기</small></div>`
   return `<section><h3>월별 출전 시간과 평점</h3><div class="bars"><b>월</b><b>출전 시간</b><b>평균 평점</b>
    ${rows.map(([m,min,r,n,rated])=>`<span>${m.slice(2).replace('-','.')}</span>${bar(min,max,display(min)+(min==null?'':'분'),n)}${bar(r,10,fixed(r),rated)}`).join('')}</div>
    <p>출전 시간은 가장 많이 뛴 달과 비교했어요. 평점은 10점 만점이며 평점이 있는 경기만 평균을 냈어요.</p></section>`
 }
 function move(p){
   const date=p.moves[0]?.[0]
   if(!date)return ''
   const apps=p.games.filter(g=>playing(g)&&matchesScope(g))
   const after=apps.filter(g=>g.date>=date&&g.team===p.team).reverse()
   const prev=apps.find(g=>g.date<date)
   if(!prev||prev.team===p.team||!after.length||apps.some(g=>g.date>=date&&g.team!==p.team))return ''
   const before=apps.filter(g=>g.date<date&&g.team===prev.team)
   const n=Math.min(5,after.length,before.length)
   return `<section><h3>최근 이적 전후</h3><p>${esc(date)} 기준으로 직전 출전 구단의 마지막 ${n}경기와 현 소속팀의 첫 ${n}경기를 비교했어요.</p>
     <table><thead><tr><th>소속팀</th><th>시간</th><th>골</th><th>도움</th><th>평점</th></tr></thead><tbody>
     ${[before.slice(0,n),after.slice(0,n)].map((rows,i)=>`<tr><td>${i?'이후':'이전'}<small>${esc(club(p,rows[0].team))}</small></td><td>${display(total(rows,'min'))}분</td><td>${display(total(rows,'goal'))}</td><td>${display(total(rows,'assist'))}</td><td>${fixed(avg(rows))}</td></tr>`).join('')}</tbody></table></section>`
 }


 function opponents(games){
   const rows=group(games.filter(playing),g=>g.oid).map(([,games])=>{
     const [apps,goals,assists]=stats(games)
     return {opponent:games[0].opponent,min:total(games,'min'),rating:avg(games),apps,goals,assists,points:goals==null||assists==null?null:goals+assists}
   }).sort((a,b)=>((b.points??-1)-(a.points??-1))||b.goals-a.goals||b.apps-a.apps)
   if(!rows.length)return ''
   return `<section><details><summary>상대별 공격포인트 <small>${rows.length}개 팀</small></summary>
     <table class="rivals"><thead><tr><th>상대 팀</th><th>출전</th><th>골</th><th>도움</th><th>공격P</th></tr></thead>
     <tbody>${rows.map(r=>`<tr><td>${esc(r.opponent)}<small>${r.min==null?"시간 미확인":r.min+"분"} · 평점 ${fixed(r.rating)}</small></td><td>${r.apps}</td><td>${display(r.goals)}</td><td>${display(r.assists)}</td><td class="key">${display(r.points)}</td></tr>`).join('')}</tbody></table>
     </details></section>`
 }
 function coaching(p,games){
   if(games.length<2||games.at(-1).date===games[0].date)return ''
   const tid=games[0].team,log=p.coaches[tid]||[]
   const change=log.at(-1),prior=log.at(-2)
   const start=games.at(-1).date,end=games[0].date
   const observed=prior&&change[0]>start&&change[0]<=end&&prior[0]<change[0]
   const day=value('coach')||(observed?change[0]:'')
   const valid=/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day&&day>start&&day<=end
   const intro=observed?`${esc(prior[1])} → ${esc(change[1])} · ${esc(change[0])}에 구단 명단에서 변경을 확인했습니다. 실제 부임일과 다를 수 있습니다.`:'감독이 바뀐 날짜를 선택해 출전 기회를 비교해 보세요.'
   const control=`<h3>감독 교체 전후</h3><p>${intro}</p><label>기준일<input type="date" id="coach135" value="${valid?day:''}" min="${games.at(-2).date}" max="${end}"></label>`
   const before=games.filter(g=>g.date<day),after=games.filter(g=>g.date>=day).reverse()
   const n=Math.min(5,before.length,after.length)
   if(!valid||!n)return `<section class="coach135">${control}<p>${day?'비교하려면 기준일 전후에 경기 기록이 있어야 합니다.':start+' ~ '+end+' 경기 기준'}</p></section>`
   const panel=(rows,label)=>{
    const apps=rows.filter(playing),minutes=total(apps,'min')
    return `<div><strong>${label} ${n}경기</strong><b>${apps.length}회 출전</b><span>선발 ${apps.filter(g=>g.role==='선발').length} · 교체 ${apps.filter(g=>g.role==='교체').length}</span><span>${minutes==null?'시간 미확인':minutes+'분'} · 평점 ${fixed(avg(apps))}</span></div>`
   }
   return `<section class="coach135">${control}<p>기준일 당일부터 이후로 집계합니다. 벤치와 명단 제외 경기도 포함합니다.</p><div class="compare135" role="status">${panel(before.slice(0,n),'이전')}${panel(after.slice(0,n),'이후')}</div></section>`
 }
 function details(p,games){
   if(!games.length)return empty('이 시즌은 아직 경기별 내역이 없습니다.')
   const months=group(games,g=>g.month).map(([m])=>[m,m])
   const rivals=group(games,g=>g.oid).map(([id,rows])=>[id,rows[0].opponent]).sort((a,b)=>a[1].localeCompare(b[1],'ko'))
   const roles=['선발','교체','출전','벤치','명단 제외'].filter(s=>games.some(g=>g.role===s)).map(s=>[s,s==='교체'?'교체 출전':s==='출전'?'출전 유형 미확인':s])
   const groups=[['month','월',months],['role','출전 구분',roles],['oid','상대 팀',rivals]]
   const selected=games.filter(g=>groups.every(([id,,opts])=>!opts.some(([v])=>v===value(id))||g[id]===value(id)))
   const [apps,goals,assists]=stats(selected)
   return `<section><h3>경기별 기록</h3>
     <div class="filters">${groups.map(([id,label,opts])=>select(id,label,[['','전체'],...opts],value(id))).join('')}</div>
     <p class="summary" role="status">${selected.length}경기 중 ${apps}경기 출전 · ${display(total(selected,'min'))}분 · ${display(goals)}골 · ${display(assists)}도움</p>
     ${selected.length?`<p>소속팀 점수를 먼저 표시합니다. 상대 팀을 누르면 해당 경기의 선수 기록이 열립니다.</p>
     <ul class="log">${selected.map(g=>`<li>
       <a ${g.linked?`href="/players/analysis/?player=${encodeURIComponent(p.id)}&amp;game=${encodeURIComponent(g.mid)}"`:`href="https://www.fotmob.com/match/${encodeURIComponent(g.mid)}" rel="noopener" target="_blank"`}><small>${esc(g.date)} · ${esc(g.league)}</small><b>${esc(g.opponent)} ${g.linked?'›':'↗'}</b></a>
       <span><small>${g.home==null?'–':g.home?'홈':'원정'}</small>${g.gf}–${g.ga}</span>
       <span class="${playing(g)?'played':''}">${esc(g.role)}<small>${playing(g)&&g.min!=null?g.min+'분':''}</small></span>
       <span>${playing(g)?`${display(g.goal)}골 ${display(g.assist)}도움<small>평점 ${display(g.rating)}</small>`:'–'}</span>
     </li>`).join('')}</ul>`:empty('조건에 맞는 경기가 없습니다.')}</section>`
 }
 // Only add detailed stats to matching fixtures in the selected club and season.
 async function averages(host){
   const p=players.find(row=>row.id===host.dataset.player)
   const period=host.dataset.period
   if(!p||!window.ccAverages161)return
   if(!p.extraStats){
     p.extraStats=fetch('/records/players/'+encodeURIComponent(p.id)+'/games135.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
       .then(r=>r.ok?r.json():null).then(book=>{
         if(book?.version!==1||book.id!==p.id||!Array.isArray(book.games))throw Error()
         return new Map(book.games.map(g=>[g.id,g]))
       }).catch(()=>{delete p.extraStats;return null})
   }
   const archive=await p.extraStats
   if(!host.isConnected)return
   const [team,season]=period.split('@')
   const games=p.games.filter(g=>key(g)===period&&playing(g)&&matchesScope(g)).map(g=>{
     const row=archive?.get(g.mid)
     if(row&&key(row)===period&&row.date===g.date&&row.status===g.role&&row.score===g.gf+'–'+g.ga)return row
     return {id:g.mid,date:g.date,season,team,status:g.role,stats:{minutes:g.min,goals:g.goal,assists:g.assist,rating:g.rating}}
   })
   const info=window.ccAverages161.profile(games,p.pos,team,season)
   if(!info)return
   window.ccAverages161.renderProfile(host,info,p.pos,false,scopes[scope()])
   host.hidden=false
 }
 function profile(){
   const p=players.find(p=>p.id===value('player'))||players.find(p=>p.id==='lee-kang-in')||players[0]
   if(value('player')&&p.id!==value('player'))return '<section><p>해당 선수의 기록이 없습니다.</p><a href="?view=rank">선수 목록 보기 ›</a></section>'
   const periods=[...new Set([p.active,...p.games.map(key),...Object.keys(p.totals).sort((a,b)=>b.split('@')[1].localeCompare(a.split('@')[1]))])]
   const period=periods.includes(value('period'))?value('period'):p.active
   const {games,raw,numbers,origin,asof}=seasonStats(p,period)
   const columns=['출전','득점','도움']
   const diff=games.length&&numbers[0]!=null&&raw.some((v,i)=>v!==numbers[i])
   const source={season:'풋몹 시즌 합계',competition:'대회별 합계',games:'확인된 경기 기준',league:'정규리그 합계'}
   return `<section>
     <div class="filters">${select('player','선수',players.map(x=>[x.id,x.name+' · '+x.club]),p.id)}
     ${select('period','시즌 · 소속팀',periods.map(k=>{
       const [tid,y]=k.split('@')
       return [k,year(y)+' · '+club(p,tid)]
     }),period)}${filter()}</div>
     <h2>${esc(p.name)} <small>${esc(club(p,period.split('@')[0]))} · ${year(period.split('@')[1])}</small></h2>
     <a class="fixture107" href="/watch/?view=week&amp;player=${encodeURIComponent(p.id)}">${esc(p.name)} 7일 중계 일정 ›</a>
     <p>${[source[origin],explanation(),scope()==='league'&&origin==='league'&&p.id==='son-heung-min'?'도움은 MLS 공식 집계 기준입니다.':''].filter(Boolean).join(' · ')}</p>
     <div class="totals">${numbers.map((n,i)=>`<div>${columns[i]}<b>${display(n)}</b></div>`).join('')}</div>
     ${games.length?`<p>경기별 내역 ${games.length}건 · ${['선발','교체','출전','벤치','명단 제외'].map(s=>[s,games.filter(g=>g.role===s).length]).filter(([,n])=>n).map(([s,n])=>(s==='출전'?'유형 미확인':s)+' '+n).join(' · ')}</p>`:''}
     ${diff?`<p class="note">경기별로 확인된 기록은 ${raw[0]}경기 ${display(raw[1])}골 ${display(raw[2])}도움입니다. 월별·상대별 통계는 이 내역으로 계산했어요.</p>`:''}
     <p>${esc(asof)} 기준 · ‘–’는 기록 미확인</p>
     </section>${games.some(playing)?'<section id="averages161" data-player="'+esc(p.id)+'" data-period="'+esc(period)+'" hidden></section>':''}
     ${chart(games)}${move(p)}${opponents(games)}${coaching(p,games)}${details(p,games)}`
 }
 function form(){
   const rows=[]
   for(const p of players){
     const games=p.current.filter(g=>g.rating!=null&&playing(g))
     if(games.length<6)continue
     const latest=avg(games.slice(0,3)),prior=avg(games.slice(3,6))
     rows.push({p,latest,prior,delta:Math.round(100*(latest-prior))/100})
   }
   const down=value('direction')==='down'
   const filtered=rows.filter(r=>down?r.delta<0:r.delta>0).sort((a,b)=>down?a.delta-b.delta:b.delta-a.delta)
   return `<section><h2>최근 경기력 변화</h2>
     <p>현 소속팀의 이번 시즌 경기 중 평점이 있는 최근 3경기와 직전 3경기를 비교했어요. 6경기를 채운 선수는 ${rows.length}명입니다.</p>
     <div class="filters">${select('direction','평점 변화',[['','상승 순위'],['down','하락 순위']],value('direction'))}</div>
     ${filtered.length?`<table><thead><tr><th>순위</th><th>선수</th><th>직전 3</th><th>최근 3</th><th>변화</th></tr></thead>
     <tbody>${filtered.map(({p,latest,prior,delta},i)=>`<tr><td>${i+1}</td><td>${name(p,p.club)}</td><td>${fixed(prior)}</td><td>${fixed(latest)}</td><td class="key">${down?'':'+'}${fixed(delta)}</td></tr>`).join('')}</tbody></table>`:empty('해당 선수가 없습니다.')}</section>`
 }
 function xi(){
   const shift=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)
   const monthly=value('range')==='month'
   const months=[...new Set([day.slice(0,7),...players.flatMap(p=>p.games.filter(g=>g.team===p.team).map(g=>g.month))])].sort().reverse().slice(0,12)
   const periods=monthly?months.map(m=>[m,m]):Array.from({length:8},(_,i)=>{
     const end=shift(day,-7*i)
     return [end,shift(end,-6)+' ~ '+end]
   })
   const end=periods.some(([v])=>v===value('when'))?value('when'):periods[0][0]
   const cutoff=monthly?90:45
   const picks=[]
   for(const p of players){
     const rows=p.games.filter(g=>g.team===p.team&&playing(g)&&g.rating!=null&&(monthly?g.month===end:g.date<=end&&g.date>=shift(end,-6)))
     const min=total(rows,'min')
     if(min>=cutoff)picks.push({p,min,r:avg(rows)})
   }
   picks.sort((a,b)=>b.r-a.r||b.min-a.min)
   const lines=[['FW',3,'공격수'],['MF',3,'미드필더'],['DF',4,'수비수'],['GK',1,'골키퍼']]
   return `<section><h2>${monthly?'월간':'주간'} 베스트 11</h2>
     <div class="filters">${select('range','선정 단위',[['','주간'],['month','월간']],value('range'))}${select('when','기간',periods,end)}</div>
     <p>현 소속팀에서 평점을 받은 경기의 출전 시간이 합계 ${cutoff}분 이상인 선수 중 포지션별 평균 평점이 높은 순으로 뽑았어요. 동점이면 더 오래 뛴 선수가 앞섭니다.</p>
     <div class="field">${lines.map(([pos,n,label])=>{
       const list=picks.filter(x=>x.p.pos===pos)
       return `<div aria-label="${label}" role="group">${Array.from({length:n},(_,i)=>{
         const pick=list[i]
         return pick?`<a href="${esc(link({player:pick.p.id}))}"><b>${fixed(pick.r)}</b>${esc(pick.p.name)}<small>${pick.min}분</small></a>`:`<span>${label}<small>선정 자료 없음</small></span>`
       }).join('')}</div>`
     }).join('')}</div>
     <p>4-3-3 기준입니다. ${players.some(p=>p.pos==='GK')?'':'등록된 골키퍼가 없어 골키퍼 자리는 비워 뒀어요.'} 자격을 갖춘 선수가 부족한 포지션은 빈자리로 남습니다.</p></section>`
 }

 function hidden(){
   try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}
 }
 function render(){
   if(!players.length)return
   params=new URLSearchParams(location.search)
   if(!revealed&&hidden()){
     root.innerHTML='<section><h2>경기 결과를 숨기고 있어요</h2><p>시즌 기록에는 최근 경기 결과가 포함됩니다.</p><button id="reveal">이 페이지에서만 결과 보기</button></section>'
     return
   }
   const view=value('player')?'player':Object.hasOwn(views,value('view'))?value('view'):'rank'
   root.innerHTML=`<nav aria-label="데이터센터 메뉴">${Object.entries(views).map(([id,label])=>`<a href="${esc(link({view:id,...(['rank','player'].includes(id)?selectedScope():{})}))}" ${view===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav>`+
     ({rank:ranking,player:profile,form,xi})[view]()
   const host=document.getElementById('averages161')
   if(host)averages(host)
 }
 root.addEventListener('change',e=>{
   if(e.target.id==='coach135'){
     if(e.target.value)params.set('coach',e.target.value)
     else params.delete('coach')
     history.replaceState(null,'',link(params));render()
     document.getElementById('coach135')?.focus({preventScroll:true});return
   }
   if(e.target.tagName!=='SELECT')return
   const id=e.target.id
   const reset={player:['period','month','role','oid','coach'],period:['month','role','oid','coach'],scope:['month','role','oid','coach'],range:['when']}
   for(const key of reset[id]||[])params.delete(key)
   if(e.target.value)params.set(id,e.target.value)
   else params.delete(id)
   history.replaceState(null,'',link(params))
   render()
   document.getElementById(id)?.focus({preventScroll:true})
 })
 root.addEventListener('click',e=>{
   if(e.target.id==='retry'){load();return}
   if(e.target.id==='reveal'){revealed=true;render();return}
   const anchor=e.target.closest('a[href^="?"]')
   if(!anchor||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   history.pushState(null,'',anchor.href)
   render()
   root.querySelector('[aria-current]')?.focus({preventScroll:true})
   window.scrollTo(0,0)
 })
 addEventListener('popstate',render)
 function privacy(){revealed=false;render()}
 document.addEventListener('cc-spoiler',privacy)
 addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')privacy()})
 addEventListener('pageshow',e=>{if(e.persisted)privacy()})
 async function load(){
   root.innerHTML='<p role="status">시즌 기록을 불러오는 중입니다.</p>'
   try{
     const supplement=fetch('/records/season135.json',{cache:'no-cache',signal:AbortSignal.timeout(4000)})
       .then(r=>r.ok?r.json():null).catch(()=>null)
     const data=await Promise.all(['/teams/data41/season47/ledger106.json','/records/analysis102/players.json','/teams/data41/season47/careers.json'].map(async path=>{
       const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(15000)})
       if(!r.ok)throw new Error()
       return r.json()
     }))
     const history=await supplement
     players=parse(...data,history?.version===1?history:null)
     if(players.length!==Object.keys(data[0]).length||!players.length)throw new Error()
     day=players.flatMap(p=>[p.day,p.games[0]?.date||'']).sort().pop()
     document.getElementById('asof').textContent=`선수 ${players.length}명 · 누적 경기 기록 ${players.reduce((n,p)=>n+p.games.length,0).toLocaleString('ko')}건 · ${day} 기준`
     render()
   }catch{
     players=[]
     root.innerHTML='<section><p role="alert">시즌 기록을 불러오지 못했습니다.</p><button id="retry">다시 시도</button></section>'
   }
 }
 load()
})()
