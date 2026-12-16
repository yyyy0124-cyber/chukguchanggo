(function(root){
 'use strict';
 const news = typeof module==='object' && module.exports ? require('./news-filters.js') : root.SGNewsFilters;
 function topic(title){return !!news.transferStage(title)}
 function canonical(link){const u=new URL(link);u.hash='';['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(k=>u.searchParams.delete(k));return u.href}
 function select(items,now=Date.now()){
  const urls=new Set(),titles=new Set();
  return items.map(n=>({...n,t:String(n.t||n.title||'').trim(),l:n.l||n.link||'',d:Number(n.d)||0})).filter(n=>news?.football(n)&&topic(n.t)&&news.validLink(n.l)&&/^https:/i.test(n.l)&&n.d>=now-7*86400000&&n.d<=now+300000).sort((a,b)=>b.d-a.d).filter(n=>{
   const url=canonical(n.l)
   const key=news.headline(n.t)+'|'+news.transferStage(n.t);if(urls.has(url)||titles.has(key))return false;urls.add(url);titles.add(key);return true;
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
 // A first load, a reissued URL and late imports of older stories are not alerts.
 function arrivals(previous,rows,now=Date.now()){
  if(!previous?.length)return []
  const known=new Set(previous.map(x=>news.headline(x.t)+'|'+news.transferStage(x.t)))
  const links=new Set(previous.map(x=>canonical(x.l)))
  const newest=Math.max(...previous.filter(x=>x.d<=now).map(x=>x.d))
  return rows.filter(x=>recent(x,now)&&x.d>=newest&&!links.has(canonical(x.l))&&!known.has(news.headline(x.t)+'|'+news.transferStage(x.t)))
 }
 function age(n,now=Date.now()){
  if(n.day)return n.day.replaceAll('-','.')
  const mins=Math.floor((now-n.d)/60000)
  if(mins>=0&&mins<60)return mins?mins+'분 전':'방금'
  if(mins>=60&&mins<1440)return Math.floor(mins/60)+'시간 전'
  return new Date(n.d+32400000).toISOString().slice(5,16).replace('-','.').replace('T',' ')
 }
 const api={headlineStage,prioritize,topic,select,extract,pressTier,recent,arrivals,age}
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
 const head=make('div','transferHead'),heading=make('h2','','이적 속보')
 const button=(cls,text)=>{
  const b=make('button',cls,text);b.type='button';return b
 }
 const refresh=button('refresh6','↻'),more=button('moreNews'),expand=button('unroll6','전체 보기')
 refresh.setAttribute('aria-label','속보 새로고침');refresh.title='속보 새로고침'
 const info=make('div','transferTime','확인 중')
 info.setAttribute('role','status')
 const box=make('ul','plist')
 box.id='transfer-news-list'
 for(const b of [expand,more])b.setAttribute('aria-controls',box.id)
 head.append(heading,info,refresh,expand)
 const picks=make('div','wirePicks'),publisher=make('select')
 publisher.setAttribute('aria-label','이적 기사 출처')
 for(const text of ['전체 매체','주요 매체','일반 보도'])publisher.add(new Option(text,text))
 const periods=['7일','24시간','1시간'].map((name,i)=>{
  const b=button('',name)
  b.onclick=()=>{span=i;limit=10;render()}
  picks.append(b);return b
 })
 picks.append(publisher)
 const notice=make('div','newsNotice6'),reveal=button('arrivals6')
 notice.setAttribute('aria-live','polite')
 reveal.setAttribute('aria-controls',box.id)
 notice.append(reveal)
 const note=make('div','wireNote6','기사 제목 기준 분류 · 공식 발표는 이적 기록에서 확인하세요.')
 const results=make('div','related7'),subject=make('strong'),switchNews=button('','전체 속보')
 results.hidden=true;results.append(subject,switchNews)
 let query=null,unfiltered=false
 switchNews.onclick=()=>{unfiltered=!unfiltered;limit=10;render()}
 document.addEventListener('cc-market-query',e=>{
  query=e.detail;unfiltered=false;limit=10
  results.hidden=!query
  render()
 })
 document.addEventListener('cc-market-related',()=>{
  if(!query)return
  unfiltered=false;span=0;publisher.selectedIndex=0
  expanded=true;limit=10;render()
 })
 panel.append(head,results,picks,note,notice,box,more)
 section.append(panel)
 const wide=matchMedia('(min-width: 900px)')
 let span=0,expanded=false,limit=10
 let archive=[],players=[],wire=[],deny=new Set(),last=0,lastOK=0,snapshot=0,busy=false,saved=false
 let clubMatch=null,priority=null,baseline=null,pending=new Set()
 const focusPanel=()=>{
  if(panel.getBoundingClientRect().top<125)panel.scrollIntoView({block:'start'})
 }
 expand.onclick=()=>{
  expanded=!expanded
  if(!expanded){span=0;publisher.selectedIndex=0}
  limit=10
  render()
  focusPanel()
 }
 publisher.onchange=()=>{limit=10;render()}
 reveal.onclick=()=>{
  pending.clear()
  expanded=true;limit=10
  render()
  panel.scrollIntoView({block:'start'})
  expand.focus({preventScroll:true})
 }
 document.addEventListener('cc-market-priority',e=>{priority=e.detail;render()})
 document.addEventListener('cc-market-clubs',e=>{clubMatch=e.detail;limit=10;render()})
 function render(){
  const now=Date.now()
  const items=[...wire,...archive,...players,...(root.HOME_INTL||[]),...(root.HOME_KR||[]),...(root.HOME_NT||[])]
  const filtered=select(items.filter(n=>n&&!deny.has(n.l||n.link)),now).filter(n=>!clubMatch||clubMatch(n.t))
  const related=query?filtered.filter(n=>{
   const source=n.src||n.tag||new URL(n.l).hostname
   return query.match(n.t,source)||query.match(root.ccNewsTitle?.(n.t)||news.koreanTitle(n.t),news.publisher(source))
  }):filtered
  if(query){
   query.count(related.length)
   subject.textContent=query.label+' · 7일 '+related.length+'건'
   switchNews.textContent=unfiltered?'관련 속보':'전체 속보'
  }
  const pool=unfiltered?filtered:related
  const matching=pool.filter(n=>!publisher.selectedIndex||pressTier(n.src||n.tag)===publisher.value)
  const day=matching.filter(n=>recent(n,now))
  const byTime=[matching,day,day.filter(n=>n.d>now-3600000)]
  const opened=expanded||wide.matches
  picks.hidden=note.hidden=!opened
  panel.classList.toggle('brief6',!opened)
  expand.hidden=wide.matches
  expand.setAttribute('aria-expanded',String(opened))
  expand.textContent=opened?'접기':'전체 보기'
  for(const [i,b] of periods.entries()){
   b.textContent=['7일','24시간','1시간'][i]+' '+byTime[i].length
   b.setAttribute('aria-pressed',i===span)
  }
  const selected=byTime[opened?span:0]
  const count=selected.filter(n=>pending.has(n.l)).length
  reveal.hidden=!count
  const msg='↑ 새 기사 '+count+'건 보기'
  if(count&&reveal.textContent!==msg)reveal.textContent=msg
  const rows=prioritize(selected.filter(n=>!pending.has(n.l)),priority,now)
  heading.textContent=query&&!unfiltered?'관련 속보':clubMatch?'관심 구단 속보':'이적 속보'
  const delayed=saved||!lastOK||now-lastOK>45*60000
  const clock=lastOK?root.ccData55.clock(lastOK):''
  panel.classList.toggle('delayed6',delayed)
  info.textContent=busy?'확인 중':!lastOK?'수집 미확인':delayed?'저장본 '+clock:'수집 '+clock.slice(-5)
  info.title=clock?'마지막 수집 '+clock+' 한국시간':'수집 시각 미확인'
  const frag=document.createDocumentFragment()
  const shown=rows.slice(0,opened?limit:2)
  for(const n of shown){
   const li=make('li','intl-news-row')
   const stage=headlineStage(n.t)
   const label=stage==='확정 보도'?'언론의 확정 보도':stage
   const source=news.publisher(n.src||n.tag||new URL(n.l).hostname)
   const meta=make('div','intl-news-meta')
   const stamp=make('time','age6',age(n,now))
   stamp.dateTime=n.day||new Date(n.d).toISOString()
   stamp.title=n.day||root.ccData55.clock(n.d)+' 한국시간'
   if(recent(n,now)&&now-n.d<3600000)stamp.classList.add('hour6')
   meta.append(stamp)
   if(recent(n,now)&&priority?.(n.t))meta.append(make('span','fresh33','★ 관심 구단'))
   meta.append(make('span','stage6',label),make('span','source6',source))
   if(opened)meta.append(make('span','tier6',pressTier(n.src||n.tag)))
   const a=make('a')
   a.href=n.l;a.target='_blank';a.rel='noopener noreferrer'
   a.append(make('b','',root.ccNewsTitle?.(n.t)||news.koreanTitle(n.t)))
   li.append(meta,a);frag.append(li)
  }
  if(!rows.length)frag.append(make('li','',count?'새 기사가 도착했습니다.':busy?'새 기사를 확인하고 있어요.':!pool.length&&query&&!unfiltered?'최근 7일간 검색어와 일치하는 속보가 없습니다.':span?'이 시간대의 기사가 없습니다. 기간을 늘려 보세요.':'해당 조건의 이적 기사가 없습니다.'))
  box.dataset.count=rows.length
  const focus=box.contains(document.activeElement)?document.activeElement.href:null
  box.replaceChildren(frag)
  if(focus)Array.from(box.querySelectorAll('a')).find(a=>a.href===focus)?.focus({preventScroll:true})
  more.hidden=!opened||rows.length<=10
  more.textContent=limit>=rows.length?'기사 접기':'이적 소식 '+Math.min(10,rows.length-limit)+'건 더 보기'
 }
 more.onclick=()=>{
  limit=limit>=Number(box.dataset.count)?10:limit+10
  render()
  if(limit===10)focusPanel()
 }
 wide.addEventListener('change',()=>{
  if(!wide.matches&&(span||publisher.selectedIndex||limit>10))expanded=true
  render()
 })
 function visible(){return !document.hidden&&(!view||!view.hidden)}
 async function update(force=false){
  if(busy||!visible()||(!force&&Date.now()-last<55000))return
  busy=true;refresh.disabled=true;refresh.setAttribute('aria-busy','true')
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
    const now=Date.now(),accepted=select(next.wire,now)
    const live=new Set(accepted.filter(n=>recent(n,now)).map(n=>n.l))
    pending=new Set([...pending].filter(l=>live.has(l)))
    if(force)pending.clear()
    else if(data.at>snapshot){
     for(const n of arrivals(baseline,accepted,now))pending.add(n.l)
    }
    baseline=accepted
    snapshot=data.at
    deny=next.deny;wire=next.wire
    const sources=Object.entries(data.sources||{}).filter(([key])=>key==='market'||key.startsWith('market_')).map(([,v])=>v).filter(Boolean)
    lastOK=Math.max(0,...sources.map(x=>x.lastOK||0))
    saved=!sources.length||sources.some(x=>!x.ok)
   }
   last=Date.now()
  }catch{saved=true}
  finally{
   busy=false;refresh.disabled=false;refresh.removeAttribute('aria-busy');render()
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
 root.addEventListener('pageshow',()=>update())
 root.addEventListener('online',()=>update(true))
 setInterval(()=>{if(visible()){render();update()}},60000)
 update()
})(typeof globalThis!=='undefined'?globalThis:this);
