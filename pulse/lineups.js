(()=>{
 'use strict'
 const fixtures=new Map(Object.entries(window.ccPulse?.games||{})),local=new Map()
 const origin='https://raw.githubusercontent.com/yyyy0124-cyber/chukguchanggo/main/pulse/lineups.json'
 const node=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  return n
 }
 const delta=g=>(Date.now()-Date.parse(g[0]+':00+09:00'))/60000
 const near=g=>g&&!g[3].length&&delta(g)>=-120&&delta(g)<=180
 const valid=l=>Array.isArray(l)&&l.length===2&&l.every(s=>Array.isArray(s)&&typeof s[0]==='string'&&s[0].length<=15&&Array.isArray(s[1])&&s[1].length===11&&s[1].every(p=>Array.isArray(p)&&/^\d{0,3}$/.test(p[0])&&typeof p[1]==='string'&&p[1].trim()&&p[1].length<=90))
 let records={},bound,busy=false,loaded=0
 function read(key){
  const g=fixtures.get(key)
  const r=records[key]
  if(!near(g)&&!(g&&r?.state==='post'&&bound?.key===key))return
  if(r&&Date.parse(r.at)<=Date.now()+60000&&r.t===g[0]&&r.a===g[1]&&r.b===g[2]&&r.c===g[4]&&r.source==='FotMob'&&Number.isFinite(Date.parse(r.at))&&valid(r.l))return r
  const alt=local.get(key)
  if(alt&&Date.now()-Date.parse(alt.at)<120000)return alt
 }
 function registerCup(code,d){
  for(const [t,a,b,y,r,u] of d.games){
   const key=u.split('#').pop()
   if(/^\d+$/.test(key))fixtures.set(key,[t,a,b,y,code,r,u])
  }
  window.ccLive?.registerCup?.(code,d)
  tick()
 }
 function paint(row){
  const key=row.dataset.xiGame,r=read(key),old=row.querySelector('.xi37')
  if(r&&!old){
   const label=node('em','선발 확정','xi37')
   if(row.matches('.m-row,.match26'))row.append(label)
   else (row.lastElementChild||row).append(label)
   if(row.dataset.xiCup){
    row.href='/match/?game='+key+'&cup='+row.dataset.xiCup
    row.removeAttribute('target')
   }
  }else if(!r&&old){
   old.remove()
   if(row.dataset.xiCup){row.href='https://www.fotmob.com'+fixtures.get(key)[6];row.target='_blank'}
  }
 }
 function mark(row,key,cup){
  if(!/^\d+$/.test(key))return
  row.dataset.xiGame=key
  if(cup)row.dataset.xiCup=cup
  paint(row)
 }
 function display(){
  if(!bound)return
  const {panel,key,names}=bound,r=read(key)
  if(!r){
   if(bound.signature&&near(fixtures.get(key))){
    panel.replaceChildren(node('h2','선발 명단'),node('p','공식 선발 발표를 기다리고 있습니다.'))
    document.querySelector('.link37')?.remove();bound.signature=''
   }
   return
  }
  const signature=JSON.stringify([r.l,r.source,r.state])
  if(signature===bound.signature)return
  bound.signature=signature
  document.getElementById('expected34')?.remove()
  const list=node('div',null,'squad33')
  for(const [i,[shape,players]] of r.l.entries()){
   const col=node('div')
   col.append(node('h3',names[i]),node('strong',shape))
   for(const [no,player] of players){
    const line=node('div')
    line.append(node('b',no),window.ccKo44?.(player)||player);col.append(line)
   }
   list.append(col)
  }
  const time=new Date(r.at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Seoul'})
  const tab=panel.querySelector('.switch36 [aria-pressed=true]')?.dataset.side
  panel.replaceChildren(node('h2','선발 명단'),node('small',(r.state==='post'?'선발 기록':'선발 확정')+' · '+r.source+' · '+time+' 확인 (한국시간)','stamp37'),list)
  window.ccField36?.(panel,r.l,names)
  if(tab==='1')panel.querySelector('.switch36 [data-side="1"]')?.click()
  if(!document.querySelector('.link37')){
   const link=node('a',(r.state==='post'?'선발 명단':'선발 확정')+' · 22명 보기 ↓','link37')
   if(!panel.id)panel.id='lineup37'
   link.href='#'+panel.id
   document.querySelector('.hero33')?.append(link)
  }
 }
 function bind(key,g,names){
  const panel=[...document.querySelectorAll('#detail33 section')].find(n=>n.querySelector('h2')?.textContent==='선발 명단')
  if(!panel||g[3].length&&panel.querySelector('.squad33'))return
  fixtures.set(key,g)
  bound={key,panel,names}
  display();tick()
 }
 function live(key,l){
  if(!near(fixtures.get(key))||!valid(l))return
  local.set(key,{l,source:'ESPN',at:new Date(Date.now()).toISOString()})
  update()
 }
 function update(){
  document.querySelectorAll('[data-xi-game]').forEach(paint)
  display()
 }
 async function tick(force=false){
  if(busy||document.hidden)return
  update()
  const urgent=[...fixtures.values()].some(near)||Object.values(records).some(r=>r?.state==='in'||r?.state==='pre'&&Math.abs(Date.parse(r.t+':00+09:00')-Date.now())<=7200000)
  if(loaded&&Date.now()-loaded<(urgent?30000:280000))return
  busy=true
  try{
   const bucket=Math.floor(Date.now()/60000)
   // Reuse the current minute across pages. Active games never use an older bucket.
   if(!loaded&&!force)try{
    const saved=JSON.parse(sessionStorage.getItem('cc.day40'))
    if(saved?.bucket===bucket&&saved.data?._meta?.form){
     records=saved.data;loaded=Date.now();document.dispatchEvent(new Event('cc-day'));update();return
    }
   }catch{}
   // The scheduled writer updates main independently of the Pages build.
   const mirror='https://api.github.com/repos/yyyy0124-cyber/chukguchanggo/contents/pulse/lineups.json?ref=main'
   const stale=data=>Object.entries(data).some(([k,r])=>{
    const elapsed=delta([r?.t])
    return /^\d+$/.test(k)&&['pre','in'].includes(r?.state)&&elapsed>=-80&&elapsed<=210&&Date.now()-Date.parse(r.checked)>600000
   })
   const sources=[origin+'?m='+bucket,'/pulse/lineups.json']
   let last=0
   try{last=Number(sessionStorage.getItem('cc.mirror46')||0)}catch{}
   if(urgent&&Date.now()-last>300000)sources.push(mirror)
   for(const url of sources){
    if(url===mirror)try{sessionStorage.setItem('cc.mirror46',String(Date.now()))}catch{}
    try{
     const res=await fetch(url,{headers:url===mirror?{Accept:'application/vnd.github.raw+json'}:{},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(url.startsWith('/')?7000:3500)})
     if(!res.ok)continue
     const data=await res.json()
     if(url===mirror&&(!data?._meta?.form||data.type==='file'))continue
     if(!data||typeof data!=='object'||Array.isArray(data)||data._meta&&!data._meta.form)continue
     for(const [key,next] of Object.entries(data)){
      const prev=records[key]
      if(!prev||!next?.t||!['a','b','c','t'].every(f=>prev[f]===next[f]))continue
      if(Date.parse(prev.checked)>Date.parse(next.checked)||prev.state==='post'&&next.state!=='post'||prev.state==='in'&&next.state==='pre')data[key]=prev
     }
     if(url===mirror||url.startsWith('/')){
      for(const [k,r] of Object.entries(data))if(!records[k]||Date.parse(r?.checked||r?.discovered)>Date.parse(records[k].checked||records[k].discovered))records[k]=r
     }else records=data
     if(records._meta?.form)try{sessionStorage.setItem('cc.day40',JSON.stringify({bucket,data:records}))}catch{}
     loaded=Date.now()
     document.dispatchEvent(new Event('cc-day'))
     update()
     if(url!==mirror&&sources.includes(mirror)&&stale(records))continue
     break
    }catch{}
   }
   update()
  }finally{busy=false}
 }
 window.ccLineups={withdraw:key=>{if(local.delete(key))update()},mark,bind,registerCup,live,tick,refresh:()=>{loaded=0;return tick(true)},records:()=>records,restore:(k,r)=>{records[k]=r;update()}}
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('pageshow',tick)
 setInterval(tick,60000)
 window.ccLineups.ready=tick()
})()
