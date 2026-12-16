(()=>{
 'use strict'
 const el=id=>document.getElementById(id),root=el('hub39'),day=window.ccDay,api=window.ccLineups
 if(!root||!day||!api||el('domesticCups'))return
 const kr=root.dataset.mode==='kr',tabs=root.querySelector('.switch39'),list=el('games39'),filter=el('league39'),mine=el('mine39'),reload=el('refresh39')
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
 const kst=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
 const labels=['진행 중','오늘','예정','종료']
 let active=kr?1:0,only=new URLSearchParams(location.search).get('mine')==='1',prev='',limit=12,loaded=false
 const known=new Map(),highlights=new Map()
 const important=e=>['득점','자책골','PK 득점','교체','퇴장','경고 누적 퇴장'].includes(e[3])
 const kind=e=>e[3]==='교체'?'sub':e[3].includes('퇴장')?'red':'goal'
 const describe=e=>e[0]+(e[1]?'+'+e[1]:'')+'′ '+e[3]
 const eventKey=e=>JSON.stringify(e.slice(0,5))
 const announcements=node('div',null,'announce46')
 announcements.setAttribute('role','status');announcements.setAttribute('aria-atomic','true')
 list.before(announcements)
 function observe(items){
  const messages=[]
  for(const [key,r] of items){
   if(!day.live(r)||window.ccSpoiler?.protects(key,r))continue
   const events=(r.fastEvents?.length?r.fastEvents:r.events||[]).filter(important)
   const old=known.get(key),keys=events.map(eventKey)
   const fresh=old?events.filter(e=>!old.has(eventKey(e))):[]
   if(fresh.length){
    const last=fresh.at(-1)
    highlights.set(key,{until:Date.now()+45000,id:eventKey(last)})
    messages.push(r.names[last[2]]+' '+describe(last)+' '+last[4])
   }
   known.set(key,new Set([...(old||[]),...keys]))
  }
  if(messages.length)announcements.textContent=messages.join(' · ')
 }
 function section(text,items){
  const group=node('section',null,'group39')
  group.append(node('h2',text))
  for(const pair of items){
   const [k,r]=pair,a=day.card(pair)
   const box=node('article',null,'game39')
   box.append(a)
   const history=r.fastEvents?.length?r.fastEvents:r.events?.filter(e=>r.complete||!e[3].includes('득점')&&e[3]!=='자책골')||[]
   const last=history.filter(important).at(-1)||history.at(-1)
   if(last&&r.state!=='pre'){
    const line=node('div',null,'last43')
    const action=important(last)?kind(last):'card'
    line.dataset.action=action
    const who=last[3]==='교체'&&last[5]?last[5]+' → '+last[4]:last[4]
    line.append(node('b',describe(last)),node('span',r.names[last[2]]+(who?' · '+who:'')))
    if(day.live(r)){
     const h=highlights.get(k)
     if(h&&h.until>Date.now()&&h.id===eventKey(last)){
      box.dataset.change=action
      const tag=node('small','새 소식','new46')
      line.prepend(tag)
      setTimeout(()=>{tag.remove();delete box.dataset.change},h.until-Date.now())
     }
    }
    a.append(line)
   }
   if(r.kr.length){
    a.querySelector('.who38')?.remove()
    for(const p of r.kr){
     const stat=r.stats.find(x=>x[1]===p[1]),line=node('div',null,'player39')
     const who=node('a',p[2]+' ↗')
     if(/^(atlas\/)?[a-z0-9-]+$/.test(p[4]))who.href='/players/'+p[4]+'/'
     const values=[p[5],stat?.[4]!=null?stat[4]+'분':'',stat?.[8]?stat[8]+'골':'',stat?.[9]?stat[9]+'도움':''].filter(Boolean)
     line.append(who,node('span',values.join(' · ')))
     if(stat?.[3])line.append(node('b','평점 '+stat[3].toFixed(1)))
     box.append(line)
    }
   }
   if(!a.querySelector('.stale44')&&r.checked)box.append(node('small',day.stamp(r)))
   group.append(box)
  }
  list.append(group)
 }
 const brief=node('section',null,'digest46')
 if(kr)root.querySelector('.hero39').after(brief)
 function digest(records,today){
  const yesterday=new Date(Date.parse(today+'T00:00Z')-86400000).toISOString().slice(0,10)
  const todayGames=records.filter(([,r])=>r.t.startsWith(today)).sort((a,b)=>a[1].t.localeCompare(b[1].t))
  const prev=records.filter(([,r])=>r.t.startsWith(yesterday)&&r.state==='post')
  const next=records.find(([,r])=>r.state==='pre'&&r.t.slice(0,10)>today)
  function build(items){
   const picks=[]
   for(const [k,r] of items){
    for(const p of r.kr){
     const stats=r.stats.find(v=>v[1]===p[1]),opp=r.names[1-p[0]]
     const status=p[5]||'명단 대기'
     const state=day.live(r)?'진행 중':day.waiting(r)?'확인 중':r.state==='post'?'종료':r.t.slice(11,16)
     const statsLine=[status,stats?.[4]!=null?stats[4]+'분':'',stats?.[8]?stats[8]+'골':'',stats?.[9]?stats[9]+'도움':''].filter(Boolean)
     const line=node('a',null,'drow46');line.href=day.href(k,r)
  line.dataset.kick=r.t;line.dataset.phase=r.state;line.dataset.roster=p[4]
     const main=node('span');main.append(node('b',p[2]),node('small',opp+'전'))
     line.append(node('time',state),main,node('span',statsLine.join(' · ')))
     if(day.live(r))line.dataset.live='yes'
     picks.push({line,weight:(stats?.[8]||0)*3+(stats?.[9]||0)*2+(stats?.[4]||0)/180})
    }
   }
   return picks
  }
  const now=build(todayGames),last=build(prev).sort((a,b)=>b.weight-a.weight)
  const expanded=brief.querySelector('details[open]')?.parentElement.dataset.group
  brief.replaceChildren()
  const head=node('div',null,'digestHead46')
  head.append(node('h2','해외파 브리핑'),node('small',today.slice(5).replace('-','.')+' · 한국시간'))
  brief.append(head)
  function group(title,items){
   const section=node('div',null,'digestGroup46')
   section.dataset.group=title
   section.append(node('strong',title))
   for(const item of items.slice(0,3))section.append(item.line)
   if(items.length>3){
    const more=node('details');more.open=expanded===title;more.append(node('summary','나머지 '+(items.length-3)+'명 보기'))
    for(const item of items.slice(3))more.append(item.line)
    section.append(more)
   }
   brief.append(section)
  }
  if(now.length)group('오늘 소속팀 경기 · '+now.length+'명',now)
  else{
   brief.append(node('p','오늘 등록된 소속팀 경기가 없습니다.'))
   if(next)group('다음 경기 · '+next[1].t.slice(5,10).replace('-','.'),build([next]))
  }
  if(last.length)group('어제 결과 · '+last.length+'명',last)
  else brief.append(node('p','어제 확인된 경기 결과가 없습니다.'))
  brief.hidden=!records.length
 }
 function render(force=false){
  const feed=day.shortlist(),today=kst()
  const data=[...feed.on,...feed.waiting,...feed.next,...feed.recent].filter(([,r])=>!kr||r.kr.length)
  const leagues=[...new Set(data.map(([,r])=>r.league))].sort((a,b)=>a.localeCompare(b,'ko'))
  if(filter.dataset.names!==JSON.stringify(leagues)){
   const old=filter.value
   filter.replaceChildren(new Option('전체 대회',''),...leagues.map(x=>new Option(x,x)))
   if(leagues.includes(old))filter.value=old
   filter.dataset.names=JSON.stringify(leagues)
  }
  const records=data.filter(([,r])=>(!filter.value||filter.value===r.league)&&(!only||day.favorite(r)))
  observe(records)
  const sets=[records.filter(([,r])=>day.live(r)),records.filter(([,r])=>r.t.startsWith(today)).sort((a,b)=>a[1].t.localeCompare(b[1].t)),records.filter(([,r])=>r.state==='pre'&&Date.parse(r.t+':00+09:00')>Date.now()),records.filter(([,r])=>r.state==='post')]
  const delayed=active===0?records.filter(pair=>feed.waiting.includes(pair)):[]
  const show=sets[active],suggest=active===0&&!show.length&&!delayed.length?sets[2].slice(0,3):[]
  const stamp=kr?JSON.stringify([today,records.map(([key,r])=>[key,r.t,r.checked,day.status(r),r.kr,r.score])]):''
  if(kr&&brief._stamp!==stamp){digest(records,today);brief._stamp=stamp}
  const signature=JSON.stringify([today,loaded,active,filter.value,only,limit,sets.map(v=>v.length),show,suggest,delayed,records.map(([,r])=>day.status(r))])
  if(prev===signature&&!force)return
  prev=signature
  el('day39').textContent=today.replaceAll('-','.')+'　한국시간'
  Array.from(tabs.children).forEach((b,i)=>{b.textContent=labels[i]+' '+sets[i].length;b.setAttribute('aria-pressed',active===i)})
  mine.setAttribute('aria-pressed',only);mine.textContent=(only?'★':'☆')+' 관심 경기'
  list.replaceChildren();el('more39').replaceChildren()
  const ready=api.records()._meta||data.length
  el('status39').textContent=!loaded&&!ready?'경기 기록을 확인하고 있습니다.':!ready?'데이터를 불러오지 못했어요. 새로고침해 주세요.':!show.length?(only?'조건에 맞는 관심 경기가 없습니다.':active===0?'현재 확인된 진행 중 경기가 없습니다.':'선택한 조건에 맞는 경기가 없습니다.'):(kr?'해외파 소속팀':'경기')+' '+show.length+'건 · '+(active===3?'최근 5일':'한국시간 기준')
  if(!ready)return
  if(delayed.length&&!show.length)el('status39').textContent='최신 기록을 기다리고 있어요.'
  if(suggest.length)section('다음 킥오프',suggest)
  else if(!delayed.length&&!show.length&&only){
   const link=node('a','내 경기 일정과 관심 설정 →');link.href='/my/';list.append(link)
  }
  let group=[],last=''
  for(const p of show.slice(0,limit)){
   const date=p[1].t.slice(0,10).replaceAll('-','.')
   if(date!==last&&group.length){section(last,group);group=[]}
   last=date;group.push(p)
  }
  if(group.length)section(last,group)
  if(delayed.length)section('갱신 대기 · '+delayed.length+'경기',delayed)
  if(limit<show.length){
   const b=node('button','경기 더 보기 · '+(show.length-limit))
   b.onclick=()=>{limit+=12;render()};el('more39').append(b)
  }
 }
 labels.forEach((label,i)=>{const b=node('button',label);b.onclick=()=>{active=i;limit=12;render()};tabs.append(b)})
 mine.onclick=()=>{only=!only;limit=12;render()}
 filter.onchange=()=>{limit=12;render()}
 reload.onclick=async()=>{
  reload.disabled=true;reload.textContent='확인 중'
  try{await Promise.allSettled([api.refresh(),window.ccLive?.tick(true)]);render(true)}
  finally{reload.disabled=false;reload.textContent='새로고침'}
 }
 for(const e of ['cc-day','cc-live-tick','cc-fixtures67','cc-clubs','cc-favorites'])document.addEventListener(e,()=>render())
 api.ready.then(()=>{loaded=true;render()})
 setInterval(()=>{if(!document.hidden)render()},60000)
 render()
})()
