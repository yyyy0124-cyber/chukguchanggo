(()=>{
 'use strict'
 const el=id=>document.getElementById(id),root=el('hub39'),day=window.ccDay,api=window.ccLineups
 if(!root||!day||!api)return
 const kr=root.dataset.mode==='kr',tabs=root.querySelector('.switch39'),list=el('games39'),filter=el('league39'),mine=el('mine39'),reload=el('refresh39')
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
 const kst=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
 const labels=['진행 중','오늘','예정','종료']
 let active=kr?1:0,only=new URLSearchParams(location.search).get('mine')==='1',prev='',limit=12,loaded=false
 function section(text,items){
  const group=node('section',null,'group39')
  group.append(node('h2',text))
  for(const pair of items){
   const [k,r]=pair,a=day.card(pair)
   const box=node('article',null,'game39')
   box.append(a)
   const last=r.fastLast||r.events?.filter(e=>r.complete||!e[3].includes('득점')&&e[3]!=='자책골').at(-1)
   if(last&&r.state!=='pre'){
    const line=node('div',null,'last43')
    line.append(node('b',last[0]+(last[1]?'+'+last[1]:'')+'′ '+last[3]),node('span',r.names[last[2]]+' · '+last[4]))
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
   if(day.live(r)&&r.checked)box.append(node('small','한국시간 '+new Date(r.checked).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour12:false,hour:'2-digit',minute:'2-digit'})+' 확인'))
   group.append(box)
  }
  list.append(group)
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
  const sets=[records.filter(([,r])=>day.live(r)),records.filter(([,r])=>r.t.startsWith(today)).sort((a,b)=>a[1].t.localeCompare(b[1].t)),records.filter(([,r])=>r.state==='pre'&&Date.parse(r.t+':00+09:00')>Date.now()),records.filter(([,r])=>r.state==='post')]
  const delayed=active===0?records.filter(pair=>feed.waiting.includes(pair)):[]
  const show=sets[active],suggest=active===0&&!show.length&&!delayed.length?sets[2].slice(0,3):[]
  const signature=JSON.stringify([today,loaded,active,filter.value,only,limit,sets.map(v=>v.length),show,suggest,delayed])
  if(prev===signature&&!force)return
  prev=signature
  el('day39').textContent=today.replaceAll('-','.')+'　한국시간'
  Array.from(tabs.children).forEach((b,i)=>{b.textContent=labels[i]+' '+sets[i].length;b.setAttribute('aria-pressed',active===i)})
  mine.setAttribute('aria-pressed',only);mine.textContent=(only?'★':'☆')+' 관심 경기'
  list.replaceChildren();el('more39').replaceChildren()
  const ready=api.records()._meta||data.length
  el('status39').textContent=!loaded&&!ready?'경기 기록을 확인하고 있습니다.':!ready?'데이터를 불러오지 못했어요. 새로고침해 주세요.':!show.length?(only?'조건에 맞는 관심 경기가 없습니다.':active===0?'현재 확인된 진행 중 경기가 없습니다.':'선택한 조건에 맞는 경기가 없습니다.'):(kr?'해외파 소속팀':'경기')+' '+show.length+'건 · '+(active===3?'최근 5일':'한국시간 기준')
  if(!ready)return
  if(delayed.length){
   if(!show.length)el('status39').textContent='최신 기록을 기다리고 있어요.'
   section('갱신 대기 · '+delayed.length+'경기',delayed)
  }
  if(suggest.length)section('다음 킥오프',suggest)
  else if(!delayed.length&&!show.length&&only){
   const link=node('a','관심 선수·구단 선택 →');link.href='/?favorites=1';list.append(link)
  }
  let group=[],last=''
  for(const p of show.slice(0,limit)){
   const date=p[1].t.slice(0,10).replaceAll('-','.')
   if(date!==last&&group.length){section(last,group);group=[]}
   last=date;group.push(p)
  }
  if(group.length)section(last,group)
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
 for(const e of ['cc-day','cc-live-tick','cc-clubs','cc-favorites'])document.addEventListener(e,()=>render())
 api.ready.then(()=>{loaded=true;render()})
 setInterval(()=>{if(!document.hidden)render()},60000)
 render()
})()
