;(()=>{
 'use strict'
 const $=id=>document.getElementById(id)
 const root=$('feed34'),nav=root.querySelector('.filters34'),list=$('recent-items'),state=$('recent-state'),more=root.querySelector('.action34')
 const topics={all:'전체',intl:'해외축구',domestic:'국내축구',korean:'해외파',transfer:'이적시장',national:'한국 대표팀'}
 const source=new Map(),reader=window.ccReader
 const query=$('nr-query'),outlet=$('nr-source'),follow=$('nr-follow'),manage=$('nr-manage'),options=$('nr-options')
 const active=$('nr-active'),term=$('nr-term'),hide=$('nr-hide'),retry=$('retry55'),earlier=$('more')
 if(!reader){
  root.querySelector('.nr-tools').hidden=true
  state.textContent='뉴스 목록을 불러오지 못했어요. 아래 경기 해설은 계속 볼 수 있어요.'
  retry.hidden=false
  retry.onclick=()=>location.reload()
  return
 }
 const resume=window.ccReturn66?.list
 const older=$('nr-older')
 const panel=root.querySelector('.options111')
 if(panel)panel.open=!!(resume?.panel||resume?.settings||resume?.archive||resume?.chosen||new URLSearchParams(location.search).get('mine')==='1')
 const stage=$('stage94')
 let deals=[],register
 const digest=$('brief125'),market=window.ccNewsTransfers
 function renderBriefs(filtered){
  if(!digest||!market)return
  const stories=register&&!archive&&!filtered&&['all','transfer'].includes(tab)?
   market.foreignBriefs(register,Date.now(),hidden).slice(0,3):[]
  digest.hidden=!stories.length
  if(!stories.length)return
  const open=digest.dataset.tab===tab?digest.open:tab==='transfer'
  digest.dataset.tab=tab
  const summary=reader.el('summary','외신 이적 브리핑')
  summary.append(reader.el('span',stories.map(({group})=>group[0].name).join(' · ')))
  const grid=reader.el('div','','briefGrid125')
  function original(x,title){
   const a=reader.el('a',title+' ↗')
   a.href=x.url;a.target='_blank';a.rel='noopener noreferrer'
   return a
  }
  for(const {group,href,related} of stories){
   const x=group[0],card=reader.el('article'),profile=reader.el('a',x.name+' 이적 기록 →')
   profile.href=href
   card.append(reader.el('small',x.day.slice(5).replace('-','.')+' · '+x.site+' · 미확정'),reader.el('h3',x.name))
   const more=reader.el('details')
   if(group.length>1)more.append(reader.el('summary','다른 구단 '+(group.length-1)+'곳'))
   for(const y of group){
    const target=y===x?card:more
    target.append(reader.el('strong',y.to+' · '+(y.agreement?'합의 보도':y.stage)),reader.el('p',y.details))
   }
   if(group.length>1)card.append(more)
   card.append(original(x,'원문 보기'),profile)
   if(related.length){
    const other=reader.el('div','','related125')
    other.append(reader.el('strong','관련 기사'))
    for(const y of related)other.append(original(y,y.site+' · '+y.to+' ('+y.day.slice(5)+')'))
    card.append(other)
   }
   grid.append(card)
  }
  digest.replaceChildren(summary,grid)
  const today=Date.now()
  for(const x of register.deals){
   const age=today-Date.parse(x.day+'T00:00:00+09:00')
   if(!(age>=0&&age<7*86400000)||!/^https:\/\//.test(x.url))continue
   const reports=market.priorSteps(register,x).filter(y=>!hidden.includes(y.site)&&/^https:\/\//.test(y.url)&&y.url!==x.url)
   if(!reports.length)continue
   const outcome=reader.el('div','','outcome125')
   outcome.append(reader.el('strong','후속 소식 · '+x.name+' → '+x.to+' '+x.type))
   for(const y of reports.slice(-2))outcome.append(original(y,y.day.slice(5)+' '+y.site+' 보도'))
   outcome.append(original(x,x.day.slice(5)+(x.registered?' 리그 등록':' 공식 발표')))
   digest.append(outcome)
   break
  }
  digest.open=open
 }
 stage.value=resume?.stage||''
 stage.onchange=reset
 let archive=!!resume?.archive,wireRows=[],unavailable=new Set()
 const ageLimit=72*3600000
 const isOld=x=>x.ms<=Date.now()-ageLimit
 let expiryTimer,expires=Infinity
 function expire(){
  if(!document.hidden&&!busy&&Date.now()>=expires)render()
 }
 document.addEventListener('visibilitychange',expire)
 window.addEventListener('pageshow',expire)
 let context157
 reader.loadCatalog?.().then(context=>{
  if(context){context157=context;if(!busy&&source.size)render()}
 })
 let tab=Object.hasOwn(topics,resume?.tab)?resume.tab:'all'
 let count=Number.isInteger(resume?.count)?Math.max(6,resume.count):6,busy=false,health
 let press=resume?.press||'',mine=!!resume?.mine,words=reader.pref('words'),hidden=reader.pref('hidden')
 const stars=$('nr-stars'),unread=$('nr-unread'),hint=$('nr-star-help')
 let chosen=resume?.chosen??(new URLSearchParams(location.search).get('mine')==='1'?'*':'')
 let saved=[],hideRead=reader.enabled()&&reader.pref('hideRead').includes('yes')
 function favorites(){
  const read=k=>{try{const a=JSON.parse(localStorage.getItem('cc.favorite'+k+'.v1'));return Array.isArray(a)?a.filter(v=>typeof v==='string'):[]}catch{return []}}
  saved=reader.interests([...read('Players'),...read('Atlas')],read('Clubs'),window.ccClubs30||{})
  if(chosen&&chosen!=='*'&&!saved.some(x=>x.id===chosen))chosen='*'
  stars.replaceChildren(new Option('MY 선수·구단 필터',''),new Option('MY 관심 뉴스'+(saved.length?' ('+saved.length+')':''),'*'))
  for(const [key,name] of [['player/','관심 선수'],['team/','관심 구단']]){
   const group=reader.el('optgroup');group.label=name
   for(const star of saved.filter(s=>s.id.startsWith(key)))group.append(new Option(star.label,star.id))
   if(group.children.length)stars.append(group)
  }
  stars.value=chosen
 }
 function selectStar(id){
  chosen=id;stars.value=id
  // The public MY shortcut represents all favorites. Never put a personal ID into the URL.
  const url=new URL(location.href)
  if(id==='*')url.searchParams.set('mine','1')
  else url.searchParams.delete('mine')
  if(url.href!==location.href)history.replaceState(history.state,'',url)
 }
 stars.onchange=()=>{selectStar(stars.value);reset()}
 unread.onclick=()=>{
  if(!reader.enabled())return reader.notice('최근 기록 저장을 켜면 사용할 수 있어요.')
  if(reader.store('hideRead',hideRead?[]:['yes'])){hideRead=!hideRead;reset()}
 }
 function syncReads(){
  hideRead=reader.enabled()&&reader.pref('hideRead').includes('yes')
  render()
 }
 document.addEventListener('cc-news-open',()=>{if(hideRead)render()})
 document.addEventListener('cc-history',syncReads)
 for(const event of ['cc-favorites','cc-clubs'])document.addEventListener(event,()=>{favorites();render()})
 window.addEventListener('storage',e=>{
  if(!e.key||e.key.startsWith('cc.favorite')){favorites();render()}
  if(!e.key||['cc.news.hideRead','cc.news.read','cc.recent.v1'].includes(e.key))syncReads()
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){favorites();syncReads()}})
 const issue=$('nr-report'),reason=$('nr-reason'),body=$('nr-body'),mailto=$('nr-mail'),copied=$('nr-copied')
 function report(x,category){
  const url=new URL(x.url,location.href).href
  if(!reader.safe(url))return
  const show=()=>{
   copied.textContent=''
   body.value=reader.reportText({...x,url,title:window.ccNewsTitle(x.title),from:window.ccNewsSource(x.from)},category,reason.value)
   mailto.href='mailto:chukguchanggo@gmail.com?subject='+encodeURIComponent('축구창고 기사 오류 신고')+'&body='+encodeURIComponent(body.value)
  }
  reason.selectedIndex=0;reason.onchange=show;show()
  issue.showModal()
 }
 $('nr-copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(body.value);copied.textContent='신고 내용을 복사했어요.'}
  catch{body.focus();body.select();copied.textContent='선택된 내용을 복사해 주세요.'}
 }
 function story(x,label){
  const row=reader.row(x,label)
  const b=reader.el('button','신고','nr-report-btn')
  b.type='button';b.setAttribute('aria-label','기사 오류 신고 · '+window.ccNewsTitle(x.title))
  b.setAttribute('aria-haspopup','dialog')
  b.onclick=()=>report(x,[tab!=='all'?topics[tab]:'',label].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' / '))
  row.append(b)
  return row
 }

 const open=new Set(resume?.open||[])
 query.value=resume?.query||''
 if(resume?.expanded&&earlier&&!earlier.hidden&&earlier.getAttribute('aria-expanded')!=='true')earlier.click()
 window.ccReturn66?.bind(()=>({tab,count,chosen,archive,stage:stage.value,expanded:earlier?.getAttribute('aria-expanded')==='true',query:query.value,press,mine,open:[...open],settings:!options.hidden,panel:!!panel?.open}))
 function article(type,date,title,url,from){
  const dayOnly=date.length===10,ms=Date.parse(dayOnly?date+'T00:00:00+09:00':date)
  if(!title||!Number.isFinite(ms)||ms>Date.now()+300000||!reader.safe(url)||!SGNewsFilters.validLink(url)||unavailable.has(url))return
  const tags=window.SGNewsFilters?.classify({title})||{}
  type=SGNewsFilters.section(type,tags)
  if(tags.national)tags.domestic=false
  if(tags.korean)tags.intl=false
  return {type,ms,dayOnly,title,subject:reader.subject(title),url,from:String(from||'외부 기사').trim(),tags,sig:reader.signature(title),text:[title,window.ccNewsTitle(title),SGNewsFilters.canonical(title)].map(reader.norm).join(' ')}
 }
 function add(type,date,title,url,from){
  if(!window.SGNewsFilters?.football({title,url,source:from}))return
  const x=article(type,date,title,url,from)
  if(!x)return
  const old=source.get(url)
  if(old){
   if(old.dayOnly&&!x.dayOnly){old.ms=x.ms;old.dayOnly=false}
  }else source.set(url,x)
 }
 const briefs=[]
 for(const a of document.querySelectorAll('#briefs li a')){
  const date=a.querySelector('time')?.textContent
  const title=[...a.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('').trim()
  const x=date&&article('brief',date,title,a.getAttribute('href'),'축구창고')
  if(x){
   briefs.push(x);a.after(reader.bookmark(a,x))
   for(const part of a.childNodes)if(part.nodeType===3&&part.nodeValue.trim())part.nodeValue=' '+window.ccNewsTitle(part.nodeValue.trim())
  }
 }
 function settings(on){
  if(on&&panel)panel.open=true
  options.hidden=!on
  manage.setAttribute('aria-expanded',String(on))
  manage.textContent=on?'닫기':'설정'
 }
 settings(!!resume?.settings)
 manage.onclick=()=>settings(options.hidden)
 function chips(id,key,items){
  const box=$(id)
  box.replaceChildren()
  items.forEach((value,i)=>{
   const name=key==='words'?value:window.ccNewsSource(value)
   const b=reader.el('button',name+' ×')
   b.type='button'
   b.setAttribute('aria-label',name+(key==='words'?' 관심 키워드 삭제':' 숨김 해제'))
   b.onclick=()=>{
    if(!reader.store(key,items.filter(v=>v!==value)))return
    preferences()
    ;(box.children[i]||box.lastElementChild||(key==='words'?term:outlet)).focus()
   }
   box.append(b)
  })
 }
 function sources(){
  const names=[...new Set([...source.values(),...briefs].map(x=>x.from))].filter(v=>!hidden.includes(v)).sort((a,b)=>window.ccNewsSource(a).localeCompare(window.ccNewsSource(b),'ko'))
  if(hidden.includes(press))press=''
  if(press&&!names.includes(press))names.push(press)
  outlet.replaceChildren(new Option('전체 언론사',''),...names.map(n=>new Option(window.ccNewsSource(n),n)))
  outlet.value=press
 }
 function preferences(){
  favorites()
  words=reader.pref('words');hidden=reader.pref('hidden')
  if(!words.length)mine=false
  chips('nr-keywords','words',words)
  chips('nr-hidden','hidden',hidden)
  sources();render()
 }
 function reset(){count=6;open.clear();render()}
 $('nr-form').onsubmit=e=>{
  e.preventDefault()
  const word=term.value.trim()
  if(!reader.norm(word))return reader.notice('글자나 숫자를 입력해 주세요.')
  if(words.some(w=>reader.norm(w)===reader.norm(word)))return reader.notice('이미 등록한 키워드예요.')
  if(!reader.store('words',[...words,word]))return
  term.value='';mine=true;query.value='';count=6
  preferences()
  reader.notice('관심 키워드에 추가했어요.')
 }
 hide.onclick=()=>{
  if(!press||!reader.store('hidden',[...hidden,press]))return
  press='';count=6;preferences();outlet.focus()
 }
 follow.onclick=()=>{
  if(!words.length){settings(true);term.value=query.value.trim().slice(0,32);term.focus();return}
  mine=!mine;reset()
 }
 query.oninput=reset
 query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)query.blur()}
 outlet.onchange=()=>{press=outlet.value;reset()}
 active.querySelector('button').onclick=()=>{
  if(hideRead&&reader.store('hideRead',[]))hideRead=false
  selectStar('')
  stage.value=''
  mine=false;archive=false;query.value='';press='';outlet.value='';tab='all';reset();query.focus()
 }
 window.addEventListener('storage',e=>{if(!e.key||['cc.news.words','cc.news.hidden'].includes(e.key))preferences()})
 window.addEventListener('pageshow',e=>{if(e.persisted)preferences()})
 older.onclick=()=>{archive=!archive;reset()}
 function render(){
  $('deal94').hidden=tab!=='transfer'
  const level=tab==='transfer'?stage.value:''
  const q=query.value.trim(),filtered=q||mine||press||chosen||hideRead||level
  renderBriefs(filtered)
  const picked=chosen==='*'?saved:saved.filter(s=>s.id===chosen)
  const seen=new Set(hideRead?reader.reads().map(x=>x.url):[])
  unread.setAttribute('aria-pressed',String(hideRead))
  unread.setAttribute('aria-disabled',String(!reader.enabled()))
  hint.hidden=!chosen||!!saved.length
  const pool=[...source.values()]
  if(filtered)pool.push(...briefs.filter(x=>!source.has(x.url)))
  const eligible=pool.filter(x=>!seen.has(x.url)&&(!chosen||picked.some(s=>reader.follows(s,x.subject)))&&
   (tab==='all'||x.tags[tab])&&(!level||level===x.sig.stage)&&(!press||x.from===press)&&!hidden.includes(x.from)&&
   (!q||reader.matches(x.text,q))&&(!mine||words.some(w=>reader.matches(x.text,w)))).sort((a,b)=>b.ms-a.ms)
  const grouped=reader.group(eligible,deals,context157)
  const history=grouped.filter(g=>isOld(g.lead)),latest=grouped.filter(g=>!isOld(g.lead))
  // Roll a story into the archive even if no publisher sends a new item.
  clearTimeout(expiryTimer)
  expires=latest.length?latest.at(-1).lead.ms+ageLimit:Infinity
  if(Number.isFinite(expires))expiryTimer=setTimeout(expire,Math.max(50,expires-Date.now()+25))
  older.textContent=archive?'최근 72시간으로 돌아가기':'지난 기사 '+history.length
  older.setAttribute('aria-pressed',String(archive))
  older.hidden=!archive&&!history.length
  const groups=archive?history:latest,rows=groups.slice(0,count)
  for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.type===tab))
  follow.setAttribute('aria-pressed',String(mine))
  follow.textContent='관심 키워드'+(words.length?' '+words.length:'')
  manage.title='키워드 및 언론사 설정'
  hide.disabled=!press
  hide.textContent=press?window.ccNewsSource(press)+' 숨기기':'선택 매체 숨기기'
  active.hidden=!archive&&!filtered&&tab==='all'
  active.firstElementChild.textContent=[archive?'지난 기사':'',tab!=='all'?topics[tab]:'',q?'“'+q+'”':'',mine?words.join(' · '):'',window.ccNewsSource(press),chosen?stars.selectedOptions[0]?.textContent:'',hideRead?'읽은 기사 제외':''].filter(Boolean).join(' / ')
  const label=x=>x.type==='transfer'||tab==='transfer'?x.sig.stage:topics[x.type]||(x.type==='brief'?'해설':'축구 소식')
  const fragment=document.createDocumentFragment()
  for(const {lead,related,deal,links} of rows){
   const item=reader.el('li')
   item.append(story(lead,label(lead)))
   if(links?.length){
    const nav=reader.el('div','','connections157')
    for(const [label,url] of links){
     const link=reader.el('a',label)
     link.href=url
     nav.append(link)
    }
    item.append(nav)
   }
   if(deal){
    const proof=reader.el('a',deal.name+' · '+deal.to+' '+deal.type+' 근거 보기 ↗','proof94')
    proof.target='_blank';proof.rel='noopener noreferrer';proof.href=deal.url
    item.append(proof)
    const amount=market?.won(deal.fee,register?.rates)
    if(amount)item.append(reader.el('small',deal.fee+' · '+market.money(amount)+' ('+register.rates.date+' 환율)','newsFee125'))
   }
   if(related.length){
    const d=reader.el('details','','nr-group')
    d.open=open.has(lead.url)
    const names=[...new Set(related.map(r=>window.ccNewsSource(r.from)))]
    d.append(reader.el('summary','다른 보도 '+related.length+'건 · '+names.slice(0,2).join(', ')+(names.length>2?' 외 '+(names.length-2)+'곳':'')))
    for(const x of related)d.append(story(x,label(x)))
    d.ontoggle=()=>{if(d.isConnected)d.open?open.add(lead.url):open.delete(lead.url)}
    item.append(d)
   }
   fragment.append(item)
  }
  if(!rows.length&&!archive&&history.length){
   const item=reader.el('li'),button=reader.el('button','지난 기사 '+history.length+'건 보기','older157')
   button.type='button'
   button.onclick=()=>{archive=true;reset();list.querySelector('a')?.focus()}
   item.append(button);fragment.append(item)
  }
  list.replaceChildren(fragment)
  reader.repaint()
  more.hidden=count>=groups.length
  retry.hidden=!health?.failed
  retry.disabled=busy
  list.setAttribute('aria-busy',String(busy))
  state.textContent=rows.length?topics[tab]+' · '+groups.length+'건'+(busy?'　갱신 중':''):busy?'소식을 불러오는 중입니다.':chosen&&!saved.length?'저장한 선수나 구단이 없어요.':filtered?'조건에 맞는 기사가 없어요.':health?.failed?'일부 목록을 확인할 수 없어요.':'이 분야에 등록된 기사가 없습니다.'
  if(!busy&&!rows.length&&!archive&&history.length)state.textContent='최근 72시간 기사가 없어요. 지난 기사에서 확인해 보세요.'
  if(rows.length)state.textContent=(archive?'72시간 이전':'최근 72시간')+' · '+state.textContent
  if(hidden.length)state.textContent+=' · 숨긴 매체 '+hidden.length+'곳'
  if(!busy&&health?.failed&&rows.length)state.textContent+=' · 일부 최신 기사를 불러오지 못했어요.'
 }
 const compact={intl:'해외',domestic:'국내',transfer:'이적',national:'대표팀'}
 for(const [id,name] of Object.entries(topics)){
  const b=reader.el('button',name)
  if(compact[id]){
   const short=reader.el('span',compact[id],'short111')
   b.replaceChildren(reader.el('span',name,'full111'),short)
   b.setAttribute('aria-label',name)
  }
  b.type='button';b.dataset.type=id;b.onclick=()=>{tab=id;reset()};nav.append(b)
 }
 more.onclick=()=>{
  const first=list.children.length
  count+=8;render()
  list.children[first]?.querySelector('a')?.focus({preventScroll:true})
 }
 preferences()
 const load=async path=>{
  const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(8500)})
  if(!r.ok||r.headers.has('X-CC-Saved'))throw Error('feed')
  return r.json()
 }
 const valid=row=>Array.isArray(row)&&(row[0]==='general'||Object.hasOwn(topics,row[0]))&&typeof row[1]==='string'&&
   typeof row[2]==='string'&&typeof row[3]==='string'&&Number.isFinite(Date.parse(row[1]))&&
   SGNewsFilters.validLink(row[3])&&
   !!window.SGNewsFilters?.football({title:row[2],url:row[3],source:row[4]})
 async function update(){
  busy=true;list.setAttribute("aria-busy","true");retry.disabled=true
  load('/transfer/records.json').then(data=>{
   if(!Array.isArray(data.deals))return
   deals=data.deals
   register=market?.validate(data)?data:null
   if(!busy)render()
  }).catch(()=>{})
  const queries={intl:'해외축구',domestic:'K리그',korean:'축구 (손흥민 OR 이강인 OR 김민재 OR 황희찬 OR 오현규)',transfer:'축구 이적 영입',national:SGNewsFilters.nationalQuery}
  try{
   let current=[],scheduled=0,changed=true
   const paint=(draw=true)=>{
    scheduled=0
    if(!changed)return
    changed=false
    source.clear()
    for(const row of current)add(...row)
    for(const row of wireRows)add(...row)
    sources();if(draw)render()
   }
   const queue=rows=>{
    current=rows;changed=true
    if(!scheduled)scheduled=requestAnimationFrame(()=>paint())
   }
   const keys=['world','league','abroad','market','korea','clubs','players']
   const server=ccData55.wire().then(w=>{
    wireRows=(w?.rows||[]).filter(r=>valid(r)&&Date.parse(r[1])>=Date.now()-14*86400000)
    unavailable=ccData55.unavailable(w)
    queue(current)
    return w
   })
   const result=await ccData55.collect('centre',[
   load('/news/feed34.json').then(rows=>{
    if(!Array.isArray(rows)||!rows.length||!rows.every(r=>Array.isArray(r)&&r.length>=4))throw Error('archive')
    return rows
   }),
   load('/players/overseas.json').then(d=>{
    if(!d?.players?.length)throw Error('players')
    return d.players.flatMap(p=>p.news.filter(n=>window.SGNewsFilters?.football(n)).map(n=>['korean',n.date,n.title,n.url,n.source]))
   }),
   ...([...Object.entries(queries),['intl','축구 (아스널 OR 리버풀 OR 맨시티 OR 레알 마드리드 OR 바르셀로나)'],['intl','축구 (음바페 OR 홀란드 OR 케인 OR 비니시우스 OR 벨링엄)']]).map(async([id,q],i)=>{
    const w=await server
    if(ccData55.current(w,keys[i]))return []
    return ccData55.retry(async()=>{
    const feed='https://news.google.com/rss/search?q='+encodeURIComponent(q)+'&hl=ko&gl=KR&ceid=KR:ko'
    const data=await load('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(feed))
    if(data.status!=='ok'||!Array.isArray(data.items))throw Error('rss')
    const rows=[]
    for(const x of data.items){
     if(!x.title||!/^https:\/\/news\.google\.com\//.test(x.link))continue
     let t=String(x.pubDate).replace(' ','T')
     if(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(t))t+='Z'
     if(Date.parse(t)<Date.now()-72*3600000)continue
     const parts=x.title.split(' - '),from=parts.length>1?parts.pop():'Google 뉴스'
     const title=parts.join(' - '),summary=String(x.description||'').replace(/<[^>]*>/g,' ').slice(0,400)
     if(window.SGNewsFilters?.football({title,summary,url:x.link,categories:x.categories,source:from}))rows.push([id,t,title,x.link,from])
    }
    return rows
    })
   })
  ],valid,queue)
  if(scheduled)cancelAnimationFrame(scheduled)
  current=result.rows;changed=true;paint(false)
  health={...result.state,wire:await server}
  }finally{busy=false;render();window.ccReturn66?.ready()}
 }
 const refresh=ccData55.pulse(update)
 retry.onclick=refresh
 window.addEventListener('online',()=>{if(!busy&&health?.failed)refresh()})
})()
