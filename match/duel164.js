// Use the same match snapshot and clock as centre97. No separate score polling.
;(()=>{
 'use strict'
 const digits=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v)
 const slug=s=>String(s||'').replace(/^atlas\//,'')
 const playing=s=>['선발','교체','교체 출전','출전'].includes(s)
 const known=(n,max=999)=>Number.isInteger(n)&&n>=0&&n<=max
 const node=(type,cls,value)=>{
  const el=document.createElement(type)
  if(cls)el.className=cls
  if(value!=null)el.textContent=value
  return el
 }
 function link(href,cls,label){
  const a=node('a',cls,label)
  a.href=href
  return a
 }
 function plan(key,r,day){
  if(!digits(key)||!['pre','in','post'].includes(r.state)||!r.a||!r.b||r.a===r.b||r.names?.length!==2)return
  const meta=window.ccLineups?.records()?._meta
  if(meta?.statuses159?.[key])return
  const fixture=meta?.extra?.[key]||meta?.clubGames?.[key]
  if(fixture&&(fixture[0]!==r.t||fixture[1]!==r.a||fixture[2]!==r.b))return
  let kr=r.kr
  // A schedule without a squad can still identify both clubs' registered players.
  if(!kr?.length&&r.state==='pre'&&!r.l&&!r.partialXI&&fixture){
   const entry=day.calendar97(key)
   if(entry?.t===r.t&&entry.a===r.a&&entry.b===r.b)kr=entry.kr
  }
  if(!kr?.some(p=>p[0]===0)||!kr.some(p=>p[0]===1))return
  const groups=[[],[]],ids=new Set(),paths=new Set(),date=r.t.slice(0,10)
  for(const p of kr){
   const [side,pid,name,club,path,status]=p,id=slug(path)
   if(![0,1].includes(side)||!digits(pid)||!name||!club||ids.has(pid)||paths.has(id)||
    !(path==='atlas/'+pid||path===pid||/^[a-z]+(?:-[a-z]+)+$/.test(path)))return
   const person=meta?.form?.[pid],reg=meta?.registrations?.[pid],team=[r.a,r.b][side]
   if(person&&(slug(person.slug)!==id||person.name!==name))return
   if(!person&&Object.values(meta?.form||{}).some(f=>slug(f?.slug)===id))return
   if(r.state!=='post'&&reg&&(reg.changed||['pending','out_of_contract'].includes(reg.status)||
    reg.since>date||reg.until&&reg.until<date||digits(team)&&reg.team!==team))return
   const rows=r.stats?.filter(s=>s[1]===pid)||[]
   const stats=playing(status)&&(r.state==='post'||day.live(r))&&rows.length===1&&rows[0][0]===side?rows[0]:null
   const role=status==='명단 대기'&&r.state!=='pre'?'출전 미확인':day.role97(r,p)
   const report=r.state==='post'&&r.complete&&day.hasReport(id,key)
   groups[side].push({side,id,pid,name,club,role,report,stats,team:digits(team)?team:reg?.team})
   ids.add(pid);paths.add(id)
  }
  let protect=false
  if(r.state==='pre'){
   try{protect=window.ccSpoiler?.protects(key,r)??!!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{}
  }
  return {key,groups,date,phase:r.state,protect}
 }
 const cache=new Map()
 function load(url){
  const old=cache.get(url)
  if(old&&Date.now()-old.at<180000)return old.data
  const data=fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(5000)})
   .then(r=>r.ok?r.json():null).catch(()=>null)
  cache.set(url,{at:Date.now(),data})
  return data
 }
 function totals(p,book,season,game){
  const saved=season?.version===1&&season.players?.[p.id]
  if(!saved||saved.pid!==p.pid||!p.team)return {}
  const scope=saved.scope163
  const [team,year]=scope?.period?.split('@')||[]
  const validBook=book?.version===1&&book.id===p.id&&Array.isArray(book.games)
  const match=validBook&&book.games.find(g=>g.id===game.key)
  // For completed history only a matching archive row can identify the season.
  // Pending matches follow season106.period, including the MLS calendar switch.
  const y=Number(game.date.slice(0,4)),first=y-Number(game.date.slice(5,7)<'07')
  const pending=year===first+'/'+(first+1)||year===String(y)&&!(scope?.league?.name==='MLS'&&game.date>='2027-07-01')
  const current=team===p.team&&(match?match.date===game.date&&saved.dates?.[game.key]===game.date&&match.team===team&&match.season===year:
   pending&&game.date>=scope.day&&!saved.dates?.[game.key])
  const numbers=current&&scope?.all?.numbers
  const result={season:Array.isArray(numbers)&&known(numbers[0])?numbers:null}
  if(!validBook)return result
  const games=book.games.filter(g=>g.id!==game.key&&g.team===p.team&&g.date<game.date&&saved.dates?.[g.id]===g.date)
   .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5)
  if(games.length&&new Set(games.map(g=>g.id)).size===games.length){
   const apps=games.filter(g=>playing(g.status))
   const sum=k=>apps.every(g=>known(g.stats?.[k]))?apps.reduce((a,g)=>a+g.stats[k],0):null
   result.recent=[apps.length,sum('goals'),sum('assists')]
   result.size=games.length
  }
  return result
 }
 function face(person){
  const box=node('span','face164',person.name[0])
  box.setAttribute('aria-hidden','true')
  const photos=window.ccPhotoCatalog??=load('/player-photos/catalog.json')
  photos.then(data=>{
   const item=data?.[person.id],photo=item?.photo
   if(!box.isConnected||item?.name!==person.name||!photo?.credit||
    !['CC0','CC BY 3.0','CC BY 4.0','CC BY-SA 4.0'].includes(photo.license)||
    !photo.terms?.startsWith('https://creativecommons.org/')||!photo.source?.startsWith('https://commons.wikimedia.org/wiki/File:'))return
   const file=person.id==='seol-young-woo'?photo.file:photo.small
   if(!/^[a-z0-9-]+\.(?:jpg|webp)$/.test(file)||!Array.isArray(photo.focus))return
   const [x,y,side]=photo.focus
   if(![x,y,side].every(Number.isFinite)||side<=0)return
   const img=node('img')
   img.alt='';img.decoding='async'
   img.style.height=10100/side+'%'
   img.style.setProperty('transform','translate(-'+x+'%,-'+y+'%)','important')
   img.onload=()=>box.replaceChildren(img)
   img.src='/player-photos/'+file
  }).catch(()=>{})
  return box
 }
 function card(p,group,change,game){
  const box=node('div','side164')
  const tone=window.ccClubTone164?.(p.club)
  box.style.setProperty('--base164',tone?.base||(p.side?'#263549':'#126349'))
  box.style.setProperty('--trim164',tone?.trim||'#fff')
  const profile=link('/players/'+(digits(p.id)?'atlas/':'')+p.id+'/','bio164')
  profile.dataset.duelFocus='profile'+p.side
  profile.append(face(p),node('strong','',p.name),node('small','',p.club))
  box.append(profile,node('span','role164',p.role))
  if(group.length>1){
   const picker=node('select')
   picker.setAttribute('aria-label',p.club+' 비교 선수')
   picker.dataset.duelFocus='picker'+p.side
   for(const item of group)picker.append(new Option(item.name,item.id,false,p.id===item.id))
   picker.onchange=()=>change(p.side,picker.value)
   box.append(picker)
  }
  if(p.report){
   const analysis=link('/players/analysis/?player='+p.id+'&game='+game.key,'analysis164','경기 분석 ›')
   analysis.dataset.duelFocus='report'+p.side
   analysis.setAttribute('aria-label',p.name+' 경기 분석')
   box.append(analysis)
  }
  return box
 }
 function line(label,cols,values){
  const row=node('div','line164')
  for(const [i,v] of values.entries()){
   if(i)row.append(node('span','label164',label))
   const value=node('div','number164')
   value.append(node('span','sr164',cols[i].name+' '+label+' '))
   if(v instanceof Node)value.append(v)
   else value.append(v??'–')
   row.append(value)
  }
  return row
 }
 function liveStats(cols,container){
  for(const [key,label,max,unit] of [[3,'평점',10,''],[4,'출전 시간',160,'분'],[8,'골',40,''],[9,'도움',40,''],[6,'슈팅',90,'회'],[5,'패스 성공률',100,'%']]){
   const values=cols.map(p=>{
    const n=p.stats?.[key]
    if(key===3)return Number.isFinite(n)&&n>0&&n<=max?n.toFixed(1):null
    return known(n,max)?n+unit:null
   })
   if(values.some(v=>v!=null))container.append(line(label,cols,values))
  }
 }
 function summary(numbers,size){
  if(!numbers)return
  const [apps,goals,assists]=numbers
  const info=node('span','totals164')
  info.append(node('b','',size&&size<5?size+'경기 중 '+apps+'경기 출전':apps+'경기 출전'),
   node('small','',(known(goals)?goals:'–')+'골 · '+(known(assists)?assists:'–')+'도움'))
  return info
 }
 const choices=new Map()
 function mount(game){
  const {groups,key,date,phase,protect}=game
  const host=node('section')
  host.id='duel164'
  host.setAttribute('aria-label','한국 선수 맞대결')
  const identity=key+'@'+date
  const picked=choices.get(identity)||[]
  function paint(){
   const cols=groups.map((group,i)=>group.find(x=>x.id===picked[i])||group[0])
   function change(side,id){
    picked[side]=id;choices.set(identity,picked)
    paint()
    host.querySelector('[data-duel-focus="picker'+side+'"]')?.focus({preventScroll:true})
   }
   const faces=node('div','players164')
   faces.append(...cols.map((p,i)=>card(p,groups[i],change,game)))
   host.replaceChildren(faces)
   if(phase!=='pre')liveStats(cols,host)
   const history=node('div','history164')
   const links=node('div','links164')
   const compare=link('/players/compare/?left='+cols[0].id+'&right='+cols[1].id+'&scope=all','compare164','선수 기록 비교 ›')
   compare.dataset.duelFocus='compare'
   const credits=link('/player-photos/','','사진 출처')
   credits.dataset.duelFocus='credits'
   links.append(credits,compare)
   host.append(history,links)
   if(protect)return
   const season=load('/records/season135.json')
   Promise.all(cols.map(async p=>{
    const book=await load('/records/players/'+p.id+'/games135.json')
    return totals(p,book,await season,game)
   })).then(data=>{
    if(!history.isConnected)return
    if(data.some(d=>d.recent))history.append(line('직전 5경기',cols,data.map(d=>summary(d.recent,d.size))))
    if(data.some(d=>d.season))history.append(line('시즌 공식전',cols,data.map(d=>summary(d.season))))
   }).catch(()=>{})
  }
  paint()
  return host
 }
 window.ccDuel164={plan,mount}
})()
