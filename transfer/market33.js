// The curated register is separate from the live press feed. Only the former can create official cards.
;(()=>{
'use strict'
const types=['완전 이적','임대','자유계약','우선지명','재계약']
const dayOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().startsWith(x)
const cleanText=s=>typeof s==='string'&&s.trim().length>0&&s.length<260
function validate(data,now=Date.now()){
 if(data?.version!==1||!Array.isArray(data.deals)||!data.deals.length||!Array.isArray(data.reports))return false
 const checked=Date.parse(data.checked)
 if(typeof data.checked!=='string'||!dayOK(data.checked.slice(0,10))||!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?\+09:00$/.test(data.checked)||!Number.isFinite(checked)||checked>now+300000)return false
 if(data.rates!==undefined){
  const fx=data.rates
  if(!dayOK(fx?.date)||fx.date>data.checked.slice(0,10)||![fx.KRW,fx.GBP].every(n=>Number.isFinite(n)&&n>0))return false
 }
 if(data.history!==undefined&&!Array.isArray(data.history))return false
 if(data.estimates!==undefined){
  if(!Array.isArray(data.estimates))return false
  for(const p of data.estimates){
   if(!p||![p.name,p.src,p.to,p.period,p.site,p.fee].every(cleanText))return false
   try{const u=new URL(p.url);if(u.origin!=='https://www.skysports.com'||u.username||u.password||u.pathname.length<=1)return false}catch{return false}
  }
 }
 const keys=new Set()
 for(const group of [data.deals,data.reports,data.history||[]]){
  for(const x of group){
   if(!x||![x.name,x.src,x.to].every(cleanText)||typeof x.details!=='string')return false
   if(x.latin!==undefined&&!cleanText(x.latin))return false
   if(x.registered!==undefined&&(x.registered!==true||!x.day))return false
   if([x.player,x.srcId,x.toId].some(id=>id!=null&&!/^[a-z0-9-]+$/.test(id)))return false
   const official=group===data.deals
   if(official?x.stage!==undefined:x.type!==undefined||x.fee!==undefined||x.registered!==undefined)return false
   if(!official&&normalize(x.src)===normalize(x.to))return false
   if(x.day!=null&&x.season!=null)return false
   if(x.korean!==undefined&&typeof x.korean!=='boolean')return false
   if([x.reporter,x.via].some(v=>v!=null&&!cleanText(v)))return false
   if(x.agreement!==undefined&&(x.agreement!==true||official||!['협상','협상 보도'].includes(x.stage)))return false
   if(x.day?!dayOK(x.day)||x.day>data.checked.slice(0,10):!official||!cleanText(x.season)||!/^20[0-9]{2} (여름|겨울)$/.test(x.season))return false
   let url
   try{url=new URL(x.url)}catch{return false}
   if(url.protocol!=='https:'||url.username||url.password||url.port||url.pathname.length<=1)return false
   if(group===data.history){
    if(!cleanText(x.site)||!['관심','협상'].includes(x.stage)||!dayOK(x.announced)||x.day>x.announced||
     !data.deals.some(v=>sameRoute(v,x)&&v.day===x.announced))return false
    const key=JSON.stringify([x.name,x.src,x.to,x.announced,x.stage,x.url])
    if(keys.has(key))return false
    keys.add(key)
    continue
   }
   if(official){
    if(!types.includes(x.type)||!cleanText(x.fee)||(x.src===x.to)!==(x.type==='재계약'))return false
    if(/(^|\.)(skysports.com|livescore.com|google.com|naver.com|daum.net|transfermarkt.com|fotmob.com)$/.test(url.hostname))return false
   }else if(!cleanText(x.site)||!['협상 보도','이적설'].includes(x.stage))return false
   const key=JSON.stringify([official,normalize(x.name),normalize(x.src),normalize(x.to),x.type||x.stage,period(x)])
   if(keys.has(key))return false
   keys.add(key)
  }
 }
 return true
}
const sameRoute=(a,b)=>a.name===b.name&&a.src===b.src&&a.to===b.to
const level=x=>x.agreement?'합의':x.stage==='협상 보도'||x.stage==='협상'?'협상':'관심'
const progress=['관심','협상','합의','공식 발표']
function priorSteps(records,x){
 if(!x.type)return records.reports.filter(v=>sameRoute(v,x)&&progress.indexOf(level(v))<progress.indexOf(level(x))&&v.day<=x.day)
  .map(v=>({...v,stage:level(v)})).sort((a,b)=>a.day.localeCompare(b.day)||progress.indexOf(a.stage)-progress.indexOf(b.stage))
 return (records.history||[]).filter(v=>sameRoute(v,x)&&v.announced===x.day)
  .map(v=>({...v,stage:level(v)}))
  .sort((a,b)=>a.day.localeCompare(b.day)||progress.indexOf(a.stage)-progress.indexOf(b.stage))
}
// Parse the base field alone. Conditional prices and add-ons belong to details.
function won(fee,fx){
 const mixed=/^(\d+)억 (\d{1,3}(?:,\d{3})?|\d{4})만 (유로|파운드)$/.exec(fee)
 if(mixed){
  const rest=Number(mixed[2].replace(',',''))
  if(rest>=10000)return null
  fee=(Number(mixed[1])*10000+rest)+'만 '+mixed[3]
 }
 const m=/^(?:(?:임대료|계약 해지금) )?(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d+))?(만|억)? (유로|파운드)$/.exec(fee)
 if(!m||!fx)return null
 const value=Number(m[1].replaceAll(',','')+'.'+(m[2]||'0'))*({만:1e4,억:1e8}[m[3]]||1)
 const result=value*fx.KRW/(m[4]==='파운드'?fx.GBP:1)
 return Number.isFinite(result)&&result>0?Math.round(result):null
}
function money(n){
 const unit=n>=1e8?1e8:1e4
 return '약 '+(n/unit).toLocaleString('ko-KR',{maximumFractionDigits:unit===1e8?1:0})+(unit===1e8?'억':'만')+' 원'
}
function reportedFee(fee,fx){
 // An explicitly labelled base is independent of contingent bonuses.
 const base=/^기본 (.+?) · 추가 최대 .+$/.exec(fee)?.[1]
 const amount=won(base||fee,fx)
 return amount?fee+' · '+(base?'기본액 ':'')+money(amount)+' ('+fx.date+' 환율)':fee
}
const foreignHosts=new Set(['www.tycsports.com','www.goal.com','beinsports.com.tr','www.skysports.com','sport.sky.it','www.thescottishsun.co.uk','www.sportmediaset.mediaset.it','as.com','www.gianlucadimarzio.com','www.footmercato.net'])
function foreignBriefs(data,now=Date.now(),hidden=[]){
 const groups=new Map()
 const live=currentReports(data,now).filter(x=>!hidden.includes(x.site)).sort((a,b)=>b.day.localeCompare(a.day))
 for(const x of live){
  let url
  try{url=new URL(x.url)}catch{continue}
  if(url.protocol!=='https:'||!foreignHosts.has(url.hostname)||url.pathname.startsWith('/kr/'))continue
  const k=JSON.stringify([x.url,x.name,x.src])
  if(!groups.has(k))groups.set(k,[])
  const group=groups.get(k)
  if(!group.some(y=>y.to===x.to))group.push(x)
 }
 const items=[],seen=new Set()
 for(const group of groups.values()){
  const x=group[0],key=JSON.stringify([x.name,x.src])
  if(seen.has(key))continue
  seen.add(key)
  const related=new Map()
  for(const y of live){
   if(y.name!==x.name||y.src!==x.src||y.url===x.url||!/^https:\/\//.test(y.url))continue
   if(!related.has(y.url))related.set(y.url,y)
  }
  items.push({group,href:playerHref(x),related:[...related.values()].slice(0,2)})
 }
 return items
}
function topFees(rows,fx){
 return rows.filter(x=>x.type==='완전 이적'&&/^\d/.test(x.fee)).map(x=>({x,value:won(x.fee,fx)}))
  .filter(r=>r.value).sort((a,b)=>b.value-a.value).slice(0,10)
}
const leagues={'eng.1':'프리미어리그','esp.1':'라리가','ger.1':'분데스리가','ita.1':'세리에 A','fra.1':'리그 1',kor:'K리그',other:'기타 리그'}
// Winter spans December to the following spring. A league roundup has a window, not a publication day per player.
function period(x){
 const y=Number((x.day||x.season).slice(0,4))
 const month=x.day?Number(x.day.slice(5,7)):x.season.includes('겨울')?1:7
 const start=month<=4?y-1:y
 return start+'/'+String(start+1).slice(-2)+' '+(month>=5&&month<=10?'여름':'겨울')
}
function budgets(rows,fx,include=()=>true){
 const clubs=new Map()
 for(const x of rows){
  if(x.type!=='완전 이적'||!/^\d/.test(x.fee))continue
  const value=won(x.fee,fx)
  if(!value)continue
  for(const [side,key] of [['src','received'],['to','spent']]){
   if(!include(x,side))continue
   const club=x[side]
   const r=clubs.get(club)||{club,spent:0,received:0,count:0}
   r[key]+=value;r.count++;r.net=r.spent-r.received
   clubs.set(club,r)
  }
 }
 return [...clubs.values()]
}
function leagueOf(code){
 return /^kor\.[12]$/.test(code)?'kor':Object.hasOwn(leagues,code)?code:'other'
}
function currentReports(data,now=Date.now()){
 // A historical season label cannot establish a subsequent official announcement.
 const latest=new Map()
 for(const d of data.deals){
  if(!d.day||d.type==='재계약')continue
  const k=JSON.stringify([d.name,d.to])
  if(!latest.has(k)||latest.get(k)<d.day)latest.set(k,d.day)
 }
 return data.reports.filter(x=>{
  const start=Date.parse(x.day+'T00:00:00+09:00')
  return start<=now&&now<start+7*86400000&&!(latest.get(JSON.stringify([x.name,x.to]))>=x.day)
 })
}
// Keep the small, frequently updated register independent of the historical archive.
// Seasonal lists share source URLs. Expand them before applying the same validation as live data.
function unpackSeasons(raw){
 if(!Array.isArray(raw?.sources)||!Array.isArray(raw.deals))throw Error('season data')
 const deals=raw.deals.map(({source,...row})=>{
  if(!Number.isInteger(source)||!raw.sources[source])throw Error('season source')
  return {fee:'금액 미확인',details:'',...row,url:raw.sources[source]}
 })
 return {version:raw.version,checked:raw.checked,reports:[],deals}
}
function mergeRegister(live,archive){
 if(!archive)return live
 const key=x=>[normalize(x.name),normalize(x.src),normalize(x.to),x.type,period(x)].join('|')
 const known=new Set(live.deals.map(key))
 const deals=live.deals.concat(archive.deals.filter(x=>{
  const id=key(x)
  if(known.has(id))return false
  known.add(id);return true
 }))
 return {...live,deals,estimates:archive.estimates||live.estimates||[]}
}
function estimate(data,x){
 return x.type==='완전 이적'&&x.fee==='금액 미확인'&&data.estimates?.find(p=>sameRoute(x,p)&&period(x)===p.period)
}
function sortDate(x){
 return x.day||x.season.slice(0,4)+(x.season.includes('겨울')?'-01-00':'-05-00')
}
function timeline(rows,x){
 // Prefer profile ids. Otherwise require a common club in addition to the name.
 return rows.filter(y=>x.player?x.player===y.player:!y.player&&y.name===x.name&&[y.src,y.to].some(t=>t===x.src||t===x.to))
  .sort((a,b)=>sortDate(a).localeCompare(sortDate(b)))
}
// Only the curated, unexpired register may populate the candidate board.
function liveRoutes(data,now=Date.now()){
 const routes=new Map()
 for(const x of currentReports(data,now)){
  if(normalize(x.src)===normalize(x.to))continue
  const key=JSON.stringify([x.name,x.src,x.to])
  const old=routes.get(key)
  if(!old||x.day>old.day||x.day===old.day&&progress.indexOf(level(x))>progress.indexOf(level(old)))routes.set(key,x)
 }
 return [...routes.values()].sort((a,b)=>b.day.localeCompare(a.day)||progress.indexOf(level(b))-progress.indexOf(level(a)))
}
function playerHref(x){
 const params=x.player?{id:x.player}:{name:x.name,from:x.src}
 return '/transfer/player/?'+new URLSearchParams(params)
}
function sourceHref(x,history=false){
 const key=x.reporter?'reporter':'site'
 const params=new URLSearchParams({[key]:x[key]})
 if(history)params.set('view','history')
 return '/transfer/sources/?'+params
}
function targetsHref(club){
 return '/transfer/targets/'+(club?'?'+new URLSearchParams({club}):'')
}
function playerView(data,{id,name,from},now=Date.now()){
 const routes=liveRoutes(data,now)
 const pool=[...data.deals,...routes]
 const matches=pool.filter(x=>id?x.player===id:name&&x.name===name&&(!from||x.src===from))
 if(!matches.length)return null
 const anchor=matches[0]
 const related=timeline(pool,anchor)
 // Never silently pick one of several unrelated players with the same display name.
 if(matches.some(x=>!related.includes(x)))return {choices:[...new Map(matches.map(x=>[playerHref(x),x])).values()]}
 const records=related.filter(x=>x.type).reverse()
 const reports=routes.filter(x=>related.includes(x))
 return {anchor,records,reports}
}
function clubBoard(routes,club='',stage=''){
 const all=routes.filter(x=>!club||normalize(x.to)===normalize(club))
 const filtered=all.filter(x=>!stage||level(x)===stage)
 const groups=new Map()
 for(const row of filtered){
  if(!groups.has(row.to))groups.set(row.to,[])
  groups.get(row.to).push(row)
 }
 const entries=[...groups].sort(([a,x],[b,y])=>y.length-x.length||a.localeCompare(b,'ko'))
 return {all,filtered,entries,people:new Set(filtered.map(playerHref)).size}
}
function normalize(text){
 return text.normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC')
  .toLowerCase().replace(/[\s.'’\-·]/g,'').replaceAll('아스날','아스널')
}
const initials=text=>Array.from(text.replace(/\s/g,''),ch=>/[가-힣]/.test(ch)?'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0)-44032)/588)]:ch).join('')
function searchIndex(x,dir){
 const terms=[x.name,x.player,x.latin,x.src,x.to,x.details,x.reporter,x.site,x.via]
 if(x.player){
  const [family,...given]=x.player.split('-')
  terms.push(given.join('')+family)
 }
 if(x.src==='LAFC'||x.to==='LAFC')terms.push('로스앤젤레스 FC')
 for(const id of [x.srcId,x.toId])if(id)terms.push(id,...(clubAliases[id]||[]),dir[id]?.name,dir[id]?.short)
 const values=terms.filter(v=>typeof v==='string').join('|')
 return normalize(values)+'|'+normalize(initials(values))
}
// Aliases are individual phrases. Never turn fragments such as "United" into a club filter.
const clubAliases={
 'man-utd':['맨유','맨체스터 유나이티드','Manchester United','MUFC','Man Utd'],
 'man-city':['맨시티','맨체스터 시티','Manchester City','MCFC'],
 tottenham:['토트넘','토트넘 홋스퍼','Spurs','Tottenham Hotspur'],
 arsenal:['아스널','아스날','Arsenal'],barcelona:['바르사','바르셀로나','Barça','Barcelona'],
 atletico:['AT마드리드','ATM','아틀레티코 마드리드','Atletico Madrid'],
 'bayern-munich':['뮌헨','바이에른 뮌헨','Bayern München','Bayern Munich'],
 psg:['PSG','파리 생제르맹','Paris Saint Germain'],
 lafc:['LAFC','로스앤젤레스 FC','Los Angeles FC'],
 inter:['인테르','인터 밀란','Inter Milan'],dortmund:['도르트문트','BVB'],
 jeonbuk:['전북 현대 모터스'],ulsan:['울산 현대','울산 HD'],
 'suwon-samsung':['수원 삼성 블루윙즈'],daejeon:['대전 하나 시티즌'],'fc-seoul':['FC서울'],
 jeonnam:['전남 드래곤즈'], 'real-madrid':['레알 마드리드','Real Madrid']
}
function marketLookup(rows,dir={}){
 const entries=new Map(),exact=new Map(),clubs=new Map()
 function add(kind,label,values,id){
  const key=kind+'|'+(id||normalize(label))
  if(!entries.has(key))entries.set(key,{kind,label,terms:new Set()})
  const entry=entries.get(key)
  for(const v of [label,...values]){
   if(!v)continue
   const term=normalize(v)
   if(!term)continue
   entry.terms.add(term)
   if(!exact.has(term))exact.set(term,new Set())
   exact.get(term).add(entry)
  }
  return entry
 }
 for(const x of rows){
  const slug=x.player?.split('-')||[]
  const reversed=slug.length>1?slug.slice(1).join('')+slug[0]:''
  add('선수',x.name,[x.player,x.latin,reversed])
  for(const key of ['src','to']){
   const name=x[key],id=x[key+'Id']
   if(!name||!id)continue
   const c=dir[id]
   const e=add('구단',name,[id,c?.name,c?.short,...(clubAliases[id]||[])],id)
   clubs.set(normalize(name),e)
  }
  if(x.reporter)add('기자',x.reporter,[])
  for(const v of [x.site,x.via])if(v)add('출처',v,[])
 }
 for(const x of rows)for(const name of [x.src,x.to]){
  if(name&&!clubs.has(normalize(name)))clubs.set(normalize(name),add('구단',name,[]))
 }
 for(const entry of entries.values()){
  entry.index=[...entry.terms].join('|')+'|'+normalize(initials(entry.label))
  entry.key=normalize(entry.label)
 }
 function suggest(value){
  const term=normalize(value)
  if(!term)return []
  const rank=e=>e.terms.has(term)?0:e.key.startsWith(term)?1:e.key.includes(term)?2:3
  return [...entries.values()].filter(e=>e.index.includes(term))
   .sort((a,b)=>rank(a)-rank(b)||a.label.length-b.label.length)
   .slice(0,5).map(({label,kind})=>({label,kind}))
 }
 function query(value,team=''){
  const term=normalize(value),club=clubs.get(normalize(team))
  const terms=new Set(term?[term]:[])
  const same=exact.get(term)
  if(same?.size===1)for(const v of [...same][0].terms)if(v.length>1)terms.add(v)
  const names=club?[...club.terms].filter(v=>v.length>1):team?[normalize(team)]:[]
  const keys=[...terms]
  const initial=/[ᄀ-ᄒㄱ-ㅎ]/.test(term)
  return {
   record:index=>!term||keys.some(k=>index.includes(k)),
   headline:(title,source='')=>{
    let line=normalize(title)
    if(names.length&&!names.some(n=>line.includes(n)))return false
    if(!term)return true
    line+='|'+normalize(source)
    if(initial)line+='|'+normalize(initials(title+'|'+source))
    return keys.some(k=>line.includes(k))
   }
  }
 }
 return {suggest,query}
}
function windowStatus(w,now=Date.now()){
 if(!w.start)return '일정 확인 중'
 // Compare local calendar days. An opening date alone does not imply an exact opening time.
 const date=new Date(now+w.offset*3600000).toISOString().slice(0,10)
 const days=Math.round((Date.parse(w.start)-Date.parse(date))/86400000)
 if(days>0)return '개장 D−'+days
 if(!days)return '개장일'
 if(!w.end)return '마감일 확인 중'
 if(date>w.end||w.until&&now>=Date.parse(w.until))return '마감'
 if(date===w.end)return '오늘 마감'
 return '마감 D−'+Math.round((Date.parse(w.end)-Date.parse(date))/86400000)
}
function windowHeadline(now=Date.now()){
 const open=winter.find(w=>windowStatus(w,now).startsWith('개장'))
 const deadline=winter.filter(w=>w.until&&Date.parse(w.until)>now)
  .sort((a,b)=>Date.parse(a.until)-Date.parse(b.until))[0]
 const w=deadline&&Date.parse(deadline.until)-now<=86400000?deadline:open||deadline
 if(!w)return '리그별 현황'
 const left=Date.parse(w.until)-now
 if(left<=86400000)return leagues[w.code]+' 마감 '+(left<60000?'1분 미만':Math.floor(left/3600000)+'시간 '+Math.floor(left/60000)%60+'분 전')
 return leagues[w.code]+' '+windowStatus(w,now)
}
const winter=[
 {code:'ita.1',start:'2026-12-28',offset:1,end:'2027-02-01',until:'2027-02-01T20:00:00+01:00',url:'https://files.figc.it/version/c%3AZDgzMWRlMGUtNGQ0Ny00%3AYjYzYTliZDYtMTU3My00/24%20-%20Modifica%20termini%20tesseramento%20Comunicati%20Ufficiali%20235-A%20e%20236-A%20del%2027%20maggio%202026.pdf#page=5'},
 {code:'eng.1',start:'2027-01-01',offset:0,end:'2027-02-01',until:'2027-02-01T23:00:00Z',url:'https://www.premierleague.com/en/news/4664145/when-does-summer-2026-premier-league-transfer-window-open-and-close/'},
 {code:'fra.1',start:'2027-01-01',offset:1,end:'2027-02-01',until:'2027-02-01T19:59:00+01:00',url:'https://www.lfp.fr/article/les-dates-du-mercato-2026-2027?wpmobileexternal=true'},
 {code:'ger.1',start:'2027-01-01',offset:1,end:'2027-02-01',press:true,url:'https://sport.sky.de/fussball/artikel/deadlineday/11129720/34942'},
 {code:'esp.1',start:'2027-01-02',offset:1,url:'https://www.laliga.com/fichajes/laliga-easports?page=2'},
 {code:'kor'}
]
if(typeof module==='object'&&module.exports){module.exports={foreignBriefs,reportedFee,clubAliases,winter,windowHeadline,leagues,sourceHref,liveRoutes,playerHref,targetsHref,playerView,clubBoard,marketLookup,validate,currentReports,won,topFees,priorSteps,leagueOf,period,budgets,unpackSeasons,level,mergeRegister,timeline,estimate,normalize,searchIndex,windowStatus};return}
if(document.getElementById('brief125')){
 window.ccNewsTransfers={foreignBriefs,priorSteps,validate,won,money}
 return
}
const cache='cc.transfer.register.v1'
const archives=new Map()
async function readRegister(file){
 const r=await fetch('/transfer/'+file+'.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error()
 const raw=await r.json(),data=file==='seasons'?unpackSeasons(raw):raw
 if(!validate(data))throw Error()
 return {data,saved:r.headers.get('X-CC-Saved')==='1'}
}
function stored(key){
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(validate(data))return data
 }catch{}
}
function historical(file){
 if(archives.has(file))return archives.get(file)
 const key=cache+'.'+file+'2'
 const promise=readRegister(file).then(result=>{
  const copy=stored(key)
  if(copy&&Date.parse(copy.checked)>Date.parse(result.data.checked)){
   archives.delete(file)
   return {data:copy,saved:true}
  }
  if(!result.saved)try{localStorage.setItem(key,JSON.stringify(result.data))}catch{}
  else archives.delete(file)
  return result
 }).catch(()=>{
  archives.delete(file)
  const data=stored(key)
  return data?{data,saved:true}:null
 })
 archives.set(file,promise)
 return promise
}
let reading
async function loadRegister(){
 if(reading)return reading
 reading=readAll()
 try{return await reading}finally{reading=null}
}
async function readAll(){
 // The current register includes recent reports, their outcomes and prior steps.
 const mode=document.getElementById('transferDesk8')?.dataset.mode
 const full=mode!=='targets'&&mode!=='sources'
 const [live,archive,seasons]=await Promise.all([readRegister('records').catch(()=>null),full&&historical('archive'),full&&historical('seasons')])
 const copy=stored(cache)
 const data=live?.data&&(!copy||Date.parse(copy.checked)<=Date.parse(live.data.checked))?live.data:copy
 if(!data)throw Error()
 if(data===live?.data&&!live.saved)try{
  const raw=JSON.stringify(data)
  if(localStorage.getItem(cache)!==raw)localStorage.setItem(cache,raw)
 }catch{}
 const saved=!!(data===copy||live?.saved||archive?.saved||seasons?.saved)
 const partial=full&&(!archive||!seasons)
 const version=[data.checked,archive?.data?.checked,seasons?.data?.checked,partial,saved].join('|')
 return {data:mergeRegister(mergeRegister(data,archive?.data),seasons?.data),saved,partial,version}
}
function registerStamp(saved,partial,time,retry){
 const line=el('div',null,'stamp8')
 const state=[saved?'저장된 기록':'',partial?'과거 기록 일부 누락':'','자료 확인 '+time+' 한국시간'].filter(Boolean)
 line.append(el('span',state.join(' · ')))
 if(saved||partial){
  line.dataset.fallback='true'
  const b=el('button','다시 불러오기')
  b.type='button'
  b.onclick=async()=>{
   b.disabled=true;b.textContent='확인 중'
   try{await retry()}finally{b.disabled=false;b.textContent='다시 불러오기'}
  }
  line.append(b)
 }
 return line
}
function el(tag,txt,cls=''){
 const n=document.createElement(tag)
 n.className=cls
 if(txt)n.textContent=txt
 return n
}
function external(url,text){
 const a=el('a',text+' ↗')
 a.target='_blank';a.rel='noopener noreferrer';a.href=url
 return a
}
function renderPath(rows,club){
 const list=el('ol',null,'career33')
 for(const x of rows){
  const row=el('li')
  const stamp=x.day?x.day.replaceAll('-','.')+(x.registered?' 등록':''):period(x)
  const route=x.type==='재계약'?x.to:x.src+' → '+x.to
  row.append(el('small',stamp+' · '+x.type),el('strong',club?x.name+' · '+route:route),external(x.url,'출처'))
  list.append(row)
 }
 return list
}
async function profileRegister(){
 const team=document.querySelector('main[data-team]')?.dataset.team
 const host=document.querySelector('#results[data-id]'),player=host?.dataset.id
 if(!team&&!player)return
 const {data,saved,partial}=await loadRegister()
 const club=window.ccClubs30?.[team]
 const keys=[club?.name,club?.short,...(clubAliases[team]||[])].filter(Boolean).map(normalize)
 const targets=team?liveRoutes(data).filter(x=>x.toId?x.toId===team:keys.includes(normalize(x.to))):[]
 const rows=data.deals.filter(x=>team?(x.srcId===team||x.toId===team):x.player===player)
 if(!rows.length&&!targets.length)return
 rows.sort((a,b)=>sortDate(b).localeCompare(sortDate(a)))
 const box=el('section',null,'profileTransfers33')
 const title=team?'구단 이적 내역':'이적 이력'
 box.setAttribute('aria-label',title)
 const bar=el('div'),a=el('a','이적시장 전체 보기 →')
 a.href=team?'/transfer/?'+new URLSearchParams({club:rows.length?(rows[0].srcId===team?rows[0].src:rows[0].to):targets[0].to}):playerHref(rows[0])
 if(player)a.textContent='이적 상세 보기 →'
 bar.append(el('h2',title),a)
 box.append(bar)
 if(saved||partial)box.append(el('small',partial?'일부 기록만 표시 중':'저장된 기록'))
 if(team){
  const incoming=rows.filter(x=>x.toId===team&&x.type!=='재계약')
  const outgoing=rows.filter(x=>x.srcId===team&&x.type!=='재계약')
  const renewals=rows.length-incoming.length-outgoing.length
  const stats=el('p','영입 '+incoming.length+' · 방출 '+outgoing.length+(renewals?' · 재계약 '+renewals:''))
  const amounts=incoming.filter(x=>x.type==='완전 이적'&&/^\d/.test(x.fee)).map(x=>won(x.fee,data.rates)).filter(Boolean)
  stats.append(el('strong',amounts.length?'공개 영입액 '+money(amounts.reduce((a,b)=>a+b,0))+' ('+amounts.length+'건)':'공개 영입액 자료 없음'))
  box.append(stats)
  if(amounts.length)box.append(el('small','전체 기간 · 공식 기본 이적료만 합산 · '+data.rates.date+' 환율 기준'))
 }else rows.reverse()
 box.append(renderPath(team?rows.slice(0,3):rows,team))
 if(targets.length){
  const aside=el('div',null,'linked8'),link=el('a','영입 후보 '+targets.length+'명 →')
  link.href=targetsHref(targets[0].to)
  aside.append(link,el('small','미확정 보도 · '+targets.slice(0,3).map(x=>x.name).join(', ')))
  box.append(aside)
 }
 if(team&&rows.length>3)a.textContent='전체 '+rows.length+'건 보기 →'
 if(team)document.querySelector('main[data-team] .intro')?.after(box)
 else{
  const mount=()=>{
   if(!box.isConnected&&host.querySelector('#news'))host.querySelector('#news').before(box)
  }
  mount()
  new MutationObserver(mount).observe(host,{childList:true})
 }
}
if(!document.getElementById('market33')&&/^\/(teams|players)\//.test(location.pathname)){
 profileRegister().catch(()=>{})
}
function calendar(banner){
 const box=el('details',null,'calendar33')
 const title=el('summary')
 box.append(title)
 const rows=winter.map(w=>{
  const line=el('div'),status=el('strong')
  const date=s=>s.slice(5,10).replace('-','.')
  const dates=w.start?date(w.start)+(w.end?' ~ '+date(w.end):' 개장'):''
  let korea=''
  if(w.until){
   const k=new Date(Date.parse(w.until)+32400000).toISOString()
   korea=' · 한국 '+date(k)+' '+k.slice(11,16)+' 마감'
  }
  const name=leagues[w.code]
  line.append(w.url?external(w.url,name+(w.press?' (보도)':'')):el('span',name),status)
  if(dates)line.append(el('small',dates+korea))
  box.append(line)
  return status
 })
 box.append(el('small','개장·마감일은 현지 날짜 기준입니다. 라리가는 공식 안내의 마감일이 서로 달라 확인 중입니다.'))
 const tick=()=>{
  const text=windowHeadline()
  title.textContent='2026/27 겨울 이적시장 · '+text
  banner.textContent=text+' →'
  rows.forEach((node,i)=>node.textContent=windowStatus(winter[i]))
 }
 tick()
 box.ontoggle=tick
 const timer=setInterval(()=>box.isConnected?tick():clearInterval(timer),60000)
 return box
}

// Fixed Wikimedia Commons files, credits and licences. Feed rows cannot provide image URLs.
// The same player may appear twice in a window after a loan is converted.
const portraits=new Map([
["루이스 디아스",[["바이에른 뮌헨"],"2/2c/Luis_Diaz_%28cropped%29.jpg","jmmuguerza","by-sa/3.0",1]],
["요나탄 타",[["바이에른 뮌헨"],"0/0f/Jonathan_Tah_4_Ecuador_v_Germany_at_2026_Fifa_World_Cup_by_YantsImages_01_%28cropped%29.jpg","YantsImages","by-sa/4.0",1]],
["티모 베르너",[["새너제이 어스퀘이크스"],"4/43/2020-03-10_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League_Achtelfinale%2C_RB_Leipzig_-_Tottenham_Hotspur_1DX_3684_by_Stepro_%28cropped%29.jpg","Steffen Prößdorf","by-sa/4.0",1]],
["산드로 토날리",[["토트넘"],"4/4e/Tonali_Milan_2022_%28cropped%29.jpg","Saggittarius A","by-sa/4.0",1]],
["모하메드 살라",[["트라브존스포르"],"9/97/Mohamed_Salah_Argentina_v_Egypt_7_July_2026-161_%28cropped%29.jpg","Bryan Berlin","by-sa/4.0",1]],
["다니 카르바할",[["헤타페"],"6/67/Dani_Carvajal_Spain_u-19_%28cropped%29.jpg","Tam Tam","by-sa/2.0",1]],
["알바로 모라타",[["레가네스"],"d/da/Alvaro_Morata_2019-cropped.jpg","Анна Нэсси","by-sa/4.0",1]],
["베르나르두 실바",[["레알 마드리드"],"9/9d/2023-10-04_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League%2C_RB_Leipzig_-_Manchester_City_FC_IMG_6179_-_Bernardo_Silva_%28cropped%29.jpg","Steffen Prößdorf · 편집 Danyele","by-sa/4.0",1]],
["로드리",[["바르셀로나"],"9/96/Rodri_France_v_Spain_7.24.26-096_%28cropped%29.jpg","Bryan Berlin","by-sa/4.0",1]],
["앤서니 고든",[["바르셀로나"],"f/f9/Anthony_Gordon_%28cropped%29.jpg","Ardfern","by-sa/4.0",1]],
["주앙 칸셀루",[["바르셀로나"],"b/be/Jo%C3%A3o_Cancelo_%28cropped%29.jpg","Catherine Kõrtsmik","by/2.0",1]],
["필 포든",[["첼시"],"b/b3/Phil_Foden_2022_%28cropped%29.jpeg","Egghead06","by-sa/4.0",1]],
["안토니오 누사",[["아스널","PSG"],"8/80/Antonio_Nusa_Morocco_v_Norway_7_June_2026-110_%28cropped%29.jpg","Bryan Berlin","by-sa/4.0",1]],
["에즈리 콘사",[["아스널"],"0/0a/Ezri_Konsa_April_2026_%28cropped%29.jpg","MintyGel","zero/1.0",1]],
["조너선 데이비드",[["아틀레티코 마드리드"],"6/63/Jonathan_David_Canada_v_Qatar_18_June_2026-242_%28cropped%29.jpg","Bryan Berlin","by-sa/4.0",1]],
["플로리안 비르츠",[["리버풀"],"9/9a/Florian_Wirtz_2024.jpg","Fan First Matchday","by/3.0",1]],
["엔소 페르난데스",[["맨체스터 시티"],"5/57/Enzo_Fernandez_Argentina_v_Egypt_7_July_2026-127_%28cropped%29.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0",1]],
["랑달 콜로 무아니",[["유벤투스"],"d/d8/Randal_Kolo_Muani_2020.jpg","Supporterhéninois","zero/1.0",1]],
["페란 토레스",[["PSG"],"1/1c/Ferran_Torres_France_v_Spain_7.24.26-237_%28cropped%29.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0",1]],
["레안드로 트로사르",[["베식타시"],"1/17/Leandro_Trossard_in_2023.jpg","Thomas Dahlstrøm Nielsen","by-sa/4.0",0]],
["태미 에이브러햄",[["애스턴 빌라","베식타시"],"e/e7/Tammy_Abraham_2023.jpg","Werner100359","by-sa/4.0",1]],
["유리 틸레만스",[["맨체스터 유나이티드"],"f/ff/Youri_Tielemans_USMNT_v_Belgium_Mar_28_2026-20_%28cropped%29.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0",1]],
["앤디 로버트슨",[["토트넘"],"e/e8/Andrew_Robertson_v_Russia_2019_%28cropped2%29.jpg","Анна Джалалян","by-sa/3.0",0]],
["라스무스 호일룬",[["나폴리"],"c/cf/Rasmus_H%C3%B8jlund_comemorando_com_seus_companheiros_%28cropped%29.jpg","Locked Down Spectator","by/3.0",0]],
["니콜라 잭슨",[["애스턴 빌라"],"3/35/Nicolas_Jackson_France_v_Senegal_16_June_2026-369_%28cropped%29.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0",1]],
["카림 아데예미",[["바르셀로나"],"1/13/Karim_Adeyemi_%28Red_Bull_Salzburg%2C_01.12.2020%29.jpg","Анна Джалалян","by-sa/3.0",1]],
["하파엘 레앙",[["갈라타사라이"],"8/86/Leao_Milan_2022.jpg","Saggittarius A","by-sa/4.0",1]],
["대니 웰벡",[["첼시"],"b/b1/Welbeck_2022_%28cropped%29.jpg","jamesboyes","by/2.0",1]],
["뤼카 디뉴",[["PSG"],"b/bd/Lucas_Digne_Everton_%28cropped%29.jpg","Espandero","by-sa/4.0",0]],
["브루누 기마랑이스",[["아스널"],"3/33/Premier_League_Newcastle-Arsenal_2023-05-07_36_%28cropped_Bruno_Guimar%C3%A3es%29.jpg","SonoGrazy","by-sa/4.0",1]],
["에밀리아노 마르티네스",[["첼시"],"5/5f/Emiliano_Martinez_Argentina_v_Egypt_7_July_2026-338_%28cropped%29.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0",1]],
["조던 헨더슨",[["첼시"],"8/84/Jordan_Henderson_England_v_Ghana_23_June_2026-029_%28cropped%29.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0",1]],
["레온 고레츠카",[["애스턴 빌라"],"0/08/Leon_Goretzka_Training_2019-09-01_FC_Bayern_Muenchen-2_%28cropped%29.jpg","Rufus46","by-sa/3.0",1]],
["율리안 브란트",[["아약스"],"9/9b/JulianBrandtBVB2021.jpg","Steffen Prößdorf","by-sa/4.0",1]],
["니클라스 퓔크루크",[["베르더 브레멘"],"b/b8/NiclasF%C3%BCllkrug_%28cropped%29.jpg","Silesia711","by-sa/4.0",1]],
["크리스토퍼 은쿤쿠",[["RB 라이프치히"],"4/4e/Christopher_Nkunku_2021_%28cropped%29.jpg","Steffen Prößdorf · 편집 Guyrichtheman","by-sa/4.0",1]],
["미하일로 무드리크",[["토트넘"],"2/2c/Mykhailo_Mudryk_-_Spain_U21_vs_Ukraine_U21%2C_5_July_2023_%28cropped%29.jpg","@8Dodo8","public",1]],
["주앙 팔리냐",[["벤피카"],"4/47/Joaopalhinha.jpg","Agência Lusa","by/3.0",0]]
])
function photoFor(x){
 const p=portraits.get(x.name)
 if(!p||!p[0].includes(x.to)||!/^202[56]/.test(x.day||x.season))return
 const [,path,author,code,thumb]=p
 const file=path.split('/').at(-1)
 const url=thumb?'https://thumb.wikimedia.org/wikipedia/commons/thumb/'+path+'/250px-'+file:'https://upload.wikimedia.org/wikipedia/commons/'+path
 const source='https://commons.wikimedia.org/wiki/File:'+file
 const license=code==='public'?'퍼블릭 도메인':code==='zero/1.0'?'CC0 1.0':'CC '+code.replace('/',' ').toUpperCase()
 const terms=code==='public'?source:('https://creativecommons.org/'+(code==='zero/1.0'?'publicdomain/':'licenses/')+code+'/')
 return {url,source,author,license,terms}
}
let photoObserver
function loadPortraits(){
 photoObserver?.disconnect()
 if(window.ccHomePhotos59||document.querySelector('script[src^="/player-photos/desk.js"]'))return
 const style=document.createElement('link')
 style.rel='stylesheet';style.href='/player-photos/desk.css?v=44'
 const script=document.createElement('script')
 script.src='/player-photos/desk.js?v=60';script.dataset.home59=''
 document.head.append(style,script)
}
function fillPhotos(){
 const slots=document.querySelectorAll('#market33 [data-portrait],#transferDesk8 [data-portrait]')
 if(!window.ccHomePhotos59&&document.body.classList.contains('cc-transfer-view')){
  photoObserver?.disconnect()
  if(!slots.length)return
  if(!window.IntersectionObserver)return loadPortraits()
  photoObserver=new IntersectionObserver(rows=>{
   if(rows.some(r=>r.isIntersecting))loadPortraits()
  },{rootMargin:'240px'})
  slots.forEach(slot=>photoObserver.observe(slot))
  return
 }
 for(const slot of slots){
  if(slot.querySelector('img'))continue
  const face=window.ccHomePhotos59?.portrait(slot.dataset.portrait)
  if(face)slot.append(face)
 }
}
document.addEventListener('cc-home-photos',fillPhotos)
if(document.getElementById('transferDesk8')){
 window.ccTransferDesk8={registerStamp,winter,windowStatus,leagues,currentReports,sourceHref,loadRegister,liveRoutes,playerHref,targetsHref,playerView,clubBoard,period,priorSteps,level,estimate,won,money,reportedFee,photoFor,fillPhotos,el,external,normalize,clubAliases}
}
function display(root,portrait,records,cached,state={}){
 const items=records.deals.slice().sort((a,b)=>sortDate(b).localeCompare(sortDate(a)))
 const reports=currentReports(records).sort((a,b)=>b.day.localeCompare(a.day)||progress.indexOf(level(b))-progress.indexOf(level(a)))
 const openReports=liveRoutes(records)
 const year=new Date(Date.now()+32400000).getUTCFullYear().toString()
 const dateLabel=x=>x.day?(x.day.startsWith(year)?x.day.slice(5):x.day).replaceAll('-','.'):period(x)
 window.ccTransfers33=items
 const stage=el('div',null,'steps36'),help=el('p'),modes=['구단 발표','협상 보도','이적설']
 const params=new URLSearchParams(location.search),codes=['official','talks','rumor']
 let active=state.active||modes[codes.indexOf(params.get('stage'))]||modes[0]
 const search=el('input'),reset=el('button','초기화'),actions=el('div',null,'find39')
 search.type='search';search.setAttribute('aria-label','선수 또는 구단 검색');search.placeholder='선수·구단·기자 검색';search.maxLength=60
 search.value=state.search??(params.get('q')||'').slice(0,60)
 reset.type='button';actions.append(search,reset)
 const clubName=n=>({PSG:'파리 생제르맹',LAFC:'로스앤젤레스 FC'})[n]||n
 const clean=x=>x.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replaceAll('아스날','아스널').replaceAll('파리생제르맹','psg').replaceAll('로스앤젤레스fc','lafc')
 const catalog=new Map()
 const share=el('button','공유'),manual=el('input',null,'copy33')
 share.type='button';manual.readOnly=true;manual.hidden=true
 manual.setAttribute('aria-label','복사할 이적시장 주소')
 actions.append(share)
 let publicUrl
 share.onclick=async()=>{
  const url=publicUrl
  if(navigator.share)try{await navigator.share({title:'축구창고 이적시장',url});return}catch(e){if(e.name==='AbortError')return}
  try{
   await navigator.clipboard.writeText(url)
   share.textContent='복사됨'
   setTimeout(()=>share.textContent='공유',1800)
  }catch{
   manual.hidden=false;manual.value=url;manual.focus();manual.select()
  }
 }
 for(const t of modes){
  const b=el('button',t);b.type='button'
  b.dataset.mode=t;b.onclick=()=>{active=t;draw()};stage.append(b)
 }
 const team=el('select'),type=el('select'),status=el('p'),grid=el('div',null,'deals33')
 status.setAttribute('role','status')
 team.setAttribute('aria-label','이적 구단')
 type.setAttribute('aria-label','이적 유형')
 for(const s of [...new Set([...items,...reports].flatMap(x=>[x.src,x.to]))].sort((a,b)=>a.localeCompare(b,'ko')))team.add(new Option(clubName(s),s))
 team.insertBefore(new Option('전체 구단','',true,true),team.firstChild)
 const mode=new URLSearchParams(location.search).get('club')
 const squad=params.get('squad')
 const target=mode||[...items,...reports].find(x=>squad&&x.srcId===squad)?.src||[...items,...reports].find(x=>squad&&x.toId===squad)?.to||window.ccClubs30?.[squad]?.name
 const chooseTeam=name=>[...team.options].find(o=>name&&clean(o.value)===clean(name))?.value||''
 team.value=chooseTeam(state.team??target)
 for(const k of ['전체 유형','영입','방출',...types,'한국 선수','금액 확인','보도 이적료','이적 과정','합의 보도 이력'])type.add(new Option(k,k))
 const link=(href,text)=>{const a=el('a',text);a.href=href;return a}
 const directory=window.ccClubs30||{}
 const aliases=new Map()
 const remember=(name,id)=>{if(name&&id&&Object.hasOwn(directory,id))aliases.set(clean(name),id)}
 for(const [id,c] of Object.entries(directory)){remember(c.name,id);remember(c.short,id)}
 for(const x of [...items,...reports]){remember(x.src,x.srcId);remember(x.to,x.toId)}
 remember('RB 라이프치히','leipzig');remember('AS 모나코','monaco')
 const idOf=(x,side)=>x[side+'Id']||aliases.get(clean(x[side]))
 const season=el('select'),korea=el('button','한국 선수'),local=el('div',null,'country33')
 const filters=el('div',null,'marketFilters33')
 season.setAttribute('aria-label','이적 시즌')
 season.add(new Option('전체 시즌',''))
 for(const t of new Set([...items,...reports].map(period).sort().reverse()))season.add(new Option(t,t))
 season.value=state.season??params.get('season')??''
 if(season.selectedIndex<0)season.selectedIndex=0
 korea.type='button'
 const kinds={all:'전체',abroad:'해외 진출',foreign:'해외 간',home:'국내 이동',back:'국내 복귀'}
 const chosen=state.kr??params.get('kr')??''
 let kr=Object.hasOwn(kinds,chosen)?chosen:''
 const korean=x=>x.korean===true||!!x.player
 const domestic=(x,k)=>leagueOf(directory[idOf(x,k)]?.code)==='kor'||['상지대','울산대','연세대','단국대'].includes(x[k])
 const pathOf=x=>domestic(x,'src')?(domestic(x,'to')?'home':'abroad'):(domestic(x,'to')?'back':'foreign')
 let lookup
 const getLookup=()=>lookup||(lookup=marketLookup([...items,...reports],window.ccClubs30))
 const dock=el('section',null,'search7'),suggestions=el('div',null,'suggestions7')
 dock.id='marketSearch7'
 dock.setAttribute('aria-label','이적시장 통합 검색')
 suggestions.id='searchChoices7'
 suggestions.setAttribute('role','listbox')
 suggestions.setAttribute('aria-label','선수·구단·출처 추천')
 suggestions.hidden=true
 search.setAttribute('role','combobox')
 search.setAttribute('aria-controls',suggestions.id)
 search.setAttribute('aria-autocomplete','list')
 search.setAttribute('aria-expanded','false')
 search.autocomplete='off';search.enterKeyHint='search'
 const outcome=el('div',null,'outcome7'),toNews=el('button'),toDeals=el('button')
 for(const b of [toNews,toDeals])b.type='button'
 const jump=(target)=>{
  if(!target)return
  target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'})
 }
 toNews.onclick=()=>{
  document.dispatchEvent(new Event('cc-market-related'))
  jump(document.getElementById('transfer-news-panel'))
 }
 toDeals.onclick=()=>jump(root)
 outcome.hidden=true
 outcome.append(toNews,toDeals)
 dock.append(actions,manual,suggestions,outcome)
 const host=document.getElementById('transfer-news-panel')?.closest('.marketLayout6,.hub26')
 document.getElementById(dock.id)?.remove()
 if(host)host.prepend(dock)
 let selected=-1,choices=[],composing=false
 const closeChoices=()=>{
  selected=-1;suggestions.hidden=true
  search.setAttribute('aria-expanded','false')
  search.removeAttribute('aria-activedescendant')
 }
 const choose=i=>{
  if(!choices[i])return
  search.value=choices[i].label
  closeChoices()
  preferAvailable();draw()
  search.focus({preventScroll:true})
 }
 function showChoices(){
  closeChoices()
  choices=getLookup().suggest(search.value).filter(x=>normalize(x.label)!==normalize(search.value))
  if(!choices.length||document.activeElement!==search)return
  suggestions.replaceChildren()
  choices.forEach(({label,kind},i)=>{
   const row=el('div')
   row.setAttribute('role','option');row.setAttribute('aria-selected','false')
   row.id='marketOption7-'+i
   row.append(el('span',kind),el('b',label))
   row.onmousedown=e=>e.preventDefault()
   row.onclick=()=>choose(i)
   suggestions.append(row)
  })
  suggestions.hidden=false
  search.setAttribute('aria-expanded','true')
 }
 search.onkeydown=e=>{
  if(composing||e.isComposing)return
  if(e.key==='Escape'&&!suggestions.hidden){e.preventDefault();closeChoices();return}
  if(e.key==='Enter'){
   e.preventDefault()
   if(selected>=0)choose(selected)
   closeChoices();search.blur()
   return
  }
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  if(suggestions.hidden)showChoices()
  if(!choices.length)return
  e.preventDefault()
  selected=e.key==='ArrowDown'?(selected+1)%choices.length:(selected<=0?choices.length-1:selected-1)
  for(const [i,row] of Array.from(suggestions.children).entries())row.setAttribute('aria-selected',String(i===selected))
  search.setAttribute('aria-activedescendant',suggestions.children[selected].id)
  suggestions.children[selected].scrollIntoView({block:'nearest'})
 }
 search.onblur=closeChoices
 search.oncompositionstart=()=>{composing=true;closeChoices()}
 search.oncompositionend=()=>{composing=false;search.oninput()}
 let term='',matcher=null,lastQuery=null
 const queryHit=x=>{
  if(!term)return true
  if(!catalog.has(x))catalog.set(x,searchIndex(x,directory))
  return matcher.record(catalog.get(x))
 }
 const readQuery=()=>{
  term=normalize(search.value)
  matcher=term||team.value?getLookup().query(search.value,team.value):null
 }
 const updateRelated=count=>{
  const key=JSON.stringify([search.value.trim(),team.value])
  const enabled=!!(term||team.value)
  outcome.hidden=!enabled
  if(enabled)toDeals.textContent=(active===modes[0]?'공식 기록':active)+' '+count+'건 ↓'
  if(key===lastQuery)return
  lastQuery=key
  toNews.textContent='관련 속보 ↓'
  document.dispatchEvent(new CustomEvent('cc-market-query',{detail:enabled?{
   label:[search.value.trim(),team.value&&clubName(team.value)].filter(Boolean).join(' · '),
   match:matcher.headline,
   count:n=>{toNews.textContent='관련 속보 '+n+'건 ↓'}
  }:null}))
 }
 const inSeason=x=>!season.value||period(x)===season.value
 const hit=x=>inSeason(x)&&queryHit(x)&&(!kr||korean(x)&&(kr==='all'||kr===pathOf(x)))
 for(const [key,name] of Object.entries(kinds)){
  const b=el('button',name);b.type='button';b.dataset.path=key
  b.onclick=()=>{kr=key;type.selectedIndex=0;active=modes[0];draw()}
  local.append(b)
 }
 // Original two-tone marks for clubs without a local crest.
 if(window.ccMark?.add)for(const [palette,labels] of Object.entries({
  gold:'울버햄프턴:WOL 페네르바체:FB 옥스퍼드유나이티드:OUFC',green:'볼프스부르크:WOB 스포르팅:SL 스포르팅CP:SL',
  red:'PSV:PSV PSV에인트호번:PSV 아약스:AJA 사우샘프턴:SOU 마요르카:MLL 브라가:SCB 트벤테:TWE 랭스:SDR 스타드랭스:SDR',
  blue:'레스터시티:LEI 보훔:BOC 헹크:GNK 알힐랄:HIL 크루제이루:CRU 빌레펠트:DSC 헤르타베를린:BSC',
  black:'PAOK:PAOK 로센보르그:RBK 장크트파울리:STP',wine:'웨스트햄:WHU 번리:BUR',orange:'샤흐타르도네츠크:SHA',blackred:'하이덴하임:FCH 바젤:FCB 지로나:GIR'
 }))for(const pair of labels.split(' ')){const [name,code]=pair.split(':');window.ccMark.add(name,code,palette)}
 const badge=(name,id)=>{
  id=id||aliases.get(clean(name))
  const label=id?link('/teams/'+id+'/',clubName(name)):el('span',clubName(name))
  label.className='clubLabel33'
  if(window.ccMark){
   const mark=el('template')
   mark.innerHTML=window.ccMark.match(name)
   label.prepend(mark.content)
  }
  return label
 }
 // Card titles must not inherit the site masthead's foreground and layout.
 const leagueSource=x=>/(^|\.)(bundesliga|laliga|premierleague|ligue1)\.com$|(^|\.)legaseriea\.it$/.test(new URL(x.url).hostname)
 const sourceLabel=x=>x.registered?'리그 등록':leagueSource(x)?'리그 공식':new URL(x.url).pathname.endsWith('.pdf')?'구단 공시':'구단 발표'
 const press=x=>x.via?'인용 보도':x.reporter?'기자 명시':'기자 미기재'
 const creditLine=x=>[x.site,x.reporter,x.via&&x.via+' 인용'].filter(Boolean).join(' · ')
 const heading=(x,official)=>{
  const head=el('div',null,'dealHead33'),name=el('h3',null,'dealName33')
  if(x.player&&portrait)head.append(portrait(x.player,x.name))
  else{
   const face=el('span',x.name[0],'playerIcon33')
   face.setAttribute('aria-hidden','true')
   if(x.player)face.dataset.portrait=x.player
   const photo=photoFor(x)
   if(photo&&!x.player){
    const img=new Image()
    img.alt='';img.referrerPolicy='no-referrer';img.decoding='async';img.loading='lazy'
    img.className='commons33'
    img.onerror=()=>{
     if(img.src.startsWith('https://thumb.wikimedia.org/'))img.src=photo.url.replace('https://thumb.','https://upload.')
     else img.remove()
    }
    img.src=photo.url
    face.append(img)
   }
   head.append(face)
  }
  const detail=link(playerHref(x),x.name)
  detail.setAttribute('aria-label',x.name+' 이적 상세 보기')
  name.append(detail)
  const tag=el('span',official?x.type:(x.agreement?'합의 보도':x.stage)+' · 미확정','dealType33')
  if(!official)tag.classList.add('unconfirmed33')
  head.append(name,tag)
  head.append(el('small',dateLabel(x),'dealDate33'))
  return head
 }
 const evidence=(x,official)=>{
  const d=el('details',null,'evidence41')
  const past=priorSteps(records,x)
  d.append(el('summary',past.length?'이적 과정 '+(past.length+1)+'건':official?'계약·근거 보기':'보도 근거 보기'))
  if(official){
   if(x.registered)d.append(el('p','라리가 등록일 기준입니다. 구단 발표일과 다를 수 있습니다.'))
   if(!x.day)d.append(el('p',period(x)+' 이동 기록입니다. 개별 발표일은 표시하지 않습니다.'))
   const term=/까지|개월 계약|년 계약|년 임대|시즌 임대|장기 계약/.test(x.details)
   if(!['재계약','우선지명','자유계약'].includes(x.type)){
    const missing=[]
    if(x.fee==='금액 미확인')missing.push((x.type==='임대'?'임대료':'공식 이적료')+' 미확인')
    if(!term)missing.push('계약 기간 미확인')
    if(missing.length)d.append(el('p',missing.join(' · ')))
   }
  }
  if(past.length||!official){
   const track=el('ol',null,'phases33')
   const observed=new Set([...past.map(v=>v.stage),official?'공식 발표':level(x)])
   for(const label of progress){
    const node=el('li',label)
    node.dataset.seen=String(observed.has(label))
    node.setAttribute('aria-label',label+(observed.has(label)?' 근거 있음':' 근거 없음'))
    track.append(node)
   }
   d.append(track,el('small','색이 있는 단계만 원문을 확인했습니다.'))
  }
  const line=el('div',null,'track41')
  const current=official?(x.registered?'리그 등록':leagueSource(x)?'리그 공식':'공식 발표'):level(x)
  for(const v of [...past,{...x,stage:current}]){
   const step=el('div',null,'event33')
   const source=link(v.url,(v.site||new URL(v.url).hostname.replace(/^www\./,''))+' ↗')
   source.target='_blank';source.rel='noopener noreferrer'
   step.append(el('span',v.stage),el('time',dateLabel(v)),source)
   if(v.stage===current)step.dataset.current='true'
   if(v.stage!==current&&v.details)step.append(el('p',v.details))
   line.append(step)
  }
  d.append(line)
  if(official){
   if(past.length)d.append(link('/transfer/sources/?'+new URLSearchParams({view:'history',q:x.name}),'보도와 공식 발표 대조 →'))
   const path=timeline(items,x)
   if(path.length>1)d.append(el('strong','이적 이력'),renderPath(path))
   const price=estimate(records,x)
   if(price)d.append(external(price.url,price.site+' 보도 원문'),el('p','보도 금액은 공식 이적료 순위와 지출 합계에서 제외합니다.'))
  }
  const photo=photoFor(x)
  if(photo){
   const credit=el('small',null,'photoCredit33')
   const source=link(photo.source,'사진 원본'),terms=link(photo.terms,photo.license)
   for(const a of [source,terms]){a.target='_blank';a.rel='noopener noreferrer'}
   credit.append(source,' · '+photo.author+' · 위키미디어 공용 · ',terms,' · 원형 표시')
   d.append(credit)
  }
  const full=link(playerHref(x),'선수 이적 상세 →')
  d.append(full)
  if(x.player)d.append(el('span',' · '),link('/players/'+x.player+'/','선수 기록 →'))
  if(!official)d.append(el('p','보도 시점의 내용으로, 계약 체결 여부는 확인되지 않았습니다.'))
  return d
 }
 const league=el('select'),mine=el('button','☆ 관심 구단'),scope=el('div',null,'scope33')
 league.setAttribute('aria-label','이적 리그')
 league.add(new Option('전체 리그',''))
 for(const [code,title] of Object.entries(leagues))league.add(new Option(title,code))
 league.value=state.league??params.get('league')??''
 if(league.selectedIndex<0)league.selectedIndex=0
 let followed=window.ccFollowing?.chosen()||[],personal=!!state.personal
 mine.type='button'
 const refine=el('button','필터'),insight=el('button','일정·분석')
 const tools=el('div',null,'tools6'),options=el('div',null,'options6')
 const toggle=(button,area,id,initial)=>{
  button.type='button';area.id=id
  button.setAttribute('aria-controls',id)
  const change=on=>{
   area.hidden=!on
   button.setAttribute('aria-expanded',String(on))
  }
  button.onclick=()=>change(area.hidden)
  change(initial)
 }
 toggle(refine,options,'filters6',state.filters??!!(team.value||league.value||season.value||params.has('type')))
 toggle(insight,tools,'insights6',state.insights??!!params.get('squad'))
 scope.append(korea,mine,refine,insight)
 filters.append(league,season,team,type)
 const matchesSide=(x,side)=>{
  const id=idOf(x,side)
  return (!team.value||clean(x[side])===clean(team.value))&&
   (!league.value||leagueOf(directory[id]?.code)===league.value&&(id||x[side]!=='상지대'))&&
   (!personal||followed.includes(id))
 }
 const byTeam=x=>matchesSide(x,'src')||matchesSide(x,'to')
 const priority=x=>followed.includes(idOf(x,'src'))||followed.includes(idOf(x,'to'))
 const prioritySort=(a,b)=>Number(priority(b))-Number(priority(a))
 const syncFeed=()=>{
  const words=[...aliases].filter(([n,id])=>followed.includes(id)&&n.length>1).map(([n])=>n)
  for(const id of followed)for(const tag of clubAliases[id]||[])if(/[가-힣]/.test(tag)&&tag.length>=2)words.push(clean(tag))
  const matches=text=>words.some(n=>clean(text).includes(n))
  document.dispatchEvent(new CustomEvent('cc-market-clubs',{detail:personal?matches:null}))
  document.dispatchEvent(new CustomEvent('cc-market-priority',{detail:followed.length?matches:null}))
 }
 const favInfo=el('p',null,'favInfo33')
 const setFollowed=()=>{
  const next=window.ccFollowing?.chosen()||[]
  if(followed.join()===next.join())return
  followed=next
  syncFeed();draw()
 }
 root.syncTransferClubs=setFollowed
 const footer=(x,official)=>{
  const row=el('div',null,'dealFoot33')
  const label=official?sourceLabel(x):x.site
  const source=link(x.url,label+' ↗')
  source.target='_blank';source.rel='noopener noreferrer'
  source.setAttribute('aria-label',x.name+' '+label+' 원문 열기')
  row.append(evidence(x,official),source)
  return row
 }
 const board=el('div',null,'dashboard33'),stats=el('div',null,'stats33')
 const ranking=el('details',null,'ranking33'),rankTitle=el('summary'),rankRows=el('div')
 ranking.append(rankTitle,rankRows)
 const finances=el('details',null,'ranking33 balance33'),summary=el('summary','구단별 지출')
 const switches=el('div',null,'sortSpend33'),table=el('div'),fold=el('div',null,'rankPanels33')
 const explain=el('p'),labels={spent:'영입액',received:'방출액',net:'순지출'}
 let sort='spent',totals=[],showAll=false
 for(const key of Object.keys(labels)){
  const b=el('button',labels[key]);b.type='button';b.dataset.sort=key
  b.onclick=()=>{sort=key;showAll=false;paintBudget()};switches.append(b)
 }
 const body=el('div'),expand=el('button','전체 구단 보기','expandSpend33')
 expand.type='button';expand.onclick=()=>{showAll=!showAll;paintBudget()}
 body.append(switches,explain,table,expand);finances.append(summary,body)
 fold.append(ranking,finances);board.append(fold)
 // The comparison uses the same filters and the same disclosed base fees as the ranking.
 const compare=el('details',null,'reader33 compare33')
 const pair=[el('select'),el('select')],matrix=el('div'),picker=el('div')
 pair.forEach((sel,i)=>{
  sel.setAttribute('aria-label','비교 구단 '+(i+1))
  sel.onchange=()=>paintComparison(i)
  picker.append(sel)
 })
 compare.append(el('summary','구단 지출 비교'),picker,matrix)
 board.append(compare)
 function paintComparison(changed){
  if(pair[0].value===pair[1].value)pair[1-changed].value=totals.find(r=>r.club!==pair[changed].value).club
  const clubs=pair.map(sel=>totals.find(t=>t.club===sel.value))
  matrix.replaceChildren()
  for(const k of ['spent','received','net','count']){
   const row=el('div')
   row.append(el('span',labels[k]||'공개 거래'))
   for(const c of clubs){
    const n=c[k],sum=money(Math.abs(n)).replace('약 ','')
    const label=k==='count'?n+'건':!n?(k==='net'?'0원':'—'):(n<0?'−':'')+sum
    row.append(el('strong',label))
   }
   matrix.append(row)
  }
  matrix.append(el('small','공식 기본 이적료만 원화로 환산했습니다. — 표시는 공개 금액이 없는 경우입니다. 순지출은 공개 영입액에서 공개 방출액을 뺀 값입니다. 환율 기준일 '+records.rates.date))
 }
 function paintBudget(){
  for(const b of switches.children)b.setAttribute('aria-pressed',b.dataset.sort===sort)
  const sorted=totals.filter(x=>sort==='net'||x[sort]>0).sort((a,b)=>b[sort]-a[sort]||a.club.localeCompare(b.club,'ko'))
  table.replaceChildren()
  explain.textContent='공개된 기본 이적료만 합산합니다. 순지출은 영입액에서 방출액을 뺀 값으로, 음수는 수입이 더 많다는 뜻입니다. 보도 금액과 미공개 금액, 임대료는 제외합니다. 환율 기준일 '+records.rates.date.replaceAll('-','.')
  const format=n=>n?'약 '+(n<0?'−':'')+money(Math.abs(n)).replace('약 ',''):'0원'
  let rank=0
  if(!sorted.length)table.append(el('p','선택한 조건에서 공개된 '+labels[sort]+'이 없습니다.'))
  sorted.slice(0,showAll?sorted.length:5).forEach((r,i)=>{
   if(!i||r[sort]!==sorted[i-1][sort])rank=i+1
   const row=el('div',null,'clubSpend33'),title=el('span',clubName(r.club))
   title.append(el('small','공개 거래 '+r.count+'건'))
   const amount=el('strong',format(r[sort]))
   row.append(el('b',String(rank)),title,amount)
   table.append(row)
  })
  expand.hidden=sorted.length<=5
  expand.textContent=showAll?'순위 접기':'전체 '+sorted.length+'개 구단 보기'
 }
 function drawBudget(list){
  totals=budgets(list,records.rates,matchesSide)
  finances.hidden=!totals.length
  compare.hidden=totals.length<2
  if(!compare.hidden){
   const ordered=totals.slice().sort((a,b)=>b.spent-a.spent||b.received-a.received)
   pair.forEach((sel,i)=>{
    const old=sel.value
    sel.replaceChildren(...ordered.map(r=>new Option(clubName(r.club),r.club)))
    sel.value=ordered.some(r=>r.club===old)?old:ordered[i].club
   })
   paintComparison(0)
  }
  showAll=false
  if(totals.length)paintBudget()
 }
 const incoming=x=>x.type!=='재계약'&&matchesSide(x,'to')
 const outgoing=x=>x.type!=='재계약'&&matchesSide(x,'src')
 function dashboard(rows,scoped,list){
  stats.replaceChildren()
  const totals=scoped?[['영입',incoming],['방출',outgoing]]:[['전체',()=>true],['완전 이적',x=>x.type==='완전 이적']]
  for(const [label,match] of [...totals,['임대',x=>x.type==='임대'],['재계약',x=>x.type==='재계약']]){
   const b=el('button'),value=label==='전체'?'전체 유형':label
   b.type='button'
   b.setAttribute('aria-pressed',type.value===value)
   b.append(el('span',label),el('b',String(rows.filter(match).length)))
   b.onclick=()=>{
    type.value=type.value===value?'전체 유형':value
    const i=[...stats.children].indexOf(b)
    draw()
    stats.children[i].focus({preventScroll:true})
   }
   stats.append(b)
  }
  drawBudget(list)
  const top=topFees(list,records.rates)
  ranking.hidden=!top.length
  rankRows.replaceChildren()
  if(!top.length)return
  rankTitle.textContent=top.length===10?'공개 이적료 TOP 10':'공개 이적료 · '+top.length+'건'
  const date=records.rates.date
  const note=el('p','축구창고에 등록된 검색 결과 중 기본 이적료만 비교합니다. 임대료·해지금·옵션은 제외합니다. ')
  const fx=link('https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/'+date.slice(0,4)+'/'+date.slice(5,7)+'/'+date.replaceAll('-','')+'.pdf',date.replaceAll('-','.')+' 유럽중앙은행 기준 ↗')
  fx.target='_blank';fx.rel='noopener noreferrer'
  note.append(fx)
  rankRows.append(note)
  let rank=0
  top.forEach(({x,value},i)=>{
   if(!i||value!==top[i-1].value)rank=i+1
   const a=link(x.url,'')
   a.className='rankItem33'
   a.target='_blank';a.rel='noopener noreferrer'
   a.setAttribute('aria-label',rank+'위 '+x.name+' '+x.fee+' '+money(value)+' 구단 원문 열기')
   const who=el('span',x.name),price=el('strong',money(value))
   who.append(el('small',clubName(x.to)+' 영입'))
   price.append(el('small',x.fee+' ↗'))
   a.append(el('b',String(rank)),who,price)
   a.style.setProperty('--share',value/top[0].value*100+'%')
   rankRows.append(a)
  })
 }
 const more=el('button','더 보기','moreTransfers')
 more.type='button'
 let limit=state.limit||12
 more.onclick=()=>{limit+=12;draw(true)}
 const koreanHub=el('details',null,'reader33')
 const koreaSummary=el('summary'),koreaList=el('div')
 koreanHub.append(koreaSummary,koreaList)
 function renderKorea(){
  koreanHub.hidden=!kr
  if(!kr)return
  const relevant=x=>hit(x)&&byTeam(x)
  const current=new Map()
  for(const x of items)if(korean(x)&&x.player&&!current.has(x.player))current.set(x.player,x)
  const moves=[...current.values()].filter(relevant)
  const updates=openReports.filter(relevant)
  koreaSummary.textContent='해외파 계약·임대 '+moves.length+'명 · 진행 보도 '+updates.length+'건'
  koreaList.replaceChildren()
  for(const x of [...updates,...moves]){
   const row=el('div'),who=link(playerHref(x),x.name)
   const stamp=x.day?x.day.replaceAll('-','.'):period(x)
   const title=x.type?x.type+(x.details?' · '+x.details:' · 기간 미확인'):level(x)+' 보도 · 미확정'
   row.append(who,external(x.url,x.to),el('small',stamp+' · '+title))
   koreaList.append(row)
  }
  koreaList.append(el('small','선수 페이지와 연결된 최신 공식 거래 기준입니다. 현재 계약의 유효 여부는 원문을 확인하세요.'))
 }
 const draw=(extend=false)=>{
  readQuery()
  manual.hidden=true
  share.hidden=personal
  if(extend!==true)limit=12
  more.hidden=true
  const keep=extend===true?grid.childElementCount:0
  if(!keep)grid.replaceChildren()
  korea.setAttribute('aria-pressed',!!kr)
  local.hidden=!kr
  renderKorea()
  if(kr){
   const sample=items.filter(x=>korean(x)&&byTeam(x)&&queryHit(x)&&inSeason(x))
   for(const b of local.children){
    const key=b.dataset.path
    b.setAttribute('aria-pressed',key===kr)
    b.textContent=kinds[key]+' '+sample.filter(x=>key==='all'||pathOf(x)===key).length
   }
  }
  for(const b of stage.children){
   const mode=b.dataset.mode
   const total=(mode===modes[0]?items:openReports.filter(r=>r.stage===mode)).filter(byTeam).filter(hit).length
   b.setAttribute('aria-pressed',mode===active)
   b.replaceChildren(mode===modes[0]?'공식 기록 ':mode+' ',el('b',String(total)))
  }
  {
   const u=new URL('/transfer/',location.origin)
   for(const [key,val] of Object.entries({season:season.value,kr,league:league.value,stage:active===modes[0]?'':codes[modes.indexOf(active)],q:search.value.trim(),club:team.value,type:active===modes[0]&&type.selectedIndex>0?type.value:''})){
    if(val)u.searchParams.set(key,val);else u.searchParams.delete(key)
   }
   publicUrl=u.href
   if(location.pathname==='/transfer/'){
    const here=new URL(location.href)
    for(const k of ['squad','season','kr','league','stage','q','club','type'])here.searchParams.delete(k)
    u.searchParams.forEach((v,k)=>here.searchParams.set(k,v))
    if(here.href!==location.href)history.replaceState(null,'',here.href)
   }
  }
  targetLink.href=targetsHref(team.value)
  if(!sharedNav)targetLink.textContent=team.value?'이 구단 영입 후보 →':'구단별 영입 후보 →'
  const official=active===modes[0]
  type.hidden=!official;board.hidden=stats.hidden=!official
  const applied=[team.value,season.value,league.value,official&&type.selectedIndex>0].filter(Boolean).length
  refine.textContent=applied?'필터 '+applied:'필터'
  mine.textContent=personal?'★ 관심 구단':'☆ 관심 구단'
  mine.setAttribute('aria-pressed',personal)
  favInfo.hidden=!personal
  favInfo.textContent=personal?(followed.length?followed.map(id=>directory[id].name).join(' · '):'등록한 관심 구단이 없습니다. 위 구단 찾기에서 관심 구단을 추가하세요.') : ''
  help.hidden=false
  help.textContent='기본 이적료와 임대료를 표시합니다. 옵션과 보너스는 계약 조건에 따로 표시합니다.'
  if(!official){
   const rows=openReports.filter(r=>r.stage===active&&hit(r)&&byTeam(r)).sort(prioritySort)
   updateRelated(rows.length)
   status.textContent=active+' · '+rows.length+'건'
   help.textContent=active==='이적설'?'관심이나 영입 가능성을 다룬 보도입니다. 협상 여부는 확인되지 않았습니다.':'선수 측 접촉이나 제안, 구단 간 논의를 보도한 기사입니다. 계약 여부는 구단 발표에서 확인하세요.'
   if(!rows.length)grid.append(el('p','선택한 조건에 맞는 보도가 없습니다.'))
   if(active==='협상 보도')help.textContent='합의가 보도돼도 구단·리그 발표 전까지 미확정으로 표시합니다.'
   for(const x of rows){
    const card=el('article'),route=el('div',null,'route33')
    const stageText=level(x)
    route.classList.add('dealPath33')
    route.append(badge(x.src,x.srcId),el('span',stageText,'dealArrow33 phaseLabel6'),badge(x.to,x.toId))
    if(priority(x))card.append(el('small','★ 관심 구단','favTag33'))
    const byline=el('small',press(x)+' · ','byline33')
    const info=link(sourceHref(x),creditLine(x)+' ›')
    info.title=x.reporter?'기자별 보도 보기':'매체별 보도 보기'
    byline.append(info)
    card.append(heading(x,false),byline,route,el('p',x.details.replaceAll('PSG','파리 생제르맹'),'dealNote33'),footer(x,false))
    grid.append(card)
   }
   fillPhotos();document.dispatchEvent(new Event('cc-transfer-faces'))
   return
  }
  const club=team.value,what=type.value
  const filtered=items.filter(x=>hit(x)&&byTeam(x))
  const scoped=!!(club||personal||league.value)
  const renewed=filtered.filter(x=>x.type==='재계약').length
  const list=filtered.filter(x=>what==='전체 유형'||x.type===what||what==='한국 선수'&&(x.player||x.korean)||
   what==='보도 이적료'&&estimate(records,x)||what==='금액 확인'&&x.fee!=='금액 미확인'||what==='영입'&&incoming(x)||what==='방출'&&outgoing(x)||
   what==='합의 보도 이력'&&priorSteps(records,x).some(v=>v.agreement)||what==='이적 과정'&&priorSteps(records,x).length)
  const freshFav=x=>priority(x)&&x.day&&Date.parse(x.day+'T00:00:00+09:00')>Date.now()-7*86400000
  if(!scoped&&followed.length)list.sort((a,b)=>Number(!!freshFav(b))-Number(!!freshFav(a)))
  updateRelated(list.length)
  dashboard(filtered,scoped,list)
  if(!scoped&&['영입','방출'].includes(what)){
   const side=what==='영입'?'to':'src'
   list.sort((a,b)=>clubName(a[side]).localeCompare(clubName(b[side]),'ko'))
   help.textContent=what+' 구단 이름순입니다. 구단을 선택하면 해당 팀의 거래만 볼 수 있어요.'
  }
  status.textContent=(club?clubName(club)+' · 영입 '+filtered.filter(incoming).length+'건 · 방출 '+filtered.filter(outgoing).length+'건'+(renewed?' · 재계약 '+renewed+'건':''):'공식 기록')+' · '+list.length+'건'
  const fx=records.rates
  if(fx&&list.some(x=>won(x.fee,fx)))help.textContent='원화는 '+fx.date.replaceAll('-','.')+' 유럽중앙은행 기준 환산액입니다.'
  else if(scoped)help.textContent='영입·방출에 임대가 포함됩니다. 선택 범위 안에서 이동하면 양쪽에 집계됩니다.'
  else if(what==='전체 유형')help.textContent='구단과 리그를 선택하면 영입·방출 건수를 볼 수 있습니다.'
  if(scoped&&fx&&list.some(x=>won(x.fee,fx)))help.textContent+=' 영입·방출은 임대를 포함합니다.'
  help.hidden=!scoped&&!kr&&!season.value&&what==='전체 유형'&&!list.some(x=>won(x.fee,fx))
  if(!list.length)grid.append(el('p','조건에 맞는 공식 기록이 없습니다.'))
  if(kr)help.textContent='해외 진출·복귀는 국내 구단과 해외 구단 사이의 이동입니다.'+(fx&&list.some(x=>won(x.fee,fx))?' 환율 기준일 '+fx.date.replaceAll('-','.'):'')
  if(season.value)help.textContent+=season.value.includes('여름')?' 여름은 5~10월 기준입니다.':' 겨울은 11월~이듬해 4월 기준입니다.'
  more.hidden=list.length<=limit
  more.textContent='다음 '+Math.min(12,Math.max(0,list.length-limit))+'건 보기 · '+Math.min(limit,list.length)+' / '+list.length
  for(const x of list.slice(keep,limit)){
   const card=el('article'),route=el('div',null,'route33')
   const direction=scoped&&incoming(x)!==outgoing(x)?(incoming(x)?'영입':'방출'):what
   const side=(name,id,label)=>{
    const part=el('span',null,'dealClub33')
    part.append(badge(name,id))
    if(direction===label)part.append(el('small',label))
    return part
   }
   route.classList.add('dealPath33')
   if(x.type==='재계약')route.append(badge(x.to,x.toId),el('small','계약 연장'))
   else route.append(side(x.src,x.srcId,'방출'),el('span','→','dealArrow33'),side(x.to,x.toId,'영입'))
   if(freshFav(x))card.append(el('small','★ 관심 구단 · 최근 7일','favTag33'))
   card.append(heading(x,true),route)
   const known=x.fee!=='금액 미확인'
   if(known){
    const price=el('strong',/^\d/.test(x.fee)?'공식 이적료 '+x.fee:x.fee,'fee33')
    const amount=won(x.fee,fx)
    if(amount)price.append(el('span',money(amount)+' · '+fx.date+' 환율'))
    card.append(price)
   }
   const quoted=estimate(records,x)
   if(quoted){
    const note=el('p',null,'estimate33')
    note.append('보도 이적료 · '+reportedFee(quoted.fee,fx)+' ',external(quoted.url,quoted.site))
    card.append(note)
   }
   if(x.details&&!x.details.endsWith('발표')&&!x.fee.startsWith('계약 해지금')){
    const note=/^\d{4}\.\d{2}까지$/.test(x.details)?'계약 '+x.details:x.details
    card.append(el('p',note,'dealNote33'))
   }
   card.append(footer(x,true))
   grid.append(card)
  }
  fillPhotos()
  document.dispatchEvent(new Event('cc-transfer-faces'))
 }
 const chosenType=state.type??params.get('type')
 if([...type.options].some(o=>o.value===chosenType))type.value=chosenType
 season.onchange=()=>{type.selectedIndex=0;preferAvailable();draw()}
 korea.onclick=()=>{
  kr=kr?'':'all'
  type.selectedIndex=0;active=modes[0]
  koreanHub.open=!!kr
  if(kr){team.value='';league.value='';search.value=''}
  draw()
 }
 mine.onclick=()=>{personal=!personal;type.selectedIndex=0;syncFeed();preferAvailable();draw()}
 league.onchange=()=>{team.value='';type.selectedIndex=0;preferAvailable();draw()}
 reset.onclick=()=>{kr='';season.value='';league.value='';personal=false;syncFeed();search.value='';team.value='';type.selectedIndex=0;active=modes[0];draw();search.focus()}
 let previousInput
 search.oninput=()=>{
  if(composing)return
  // Some IMEs send both compositionend and input for the same syllable.
  if(previousInput!==search.value){
   previousInput=search.value
   queueMicrotask(()=>{previousInput=undefined})
   preferAvailable();draw()
  }
  showChoices()
 }
 function preferAvailable(){
  readQuery()
  const available=m=> (m===modes[0]?items:openReports.filter(r=>r.stage===m)).some(x=>byTeam(x)&&hit(x))
  if((term||team.value||personal||league.value)&&!available(active))active=modes.find(available)||modes[0]
 }
 if(!state.active&&!params.has('stage'))preferAvailable()
 team.onchange=()=>{type.selectedIndex=0;preferAvailable();draw()}
 type.onchange=draw

 syncFeed()
 const title=el('div',null,'mtitle33');title.append(el('h2','이적 기록'))
 const sharedNav=document.querySelector('.cc-transfer-view .nav12')
 const targetLink=sharedNav?.querySelector('.targets8')||link(targetsHref(),'구단별 영입 후보 →')
 targetLink.className='targets8'
 const feeLink=link('/transfer/stats/','이적료 통계 →')
 feeLink.className='statsLink9'
 const nav=el('div',null,'pages9')
 const sources=link('/transfer/sources/','기자·출처 →')
 sources.className='sourcesLink10'
 if(!sharedNav){nav.append(feeLink,targetLink,sources);title.append(nav)}
 const stamp=el('small',(cached?'저장된 기록 · ':'')+records.checked.slice(5,16).replace('T',' ').replace('-','.')+' 확인','marketStamp')
 stamp.title=records.checked.slice(0,16).replace('T',' ')+' 한국시간'
 const winterLink=link('/transfer/winter/',''),nextWindow=el('span')
 winterLink.className='winterLink11'
 winterLink.append(el('strong','겨울 이적시장 특집'),nextWindow)
 const dates=calendar(nextWindow)
 dates.open=!!state.calendar
 title.querySelector('h2').after(stamp)
 tools.append(dates,board)
 options.append(filters,stats)
 if(kr)koreanHub.open=true
 root.replaceChildren(title,winterLink,stage,scope,options,tools,favInfo,local,koreanHub,status,help,grid,more)
 if(!host)root.prepend(dock)
 if(Object.keys(directory).length&&location.pathname.startsWith('/transfer/')){
  const details=el('details',null,'moves43'),choose=el('select'),bar=el('div',null,'dir43'),result=el('div'),summary=el('summary','구단별 영입·방출 기록')
  choose.setAttribute('aria-label','이적 내역 구단 선택')
  const options=Object.entries(directory).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ko'))
  for(const [id,c] of options)choose.add(new Option(c.name+' · '+c.league,id))
  const chosen=params.get('squad')
  choose.value=options.find(([id])=>id===chosen)?.[0]||options.find(([,c])=>clean(c.name)===clean(team.value))?.[0]||'arsenal'
  let sequence=0,filter=0
  const files=new Map()
  async function loadMoves(){
   const id=choose.value,c=directory[id],order=++sequence
   if(!c)return
   result.textContent='이적 기록을 확인하고 있습니다.'
   const key=/^(eng|esp|ger|ita|fra)\.1$|^kor\.[12]$/.test(c.code)?c.code:'other'
   const read=async f=>{
    if(!files.has(f)){
     const response=await fetch('/teams/data41/'+f+'.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
     if(response.ok)files.set(f,await response.json())
    }
    return files.get(f)?.[id]
   }
   try{
    const data=await read(key)||await read('other')
    if(order!==sequence)return
    const rows=data.moves
    const paint=()=>{
     bar.replaceChildren();result.replaceChildren()
     for(const [i,t] of ['전체','영입','방출'].entries()){
      const label=t+' '+rows.filter(x=>!i||x[1]===i-1).length
      const b=el('button',label);b.type='button';b.setAttribute('aria-pressed',String(filter===i))
      b.onclick=()=>{filter=i;paint();bar.children[i].focus({preventScroll:true})};bar.append(b)
     }
     const view=rows.filter(x=>!filter||x[1]===filter-1)
     for(const [date,dir,player,club] of view){
      const row=el('div',null,'move43')
      row.dataset.type=dir
      row.append(el('b',dir?'방출':'영입'),el('span',player),el('small',date.slice(2).replaceAll('-','.')),el('small',club?(dir?'→ ':'← ')+club:'상대 구단 미확인'))
      result.append(row)
     }
     if(!view.length)result.append(el('p','수집된 이적 기록이 없습니다.'))
     const src=link('https://www.fotmob.com/teams/'+data.id+'/transfers','풋몹 ↗')
     src.target='_blank';src.rel='noopener noreferrer'
     const foot=el('p',data.day+' 기준 · 최근 최대 8건 · ')
     foot.append(src,' · ',link('/teams/'+id+'/',c.name+' 정보 →'))
     result.append(foot)
    }
    paint()
   }catch{if(order===sequence)result.textContent='이적 내역을 불러오지 못했습니다. 닫았다가 다시 열어 주세요.'}
  }
  choose.onchange=()=>{
   const id=choose.value
   const value=[...team.options].find(o=>aliases.get(clean(o.value))===id)?.value
   team.value=value||'';league.value='';type.selectedIndex=0;preferAvailable();draw()
   filter=0;loadMoves()
  }
  team.addEventListener('change',()=>{
   const matched=options.find(([id])=>id===aliases.get(clean(team.value)))
   if(!matched){details.open=false;return}
   choose.value=matched[0];filter=0
   if(details.open)loadMoves()
  })
  reset.addEventListener('click',()=>{details.open=false;choose.value='arsenal'})
  details.append(summary,choose,bar,result);tools.prepend(details)
  details.ontoggle=()=>{if(details.open)loadMoves()}
  if(chosen&&choose.value===chosen)details.open=true
 }

 draw(true)
 return ()=>({active,kr,filters:!options.hidden,insights:!tools.hidden,calendar:root.querySelector('.calendar33')?.open,season:season.value,team:team.value,type:type.value,league:league.value,personal,search:search.value,limit})
}
window.renderTransfers33=(root,portrait)=>{
 document.addEventListener('cc-clubs',()=>root.syncTransferClubs?.())
 let pending=false,previous,readState,last=0,stale=false
 const apply=(data,saved,partial=false,version)=>{
  if(previous&&previous.checked>data.checked)return
  const reports=currentReports(data).length
  if(previous&&previous.version===version&&data.checked===previous.checked&&stale===saved&&previous.count===reports&&previous.partial===partial)return
  const state=readState?.()
  previous={checked:data.checked,count:reports,partial,version}
  stale=saved
  readState=display(root,portrait,data,saved,state)
  if(partial)root.querySelector('.marketStamp')?.prepend('과거 기록 일부 누락 · ')
 }
 async function refresh(force=false){
  if(pending||!force&&(document.hidden||root.closest('[hidden]')||Date.now()-last<60000))return
  if(previous&&(document.querySelector('#marketSearch7 input:focus')||root.querySelector('details[open]:not(.calendar33)')))return
  pending=true
  try{
   const {data,saved,partial,version}=await loadRegister()
   apply(data,saved,partial,version)
   last=Date.now()
  }catch{
   if(!previous){
     const retry=document.createElement('button')
     retry.type='button';retry.textContent='다시 불러오기';retry.onclick=()=>refresh(true)
     root.replaceChildren('이적 기록을 불러오지 못했어요. ',retry)
   }else{
    const stamp=root.querySelector('.marketStamp')
    if(stamp&&!stale)stamp.prepend('저장된 기록 · ')
    stale=true
   }
  }finally{pending=false}
 }
 root.textContent='이적 기록을 불러오고 있어요.'
 refresh(true)
 document.addEventListener('visibilitychange',()=>refresh())
 window.addEventListener('online',()=>refresh(true))
 window.addEventListener('hashchange',()=>refresh())
 const page=document.querySelector('[data-view=transfer]')
 if(page)new MutationObserver(()=>refresh()).observe(page,{attributes:true,attributeFilter:['hidden']})
 setInterval(()=>refresh(),15*60000)
}
if(location.pathname.startsWith('/transfer/')&&document.getElementById('market33'))window.renderTransfers33(document.getElementById('market33'))
})()
