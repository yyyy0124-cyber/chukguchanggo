;(()=>{
'use strict'
const server=typeof module==='object'&&module.exports
const api=server?require('./market33.js'):window.ccTransferDesk8
if(!api){
 const p=document.querySelector('#content8 p')
 if(p)p.textContent='특집을 불러오지 못했습니다. 새로고침해 주세요.'
 return
}
const {winter,windowStatus,leagues,period,normalize,liveRoutes,level,playerHref,sourceHref,loadRegister,clubAliases,el,external}=api
const pad=n=>String(n).padStart(2,'0')
const kst=ms=>new Date(ms+32400000).toISOString().slice(0,19).replace('T',' ').replaceAll('-','.')
const stamp=s=>s.slice(5,10).replace('-','.')
const season='2026/27 겨울'
function clock(w,now){
 const state=windowStatus(w,now)
 if(!w.until||w.press)return {state,remaining:null}
 const left=Math.ceil((Date.parse(w.until)-now)/1000)
 if(left<=0)return {state:'마감',remaining:null}
 const days=Math.floor(left/86400)
 const time=[Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map(pad).join(':')
 return {state,remaining:(days?days+'일 ':'')+time,urgent:left<=86400}
}
function nextDeadline(now){
 return winter.filter(w=>w.until&&!w.press&&Date.parse(w.until)>now).sort((a,b)=>Date.parse(a.until)-Date.parse(b.until))[0]
}
function cadence(now){
 return winter.some(w=>w.until&&!w.press&&Date.parse(w.until)-now<=86400000&&Date.parse(w.until)-now>=-3600000)?60000:300000
}
function classify(data,dir,now,alias=clubAliases||{}){
 const names=new Map()
 for(const [id,c] of Object.entries(dir))for(const label of [c.name,c.short,...(alias[id]||[])])if(label)names.set(normalize(label),id)
 const tag=x=>{
  const id=x.toId||names.get(normalize(x.to))
  const code=dir[id]?.code
  const league=/^kor\.[12]$/.test(code)?'kor':winter.some(w=>w.code===code)?code:'other'
  return {x,league}
 }
 const official=data.deals.filter(x=>period(x)===season).map(tag).sort((a,b)=>(b.x.day||'').localeCompare(a.x.day||''))
 const reports=liveRoutes(data,now).filter(x=>period(x)===season&&x.day<=kst(now).slice(0,10).replaceAll('.','-')).map(tag)
 return {official,talks:reports.filter(r=>level(r.x)!=='관심'),rumors:reports.filter(r=>level(r.x)==='관심')}
}
if(server){module.exports={clock,nextDeadline,kst,cadence,classify};return}
const root=document.getElementById('content8')
const link=(href,text)=>{const a=el('a',text);a.href=href;return a}
const button=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b}
const url=new URL(location.href),keys=['official','talks','rumors'],labels=['공식 기록','협상·합의 보도','이적설']
const name=code=>code==='other'?'기타·미분류':leagues[code]||'전체 리그'
let league=[...winter.map(w=>w.code),'other'].includes(url.searchParams.get('league'))?url.searchParams.get('league'):''
let mode=keys.includes(url.searchParams.get('stage'))?url.searchParams.get('stage'):'official'
let autoStage=!keys.includes(url.searchParams.get('stage'))
let data=null,busy=false,failed=false,last=0,limit=12,day='',cache=false,partial=false,checked=''
const hero=el('section',null,'hero8')
const heading=el('div',null,'intro8'),clockLine=el('p')
heading.append(el('small','2026/27 · 이적시장 특집'),el('h1','겨울 이적시장'),clockLine)
const focus=el('div',null,'focus11'),next=el('small'),timer=el('strong'),end=el('span')
timer.setAttribute('role','timer')
focus.append(next,timer,end)
hero.append(heading,focus)
const leagueHead=el('div',null,'title11')
const clear=button('전체 리그',()=>choose(''))
leagueHead.append(el('h2','리그별 개장과 마감'),clear)
const windows=el('div',null,'windows11')
const states=winter.map(w=>{
 const card=el('article',null,'window11'),top=el('div',null,'top11'),state=el('strong')
 const pick=button(name(w.code),()=>choose(w.code))
 pick.setAttribute('aria-label',name(w.code)+' 이적 보기')
 top.append(pick,state)
 card.append(top)
 const line=el('p'),info=el('div',null,'info11')
 if(w.start)line.textContent='현지 '+stamp(w.start)+(w.end?' ~ '+stamp(w.end):' 개장')
 else line.textContent='정기 등록 일정 확인 중'
 card.append(line)
 const detail=el('span')
 if(w.until)detail.textContent='한국 '+kst(Date.parse(w.until)).slice(5,16)+' 마감'
 else detail.textContent=w.press?'보도 기준 · 시각 미정':w.start?'마감일 공지 상충':'등록 기간 미확인'
 info.append(detail)
 if(w.url)info.append(external(w.url,w.press?'보도':'공식'))
 card.append(info)
 windows.append(card)
 return {card,state,pick,w}
})
const guide=el('p','리그명을 누르면 해당 리그로 향하는 이적만 표시합니다. 개장일은 현지 날짜 기준이며, 마감 시각을 확인한 리그만 한국시간으로 환산합니다.','guide11')
const feed=el('section',null,'feed11'),header=el('div',null,'title11'),feedName=el('h2')
const update=button('새로고침',()=>refresh(true))
header.append(feedName,update)
const freshness=el('p',null,'fresh11'),controls=el('div',null,'controls11'),tabs=el('div',null,'tabs11')
freshness.setAttribute('role','status')
const select=el('select')
select.setAttribute('aria-label','영입 구단 리그')
for(const code of ['',...winter.map(w=>w.code),'other'])select.add(new Option(name(code),code))
select.onchange=()=>choose(select.value)
for(const key of keys)tabs.append(button('',()=>{autoStage=false;mode=key;limit=12;draw()}))
controls.append(select,tabs)
const grid=el('div',null,'cards8'),notice=el('p',null,'guide11')
const more=button('더 보기',()=>{const prev=limit;limit+=12;draw();grid.children[prev]?.querySelector('a')?.focus()})
more.className='more11'
const links=el('div',null,'links8')
links.append(link('/transfer/targets/','구단별 영입 후보 →'),link('/transfer/sources/','기자·출처 →'),link('/transfer/stats/','이적료 통계 →'))
feed.append(header,freshness,controls,notice,grid,more,links)
root.replaceChildren(hero,leagueHead,windows,guide,feed)
function choose(code){
 league=code
 mode='official'
 limit=12
 draw(true)
 showFeed()
}
feedName.tabIndex=-1
const jump=button('겨울 소식 바로 보기 ↓',()=>showFeed())
jump.className='jump11'
heading.append(jump)
function showFeed(){
 feed.scrollIntoView({block:'start'})
 feedName.focus({preventScroll:true})
}
function tick(){
 if(document.hidden)return
 const now=Date.now()
 clockLine.textContent='한국시간 '+kst(now)
 const w=nextDeadline(now)
 if(w){
  const c=clock(w,now)
  next.textContent='다음 마감 · '+name(w.code)
  timer.textContent=c.remaining
  end.textContent='한국 '+kst(Date.parse(w.until)).slice(0,16)
 }else{
  next.textContent='마감 시각이 공개된 리그'
  timer.textContent='마감 완료'
  end.textContent='리그별 공지를 확인하세요.'
 }
 for(const {state,w,card} of states){
  const c=clock(w,now)
  const text=c.urgent?c.remaining+' 후 마감':c.state
  if(state.textContent!==text)state.textContent=text
  card.classList.toggle('urgent11',!!c.urgent)
 }
 if(day!==kst(now).slice(0,10)){day=kst(now).slice(0,10);if(data)draw()}
 if(now-last>=cadence(now))refresh()
}
function card({x,league:code}){
 const item=el('article',null,'report8'),head=el('div',null,'bar8')
 const official=!!x.type
 head.append(el('span',official?x.type:(level(x)==='관심'?'이적설':level(x)+' 보도')+' · 미확정',official?'official8':'rumor8'),el('time',x.day?x.day.replaceAll('-','.'):period(x)))
 const h=el('h3')
 h.append(link(playerHref(x),x.name+' ›'))
 const club=n=>n==='PSG'?'파리 생제르맹':n==='LAFC'?'로스앤젤레스 FC':n
 const path=x.type==='재계약'?club(x.to)+' · 계약 연장':club(x.src)+' → '+club(x.to)
 item.append(head,h,el('strong',path,'route11'))
 if(x.details)item.append(el('p',x.details.replaceAll('PSG','파리 생제르맹')))
 if(official&&x.fee!=='금액 미확인')item.append(el('strong',x.fee))
 const foot=el('div',null,'foot8')
 foot.append(el('small',name(code)),external(x.url,official?x.registered?'리그 등록':'공식 원문':x.site))
 if(!official)foot.append(link(sourceHref(x),'출처 이력 →'))
 item.append(foot)
 return item
}
function draw(prefer=false){
 select.value=league
 clear.setAttribute('aria-pressed',String(!league))
 for(const {w,pick,card} of states){
  pick.setAttribute('aria-pressed',String(w.code===league))
  card.classList.toggle('selected11',w.code===league)
 }
 feedName.textContent=name(league)+' 겨울 소식'
 const lists=data?classify(data,window.ccClubs30||{},Date.now()):{official:[],talks:[],rumors:[]}
 for(const k of keys)lists[k]=lists[k].filter(r=>!league||league===r.league)
 if(prefer&&!lists[mode].length)mode=keys.find(k=>lists[k].length)||'official'
 for(const [i,b] of [...tabs.children].entries()){
  const k=keys[i]
  b.textContent=labels[i]+' '+lists[k].length
  b.setAttribute('aria-pressed',String(mode===k))
 }
 for(const [k,v] of Object.entries({league,stage:mode==='official'&&!league?'':mode})){
  if(v)url.searchParams.set(k,v);else url.searchParams.delete(k)
 }
 if(location.href!==url.href)history.replaceState(history.state,'',url)
 notice.textContent=mode==='official'?'2026년 11월~2027년 4월 발표·등록 기준입니다. 개장 전 발표와 재계약도 포함하며 실제 등록일과 다를 수 있습니다.':'최근 7일간의 겨울 이적 관련 보도입니다. 구단 간 합의 보도도 공식 발표 전에는 미확정입니다.'
 const list=lists[mode]
 grid.replaceChildren(...list.slice(0,limit).map(card))
 if(!list.length)grid.append(el('p',!data?(failed?'기록을 불러오지 못했습니다. 새로고침을 눌러 주세요.':'기록을 불러오는 중입니다.'):mode==='official'?'해당 리그에 등록된 겨울 공식 기록이 없습니다.':'해당 조건에 맞는 최근 보도가 없습니다.','empty8'))
 more.hidden=list.length<=limit
 more.textContent='더 보기 · '+Math.max(0,list.length-limit)+'건 남음'
}
function status(){
 update.disabled=busy
 update.textContent=busy?'갱신 중':'새로고침'
 const msg=[failed?(data?'갱신 실패 · 이전 자료 표시':'자료 요청 실패'):cache?'저장된 자료 표시':'',partial?'이전 자료 일부 누락':'',data?'자료 확인 '+data.checked.slice(0,16).replace('T',' ').replaceAll('-','.'):'',checked&&!failed&&!cache?'목록 조회 '+checked:'']
 freshness.textContent=msg.filter(Boolean).join(' · ')+(data?' (한국시간)':'')
}
async function refresh(force=false){
 if(busy||document.hidden||(!force&&Date.now()-last<cadence(Date.now())))return
 busy=true;status()
 try{
  const result=await loadRegister()
  const first=!data
  const changed=first||result.data.checked!==data.checked||result.data.deals.length!==data.deals.length||partial!==result.partial
  data=result.data;partial=result.partial;cache=result.saved
  failed=false;checked=kst(Date.now()).slice(11,19)
  if(changed||force)draw(first&&!!league&&autoStage)
 }catch{failed=true;if(!data)draw()}
 finally{busy=false;last=Date.now();status()}
}
const help=el('details',null,'help11')
help.append(el('summary','시간과 갱신 기준'),el('p','기기 시계를 기준으로 남은 시간을 매초 계산합니다. 마감은 일반 등록 기간 기준이며 예외 등록과 뒤늦은 발표는 별개입니다. 독일은 보도 기준이며 스페인은 공식 안내의 마감일이 달라 시각을 표시하지 않습니다.'),el('p','화면을 보는 동안 축구창고 목록을 5분마다 조회합니다. 마감 시각이 확인된 리그의 마감 24시간 전부터 마감 뒤 1시간까지는 1분마다 조회합니다. 자료 확인은 원본 기록의 확인 시점이며, 목록 조회는 화면에서 자료를 불러온 시점입니다.'))
guide.after(help)
draw();tick()
document.addEventListener('visibilitychange',tick)
window.addEventListener('pageshow',tick)
window.addEventListener('online',()=>refresh(true))
setInterval(tick,1000)
})()
