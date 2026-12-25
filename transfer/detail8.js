;(()=>{
 'use strict'
 const desk=document.getElementById('transferDesk8'),root=document.getElementById('content8')
 const api=window.ccTransferDesk8
 if(!desk||!root)return
 if(!api){
  root.querySelector('p').textContent='이적 자료를 불러오지 못했습니다. 새로고침해 주세요.'
  return
 }
 const {loadRegister,liveRoutes,playerHref,targetsHref,playerView,clubBoard,period,priorSteps,level,estimate,won,money,reportedFee,photoFor,fillPhotos,el,external,normalize,clubAliases}=api
 const byClub=desk.dataset.mode==='targets'
 const directory=window.ccClubs30||{},ids=new Map()
 for(const [id,c] of Object.entries(directory)){
  for(const name of [c.name,c.short,...(clubAliases[id]||[])])if(name)ids.set(normalize(name),id)
 }
 const link=(url,text,cls='')=>{const a=el('a',text,cls);a.href=url;return a}
 const button=(txt,fn,cls='')=>{const b=el('button',txt,cls);b.type='button';b.onclick=fn;return b}
 const market=(key,value)=>'/transfer/?'+new URLSearchParams({[key]:value})
 const stamp=x=>x.day?x.day.replaceAll('-','.')+(x.registered?' 등록':''):period(x)
 const label=n=>({PSG:'파리 생제르맹',LAFC:'로스앤젤레스 FC'})[n]||n
 function team(name,id){
  const key=id||ids.get(normalize(name))
  const item=key&&Object.hasOwn(directory,key)?link('/teams/'+key+'/',label(name),'team8'):el('span',label(name),'team8')
  if(window.ccMark?.match){
   const mark=el('template')
   mark.innerHTML=window.ccMark.match(name)
   item.prepend(mark.content)
  }
  return item
 }
 function route(x){
  const box=el('div',null,'route8')
  if(x.type==='재계약')box.append(team(x.to,x.toId),el('small','계약 연장'))
  else box.append(team(x.src,x.srcId),el('span','→','arrow8'),team(x.to,x.toId))
  return box
 }
 const reportLabel=x=>level(x)==='관심'?'이적설':level(x)+' 보도'
 const credit=x=>[x.site,x.reporter,x.via&&x.via+' 인용'].filter(Boolean).join(' · ')
 function title(text){
  document.title=text+' | 축구창고'
  return el('h1',text)
 }
 function share(){
  const box=el('div',null,'share8')
  const b=button('공유',async()=>{
   const url=location.href
   if(navigator.share)try{await navigator.share({title:document.title,url});return}catch(e){if(e.name==='AbortError')return}
   try{
    await navigator.clipboard.writeText(url);b.textContent='복사됨'
    setTimeout(()=>{b.textContent='공유'},1800)
   }catch{
    const field=el('input');field.readOnly=true;field.value=url;field.setAttribute('aria-label','공유 주소')
    box.replaceChildren(field);field.select()
   }
  })
  box.append(b)
  return box
 }
 function banner(tag,name,count){
  const hero=el('div',null,'hero8'),text=el('div',null,'intro8')
  text.append(el('small',tag),title(name),el('p',count))
  hero.append(text,share())
  return hero
 }
 function notice(message,href,text){
  const box=el('div',null,'empty8')
  box.append(el('p',message),link(href,text))
  return box
 }
 function section(name){
  const s=el('section',null,'part8')
  s.append(el('h2',name))
  return s
 }
 function history(data,x){
  const card=el('article',null,'move8')
  const top=el('div',null,'bar8')
  top.append(el('time',stamp(x)),el('strong',x.type,'official8'))
  card.append(top,route(x))
  const price=estimate(data,x),amount=won(x.fee,data.rates)
  if(x.fee!=='금액 미확인'){
   const fee=el('strong',/^\d/.test(x.fee)?'공식 이적료 '+x.fee:x.fee,'fee8')
   if(amount)fee.append(el('span',' · '+money(amount)+' ('+data.rates.date+' 환율)'))
   card.append(fee)
  }else if(!['우선지명','자유계약','재계약'].includes(x.type)){
   card.append(el('small',x.type==='임대'?'공식 임대료 미확인':'공식 이적료 미확인'))
  }
  if(x.details)card.append(el('p',x.details))
  if(price){
   const line=el('p','보도 금액 '+reportedFee(price.fee,data.rates)+' · ','quoted8')
   line.append(external(price.url,price.site))
   card.append(line)
  }
  const steps=priorSteps(data,x)
  if(steps.length){
   const list=el('ol',null,'steps8')
   for(const v of steps){
    const row=el('li')
    row.append(el('time',stamp(v)),el('strong',v.stage),external(v.url,credit(v)))
    if(v.details)row.append(el('p',v.details))
    list.append(row)
   }
   const last=el('li')
   last.append(el('time',stamp(x)),el('strong',x.registered?'등록':'공식 발표'),external(x.url,'원문'))
   list.append(last)
   card.append(list,link('/transfer/sources/?'+new URLSearchParams({view:'history',q:x.name}),'보도와 공식 발표 대조 →'))
  }else card.append(external(x.url,x.registered?'리그 등록 원문':'공식 원문'))
  return card
 }
 function reportCard(data,x,includePlayer){
  const card=el('article',null,'report8')
  const top=el('div',null,'bar8')
  top.append(el('span',reportLabel(x)+' · 미확정','rumor8'),el('time',stamp(x)))
  card.append(top)
  if(includePlayer){
   const who=el('h3')
   who.append(link(playerHref(x),x.name+' ›'))
   card.append(who,team(x.src,x.srcId))
  }else card.append(route(x))
  card.append(el('p',x.details))
  const prior=priorSteps(data,x)
  if(prior.length){
   const past=el('details')
   past.append(el('summary','이전 보도 '+prior.length+'건'))
   for(const v of prior)past.append(external(v.url,stamp(v)+' · '+v.stage+' · '+credit(v)))
   card.append(past)
  }
  const foot=el('div',null,'foot8')
  foot.append(external(x.url,credit(x)),link(api.sourceHref(x),x.reporter?'기자별 보도 →':'매체별 보도 →'))
  if(!includePlayer)foot.append(link(targetsHref(x.to),label(x.to)+' 영입 후보 →'))
  card.append(foot)
  return card
 }
 function player(data){
  const params=new URLSearchParams(location.search)
  if(!params.has('id')&&!params.has('name')){
   const list=section('선수 찾기'),field=el('input'),results=el('div',null,'cards8')
   field.type='search';field.placeholder='선수 이름 또는 구단 입력';field.setAttribute('aria-label',field.placeholder)
   const rows=[...liveRoutes(data),...data.deals]
   function find(){
    const term=normalize(field.value)
    results.replaceChildren()
    const seen=new Set()
    for(const row of rows){
     if(term&&![row.name,row.latin,row.player,row.src,row.to].some(t=>t&&normalize(t).includes(term)))continue
     const key=row.player||row.name
     if(seen.has(key))continue
     seen.add(key)
     const href=row.player?playerHref(row):'/transfer/player/?'+new URLSearchParams({name:row.name})
     results.append(link(href,row.name+' →','pick8'))
     if(seen.size===12)break
    }
    if(!seen.size)results.append(el('p','일치하는 선수가 없습니다.'))
   }
   field.oninput=find
   find()
   list.append(field,results)
   root.append(banner('이적시장 · 선수 검색','선수별 이적 이력','선수 이름이나 구단명으로 공식 기록과 최근 보도를 찾아보세요.'),list)
   return
  }
  const detail=playerView(data,{id:params.get('id'),name:params.get('name'),from:params.get('from')})
  if(!detail){
   root.append(title('선수별 이적 상세'),notice('연결된 기록이 없습니다. 보도 기간이 끝났거나 주소가 변경됐을 수 있습니다.','/transfer/','이적시장에서 선수 검색 →'))
   return
  }
  if(detail.choices){
   root.append(title('선수 이력 선택'),el('p','같은 이름의 기록이 있습니다. 구단을 확인해 선택하세요.'))
   const choices=section('선수와 구단')
   for(const x of detail.choices)choices.append(link(playerHref(x),x.name+' · '+x.src+' → '+x.to,'pick8'))
   root.append(choices)
   return
  }
  const {anchor:x,records,reports}=detail
  const hero=banner('선수별 이적 상세',x.name,'공식 기록 '+records.length+'건 · 미확정 보도 '+reports.length+'건')
  document.title=x.name+' 이적 이력·보도 | 축구창고'
  const face=el('span',x.name[0],'face8')
  face.setAttribute('aria-hidden','true')
  const photo=photoFor(x)
  if(x.player)face.dataset.portrait=x.player
  else if(photo){
   const img=new Image()
   img.alt='';img.referrerPolicy='no-referrer'
   img.onerror=()=>{
    if(img.src.startsWith('https://thumb.wikimedia.org/'))img.src=photo.url.replace('https://thumb.','https://upload.')
    else img.remove()
   }
   img.src=photo.url;face.append(img)
  }
  hero.prepend(face)
  const links=el('div',null,'links8')
  if(x.player)links.append(link('/players/'+x.player+'/','선수 기록 →'))
  links.append(link('/transfer/player/','다른 선수 찾기 →'))
  links.append(link(market('q',x.name),'관련 속보·통합 검색 →'))
  root.append(hero,links)
  fillPhotos()
  const grid=el('div',null,'playerGrid8')
  const official=section('공식 이적 이력'),reportsBox=section('행선지별 보도')
  for(const row of records)official.append(history(data,row))
  if(!records.length)official.append(el('p','축구창고에 등록된 공식 이적 기록이 없습니다.'))
  if(records.some(r=>won(r.fee,data.rates)))official.append(el('small','원화 환산은 '+data.rates.date+' 유럽중앙은행 기준입니다.'))
  if(records.some(r=>!r.day))official.append(el('small','개별 발표일이 없는 기록은 시즌으로 표시합니다.'))
  if(reports.length){
   reportsBox.append(el('p','최근 7일의 언론 보도입니다. 구단 간 합의 보도도 공식 발표 전에는 미확정입니다.'))
   for(const row of reports)reportsBox.append(reportCard(data,row,false))
   grid.append(reportsBox,official)
  }else{
   reportsBox.append(el('p','최근 7일간 등록된 미확정 보도가 없습니다.'),link('/transfer/targets/','다른 구단 영입 후보 보기 →'))
   grid.append(official,reportsBox)
  }
  root.append(grid)
  if(photo&&!x.player){
   const line=el('small',null,'credit8')
   line.append(external(photo.source,'사진 원본'),' · '+photo.author+' · ',external(photo.terms,photo.license),' · 원형 표시')
   root.append(line)
  }
 }
 function board(data){
  const params=new URLSearchParams(location.search)
  const rows=liveRoutes(data)
  const names=[...new Set(rows.map(x=>x.to))].sort((a,b)=>a.localeCompare(b,'ko'))
  const selected=params.get('club')||''
  if(selected&&selected.length<=100&&!names.includes(selected))names.unshift(selected)
  const picker=el('select')
  picker.setAttribute('aria-label','영입 후보 구단')
  picker.add(new Option('전체 구단',''))
  for(const name of names)picker.add(new Option(label(name),name))
  if(names.includes(selected))picker.value=selected
  const levels=['','관심','협상','합의'],captions=['전체','이적설','협상 보도','합의 보도']
  let stage=levels.includes(params.get('stage'))?params.get('stage'):''
  const tabs=el('div',null,'tabs8'),toolbar=el('div',null,'toolbar8')
  const hero=banner('최근 7일 · 미확정 보도','구단별 영입 후보','')
  const note=el('p','각 구단의 영입 대상으로 언론에 보도된 선수입니다. 여러 구단과 연결된 선수는 각 구단에 표시하며, 공식 발표가 확인된 이적은 제외합니다.','note8')
  const list=el('div',null,'board8')
  const stats=hero.querySelector('p')
  stats.setAttribute('role','status')
  function draw(change){
   const club=picker.value
   const {all,filtered,entries,people}=clubBoard(rows,club,stage)
   stats.textContent=entries.length+'개 구단 · 선수 '+people+'명 · 영입 보도 '+filtered.length+'건'
   document.title=(club?label(club):'구단별')+' 영입 후보 | 축구창고'
   for(const [i,b] of Array.from(tabs.children).entries()){
    b.setAttribute('aria-pressed',levels[i]===stage)
    b.textContent=captions[i]+' '+(i?all.filter(x=>level(x)===levels[i]).length:all.length)
   }
   if(change){
    const url=new URL(location.href)
    for(const [key,v] of Object.entries({club,stage}))if(v)url.searchParams.set(key,v);else url.searchParams.delete(key)
    window.history.replaceState(null,'',url)
   }
   list.replaceChildren()
   list.classList.toggle('single8',entries.length===1)
   if(!entries.length){
    const empty=notice(stage?'이 단계에 해당하는 영입 보도가 없습니다.':'최근 7일간 등록된 영입 후보가 없습니다.','/transfer/','이적 기록 보기 →')
    if(club||stage)empty.append(button('전체 후보 보기',()=>{picker.value='';stage='';draw(true);picker.focus()}))
    list.append(empty)
   }
   for(const [name,group] of entries){
    const panel=el('section',null,'group8')
    const head=el('div',null,'clubHead8'),h=el('h2')
    h.append(team(name,group[0].toId),el('small',group.length+'명'))
    head.append(h,link(market('club',name),'이적 기록 →'))
    const cards=el('div',null,'cards8')
    for(const x of group)cards.append(reportCard(data,x,true))
    panel.append(head,cards);list.append(panel)
   }
  }
  for(const key of levels)tabs.append(button('',()=>{stage=key;draw(true)}))
  picker.onchange=()=>{stage='';draw(true)}
  toolbar.append(picker,tabs)
  root.append(hero,note,toolbar,list)
  draw(false)
 }
 let loading=false,last=0,checked='',count=-1
 async function refresh(){
  if(loading||document.hidden||Date.now()-last<60000)return
  loading=true
  try{
   const {data,saved,partial,version}=await loadRegister()
   const n=liveRoutes(data).length
   const state=version
   if(state===checked&&n===count&&root.querySelector('.stamp8')){last=Date.now();return}
   const query=root.querySelector('.part8 input[type=search]')?.value
   root.replaceChildren()
   if(byClub)board(data);else player(data)
   const input=root.querySelector('.part8 input[type=search]')
   if(input&&query){input.value=query;input.oninput()}
   const time=data.checked.slice(0,16).replace('T',' ').replaceAll('-','.')
   const stamp=api.registerStamp(saved,partial,time,()=>{last=0;return refresh()})
   const lead=root.firstElementChild
   if(lead.matches('h1'))lead.classList.add('heading12')
   lead.after(stamp)
   checked=state;count=n;last=Date.now()
  }catch{
   if(!checked)root.replaceChildren(title('이적 자료를 불러오지 못했습니다'),button('다시 불러오기',refresh))
   else{count=-1;const stamp=root.querySelector('.stamp8');if(stamp)stamp.textContent='갱신에 실패해 이전 기록을 표시합니다.'}
  }finally{loading=false}
 }
 refresh()
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('online',()=>{last=0;refresh()})
 window.addEventListener('pageshow',refresh)
 setInterval(refresh,15*60000)
})()
