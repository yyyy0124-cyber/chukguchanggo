(()=>{"use strict";
function ranking(players,sort,pos,season,h,go,feed){
 const metrics={ga:['공격포인트',x=>x.goals+x.assists],apps:['출전',x=>x.starts+x.subs],goals:['골',x=>x.goals],assists:['도움',x=>x.assists],starts:['선발',x=>x.starts]}
 const list=players.filter(x=>(pos==='all'||x.pos===pos)&&(!season||season==='all'||x.season===season))
 const [label,value]=metrics[sort]||['이름',()=>0]
 const byName=(a,b)=>a.name.localeCompare(b.name,'ko')
 list.sort((a,b)=>value(b)-value(a)||byName(a,b))
 if(!list.length)return '<div class="box rank-empty">선택한 시즌과 포지션에 해당하는 선수가 없습니다. <button type="button" data-clear-rank>전체 보기</button></div>'
 const head=(key,name)=>`<span${sort===key?' class="picked"':''}>${name}</span>`
 const cell=(key,n)=>`<span${sort===key?' class="picked"':''}>${n}</span>`
 let rank=0
 const rows=list.map((x,i)=>{
 if(i===0||value(x)!==value(list[i-1]))rank=i+1
 const tied=i+1!==rank||(list[i+1]&&value(x)===value(list[i+1]))
 const number=sort==='name'?'':`<span class="place${rank<=3?' podium':''}" aria-label="${tied?'공동 ':''}${rank}위">${rank}</span>`
 return `<a href="${go(x)}" class="rank-row">${number}<span class="identity"><strong>${h(x.name)}</strong><small>${h(x.club)} · ${h(x.season)}</small></span>${cell(sort==='starts'?'starts':'apps',sort==='starts'?x.starts:x.starts+x.subs)}${cell('goals',x.goals)}${cell('assists',x.assists)}${cell('ga',x.goals+x.assists)}</a>`
 }).join('')
 const news=list.flatMap(x=>x.news.map(n=>({...n,name:x.name}))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20)
 return `<div class="rank-count" role="status">${label}${sort==='name'?'순':' 순위'} · ${list.length}명</div><div class="box ranks${sort==='name'?' abc':''}"><div class="rank-row top">${sort==='name'?'':'<span>순위</span>'}<span class="identity">선수 / 소속팀</span>${sort==='starts'?head('starts','선발'):head('apps','출전')}${head('goals','골')}${head('assists','도움')}${head('ga','공격P')}</div>${rows}</div>
 <p class="note">공격P는 골과 도움의 합입니다. 동률은 공동 순위이며, 같은 순위 안에서는 가나다순으로 표시합니다. 선수 이름을 누르면 다음 경기와 기록 출처가 열립니다.</p>
 <h2>최근 소식</h2><div class="box">${feed(news,true)}</div>`
}
function render(players,id,sort='ga',pos='all',season='all'){
 const h=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const href=v=>/^https:\/\/[a-z0-9.-]+\//i.test(v)?h(v):'#'
 const fmt=d=>h(d).replace(/-/g,'.')
 const apps=p=>p.starts+p.subs, points=p=>p.goals+p.assists
 const go=p=>'/players/'+h(p.id)+'/'
 const p=players.find(x=>x.id===id)
 const names={FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}
 const feed=(a,hub=false)=>a.map(({name,date,url,source,title})=>`<a class="story" href="${href(url)}" target="_blank" rel="noopener noreferrer"><small>${hub?'<b>'+h(name)+'</b> · ':''}${fmt(date)}　${h(source)}</small><strong>${h(title)} <i>↗</i></strong></a>`).join('')
 if(!p)return ranking(players,sort,pos,season,h,go,feed)
 const g=p.latest
 return `<section class="hero"><small>${h(p.league)}　/　${h(p.season)} 정규리그</small><h1>${h(p.name)} <em>${names[p.pos]}</em></h1><p>${h(p.club)}</p><div class="metrics">${[['출전',apps(p)],['골',p.goals],['도움',p.assists],['공격포인트',points(p)]].map(([label,value])=>`<div>${label}<strong>${value}</strong></div>`).join('')}</div><div class="split">선발 ${p.starts}경기　·　교체 출전 ${p.subs}경기${p.minutes==null?'':'　·　'+p.minutes.toLocaleString('ko-KR')+'분'}</div></section>
 <div class="line"><small>기록 기준 ${fmt(p.checked)}</small><details><summary>집계 기준과 출처</summary><p>소속팀 정규리그만 합산해요. 컵대회·플레이오프·대표팀 경기는 제외하고, 득점과 도움을 더해 공격포인트를 계산해요. ${p.id==='son-heung-min'?'도움은 MLS 공식 집계를 따릅니다.':''}</p>${p.sources.map(([label,url])=>`<a href="${href(url)}" target="_blank" rel="noopener noreferrer">${h(label)} ↗</a>`).join(' ')}</details></div>
 <a class="player-rank" href="/players/korean/?order=ga">공격포인트 ${points(p)}개 · 해외파 ${players.filter(x=>points(x)===points(p)).length>1?'공동 ':''}${1+players.filter(x=>points(x)>points(p)).length}위 <span>순위 보기 →</span></a>
 <div id="fx-slot"></div>
 ${g?`<h2 id="last-game">최근 경기 활약과 평점</h2><div class="box game"><small>${fmt(g.date)} · ${h(g.competition||p.league)} · 소속팀 점수 먼저</small><div><strong>${h(p.club)}</strong><b>${h(g.score)}</b><strong>${h(g.opponent)}</strong></div>${window.ccMatchReview?.(g).html||'<span>'+h(g.status)+'</span>'}</div>
 <a class="mr-more" href="/players/schedule/?view=results">해외파 전체 경기 요약·평점 →</a>`:''}
 <h2 id="news">${h(p.name)} 소식</h2><div class="box">${feed(p.news)}</div>`
}

(function start10(){
 const root=document.getElementById('results'),id=root.dataset.id,sort=document.getElementById('order'),filter=document.getElementById('position'),season=document.getElementById('season')
 let data,at=0,previous=''
 const controls=[sort,filter,season]
 const chosen=()=>window.ccFavorites?.chosen(data.players)||[]
 function paint(){
   if(!data)return
   const q=new URLSearchParams(location.search)
   const saved=sort&&q.get('saved')==='1'
   const favorites=saved?chosen():[]
   if(saved&&!favorites.length){
     q.delete('saved')
     history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)
   }
   root.innerHTML=render(favorites.length?favorites:data.players,id,sort?.value,filter?.value,season?.value)
   if(favorites.length){
     const count=root.querySelector('.rank-count')
     if(count)count.prepend('관심 선수 · ')
     const heading=root.querySelector('h2')
     if(heading)heading.textContent='관심 선수 소식'
   }
   if(sort)document.dispatchEvent(new Event('cc-scope'))
 }
 function read(){
 const q=new URLSearchParams(location.search)
 for(const el of controls)el.value=Array.from(el.options).some(o=>o.value===q.get(el.id))?q.get(el.id):el.options[0].value
 }
 function change(){
 const q=new URLSearchParams(location.search)
 for(const el of controls)if(el.selectedIndex>0)q.set(el.id,el.value);else q.delete(el.id)
 history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)
 paint()
 if(typeof window.gtag==='function')window.gtag('event','player_rank_filter',{metric:sort.value,position:filter.value,season:season.value})
 }
 if(sort){
 document.addEventListener('cc-favorites',paint)
 document.addEventListener('click',e=>{
   if(!e.target.closest('[data-saved-only]')||!data)return
   const q=new URLSearchParams(location.search)
   if(q.get('saved')==='1')q.delete('saved')
   else q.set('saved','1')
   q.delete('edit')
   history.replaceState(null,'',location.pathname+(q.size?'?'+q:''))
   const panel=document.querySelector('.cc-fav details')
   if(panel)panel.open=false
   paint()
 })
 controls.forEach(el=>el.addEventListener('change',change))
 root.addEventListener('click',e=>{
 if(e.target.closest('[data-clear-rank]')){history.replaceState(null,'',location.pathname);controls.forEach(el=>el.selectedIndex=0);change();sort.focus()}
 const a=e.target.closest('a.rank-row')
 if(a&&typeof window.gtag==='function')window.gtag('event','player_rank_click',{metric:sort.value,player_id:a.pathname.split('/')[2]})
 })
 window.addEventListener('popstate',()=>{read();paint()})
 }
 async function refresh(){
 if(Date.now()-at<900000||(data&&document.hidden))return
 at=Date.now()
 try{
 const r=await fetch('/players/overseas.json',{cache:'no-cache'})
 if(!r.ok)throw Error()
 const value=await r.text(),json=JSON.parse(value),ps=json.players
 if(!Array.isArray(ps)||!ps.length||new Set(ps.map(p=>p.id)).size!==ps.length||!ps.every(p=>/^[a-z-]+$/.test(p.id)&&Array.isArray(p.news)&&p.news.length&&[p.starts,p.subs,p.goals,p.assists,p.minutes??0].every(n=>Number.isInteger(n)&&n>=0))||(id!=='korean'&&!ps.some(p=>p.id===id)))throw Error()
 if(value!==previous){
 if(sort){
 const seasons=[...new Set(ps.map(p=>p.season))].sort().reverse()
 season.replaceChildren(new Option('전체 시즌','all'),...seasons.map(x=>new Option(x,x)));read()
 document.getElementById('date').textContent=ps.map(x=>x.checked).sort().pop().replace(/-/g,'.')
 controls.forEach(el=>el.disabled=false)
 }
 data=json;paint();previous=value;document.dispatchEvent(new CustomEvent("cc-players",{detail:ps}))
 }
 document.getElementById('notice').hidden=true
 }catch(e){at=0;document.getElementById('notice').hidden=false}
 }
 refresh()
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,900000)
})();})();