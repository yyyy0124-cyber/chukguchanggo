// Domestic viewing information. Match-specific evidence expires on a change of kickoff.
;(()=>{
 'use strict'
 const providers={
  coupang:['쿠팡플레이','https://www.coupangplay.com/',['coupang.com','coupangplay.com']],
  spotv:['SPOTV NOW','https://www.spotvnow.co.kr/football/schedule',['spotv.net','spotvnow.co.kr']],
  apple:['Apple TV','https://tv.apple.com/kr/channel/mls/tvs.sbd.7000',['apple.com','mlssoccer.com','lafc.com']],
  tving:['티빙','https://www.tving.com/',['tving.com','cj.net']]
 }
 const labels={official:'중계 확정',guide:'중계 예상',league:'대회 중계사',unknown:'중계 미확인'}
 const priority=['unknown','league','guide','official']
 const date=t=>new Date(t+32400000).toISOString().slice(0,10)
 const kick=t=>Date.parse(t+':00+09:00')
 const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(kick(d+'T00:00'))&&date(kick(d+'T00:00'))===d
 function period(view,now,day){
  const base=kick(date(now)+'T00:00'),hour=3600000
  if(view==='night'){
   const start=base+(now<base+10*hour?-6:18)*hour
   return [start,start+16*hour]
  }
  const start=view==='date'&&valid(day)?kick(day+'T00:00'):base
  return [start,start+(view==='week'?7:1)*24*hour]
 }
 function provider(name){
  if(/쿠팡플레이|coupang play/i.test(name))return 'coupang'
  if(/SPOTV NOW|스포티비 나우/i.test(name))return 'spotv'
  if(/Apple TV|애플 TV/i.test(name))return 'apple'
  if(/티빙|TVING/i.test(name))return 'tving'
 }
 function evidence(type,id,source,checked){
  if(!Object.hasOwn(providers,id)||!priority.slice(1).includes(type))return
  let u
  try{u=new URL(source)}catch{return}
  if(u.protocol!=='https:'||u.username||u.password)return
  const [name,target,hosts]=providers[id]
  if(type==='official'&&!hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return
  return {type,id,name,target,source:u.href,checked:valid(checked)?checked:''}
 }
 function compile(data,rules,players){
  const map=new Map(),byTeam=new Map(),byId=new Map()
  for(const p of players){
   const tid=data.players[p.id]
   if(!tid)continue
   if(!byTeam.has(tid))byTeam.set(tid,[])
   byTeam.get(tid).push(p.name)
   for(const f of p.fixtures||[]){
    if(!f.broadcast||!Number.isFinite(Date.parse(f.kickoff)))continue
    const id=provider(f.broadcast.name)
    const ev=evidence(f.broadcast.type,id,f.broadcast.url,f.checked)
    if(!ev)continue
    const k=tid+'/'+Date.parse(f.kickoff)
    byId.set(k,{ev,key:String(f.key||''),opponent:f.opponent})
   }
  }
  for(const [id,row] of Object.entries(data.events)){
   const [t,a,b,code,state,title]=row
   if(state||t.length!==16||!Number.isFinite(kick(t)))continue
   const names=[...new Set([...(byTeam.get(a)||[]),...(byTeam.get(b)||[])])]
   let best={type:'unknown'}
   const take=v=>{if(v&&priority.indexOf(v.type)>priority.indexOf(best.type))best=v}
   const fixture=rules.matches?.[id]
   if(fixture&&fixture[0]===t)take(evidence(fixture[1],fixture[2],fixture[3],rules.checked))
   for(const tid of [a,b]){
    const rec=byId.get(tid+'/'+kick(t))
    if(rec&&(rec.key?rec.key===id:title.split(' vs ').includes(rec.opponent)))take(rec.ev)
   }
   for(const [codes,platform,from,to,url] of rules.competitions||[]){
    if(codes.includes(code)&&t.slice(0,10)>=from&&t.slice(0,10)<=to)take(evidence('league',platform,url,rules.checked))
   }
   map.set(id,{...best,names})
  }
  return map
 }
 function select(data,guide,filters,now){
  const [start,end]=period(filters.view,now,filters.day)
  const result=[]
  for(const [id,info] of guide){
   const [t,a,b,code,,title,url]=data.events[id]
   const time=kick(t)
   if(time<start||time>=end)continue
   if(filters.provider&&filters.provider!==info.id||filters.type&&filters.type!==info.type)continue
   if(filters.mine&&!filters.clubs.has(a)&&!filters.clubs.has(b)&&!filters.leagues.includes(code))continue
   result.push({id,t,title,url,time,info,league:data.leagues[code]||code})
  }
  return result.sort((a,b)=>a.time-b.time||a.title.localeCompare(b.title,'ko'))
 }
 const api={providers,labels,period,date,valid,compile,select,evidence}
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 async function json(path){
  const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error(path)
  const data=await r.json()
  if(r.headers.get('X-CC-Saved')==='1')data.saved=true
  return data
 }
 async function load(data){
  const players=async key=>window.ccPlayers44?.(key)||[]
  const [rules,regular,extra]=await Promise.all([json('/watch/listings.json').catch(()=>null),players('overseas').catch(()=>[]),players('coverage').catch(()=>[])])
  return {guide:compile(data,rules||{},[...regular,...extra]),saved:!!(rules?.saved||regular.saved||extra.saved),partial:!rules||!regular.length||!extra.length}
 }
 function title(pair){
  return pair.split(' vs ').map(n=>({PSG:'파리 생제르맹',LAFC:'로스앤젤레스 FC',PSV:'PSV 에인트호번','Düzyurtspor':'뒤쥐르트스포르'})[n]||window.ccKo44?.(n)||n).join(' vs ')
 }
 window.ccBroadcast={...api,json,load,title}
})()
