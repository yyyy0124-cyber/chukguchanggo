// Personal home and Korean player board share the match centre's verified records.
;(()=>{
 'use strict'
 const day=window.ccDay,home=document.querySelector('#my-home'),hub=document.querySelector('#hub39[data-mode="kr"]')
 if(!day||(!home&&!hub))return
 const node=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n}
 const link=(url,title,cls)=>{const a=node('a',title,cls);a.href=url;return a}
 const btn=(t,fn)=>{const b=node('button',t);b.type='button';b.onclick=fn;return b}
 const date=t=>new Date(t+32400000).toISOString().slice(0,10)
 const short=t=>t?.slice(5,10).replace('-','.')||''
 const iso=()=>date(Date.now())
 const id=p=>String(p).replace(/^atlas\//,'')
 const profile=p=>'/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/'
 const clean=t=>String(t||'').toLowerCase().replace(/\s/g,'')
 const get=async path=>{const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error('data');return r.json()}
 const current=()=>window.ccLineups.records()
 const gameUrl=(key,r)=>r.personal?'/match/?player='+encodeURIComponent(r.personal)+'&date='+r.t.slice(0,10):day.href(key,r)
 const opponent=(r,who)=>{
  const name=r.names[1-who[0]]
  const listed=tv?.data.events[ccBroadcast.resolve(tv.data,null,r.t,'',id(who[4]))]
  return listed?.[5]?.split(' vs ')[1-who[0]]||window.ccKo44?.(name)||name
 }
 const root=node('section',null,'focus93')
 root.id=home?'personal93':'board93';root.hidden=true
 root.setAttribute('aria-label',home?'관심 선수와 구단 소식':'해외파 실시간 현황판')
 let roster=[],tv,wire=[],videos=[],tab=0,expanded=false,loading=false,last=0,partial=false,previous=''
 if(home){
  const place=home.querySelector('.agenda46')
  const prefs=home.querySelector('.prefs48')
  if(prefs&&home.classList.contains('first99'))prefs.after(root)
  else if(place)place.before(root)
  else home.append(root)
 }else{
  const old=hub.querySelector('.digest46')
  if(old){old.after(root);old.classList.add('classic93')}
  else hub.querySelector('.hero39').after(root)
 }
 const saved=()=>window.ccFavorites?.chosen(roster)||[]
 const teams=()=>window.ccFollowing?.chosen()||[]
 const muted=()=>{try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}}
 const masked=(k,r)=>r.state!=='pre'&&(window.ccSpoiler?.protects(k,r)??muted())
 async function load(force=false){
  if(home&&!teams().length&&!window.ccFavorites?.chosen(readIds()).length)return
  if(loading||(!force&&Date.now()-last<300000))return
  loading=true
  const paths=['players/overseas','players/coverage','players/atlas/pool','teams/data41/subscriptions/index','watch/listings']
  if(home)paths.push('news/wire','news/youtube')
  const result=await Promise.allSettled(paths.map(u=>{
   const path='/'+u+'.json'
   return (u==='teams/data41/subscriptions/index'||u==='watch/listings')&&window.ccBroadcast?window.ccBroadcast.json(path):get(path)
  }))
  try{
   const [main,more,pool,subs,rules,news,channel]=result.map(r=>r.value)
   partial=result.some(r=>r.status!=='fulfilled')
   const extra=(pool?.players||[]).filter(p=>p.kr).map(p=>({...p,...more?.players.find(x=>x.id===p.id),club:p.clubKo||p.club}))
   if(main?.players&&pool?.players||!roster.length)roster=[...(main?.players||[]),...extra]
   if(subs&&rules&&window.ccBroadcast)tv={data:subs,guide:ccBroadcast.compile(subs,rules,roster)}
   if(news?.rows)wire=news.rows
   if(channel)videos=[...channel.videos,...channel.shorts]
   last=Date.now()
  }catch{partial=true}
  finally{loading=false;previous='';draw()}
 }
 function readIds(){
  try{return ['cc.favoritePlayers.v1','cc.favoriteAtlas.v1'].flatMap(k=>(JSON.parse(localStorage.getItem(k))||[]).map(id=>({id})))}catch{return []}
 }
 function lineup(){
  const result=[]
  for(const [key,r] of day.shortlist().unique){
   for(const who of r.kr||[]){
    const p=roster.find(x=>x.id===id(who[4]))||{id:id(who[4]),name:who[2],club:who[3]}
    if(who[3]!=='대한민국'&&r.state!=='post'&&inactive(p,r.t))continue
    const stat=r.stats?.find(x=>x[1]===who[1])
    const out=r.out?.find(x=>x[1]===who[1])
    result.push({p,who,r,key,stat,out})
   }
  }
  return result.sort((a,b)=>a.r.t.localeCompare(b.r.t))
 }
 function activity(x){
  const {r,stat,who,key,out}=x
  if(masked(key,r))return '결과 가림'
  const parts=[day.role97(r,who)]
  if(stat?.[4]!=null)parts.push(stat[4]+'분')
  if(stat?.[8])parts.push(stat[8]+'골')
  if(stat?.[9])parts.push(stat[9]+'도움')
  if(stat?.[3]!=null)parts.push('평점 '+Number(stat[3]).toFixed(1))
  return parts.join(' · ')
 }
 function watch(k,r){
  if(!tv)return ''
  const mid=ccBroadcast.resolve(tv.data,k,r.t,r.names.join(' vs '),r.kr[0]?.[4])
  const info=tv.guide.get(mid)
  if(!info||tv.data.events[mid][0]!==r.t)return '중계 미확인'
  return ccBroadcast.description(info)
 }
 const inactive=(p,t)=>window.ccBroadcast?.eligible?.(tv?.data,p.id,t,p.registration)===false||['out_of_contract','pending'].includes(p.registration?.status)
 const clubLabel=p=>inactive(p)?p.registration?.label||'소속팀 미정':p.club
 function next(p,all){
  const game=all.find(x=>p.id===x.p.id&&x.r.state==='pre'&&!day.waiting(x.r))
  if(game)return [game.r.t,opponent(game.r,game.who),gameUrl(game.key,game.r)]
  if(inactive(p))return
  const fx=p.fixtures?.filter(f=>Date.parse(f.kickoff)>Date.now()&&!inactive(p,f.kickoff)).sort((a,b)=>a.kickoff.localeCompare(b.kickoff))[0]
  if(fx)return [fx.kickoff,fx.opponent,profile(p)]
 }
 function form(p){
  const games=p.form?.games||[]
  return games.slice(0,5).map(g=>g.minutes!=null?g.minutes+'′':g.status||'–').join(' / ')
 }
 function latest(p,all){
  const prev=all.filter(x=>x.p.id===p.id&&x.r.state==='post').at(-1)
  const g=p.form?.games?.[0]
  if(prev&&(!g||g.date<=prev.r.t.slice(0,10)))return short(prev.r.t)+' · '+activity(prev)
  if(!g||muted())return muted()?'결과 가림':p.club
  return [short(g.date),g.status,g.minutes!=null?g.minutes+'분':'',g.goals?g.goals+'골':'',g.assists?g.assists+'도움':'',g.rating?'평점 '+g.rating:''].filter(Boolean).join(' · ')
 }
 function weekly(all){
  const start=date(Date.now()-6*86400000),totals=new Map()
  for(const p of roster){
   const games=new Map()
   for(const g of p.form?.games||[])if(g.date>=start&&g.date<=iso()&&g.minutes>0)games.set(g.date,[g.minutes,g.goals||0,g.assists||0,g.rating])
   const meta=Object.values(current()._meta?.form||{}).find(x=>id(x.slug)===p.id)
   for(const [d,m,g,a] of Object.values(meta?.rows||{}))if(d>=start&&d<=iso()&&m>0)games.set(d,[m,g,a,games.get(d)?.[3]])
   for(const x of all)if(x.p.id===p.id&&x.r.t.slice(0,10)>=start&&x.r.state==='post'&&x.stat?.[4]>0){
    const s=x.stat;games.set(x.r.t.slice(0,10),[s[4],s[8]||0,s[9]||0,s[3]])
   }
   if(!games.size)continue
   const sum=i=>[...games.values()].reduce((s,g)=>s+(Number(g[i])||0),0)
   const ratings=[...games.values()].filter(g=>g[3]>0)
   totals.set(p.id,{p,g:sum(1),a:sum(2),m:sum(0),n:games.size,rating:ratings.length?sum(3)/ratings.length:0})
  }
  return [...totals.values()].sort((a,b)=>b.g+b.a-a.g-a.a||b.rating-a.rating||b.m-a.m)
 }
 let calendarOpen=false,filter97=''
 function calendar97(all){
  const meta=current()._meta||{},games=new Map(),byPlayer=new Map()
  for(const p of roster)byPlayer.set(/^\d+$/.test(p.id)?'atlas/'+p.id:p.id,p.name)
  const put=(k,r)=>{
   if(!r||games.has(k)||!r.kr.length&&!r.names.includes('대한민국'))return
   games.set(k,r)
   for(const p of r.kr)byPlayer.set(p[4],p[2])
  }
  for(const x of all)if(!x.r.personal)put(x.key,x.r)
  for(const [k,r] of day.snapshot())if(!r.scheduled)put(k,r)
  for(const k of Object.keys({...meta.extra,...meta.clubGames}))put(k,day.calendar97(k))
  if(!games.size)return
  const details=node('details',null,'calendar97')
  details.open=calendarOpen
  details.ontoggle=()=>{if(details.isConnected)calendarOpen=details.open}
  const summary=node('summary','해외파 출전 기록과 예정 경기')
  const picker=node('select')
  picker.setAttribute('aria-label','선수별 경기 선택')
  picker.add(new Option('전체 선수',''))
  for(const [slug,name] of [...byPlayer].sort((a,b)=>a[1].localeCompare(b[1],'ko')))picker.add(new Option(name,slug))
  picker.value=byPlayer.has(filter97)?filter97:''
  const box=node('div',null,'games97')
  function render(){
   filter97=picker.value
   box.replaceChildren()
   const rows=[...games].filter(([,r])=>!filter97||r.kr.some(p=>p[4]===filter97))
   if(!rows.length)box.append(node('p','최근 경기와 앞으로 3주 동안 확인된 일정이 없어요.'))
   const section=(name,items)=>{
    if(!items.length)return
    box.append(node('h3',name+' · '+items.length+'경기'))
    for(const [key,r] of items){
     const a=link(gameUrl(key,r),null,'game97')
     a.append(node('small',short(r.t)+' '+r.t.slice(11,16)+' · '+r.league),node('b',r.names.join(' vs ')))
     for(const who of r.kr){
      if(filter97&&who[4]!==filter97)continue
      const stat=r.stats?.find(x=>x[0]===who[0]&&x[1]===who[1])
      const detail=activity({r,who,key,stat})
      a.append(node('span',who[2]+' · '+detail))
     }
     if(!r.kr.length)a.append(node('span',r.state==='pre'?'대표팀 명단 확인 전':'등록 선수 출전 기록 없음'))
     box.append(a)
    }
   }
   const sorted=rows.sort((a,b)=>a[1].t.localeCompare(b[1].t))
   section('진행 중',sorted.filter(([,r])=>day.live(r)))
   section('확인 중',sorted.filter(([,r])=>day.waiting(r)))
   section('예정',sorted.filter(([,r])=>r.state==='pre'&&!day.waiting(r)))
   section('종료',sorted.filter(([,r])=>r.state==='post').reverse())
  }
  picker.onchange=render
  details.addEventListener('toggle',()=>{if(details.open)render()})
  if(calendarOpen)render()
  details.append(summary,picker,box)
  root.append(details)
 }
 function board(all){
  const header=node('div',null,'head93'),tabs=node('div',null,'tabs93')
  header.append(node('h2','해외파 현황판'),node('small',short(iso())+' · 한국시간'))
  const list=node('div',null,'rows93')
  const today=iso(),yesterday=date(Date.now()-86400000)
  const live=all.filter(x=>day.live(x.r))
  const sets=[all.filter(x=>x.r.t.startsWith(today)||day.live(x.r)),all.filter(x=>x.r.t.startsWith(yesterday)&&!day.live(x.r))]
  const labels=['오늘 '+sets[0].length,'어제 '+sets[1].length,'주간 베스트','전체 '+roster.length]
  labels.forEach((s,i)=>{
   const b=btn(s,()=>{tab=i;expanded=false;draw(true);root.querySelectorAll('.tabs93 button')[i].focus({preventScroll:true})})
   b.setAttribute('aria-pressed',String(tab===i));tabs.append(b)
  })
  root.append(header,tabs)
  calendar97(all)
  let rows
  if(tab<2){
   const rank=x=>day.live(x.r)?0:day.waiting(x.r)?1:x.r.state==='pre'?2:3
   rows=sets[tab].sort((a,b)=>rank(a)-rank(b))
   if(tab===0&&live.length)root.append(node('small','진행 중 '+live.length+'명 · 명단과 기록은 확인되는 대로 갱신돼요.','note93'))
  }else if(tab===2){
   rows=muted()?[]:weekly(all)
   root.append(node('small','최근 7일 출전 선수 · 공격 포인트, 평균 평점, 출전 시간 순','note93'))
  }else{
   rows=roster.map(p=>({p})).sort((a,b)=>Number(saved().includes(b.p))-Number(saved().includes(a.p))||a.p.name.localeCompare(b.p.name,'ko'))
   root.append(node('small','시즌 리그 기록 · 최근 출전 시간은 최신 경기부터 표시해요.','note93'))
  }
  if(!rows.length)list.append(node('p',muted()&&tab===2?'스포일러 방지 설정으로 순위를 가렸어요.':tab<2?'이날 확인된 해외파 경기가 없어요.':'확인된 기록이 없어요.','note93'))
  for(const [i,x] of rows.slice(0,expanded?rows.length:6).entries()){
   const {p,r,key,who}=x
   const row=node('div',null,'row93')
   const name=link(profile(p),null,'person93')
   const pid=who?.[1]||Object.keys(current()._meta?.form||{}).find(k=>id(current()._meta.form[k].slug)===p.id)
   const registration=current()._meta?.registrations?.[pid]
   const loan=registration?.loan&&!registration.changed&&who?.[3]!=='대한민국'
   name.append(node('b',(tab===2?i+1+'. ':'')+p.name),node('small',(who?.[3]||clubLabel(p))+(loan?' · 임대':'')))
   const detail=node('div',null,'info93')
   if(r){
    const hide=masked(key,r)
    const when=hide?'결과 가림':r.state==='pre'&&!day.waiting(r)?r.t.slice(11,16):day.status(r)
    const a=link(gameUrl(key,r),null,'event93')
    a.append(node('b',when),node('span',opponent(r,who)+'전'))
    if(day.live(r))a.dataset.live='yes'
    detail.append(a,node('small',hide?'스포일러 방지 중':activity(x)))
    if(r.state==='pre'&&!day.waiting(r)&&watch(key,r))detail.append(node('small',watch(key,r)))
    if(r.state!=='post'&&/^\d+$/.test(key))detail.append(alarm(key,r))
    if(r.state==='post'&&!hide&&who[3]!=='대한민국'&&day.hasReport?.(p.id,key))detail.append(link('/players/analysis/?player='+encodeURIComponent(p.id)+'&game='+encodeURIComponent(key),'개인 분석 →','next93'))
   }else{
    const [apps,g,a,m]=p.stats||[p.starts+p.subs,p.goals,p.assists,p.minutes]
    const line=tab===2?[x.n+'경기',x.g+'골',x.a+'도움',x.m+'분',x.rating?'평점 '+x.rating.toFixed(1):''].filter(Boolean).join(' · '):
      muted()?'결과 가림':[apps!=null?apps+'경기':'',g!=null?g+'골':'',a!=null?a+'도움':'',m!=null?m+'분':''].filter(Boolean).join(' · ')
    detail.append(node('b',line||'시즌 기록 확인 중'))
    if(tab===3&&!muted()&&form(p))detail.append(node('small','최근 '+form(p)))
   }
   const game=next(p,all)
   if((!r||r.state==='post')&&game)detail.append(link(game[2],'다음 '+short(game[0])+' '+game[0].slice(11,16)+' '+game[1]+'전 →','next93'))
   row.append(name,detail);list.append(row)
  }
  root.append(list)
  if(rows.length>6)root.append(btn(expanded?'접기':'나머지 '+(rows.length-6)+'명 보기',()=>{expanded=!expanded;draw(true);root.querySelector(':scope > button')?.focus({preventScroll:true})}))
 }
 function alarm(key,r){
  const b=btn('알림 설정',()=>window.ccNotify93?.open(key,r))
  b.className='alarm93';b.dataset.alert93=key
  b.setAttribute('aria-label',r.names.join(' 대 ')+' 경기 알림 설정')
  return b
 }
 function personal(all,people,clubs){
  const head=node('div',null,'head93')
  head.append(node('h2','내 선수와 구단'),people.length?link('/my/#players128','관심 선수 소식 →'):link('/players/today/','해외파 현황판 →'))
  root.append(head)
  const cards=node('div',null,'cards93')
  const matches=day.shortlist().unique
  const games=new Set()
  for(const p of people){
   const card=node('div',null,'club93'),a=link(profile(p),p.name)
   const x=all.find(x=>x.p.id===p.id&&x.r.state!=='post')
   card.append(a,node('small',clubLabel(p)))
   if(x)gameCard(card,x.key,x.r,activity(x))
   else{
    const g=next(p,all)
    card.append(g?link(g[2],short(g[0])+' '+g[0].slice(11,16)+' · '+g[1]+'전','next93'):node('span','다음 경기 미정'))
   }
   card.append(node('small','최근 '+latest(p,all)));cards.append(card)
  }
  function gameCard(card,key,r,role){
   const label=masked(key,r)?'결과 가림':day.live(r)||day.waiting(r)?day.status(r):(r.t.startsWith(iso())?'오늘':short(r.t))+' '+r.t.slice(11,16)
   card.append(link(gameUrl(key,r),label+' · '+r.names.join(' vs '),'next93'))
   if(role)card.append(node('small',role))
   if(r.state==='pre'&&watch(key,r))card.append(node('small',watch(key,r)))
   if(!games.has(key)&&/^\d+$/.test(key))card.append(alarm(key,r))
   games.add(key)
  }
  for(const id of clubs){
   const c=window.ccClubs30[id],card=node('div',null,'club93')
   card.append(link('/teams/'+id+'/',c.name),node('small',c.league))
   const match=matches.filter(([,r])=>r.state!=='post'&&([r.a,r.b].includes(id)||r.names.some(n=>n===c.name||n===c.short))).sort((a,b)=>a[1].t.localeCompare(b[1].t))[0]
   if(match)gameCard(card,...match)
   else{
    const g=Object.entries(tv?.data.events||{}).filter(([,v])=>!v[4]&&v[0]&&Date.parse(v[0]+':00+09:00')>Date.now()&&v[5].split(' vs ').some(n=>n===c.name||n===c.short)).sort((a,b)=>a[1][0].localeCompare(b[1][0]))[0]
    if(g){
     const [k,[t,,,,,title,url]]=g
     card.append(link(url,short(t)+' '+t.slice(11,16)+' · '+title,'next93'))
     if(tv.guide.has(k))card.append(node('small',ccBroadcast.description(tv.guide.get(k))))
     if(/^\d+$/.test(k))card.append(alarm(k,{t,names:title.split(' vs '),state:'pre',url}))
    }else card.append(link('/teams/'+id+'/','구단 일정 확인 →','next93'))
   }
   cards.append(card)
  }
  cards.setAttribute('aria-label','관심 경기')
  cards.tabIndex=0
  root.append(cards)
  const words=[...people.flatMap(p=>[p.name,p.club]),...clubs.flatMap(i=>[ccClubs30[i].name,ccClubs30[i].short])].map(clean).filter(x=>x.length>=2)
  const hit=title=>words.some(w=>clean(title).includes(w))
  const media=node('div',null,'media93')
  if(!muted()){
   const stories=wire.filter(x=>hit(x[2])&&x[6]>Date.now()-7*86400000&&x[7]?.miss!==2&&/^https:\/\//.test(x[3])).slice(0,2)
   for(const r of stories){
    const a=link(r[3],null);a.target='_blank';a.rel='noopener noreferrer'
    a.append(node('small',short(date(r[6]))+' · '+r[4]),node('span',r[2]));media.append(a)
   }
   const video=videos.find(v=>hit(v.title)&&/^[\w-]{11}$/.test(v.id))
   if(video){
    const a=link('https://www.youtube.com/watch?v='+video.id,null)
    a.target='_blank';a.rel='noopener noreferrer'
    a.append(node('small',video.duration?'축구창고 영상 · '+video.duration:'축구창고 쇼츠'),node('span',video.title));media.prepend(a)
   }
  }
  if(media.childElementCount)root.append(media)
 }
 function draw(force=false){
  const people=saved(),clubs=teams()
  if(home&&(!home.parentNode.classList.contains('personal41')||!(people.length||clubs.length))){root.hidden=true;previous='';return}
  const all=lineup()
  const sig=JSON.stringify([tab,expanded,iso(),last,muted(),clubs,people.map(p=>p.id),all.map(x=>[x.key,x.r.t,x.r.checked,day.status(x.r),x.who,x.stat,masked(x.key,x.r)]),home&&day.shortlist().unique.filter(([,r])=>day.favorite(r)).map(([k,r])=>[k,r.t,day.status(r)])])
  if(!force&&previous===sig)return
  previous=sig;root.hidden=false
  const target=root.contains(document.activeElement)?[...root.querySelectorAll('a,button')].indexOf(document.activeElement):-1
  const scroll=root.querySelector('.cards93')?.scrollLeft
  root.replaceChildren()
  if(home)personal(all,people,clubs);else board(all)
  if(partial)root.append(btn('일부 정보 다시 불러오기',()=>load(true)))
  if(scroll&&home)root.querySelector('.cards93').scrollLeft=scroll
  window.ccNotify93?.paint()
  if(target>=0)root.querySelectorAll('a,button')[target]?.focus({preventScroll:true})
 }
 let pending=false
 function queue(){
  if(pending)return
  pending=true;requestAnimationFrame(()=>{pending=false;draw()})
 }
 if(home)new MutationObserver(queue).observe(home.parentNode,{attributes:true,attributeFilter:['class']})
 for(const event of ['cc-day','cc-live-tick','cc-favorites','cc-clubs','cc-spoiler','cc-fixtures67'])document.addEventListener(event,()=>{if(event==='cc-favorites'||event==='cc-clubs')load();queue()})
 document.addEventListener('cc-report-links',()=>draw(true))
 window.addEventListener('storage',queue)
 document.addEventListener('change',e=>{if(e.target.closest('#sp-dialog,[id^=sp-]'))requestAnimationFrame(()=>draw(true))})
 document.querySelector('#refresh39')?.addEventListener('click',()=>load(true))
 setInterval(()=>{if(!document.hidden){load();queue()}},60000)
 load();queue()
})()
