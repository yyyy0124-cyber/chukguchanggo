(function(root){
 'use strict';
 const news = typeof module==='object' && module.exports ? require('./news-filters.js') : root.SGNewsFilters;
 function topic(title){return !!news.transferStage(title)}
 function select(items,now=Date.now()){
  const urls=new Set(),titles=new Set();
  return items.map(n=>({...n,t:String(n.t||n.title||'').trim(),l:n.l||n.link||'',d:Number(n.d)||0})).filter(n=>news?.football(n)&&topic(n.t)&&news.validLink(n.l)&&/^https:/i.test(n.l)&&n.d>=now-7*86400000&&n.d<=now+300000).sort((a,b)=>b.d-a.d).filter(n=>{
   const u=new URL(n.l);u.hash='';['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(k=>u.searchParams.delete(k));
   const key=news.headline(n.t)+'|'+news.transferStage(n.t);if(urls.has(u.href)||titles.has(key))return false;urls.add(u.href);titles.add(key);return true;
  });
 }
 function extract(data){
  const deny=new Set()
  for(const r of data.rows)if(r[7]?.miss>=2)deny.add(r[3])
  for(const [url,status] of Object.entries(data.direct||{}))if(status.miss>=2)deny.add(url)
  const wire=data.rows.filter(r=>!deny.has(r[3])&&topic(r[2])).map(([,date,t,l,src,,d])=>({t,l,src,d}))
  return {deny,wire}
 }
 // Reports and headlines remain separate from the sourced register.
 function pressTier(source){
  const name=String(source||'').toLowerCase().replace(/\s+/g,'')
  return /^(연합뉴스|연합인포맥스|로이터|reuters|bbc|bbcsport|bbc스포츠|ap통신|스카이스포츠|skysports|디애슬레틱|theathletic|가디언|theguardian)$/.test(name)?'주요 매체':'일반 보도'
 }
 const recent=(n,now=Date.now())=>!n.day&&Number.isFinite(n.d)&&n.d<=now&&n.d>now-86400000
 function headlineStage(title){
  const stage=news.transferStage(title)
  if(stage!=='협상 보도'||/합의설|합의.{0,7}(아직|임박|가능|전망|부인|실패|불발|못|앞두|직전|아니|없|않)|미합의|개인\s*합의|조건부|협상\s*중|[?？]/.test(title))return stage
  return /구단\s*간.{0,16}합의|이적료.{0,10}합의|이적\s*합의\s*완료/.test(title)?'합의 보도':stage
 }
 function prioritize(rows,match,now=Date.now()){
  if(!match)return rows
  const top=[],rest=[]
  for(const x of rows)(recent(x,now)&&match(x.t)?top:rest).push(x)
  return top.concat(rest)
 }
 const api={headlineStage,prioritize,topic,select,extract,pressTier,recent}
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.SGTransferNews=api
 const view=document.querySelector('[data-view="transfer"]')
 const standalone=document.getElementById('transfer-news-section')
 if(!view&&!standalone)return
 const make=(tag,cls,text)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
 }
 const section=standalone||make('section')
 if(view){
  view.classList.add('transfer-news-only')
  view.querySelector('.edition-heading p').textContent='선수 이적·임대·재계약 소식'
  section.id='transfer-news-section'
  view.append(section)
 }
 const panel=make('section','reports26')
 panel.id='transfer-news-panel'
 const head=make('div','transferHead'),heading=make('h2','','최신 이적 소식')
 const refresh=make('button','','새로고침'),more=make('button','moreNews')
 for(const b of [refresh,more])b.type='button'
 const info=make('div','transferTime','최근 7일 · 기사를 확인하고 있어요.')
 info.setAttribute('role','status')
 const box=make('ul','plist')
 box.id='transfer-news-list'
 more.setAttribute('aria-controls',box.id)
 head.append(heading,refresh)
 const picks=make('div','wirePicks'),all=make('button'),fresh=make('button'),publisher=make('select')
 publisher.setAttribute('aria-label','이적 기사 출처')
 for(const text of ['전체 매체','주요 매체','일반 보도'])publisher.add(new Option(text,text))
 for(const b of [all,fresh])b.type='button'
 let onlyNew=false
 function change(on){onlyNew=on;limit=2;render()}
 fresh.onclick=()=>change(true);all.onclick=()=>change(false)
 publisher.onchange=()=>change(onlyNew)
 picks.append(all,fresh,publisher)
 panel.append(head,picks,info,box,more)
 section.append(panel)
 let archive=[],players=[],wire=[],deny=new Set(),last=0,lastOK=0,snapshot=0,busy=false,limit=2,saved=false
 let clubMatch=null,priority=null
 document.addEventListener('cc-market-priority',e=>{
  priority=e.detail
  render()
 })
 document.addEventListener('cc-market-clubs',e=>{
  clubMatch=e.detail
  limit=2
  render()
 })
 function render(){
  const now=Date.now()
  const items=[...wire,...archive,...players,...(root.HOME_INTL||[]),...(root.HOME_KR||[]),...(root.HOME_NT||[])]
  const filtered=select(items.filter(n=>n&&!deny.has(n.l||n.link)),now).filter(n=>!clubMatch||clubMatch(n.t))
  const matching=filtered.filter(n=>!publisher.selectedIndex||pressTier(n.src||n.tag)===publisher.value)
  const latest=matching.filter(n=>recent(n,now))
  all.textContent='7일 '+matching.length
  fresh.textContent='24시간 '+latest.length
  all.setAttribute('aria-pressed',!onlyNew);fresh.setAttribute('aria-pressed',onlyNew)
  const rows=prioritize(onlyNew?latest:matching,priority,now)
  heading.textContent=clubMatch?'관심 구단 이적 소식':'최신 이적 소식'
  const time=lastOK?root.ccData55.clock(lastOK)+' 한국시간':''
  const delayed=saved||!lastOK||now-lastOK>90*60000
  info.textContent=(onlyNew?'최근 24시간':'최근 7일')+(time?' · '+(delayed?'저장본 ':'수집 ')+time:busy?' · 확인 중':' · 수집 시각 미확인')
  const frag=document.createDocumentFragment()
  for(const n of rows.slice(0,limit)){
   const li=make('li','intl-news-row')
   const stage=headlineStage(n.t)
   const label=stage==='확정 보도'?'언론의 확정 보도':stage
   const source=news.publisher(n.src||n.tag||new URL(n.l).hostname)
   const date=n.day||root.ccData55.clock(n.d)
   const meta=make('div','intl-news-meta')
   if(recent(n,now))meta.append(make('span','fresh33',priority?.(n.t)?'★ 관심 구단 · 새 소식':'새 소식'))
   meta.append(pressTier(n.src||n.tag)+' · '+label+' · '+source+' · '+date)
   const a=make('a')
   a.href=n.l;a.target='_blank';a.rel='noopener noreferrer'
   a.append(make('b','',root.ccNewsTitle?.(n.t)||news.koreanTitle(n.t)))
   li.append(meta,a);frag.append(li)
  }
  if(!rows.length)frag.append(make('li','',busy?'새 기사를 확인하고 있어요.':onlyNew?'최근 24시간에 해당하는 기사가 없습니다. 7일을 선택해 보세요.':'해당 조건의 이적 기사가 없습니다.'))
  box.dataset.count=rows.length
  box.replaceChildren(frag)
  more.hidden=rows.length<=2
  more.textContent=limit>=rows.length?'기사 접기':'이적 소식 '+Math.min(8,rows.length-limit)+'건 더 보기'
 }
 more.onclick=()=>{
  limit=limit>=Number(box.dataset.count)?2:limit+8
  render()
  if(limit===2)panel.scrollIntoView({block:'start'})
 }
 function visible(){return !document.hidden&&(!view||!view.hidden)}
 async function update(force=false){
  if(busy||!visible()||(!force&&Date.now()-last<60000))return
  busy=true;refresh.disabled=true;refresh.textContent='확인 중'
  try{
   let data=await root.ccData55.wire()
   if(!data||Date.now()-data.at>90*60000){
    try{
     const r=await fetch('/news/wire.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
     const alt=r.ok&&await r.json()
     if(alt?.version===1&&Array.isArray(alt.rows)&&Number.isFinite(alt.at)&&alt.at>Date.now()-7*86400000&&alt.at<=Date.now()+300000&&(!data||alt.at>data.at))data=alt
    }catch{}
   }
   if(!data)throw Error()
   const next=extract(data)
   if(data.at>=snapshot){
    snapshot=data.at
    deny=next.deny;wire=next.wire
    const sources=Object.entries(data.sources||{}).filter(([key])=>key==='market'||key.startsWith('market_')).map(([,v])=>v).filter(Boolean)
    lastOK=Math.max(0,...sources.map(x=>x.lastOK||0))
    saved=!sources.length||sources.some(x=>!x.ok)
   }
   last=Date.now()
  }catch{saved=true}
  finally{
   busy=false;refresh.disabled=false;refresh.textContent='새로고침';render()
  }
 }
 refresh.onclick=()=>update(true)
 document.addEventListener('cc-home-players',e=>{
  players=e.detail.flatMap(p=>(p.news||[]).map(n=>({t:n.title,l:n.url,d:Date.parse(n.date+'T00:00:00+09:00'),day:n.date,src:n.source})))
  if(visible())render()
 })
 if(view){
  const previous=root.mixHomeNews
  if(typeof previous==='function')root.mixHomeNews=function(...args){
   const result=previous.apply(this,args)
   if(visible())render()
   return result
  }
  new MutationObserver(()=>{if(visible()){render();update()}}).observe(view,{attributes:true,attributeFilter:['hidden']})
 }
 document.addEventListener('sg-news-archive',e=>{archive=e.detail||[];if(visible())render()})
 document.addEventListener('visibilitychange',()=>update())
 root.addEventListener('online',()=>update(true))
 setInterval(()=>{if(visible()){render();update()}},2*60000)
 update()
})(typeof globalThis!=='undefined'?globalThis:this);
