// Compute a provisional table from an unchanged finished-match snapshot.
(()=>{
 'use strict'
 function project(base,fixtures,updates){
  const rows=base.map(([id,played,pts,gd],i)=>({id,played,pts,gd,rank:i+1,added:0}))
  const byId=new Map(rows.map(x=>[x.id,x])),seen=new Set(),included=[]
  for(const [key,r] of updates){
   const g=fixtures[key]
   if(!g||seen.has(key)||g[3]?.length||!/^(?:\d+|regular)$/.test(g[4])||g[0]!==r.t||g[1]!==r.a||g[2]!==r.b||g[1]===g[2])continue
   if(!['in','post'].includes(r.state)||!Array.isArray(r.score)||r.score.length!==2||!r.score.every(x=>/^\d{1,2}$/.test(x)))continue
   const delta=Number(r.score[0])-Number(r.score[1])
   for(const [id,d] of [[r.a,delta],[r.b,-delta]]){
    const row=byId.get(id)
    if(!row)continue
    row.played++;row.gd+=d;row.pts+=d>0?3:d===0?1:0;row.added++
   }
   if(byId.has(r.a)||byId.has(r.b))included.push([key,r])
   seen.add(key)
  }
  rows.sort((a,b)=>b.pts-a.pts||b.gd-a.gd||a.rank-b.rank)
  return {rows,included}
 }
 if(typeof module!=='undefined'&&module.exports){module.exports=project;return}
 window.ccProjectTable97=project
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
 let context,official=false,all=false
 function draw(){
  if(!context||!context.root.isConnected)return
  const {root,code,base,fixtures,clubs}=context
  const live=window.ccDay?.shortlist()
  if(!live)return
  const updates=[...live.on,...live.recent].filter(([,r])=>r.c===code)
  const {rows,included}=project(base,fixtures,updates)
  const sig=JSON.stringify([official,all,included.map(([key,r])=>[key,r.score,r.state])])
  if(sig===context.sig)return
  context.sig=sig
  root.classList.toggle('show48',!!included.length&&!official)
  let area=root.querySelector('.projection48')
  if(!area){area=el('section','','projection48');root.prepend(area)}
  area.replaceChildren()
  if(!included.length){
   area.append(el('small','진행 중인 순위 반영 경기가 없습니다.'))
   return
  }
  const toggle=el('button',official?'예상 순위 보기':'기존 순위 보기')
  toggle.type='button';toggle.onclick=()=>{official=!official;draw()}
  const head=el('div','','switch48')
  head.append(el('b',included.some(([,r])=>r.state==='in')?'진행 중 · 예상 순위':'경기 종료 · 순위 반영 대기'),toggle)
  area.append(head)
  if(official)return
  for(const [k,r] of included){
   const a=el('a',r.names[0]+'  '+r.score.join(' – ')+'  '+r.names[1]+(r.state==='in'?' · 진행 중':' · 종료'),'score48')
   a.href=ccDay.href(k,r);area.append(a)
  }
  area.append(el('small','현재 점수로 종료 시 · 승점, 득실차, 기존 순위순으로 계산해 공식 순위와 다를 수 있어요.'))
  const table=el('div','','moveTable48')
  const header=el('div')
  for(const label of ['순위','구단','경기','득실','승점'])header.append(el('small',label))
  table.append(header)
  const unranked=base.every(r=>r[1]===0)
  rows.forEach(({id,rank,played,gd,pts,added},i)=>{
   const delta=unranked?0:rank-i-1,[name,slug]=clubs(id)
   const row=el(slug?'a':'div')
   if(slug)row.href=window.ccPulse?.clubURL?.(slug)||'/teams/'+slug+'/'
   row.dataset.involved=String(!!added)
   const pos=el('b',i+1)
   if(delta){
    const diff=el('small',(delta>0?'▲':'▼')+Math.abs(delta),delta>0?'gain48':'drop48')
    pos.append(diff)
   }
   const club=el('span')
   if(window.ccMark?.match)club.innerHTML=ccMark.match(name)
   club.append(document.createTextNode(window.ccKo44?.(name)||name))
   row.append(pos,club,el('span',played),el('span',(gd>0?'+':'')+gd),el('b',pts))
   table.append(row)
  })
  table.classList.toggle('full48',all)
  const expand=el('button',all?'상위 5팀과 반영 구단만':'전체 '+rows.length+'팀 보기')
  expand.type='button';expand.setAttribute('aria-expanded',String(all))
  expand.onclick=()=>{all=!all;draw()}
  area.append(table,expand)
 }
 window.ccProject48=(root,code,cup,group)=>{
  if(context?.code!==code){official=false;all=false}
  context=null;root.classList.remove('show48')
  const state=window.ccSeason34?.[code]
  if(!cup&&!state)return
  const base=cup?group:Object.entries(state.table).sort((a,b)=>a[1][0]-b[1][0]).map(([id,v])=>[id,...v.slice(1,4)])
  const fixtures=Object.create(null)
  if(cup){
   for(const [t,a,b,s,r,u] of cup.games)fixtures[u.split('#')[1]]=[t,a,b,s,code==='130'&&r==='regular'?1:r]
  }else{
   for(const [key,[t,a,b,s,,r]] of Object.entries(state.games))fixtures[key]=[t,a,b,s,r]
  }
  const clubs=id=>cup?cup.teams[id]:[ccClubs30[id].short||ccClubs30[id].name,id]
  context={root,code,base,fixtures,clubs}
  draw()
 }
 for(const event of ['cc-live-tick','cc-day'])document.addEventListener(event,draw)
 setInterval(()=>{if(!document.hidden)draw()},60000)
})()
