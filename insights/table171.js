// All rows, including the highlighted club, come from the same league refresh.
;(()=>{
 'use strict'
 const {el,card,note,button,load,protect}=window.cc103
 const main=document.querySelector('#center103'),root=main.querySelector('#body103')
 const code=main.dataset.code,team=new URL(location.href).searchParams.get('team')
 async function show(){
  const data=await load('/teams/data41/overseas166.json')
  const snapshots=Object.values(data).filter(d=>d.league===code&&d.table?.length===d.total)
   .sort((a,b)=>b.day.localeCompare(a.day))
  const latest=snapshots[0]
  if(!latest||!latest.total)throw Error('Missing league table')
  const {table,links,day,season}=latest
  const view=el('table',null,'league171')
  const title=main.querySelector('h1').textContent
  view.setAttribute('aria-label',title)
  const head=view.createTHead().insertRow()
  for(const label of ['순위','구단','경기','승','무','패','득점','실점','득실차','승점']){
   const th=el('th',label);th.scope='col';head.append(th)
  }
  const body=view.createTBody()
  let current
  for(const [pos,id,name,played,w,d,l,gd,pts,gf,ga] of table){
   const tr=body.insertRow(),slug=links?.[id]
   const label=el('th');label.scope='row'
   if(slug&&/^[a-z0-9-]+$/.test(slug)){
    const a=el('a',name);a.href='/teams/'+slug+'/'
    label.append(a)
   }else label.textContent=name
   tr.dataset.team=id
   tr.append(el('td',pos),label)
   for(const stat of [played,w,d,l,gf,ga,gd>0?'+'+gd:gd,pts])tr.append(el('td',stat))
   if(team&&(team===id||team===slug)){
    current=tr
    tr.setAttribute('aria-current','true')
    tr.tabIndex=-1
   }
  }
  const panel=card(title,note(season.replace('/20','/')+' 시즌 · '+day.replaceAll('-','.')+' 기준'),view)
  panel.id='standings';panel.tabIndex=-1
  const source=el('a','FotMob 순위표 ↗','source171')
  source.href='https://www.fotmob.com/leagues/'+code+'/overview'
  source.target='_blank';source.rel='noopener noreferrer'
  panel.append(source)
  root.replaceChildren(panel)
  protect(panel)
  if(location.hash==='#standings')requestAnimationFrame(()=>{
   if(panel.hidden||document.activeElement!==document.body||location.hash!=='#standings')return
   const target=current||panel
   target.scrollIntoView({block:current?'center':'start',behavior:'instant'})
   target.focus({preventScroll:true})
  })
 }
 show().catch(()=>root.replaceChildren(note('순위표를 불러오지 못했어요.'),button('다시 불러오기',()=>location.reload())))
})()
