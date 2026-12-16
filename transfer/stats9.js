;(()=>{
'use strict'
const server=typeof module==='object'&&module.exports
const api=server?require('./market33.js'):window.ccTransferDesk8
if(!api){
 const p=document.querySelector('#content8 p')
 if(p)p.textContent='이적 통계를 불러오지 못했습니다. 새로고침해 주세요.'
 return
}
const {won,period,normalize,loadRegister,el,playerHref,external,money}=api
// Use the directory on the buying side. No league is inferred from the seller.
// Galatasaray also appears in the domestic fixture list on /teams/besiktas/.
function prepare(data,directory){
 const byName=new Map()
 for(const c of Object.values(directory))for(const name of [c.name,c.short])if(name&&c.league)byName.set(normalize(name),c.league)
 return data.deals.filter(x=>x.type==='완전 이적').map(x=>{
  const season=period(x)
  const league=directory[x.toId]?.league||byName.get(normalize(x.to))||
   (x.to==='갈라타사라이'&&/^202[56]\//.test(season)?'튀르키예 쉬페르리그':'')
  const amount=/^\d/.test(x.fee)?won(x.fee,data.rates):null
  return {x,league,season,amount}
 })
}
function summarize(rows){
 const paid=rows.filter(r=>r.amount>0).sort((a,b)=>b.amount-a.amount)
 const count=paid.length,mid=Math.floor(count/2)
 const total=count?paid.reduce((sum,r)=>sum+r.amount,0):null
 const median=count?(paid[mid].amount+paid[count-1-mid].amount)/2:null
 return {total,median,count,paid,all:rows.length,mean:count?total/count:null}
}
function rankBy(rows,key,metric='total'){
 const groups=new Map()
 for(const r of rows){
  const label=key==='club'?r.x.to:r[key]
  if(!groups.has(label))groups.set(label,[])
  groups.get(label).push(r)
 }
 let last=null,rank=0,place=0
 return Array.from(groups,([label,group])=>({label,...summarize(group)}))
  .sort((a,b)=>Number(!a.label)-Number(!b.label)||b[metric]-a[metric]||a.label.localeCompare(b.label,'ko'))
  .map(row=>{
   if(!row.label||!row.count)return {...row,rank:null}
   place++
   if(last!==row[metric])rank=place
   last=row[metric]
   return {...row,rank}
  })
}
if(server){module.exports={prepare,summarize,rankBy};return}
const root=document.getElementById('content8')
const url=new URL(location.href)
const link=(href,text)=>{const a=el('a',text);a.href=href;return a}
const btn=(txt,fn,cls='')=>{const b=el('button',txt,cls);b.type='button';b.onclick=fn;return b}
const cash=v=>v?money(v).replace('약 ',''):'자료 없음'
const displayName=n=>n==='PSG'?'파리 생제르맹':n==='LAFC'?'로스앤젤레스 FC':n
function box(title,note,cls=''){
 const s=el('section',null,'panel9 '+cls)
 s.append(el('h2',title),el('p',note,'tip9'))
 return s
}
const groupLabels={league:'리그',club:'구단',season:'이적시장'}
function chart(rows,key,metric,choose,selection){
 const items=rankBy(rows,key,metric)
 const graph=el('div',null,'bars9')
 const top=Math.max(1,...items.map(r=>r[metric]))
 const missing=[]
 for(const r of items){
  const label=displayName(r.label)||'리그 미분류'
  if(!r.count){missing.push(label+' '+r.all+'건');continue}
  const row=choose&&r.label?btn('',()=>choose(r.label),'bar9'):el('div',null,'bar9')
  if(row.tagName==='BUTTON')row.setAttribute('aria-pressed',String(selection===r.label))
  const track=el('span',null,'track9'),ink=el('span')
  ink.style.width=(100*r[metric]/top)+'%'
  track.setAttribute('aria-hidden','true')
  track.append(ink)
  row.append(el('span',r.rank?String(r.rank):'–','no9'),el('strong',label),el('b',cash(r[metric])),track,el('small','집계 '+r.count+'건 · 제외 '+(r.all-r.count)+'건'))
  graph.append(row)
 }
 if(!items.some(r=>r.count))graph.append(el('p','선택한 범위에서 집계할 수 있는 공개 이적료가 없습니다.','empty9'))
 if(missing.length){
  const details=el('details')
  details.append(el('summary','금액 자료 없는 '+groupLabels[key]+' 보기 ('+missing.length+')'),el('p',missing.join(' · ')))
  graph.append(details)
 }
 return graph
}
function render({data,saved,partial}){
 const rows=prepare(data,window.ccClubs30||{})
 const seasons=[...new Set(rows.map(r=>r.season))].sort((a,b)=>b.slice(0,4)-a.slice(0,4)||Number(b.endsWith('겨울'))-Number(a.endsWith('겨울')))
 const picker=el('select')
 picker.setAttribute('aria-label','이적시장 기간')
 picker.add(new Option('전체 기간',''))
 for(const s of seasons)picker.add(new Option(s,s))
 if(seasons.includes(url.searchParams.get('window')))picker.value=url.searchParams.get('window')
 let league=url.searchParams.get('league')||'',metric=url.searchParams.get('metric')==='mean'?'mean':'total'
 const label=()=>metric==='mean'?'건당 평균':'총지출'
 const hero=el('div',null,'hero8'),intro=el('div',null,'intro8')
 intro.append(el('small','완전 이적 · 공개 기본 이적료 기준'),el('h1','이적료 통계'),el('p','축구창고에 등록된 금액을 영입 구단 기준으로 합산합니다. 각 리그의 전체 지출과 차이가 있습니다.'))
 hero.append(intro)
 const toolbar=el('div',null,'toolbar8'),tabs=el('div',null,'tabs8')
 for(const key of ['total','mean']){
  const b=btn(key==='total'?'총지출':'건당 평균',()=>{metric=key;draw()})
  b.dataset.metric=key;tabs.append(b)
 }
 const reset=btn('초기화',()=>{picker.value='';league='';metric='total';draw()})
 picker.onchange=()=>{league='';draw()}
 toolbar.append(picker,tabs,reset)
 const output=el('div',null,'results9')
 const stamp=el('p',(saved?'저장된 기록 · ':'')+(partial?'과거 자료 일부 누락 · ':'')+'자료 확인 '+data.checked.slice(0,16).replace('T',' ').replaceAll('-','.')+' 한국시간','stamp8')
 const note=box('집계 기준','영입 구단은 축구창고 구단 목록과 리그 경기 자료로 분류합니다. 과거 시즌의 소속 리그와 다를 수 있습니다. 리그 미분류 금액은 전체 합계에만 포함하며 리그 순위에서 제외합니다.','method9')
 note.append(el('p','공식 기본 이적료를 원화로 환산한 뒤 합산합니다. 이적료 미확인, 보도 금액, 임대료, 계약 해지금, 추가 옵션은 제외합니다. 평균과 중앙값도 집계 대상만 사용합니다. 동액은 공동 순위입니다.'))
 const date=data.rates?.date
 if(date)note.append(external('https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/'+date.slice(0,4)+'/'+date.slice(5,7)+'/'+date.replaceAll('-','')+'.pdf',date.replaceAll('-','.')+' 유럽중앙은행 환율 기준'))
 else note.append(el('p','환율 자료가 없어 금액을 집계할 수 없습니다.'))
 root.replaceChildren(hero,stamp,toolbar,output,note)
 function draw(){
  const list=rows.filter(r=>!picker.value||r.season===picker.value)
  if(!list.some(r=>r.league===league))league=''
  const filtered=list.filter(r=>!league||r.league===league)
  const stats=summarize(filtered)
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(metric===b.dataset.metric))
  for(const [k,v] of Object.entries({window:picker.value,league,metric:metric==='total'?'':metric})){
   if(v)url.searchParams.set(k,v);else url.searchParams.delete(k)
  }
  history.replaceState(history.state,'',url)
  const summary=el('div',null,'overview9')
  summary.setAttribute('role','status')
  const heading=el('div',null,'heading9')
  heading.append(el('h2',(picker.value||'전체 기간')+' · '+(league||'전체 리그')))
  if(league)heading.append(btn('전체 리그 보기',()=>{league='';draw();picker.focus()}))
  for(const [title,v] of [['공개 이적료 합계',cash(stats.total)],['건당 평균',cash(stats.mean)],['중앙값',cash(stats.median)],['집계 / 완전 이적',stats.count+' / '+stats.all+'건']]){
   const item=el('div')
   item.append(el('small',title),el('strong',v))
   summary.append(item)
  }
  const grid=el('div',null,'grid9')
  const main=box('리그별 '+label()+' 순위',league?'전체 리그 비교 · '+league+' 선택 중':'리그를 선택하면 구단 순위와 원문이 바뀝니다.','leagues9')
  const clubs=box('구단별 '+label()+' 순위',league||'전체 리그','clubs9')
  main.append(chart(list,'league',metric,value=>{
   league=league===value?'':value
   draw()
   const focus=[...output.querySelectorAll('.leagues9 button')].find(b=>b.querySelector('strong').textContent===value)
   focus?.focus({preventScroll:true})
  },league))
  clubs.append(chart(filtered,'club',metric))
  grid.append(main,clubs)
  const deals=box('집계한 이적 '+stats.count+'건','선수 이름을 누르면 이적 이력이 열립니다. 원화 금액은 반올림한 근삿값입니다.','deals9')
  for(const {x,amount,season} of stats.paid){
   const row=el('div',null,'deal9')
   const name=el('div'),value=el('div')
   name.append(link(playerHref(x),x.name),el('small',displayName(x.src)+' → '+displayName(x.to)))
   value.append(el('strong',cash(amount)),el('small',x.fee))
   row.append(name,value,el('small',season),external(x.url,'공식 원문'))
   deals.append(row)
  }
  if(!stats.count)deals.append(el('p','이 범위의 이적료는 확인되지 않았습니다. 다른 기간을 선택해 주세요.'))
  const windows=box('이적시장별 '+label()+' 비교',(league||'전체 리그')+' · 기간을 누르면 해당 이적시장의 통계가 열립니다.','windows9')
  windows.append(chart(rows.filter(r=>!league||r.league===league),'season',metric,value=>{
   picker.value=picker.value===value?'':value
   draw()
   picker.focus()
   picker.scrollIntoView({block:'center'})
  },picker.value))
  output.replaceChildren(heading,summary,grid,windows,deals)
 }
 draw()
}
let busy=false,version='',time=0
async function refresh(){
 if(document.hidden||busy||Date.now()-time<60000)return
 busy=true
 try{
  const res=await loadRegister()
  const v=[res.data.checked,res.data.deals.length,res.partial,res.saved].join('|')
  if(version!==v){render(res);version=v}
  time=Date.now()
 }catch{
  const stamp=root.querySelector('.stamp8')
  if(stamp){stamp.textContent='갱신에 실패해 이전 통계를 표시합니다.';version=''}
  else root.replaceChildren(el('h1','통계를 불러오지 못했습니다'),btn('다시 불러오기',refresh))
 }finally{busy=false}
}
refresh()
window.addEventListener('online',()=>{time=0;refresh()})
document.addEventListener('visibilitychange',refresh)
setInterval(refresh,15*60000)
})()
