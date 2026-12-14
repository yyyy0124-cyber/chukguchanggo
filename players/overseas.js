(()=>{"use strict";
function render(players,id,sort='default',pos='all'){
 const h=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const href=v=>/^https:\/\/[a-z0-9.-]+\//i.test(v)?h(v):'#'
 const fmt=d=>h(d).replace(/-/g,'.')
 const apps=p=>p.starts+p.subs, points=p=>p.goals+p.assists
 const go=p=>'/players/'+h(p.id)+'/'
 const p=players.find(x=>x.id===id)
 const names={FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}
 const feed=(a,hub=false)=>a.map(({name,date,url,source,title})=>`<a class="story" href="${href(url)}" target="_blank" rel="noopener noreferrer"><small>${hub?'<b>'+h(name)+'</b> · ':''}${fmt(date)}　${h(source)}</small><strong>${h(title)} <i>↗</i></strong></a>`).join('')
 if(!p){
  const list=players.filter(x=>pos==='all'||x.pos===pos)
  if(sort==='ga')list.sort((a,b)=>points(b)-points(a)||b.goals-a.goals)
  if(sort==='apps')list.sort((a,b)=>apps(b)-apps(a)||b.starts-a.starts)
  if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b,'ko'))
  return `<div class="box roster"><div class="row top"><span>선수 / 소속팀</span><span>출전</span><span>골</span><span>도움</span><span>공격P</span></div>${list.map(x=>`<a class="row" href="${go(x)}"><span><strong>${h(x.name)}</strong> <em>${h(x.pos)}</em><small>${h(x.club)}</small></span><span>${apps(x)}</span><span>${x.goals}</span><span>${x.assists}</span><b>${points(x)}</b></a>`).join('')}</div><p class="note">공격P = 골 + 도움　·　선수 이름을 누르면 선발·교체 내역과 소식이 열려요.</p><h2>최근 소식</h2><div class="box">${feed(list.flatMap(x=>x.news.map(n=>({...n,name:x.name}))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,16),true)}</div>`
 }
 const g=p.latest
 return `<section class="hero"><small>${h(p.league)}　/　${h(p.season)} 정규리그</small><h1>${h(p.name)} <em>${names[p.pos]}</em></h1><p>${h(p.club)}</p><div class="metrics">${[['출전',apps(p)],['골',p.goals],['도움',p.assists],['공격포인트',points(p)]].map(([label,value])=>`<div>${label}<strong>${value}</strong></div>`).join('')}</div><div class="split">선발 ${p.starts}경기　·　교체 출전 ${p.subs}경기${p.minutes==null?'':'　·　'+p.minutes.toLocaleString('ko-KR')+'분'}</div></section>
 <div class="line"><small>기록 기준 ${fmt(p.checked)}</small><details><summary>집계 기준과 출처</summary><p>소속팀 정규리그만 합산해요. 컵대회·플레이오프·대표팀 경기는 제외하고, 득점과 도움을 더해 공격포인트를 계산해요. ${p.id==='son-heung-min'?'도움은 MLS 공식 집계를 따릅니다.':''}</p>${p.sources.map(([label,url])=>`<a href="${href(url)}" target="_blank" rel="noopener noreferrer">${h(label)} ↗</a>`).join(' ')}</details></div>
 <div id="fx-slot"></div>
 ${g?`<h2>최근 소속팀 경기</h2><div class="box game"><small>${fmt(g.date)} · ${h(g.competition||p.league)} · 소속팀 점수 먼저</small><div><strong>${h(p.club)}</strong><b>${h(g.score)}</b><strong>${h(g.opponent)}</strong></div><span>${h(p.name)}　${h(g.status)}</span></div>`:''}
 <h2>${h(p.name)} 소식</h2><div class="box">${feed(p.news)}</div>`
}
(function start(){
 const root=document.getElementById('results'),id=root.dataset.id,sort=document.getElementById('order'),filter=document.getElementById('position')
 let data,at=0,previous=''
 const paint=()=>{if(data)root.innerHTML=render(data.players,id,sort?.value,filter?.value)}
 for(const el of [sort,filter])el?.addEventListener('change',paint)
 async function refresh(){
 if(Date.now()-at<900000||document.hidden)return
 at=Date.now()
 try{
 const r=await fetch('/players/overseas.json',{cache:'no-cache'})
 if(!r.ok)throw Error()
 const value=await r.text(),json=JSON.parse(value),ps=json.players
 if(!Array.isArray(ps)||ps.length!==13||new Set(ps.map(p=>p.id)).size!==ps.length||!ps.every(p=>/^[a-z-]+$/.test(p.id)&&Array.isArray(p.news)&&p.news.length&&[p.starts,p.subs,p.goals,p.assists,p.minutes??0].every(n=>Number.isInteger(n)&&n>=0))||(id!=='korean'&&!ps.some(p=>p.id===id)))throw Error()
 if(value!==previous){const next=render(ps,id,sort?.value,filter?.value);root.innerHTML=next;data=json;previous=value;document.dispatchEvent(new CustomEvent("cc-players",{detail:ps}))}
 document.getElementById('notice').hidden=true
 if(sort){sort.disabled=filter.disabled=false;document.getElementById('date').textContent=ps.map(x=>x.checked).sort().pop().replace(/-/g,'.')}
 }catch(e){at=0;document.getElementById('notice').hidden=false}
 }
 refresh()
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,900000)
})();})();