;(()=>{
'use strict'
const server=typeof module==='object'&&module.exports
const api=server?require('./market33.js'):window.ccTransferDesk8
if(!api){
 const p=document.querySelector('#content8 p')
 if(p)p.textContent='출처를 불러오지 못했습니다. 새로고침해 주세요.'
 return
}
const {currentReports,loadRegister,playerHref,level,normalize,el,external}=api
const roles={reporter:'작성 기자',site:'매체·공시',via:'인용 출처'}
const fields=Object.keys(roles)
const route=x=>JSON.stringify([x.name,x.src,x.to])
const identity=(k,v)=>JSON.stringify([k,v])
function article(url){
 const u=new URL(url)
 if(/^(www\.)?skysports\.com$/.test(u.hostname)){
  const id=u.pathname.match(/^\/(?:football|transfer)\/news\/(\d{7,})(?:\/|$)/)?.[1]
  if(id)return 'sky:'+id
 }
 u.hash=''
 for(const k of [...u.searchParams.keys()])if(/^utm_|^fbclid$|^gclid$/i.test(k))u.searchParams.delete(k)
 u.searchParams.sort()
 return u.href
}
const articles=rows=>new Set(rows.map(x=>article(x.url))).size
function collect(data,now=Date.now()){
 const items=currentReports(data,now).filter(x=>x.day<=new Date(now+32400000).toISOString().slice(0,10))
 const history=[]
 for(const x of data.history||[]){
  const deal=data.deals.find(y=>route(y)===route(x)&&y.day===x.announced&&x.day<=y.day)
  if(deal)history.push({...x,deal})
 }
 return {items,history}
}
function select(rows,{source='',q='',watch=false,stars=new Set()}={}){
 const term=normalize(q)
 return rows.filter(x=>{
  const ids=fields.filter(k=>x[k]).map(k=>identity(k,x[k]))
  return (!source||ids.includes(source))&&(!watch||ids.some(k=>stars.has(k)))&&
   (!term||[x.name,x.src,x.to,x.reporter,x.site,x.via].some(v=>v&&normalize(v).includes(term)))
 })
}
function group(rows){
 const map=new Map()
 for(const x of [...rows].sort((a,b)=>b.day.localeCompare(a.day))){
  const key=route(x)+'|'+(x.deal?.day||'')
  if(!map.has(key))map.set(key,[])
  map.get(key).push(x)
 }
 return [...map.values()]
}
function evidence(x){
 return x.site.endsWith('공시')?'구단 공시':x.via?'인용 출처 명시':x.reporter?'작성 기자 명시':'작성 기자 미기재'
}
if(server){module.exports={article,articles,collect,select,group,evidence,identity};return}
const root=document.getElementById('content8')
const key='cc.transfer.sources.v1'
const starList=()=>{
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  return new Set(Array.isArray(saved)?saved.filter(s=>typeof s==='string'&&s.length<320).slice(0,100):[])
 }catch{return new Set()}
}
const link=(href,text,cls='')=>{const a=el('a',text,cls);a.href=href;return a}
const btn=(txt,fn,cls='')=>{const b=el('button',txt,cls);b.type='button';b.onclick=fn;return b}
const date=s=>s.replaceAll('-','.')
const club=n=>n==='PSG'?'파리 생제르맹':n==='LAFC'?'로스앤젤레스 FC':n
const tag=x=>level(x)==='관심'?'관심설':level(x)+' 보도'
const titleOf=k=>{const [field,v]=JSON.parse(k);return roles[field]+' · '+v}
function render({data,saved,partial},watch=false){
 const {items,history:past}=collect(data)
 const all=[...items,...past],url=new URL(location.href),params=url.searchParams
 const stars=starList()
 const field=fields.find(k=>params.get(k)&&params.get(k).length<=260)
 let active=field?identity(field,params.get(field)):''
 let mode=params.get('view')==='history'?'history':'live'
 const hero=el('div',null,'hero8'),intro=el('div',null,'intro8')
 intro.append(el('small','이적시장 · 출처 확인'),el('h1','기자별 보도와 이적설 근거'),el('p','기사를 쓴 기자와 기사에서 인용한 출처를 구분합니다. 구단 간 합의 보도도 공식 발표 전에는 미확정입니다.'))
 hero.append(intro)
 const stamp=el('p',(saved?'저장된 기록 · ':'')+(partial?'이전 기록 일부 누락 · ':'')+'자료 확인 '+date(data.checked.slice(0,16).replace('T',' '))+' 한국시간','stamp8')
 const controls=el('section',null,'controls10'),form=el('div',null,'form10')
 const source=el('select'),search=el('input')
 search.type='search';search.maxLength=60;search.placeholder='선수·구단·기자·매체 검색'
 search.setAttribute('aria-label',search.placeholder);search.value=(params.get('q')||'').slice(0,60)
 source.setAttribute('aria-label','기자·매체·인용 출처 선택')
 source.add(new Option('전체 기자·출처',''))
 for(const k of fields){
  const area=el('optgroup');area.label=roles[k]
  const names=new Set(all.map(x=>x[k]).filter(Boolean))
  if(k===field)names.add(params.get(k))
  for(const v of [...names].sort((a,b)=>a.localeCompare(b,'ko'))){
   const option=new Option(roles[k]+' · '+v,identity(k,v))
   area.append(option)
  }
  if(names.size)source.append(area)
 }
 const tabs=el('div',null,'switch10')
 const live=btn('',()=>{mode='live';draw()})
 const archived=btn('',()=>{mode='history';draw()})
 const only=btn('',()=>{watch=!watch;active='';search.value='';draw()})
 const reset=btn('초기화',()=>{active='';mode='live';watch=false;search.value='';draw();search.focus()})
 const picks=el('div',null,'picks10'),savedBox=el('div',null,'saved10')
 const notice=el('p',null,'notice10')
 notice.setAttribute('role','status')
 const board=el('div',null,'board10'),overview=el('div',null,'overview10')
 overview.setAttribute('aria-live','polite')
 function pick(id){
  active=id;watch=false;search.value=''
  if(active&&!select(mode==='live'?items:past,{source:id}).length&&select(mode==='live'?past:items,{source:id}).length)mode=mode==='live'?'history':'live'
  draw()
  source.focus({preventScroll:true})
  controls.scrollIntoView({block:'nearest'})
 }
 source.onchange=()=>pick(source.value)
 search.oninput=()=>draw()
 form.append(source,search,reset)
 tabs.append(live,archived,only)
 controls.append(form,picks,tabs,savedBox,notice)
 const explainer=el('details',null,'rules10')
 explainer.append(el('summary','출처와 보도 이력 읽는 법'),el('p','작성 기자와 인용 출처는 등록된 정보만 표시합니다. 기자 이름이 없어도 매체 또는 게재 링크를 확인할 수 있습니다. 기사에 인용 정보가 등록되지 않았다고 해서 직접 취재한 기사라는 뜻은 아닙니다.'),el('p','같은 기사에서 여러 선수를 다루면 원문은 1개로 집계합니다. 서로 다른 주소라도 같은 보도를 인용했을 수 있어, 원문 수는 독립적으로 확인된 횟수가 아닙니다.'),el('p','과거 사례는 공식 발표가 확인된 이적만 보관합니다. 무산 사례가 포함되지 않아 기자나 매체의 적중률을 계산하지 않습니다. 같은 날짜의 발표와 보도는 선후 관계를 알 수 없습니다.'))
 root.replaceChildren(hero,stamp,controls,overview,explainer,board)
 function save(id){
  const next=new Set(stars)
  if(next.has(id))next.delete(id);else next.add(id)
  if(next.size>100){notice.textContent='관심 출처는 100개까지 저장할 수 있습니다.';return}
  try{
   if(next.size)localStorage.setItem(key,JSON.stringify([...next]));else localStorage.removeItem(key)
   stars.clear();for(const v of next)stars.add(v)
   draw()
   notice.textContent=titleOf(id)+(stars.has(id)?' · 이 브라우저에 저장했습니다.':' · 관심 출처에서 해제했습니다.')
   ;(savedBox.querySelector('.save10')||source).focus({preventScroll:true})
  }catch{notice.textContent='브라우저에서 저장을 허용하지 않아 관심 출처를 변경하지 못했습니다.'}
 }
 function card(rows){
  const first=rows[0],deal=first.deal
  const item=el('article',null,'item10')
  const head=el('div',null,'head10')
  const h=el('h2')
  h.append(link(playerHref(deal||first),first.name+' ›'))
  head.append(h,el('span',deal?'공식 발표 대조':tag(first)+' · 미확정',deal?'official8':'rumor8'))
  const path=el('div',null,'path10')
  path.append(el('strong',club(first.src)),el('span','→'),el('strong',club(first.to)))
  item.append(head,path)
  if(deal){
   const line=el('div',null,'official10')
   line.append(el('time',date(deal.day)),external(deal.url,deal.registered?'리그 등록 원문':'공식 발표 원문'))
   item.append(line)
  }
  for(const x of rows){
   const row=el('div',null,'entry10')
   const meta=el('div',null,'meta10')
   meta.append(el('time',date(x.day)),el('b',tag(x)),el('small',evidence(x)))
   const who=el('div',null,'who10')
   for(const k of ['site','reporter','via'])if(x[k]){
    const id=identity(k,x[k])
    const b=btn((k==='reporter'?'작성 ':k==='via'?'인용 ':'')+x[k],()=>pick(id))
    b.setAttribute('aria-label',titleOf(id)+' 보도 보기')
    who.append(b)
   }
   const host=new URL(x.url).hostname.replace(/^www\./,'')
   row.append(meta,who)
   if(x.details)row.append(el('p',x.details.replaceAll('PSG','파리 생제르맹')))
   row.append(external(x.url,'근거 원문 · '+host))
   item.append(row)
  }
  return item
 }
 function draw(){
  source.value=active
  notice.textContent=''
  const filter={source:active,q:search.value,watch,stars}
  const current=select(items,filter),previous=select(past,filter)
  const rows=mode==='live'?current:previous
  const routes=group(rows)
  live.textContent='최근 7일 '+group(current).length
  archived.textContent='공식 대조 '+group(previous).length
  only.textContent='★ 관심 출처 '+stars.size
  for(const [b,on] of [[live,mode==='live'],[archived,mode==='history'],[only,watch]])b.setAttribute('aria-pressed',String(on))
  for(const k of [...fields,'view','q'])params.delete(k)
  if(active){const [k,v]=JSON.parse(active);params.set(k,v)}
  if(mode==='history')params.set('view',mode)
  if(search.value.trim())params.set('q',search.value.trim())
  if(url.href!==location.href)history.replaceState(history.state,'',url)
  picks.replaceChildren()
  const authors=[...new Set(all.map(x=>x.reporter).filter(Boolean))]
  if(authors.length){
   picks.append(el('small','작성 기자'))
   for(const name of authors.slice(0,6)){
    const id=identity('reporter',name)
    const b=btn(name,()=>pick(active===id?'':id))
    b.setAttribute('aria-pressed',String(active===id));picks.append(b)
   }
  }
  savedBox.replaceChildren()
  if(active){
   const b=btn(stars.has(active)?'★ 관심 해제':'☆ 관심 저장',()=>save(active),'save10')
   b.setAttribute('aria-pressed',String(stars.has(active)))
   savedBox.append(el('strong',titleOf(active)),b)
  }else if(watch){
   for(const id of stars){
    let pair
    try{pair=JSON.parse(id)}catch{continue}
    if(!Array.isArray(pair)||!fields.includes(pair[0])||typeof pair[1]!=='string')continue
    const b=btn(titleOf(id)+' ×',()=>save(id))
    b.setAttribute('aria-label',titleOf(id)+' 관심 해제')
    savedBox.append(b)
   }
  }
  const headline=mode==='live'?'미확정 보도':'공식 발표와 대조한 사례'
  document.title=(active?titleOf(active):'기자별 보도')+' · '+headline+' | 축구창고'
  overview.replaceChildren(el('h2',headline),el('strong','이적 경로 '+routes.length+'건 · 원문 '+articles(rows)+'개'))
  if(mode==='history')overview.append(el('p','공식 발표로 이어진 사례만 모았습니다. 이 목록으로 기자별 적중률을 판단할 수 없습니다.'))
  board.replaceChildren()
  if(!routes.length){
   const box=el('div',null,'empty8')
   const msg=watch&&!stars.size?'기자나 매체를 선택한 뒤 관심 저장을 눌러 주세요.':mode==='history'?'이 조건에 연결된 공식 발표가 없습니다.':'최근 7일 동안 이 조건에 맞는 미확정 보도가 없습니다.'
   box.append(el('p',msg),btn('전체 보도 보기',()=>{watch=false;active='';search.value='';mode='live';draw();source.focus()}))
   board.append(box)
  }else for(const r of routes)board.append(card(r))
 }
 draw()
 return ()=>watch
}
let busy=false,updated=0,version='',watching=()=>false
async function refresh(){
 if(busy||document.hidden||Date.now()-updated<60000)return
 busy=true
 try{
  const result=await loadRegister()
  const v=[result.data.checked,result.saved,result.partial,currentReports(result.data).length].join('|')
  if(v!==version){
   const wasWatching=watching()
   watching=render(result,wasWatching)
   version=v
  }
  updated=Date.now()
 }catch{
  const stamp=root.querySelector('.stamp8')
  if(stamp){stamp.textContent='이전 기록을 표시합니다. 갱신에 실패했습니다.';version=''}
  else root.replaceChildren(el('h1','출처를 불러오지 못했습니다'),btn('다시 불러오기',refresh))
 }finally{busy=false}
}
refresh()
document.addEventListener('visibilitychange',refresh)
window.addEventListener('online',()=>{updated=0;refresh()})
window.addEventListener('storage',e=>{if(!e.key||e.key===key){updated=0;version='';refresh()}})
setInterval(refresh,15*60000)
})()
