(()=>{
 'use strict'
 const state=window.ccSeason34,clubs=window.ccClubs30
 if(!state||!clubs)return
 const games={},days={},all=window.ccTables28?.rows,byLeague=window.ccLeagueData?.leagues||[]
 // The static catalogue describes a particular season. Preserve its slug,
 // colours and squad file across promotion, but never carry over its points.
 const catalogueYear=Number((window.ccTables28?.day||'2026-12-15').slice(0,4))
 const names={'eng.1':'프리미어리그','esp.1':'라리가','ger.1':'분데스리가','ita.1':'세리에 A','fra.1':'리그 1','kor.1':'K리그1','kor.2':'K리그2'}
 const nextSeason=s=>Number(s.season?.slice(0,4))>catalogueYear
 const clubURL=id=>/^club-\d+$/.test(id)?'/teams/?club='+id.slice(5):'/teams/'+id+'/'
 const clubName=i=>clubs[i].short||clubs[i].name
 const fmt=t=>t.slice(5,10).replace('-','.')
 const regular=r=>/^(?:\d+|regular)$/.test(r)
 const played=(id,cut='9999')=>Object.entries(games).filter(([,g])=>g[0]<cut&&g[3].length&&g.slice(1,3).includes(id)&&regular(g[5])).sort((a,b)=>a[1][0].localeCompare(b[1][0])).slice(-5)
 for(const [code,s] of Object.entries(state)){
  const sorted=Object.entries(s.table).sort((a,b)=>a[1][0]-b[1][0])
  const changed=nextSeason(s)
  if(!changed&&sorted.some(([id,r])=>!clubs[id]||clubs[id].code!==code||clubs[id].rank[1]>r[1]))continue
  if(changed){
   if(!sorted.length||sorted.some(([id])=>{
    const member=s.members?.[id]
    return !member?.[1]||!/^\d+$/.test(member[0])||(!Object.hasOwn(clubs,id)&&id!=='club-'+member[0])
   }))continue
   for(const [id] of sorted){
    const [tid,name]=s.members[id]
    const c=clubs[id]??={name,uid:'fotmob-'+tid,players:[],news:[],mark:['','navy'],source:'https://www.fotmob.com/teams/'+tid+'/overview'}
    c.rosterCode??=c.code
    c.code=code;c.league=names[code];c.last=null
   }
  }
  const list=Object.entries(s.games).sort((a,b)=>a[1][0].localeCompare(b[1][0]))
  Object.assign(games,s.games);days[code]=s.day
  for(const [id,rank] of sorted){
   const c=clubs[id]
   c.rank=rank.slice(0,4);c.form=rank[4];c.day=s.day
   c.next=list.filter(([,g])=>!g[3].length&&g.slice(1,3).includes(id)).slice(0,3).map(([mid,[t,a,b]])=>[t+':00+09:00',clubName(id===a?b:a),id===a?'홈':'원정',mid])
   const recent=played(id).at(-1)
   if(recent){
    const [mid,[t,a,b,y]]=recent
    c.last=[mid,t,clubName(a)+' '+y.join(' – ')+' '+clubName(b)]
   }
  }
  const l=byLeague.find(g=>g.id===code)
  if(l){
   const toRow=([k,[t,a,b,y,,r]])=>[y.length?fmt(t):t,clubName(a),clubName(b),...(!y.length?[null,null]:y),regular(r)?'':'PO',k]
   l.next=list.filter(([,g])=>!g[3].length).map(toRow)
   const po=changed?[]:l.results.filter(r=>/^po/.test(r[6]))
   l.results=[...po,...list.filter(([,g])=>g[3].length).reverse().map(toRow)].slice(0,25)
   l.resultsChecked=l.checked=s.day
   if(all?.[code]){
    const base=all[code]
    all[code]=sorted.map(([id,r],i)=>{
     const row=base.find(v=>v[5]===clubs[id].uid)
     const c=clubs[id]
     return [row?.[0]||clubName(id),r[1],r[3],r[2],r[4],c.uid,...(row?row.slice(6,8):c.mark),changed?'':base[i][8]]
    })
    l.table=all[code].slice(0,5).map(r=>r.slice(0,4))
   }
  }
 }
 for(const [id,c] of Object.entries(clubs)){
  const s=state[c.code]
  if(s&&days[c.code]&&nextSeason(s)&&!Object.hasOwn(s.table,id)){
   c.departed=true;c.next=[];c.last=null;c.form=''
  }
 }
 function club(main,id){
  const c=clubs[id],box=main.querySelector('.season33')
  if(c?.departed&&box){box.hidden=true;return}
  if(!c?.day||!box)return
  const r=state[c.code].table[id]
  const panel=box.querySelector('.pairs33')
  const half=label=>{const d=document.createElement('div');d.className='half33';const h=document.createElement('h3');h.textContent=label;d.append(h);return d}
  const section=(items,heading)=>{
   const d=half(heading)
   for(const [mid,[t,a,b,y]] of items){
    const opp=clubName(a===id?b:a),score=id===a?y:y.slice().reverse(),out=!y.length?'예정':score[0]===score[1]?'무':score[0]>score[1]?'승':'패'
    const row=document.createElement('a')
    row.href='/match/?game='+mid;row.className='row33'
    row.innerHTML='<time></time><span></span><b></b><strong></strong><em></em>'
    const [time,v,name,result,sign]=row.children
    time.dateTime=t+'+09:00';time.textContent=fmt(t);v.textContent=a===id?'홈':'원정'
    if(window.ccMark)name.innerHTML=ccMark.match(opp)
    name.append(opp);result.textContent=y.length?score.join(' – '):t.slice(11,16);sign.dataset.out=sign.textContent=out
    d.append(row)
   }
   return d
  }
  const next=c.next.filter(([t])=>Date.parse(t)>Date.now()).map(v=>[v[3],games[v[3]]])
  const nodes=nextSeason(state[c.code])?[]:Array.from(panel.children).filter(e=>e.querySelector('h3')?.textContent.includes('플레이오프'))
  if(next.length)nodes.unshift(section(next,'다음 경기'))
  if(played(id).length)nodes.push(section(played(id).reverse(),'최근 리그 5경기'))
  panel.replaceChildren(...nodes)
  box.querySelectorAll('.numbers33 strong').forEach((e,i)=>e.textContent=r[i+5])
  const f=box.querySelector('.form33')
  f.setAttribute('aria-label','최근 5경기 '+r[4])
  f.hidden=!r[4]
  f.querySelectorAll('i').forEach((e,i)=>e.dataset.out=e.textContent=r[4][i]||'')
  box.querySelector('.line33.fine span').textContent=c.day.replaceAll('-','.')+' 기준'
  const near=box.querySelector('.near33')
  near.querySelectorAll('a[href^="/teams/"]').forEach(e=>e.remove())
  for(const [i,rank] of Object.entries(state[c.code].table).sort((a,b)=>b[1][0]-a[1][0])){
   if(i===id||Math.abs(r[0]-rank[0])>2)continue
   const a=document.createElement('a');a.href=clubURL(i);a.textContent=(rank[1]?rank[0]+'위　':'')+clubName(i);near.prepend(a)
  }
 }
 window.ccPulse={games,days,played,club,clubURL}
})()
