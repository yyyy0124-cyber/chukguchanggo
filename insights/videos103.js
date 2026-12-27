;(()=>{
 'use strict'
 const channel='UCrnWcWwlBUSvYra46zPqK_w'
 const clean=t=>String(t||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase()
 const alias={'man-utd':['맨유'],'man-city':['맨시티'],'bayern-munich':['뮌헨'],'barcelona':['바르사'],'schalke-04':['샬케'],
  'crystal-palace':['팰리스','크리스탈 팰리스'],'brentford':['브렌트포드'],'aston-villa':['아스톤 빌라'],
  'atlas/276791':['퓔크루크'],'atlas/737066':['홀란드','홀란'],'atlas/1467236':['야말'],'atlas/701154':['음바페']}
 function topic(title){
  const t=clean(title)
  if(/전술|포메이션|빌드업|압박|수비라인|막힌공격|데이비드와의연결|토트넘.{0,2}\d+경기무승|점유율/.test(t))return '전술 분석'
  if(/모레노|대표팀|사우디|우간다|베네수엘라/.test(t))return '대표팀 경기 노트'
  if(/k리그|수원삼성|수원fc|이랜드|fc서울/.test(t))return 'K리그 이야기'
  if(/19\d\d년|축구역사|구단의역사|두번파산|크리스마스에꼴찌|골키퍼만빼고/.test(t))return '축구 역사'
  if(/보스만|이적료|유니폼|흰옷|계약만료|오프사이드/.test(t))return '축구 상식'
  if(/화장실|경기는멈|골일까|못뛴이유|슛을막|퇴장|경고|벌금|0도움|몇대몇/.test(t))return '경기 속 궁금증'
  if(/굿즈|서포터|응원가|인형|매진|기차|오토바이.*축구|🐈/.test(t))return '축구 문화'
  if(/맨유|맨체스터유나이티드/.test(t))return '맨유 이야기'
  if(/근황|데뷔|은퇴|첫골까지|폼미쳤다|선수시절|선수생활/.test(t))return '축구 인물'
  if(/발밑에|실점|골이던|놓친한골|결승골|선제골|동점골|역전골|멀티골|해트트릭|슈퍼세이브/.test(t))return '경기의 한 장면'
  return '그라운드 안팎'
 }
 const exact={amxpTRqbWHc:['fc-seoul','suwon-samsung'],l7blpe9XsHU:['aston-villa','chelsea'],'FH-ERCHjXGw':['schalke-04']}
 // A player, club or derby name alone doesn't identify an individual match.
 const verified={
  'FH-ERCHjXGw':['5881267','2026-12-21T03:30'],
  'l7blpe9XsHU':['5795569','2026-12-22T05:00'],
  'Fd_Dn1Mk70w':['5881262','2026-12-19T04:30'],
  'w9iC4xkQZuI':['1000025096','2026-12-17T05:00']
 }
 const key=t=>clean(t).replace(/(?:축구창고|#(?:쇼츠|shorts)|[\p{P}\p{S}])/gu,'')
 function matches(text,term){
  const k=clean(term)
  if(k.length<2||['서울','수원'].includes(k))return false
  if(k==='레인저스')return clean(text).replaceAll('퀸스파크레인저스','').includes(k)
  // Short club names can occur inside unrelated words (프랑스, 시리즈, 테니스).
  if(['랑스','리즈','니스'].includes(k))return new RegExp('(?:^|[^가-힣])'+k+'(?:[은는이가와과을를의]|[^가-힣]|$)').test(text)
  return clean(text).includes(k)
 }
 function entities(meta){
  const rows=[]
  for(const [id,title] of Object.entries(meta.players)){
   const url=id.startsWith('atlas/')?'/players/atlas/?player='+id.slice(6):'/players/'+id+'/'
   rows.push({id,title,terms:[title,...(alias[id]||[])],url})
  }
  for(const [id,[name,short]] of Object.entries(meta.clubs)){
   rows.push({id,title:short,terms:[name,short,...(alias[id]||[])],url:'/teams/'+id+'/'})
  }
  return rows
 }
 const tags=(all,text,id,links)=>{
  const linked=new Set([...(exact[id]||[])])
  for(const field of ['title','description','review','clubs']){
   if(Array.isArray(links?.[field]))for(const value of links[field])linked.add(value)
  }
  // Resolve only IDs in the current catalogue. Never use external hrefs from a feed.
  return all.filter(e=>linked.has(e.id)||e.terms.some(t=>matches(text,t)))
 }
 function articles(meta,all=entities(meta)){
  return (meta.articles||[]).map(([url,title,clubs=[],date='',match='',people=[],time='',type=''])=>{
   const players=new Set(people)
   for(const [k,,kick] of meta.analysis135?.[match]||[]){
    const id=meta.players[k]?k:'atlas/'+k
    if(match&&time&&kick===time&&meta.players[id])players.add(id)
   }
   return {url,title,date,match,time,type,players:[...players],ids:new Set([...clubs.map(k=>meta.teams?.[k]||k),...players,...tags(all,title).map(t=>t.id)])}
  })
 }
 function clipGames(id,links){
  const games=new Map(),conflicts=new Set()
  const events=Array.isArray(links?.games)?links.games:[]
  for(const g of [links?.game,...events]){
   if(typeof g?.id!=='string'||!/^\d{1,15}$/.test(g.id)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(g.time))continue
   if(games.has(g.id)&&games.get(g.id).time!==g.time)conflicts.add(g.id)
   games.set(g.id,g)
  }
  for(const mid of conflicts)games.delete(mid)
  const fixed=verified[id]
  if(fixed){
   const [mid,time]=fixed,g=games.get(mid)
   return [g?.time===time?g:{id:mid,time}]
  }
  return [...games.values()]
 }
 function sameGame(a,b){
  if(a.games)return a.games.some(g=>g.id===b.match&&g.time===b.time)
  return !!a.match&&a.match===b.match&&!!a.time&&a.time===b.time
 }
 function relevance(v,context){
  if(sameGame(v,context))return 100
  if(v.games.some(g=>g.id===context.match))return 0
  const shared=v.tags.filter(t=>context.ids.has(t.id))
  if(shared.some(t=>t.url.startsWith('/players/')))return 10+shared.length
  // A single club in a history lesson or an anecdote is weak evidence for a match report.
  if(context.match&&!v.games.length&&shared.length<2)return 0
  return shared.length
 }
 function clipArticles(v,stories){
  const ranked=stories.map(a=>[a,relevance(v,a)]).filter(([a,n])=>n&&(sameGame(v,a)||key(a.title)!==key(v.title)))
   .sort((a,b)=>b[1]-a[1]).map(([a])=>a)
  if(v.games.length<2)return ranked
  // A wrap-up should show one report for each game before a second story on the same game.
  const first=new Set()
  for(const g of v.games){
   const rows=ranked.filter(a=>a.match===g.id&&a.time===g.time)
   if(rows.length)first.add(rows.find(a=>a.type!=='preview')||rows[0])
  }
  return [...new Set([...first,...ranked])]
 }
 function followups(current,stories){
  if(!current?.date)return []
  const next=stories.filter(x=>x.url!==current.url&&x.date&&
   (x.date>current.date||x.date===current.date&&sameGame(x,current)&&current.type==='preview'&&x.type!=='preview'))
  return next.filter(x=>sameGame(x,current)||x.players.some(id=>current.players.includes(id))&&x.match!==current.match)
   .sort((a,b)=>Number(sameGame(b,current))-Number(sameGame(a,current))||b.date.localeCompare(a.date))
 }
 function catalog(feed,meta,all=entities(meta),stories=articles(meta,all)){
  if(feed?.channel!==channel)return []
  const seen=new Set(),result=[]
  for(const [type,list] of [['long',feed.videos],['shorts',feed.shorts],
    ['long',feed.archive140?.videos],['shorts',feed.archive140?.shorts]]){
   if(!Array.isArray(list))continue
   for(const v of list){
    if(typeof v?.id!=='string'||!/^[\w-]{11}$/.test(v.id)||!key(v.title)||seen.has(v.id)||seen.has(key(v.title)))continue
    seen.add(v.id);seen.add(key(v.title))
    const links=feed.links140?.[v.id]
    const games=clipGames(v.id,links),game=games.length===1?games[0]:null
    const people=tags(all,v.title,v.id,games.length?links:{title:links?.title,review:links?.review})
    const item={...v,type,tags:people,topic:topic(v.title),match:game?.id,time:game?.time,game,games,fullId:'',shortIds:[],published:links?.published}
    // A scoreline in a headline needn't be this player's own goal. Use the
    // existing match link only when both fixture ID and kickoff still agree.
    item.actions=new Map()
    if(games.length&&Array.isArray(meta.news157)){
     for(const [pid,id,stamp,,opponent,,club,,goals,assists] of meta.news157){
      if(!games.some(g=>g.id===id&&g.time===stamp))continue
      if(!item.actions.has(pid))item.actions.set(pid,[])
      item.actions.get(pid).push({club,opponent,goals,assists})
     }
    }
    item.articles=clipArticles(item,stories)
    result.push(item)
   }
  }
  const films=new Map(result.filter(v=>v.type==='long').map(v=>[v.id,v]))
  for(const v of result){
   if(v.type!=='shorts')continue
   const film=films.get(feed.links140?.[v.id]?.fullId)
   if(!film)continue
   v.fullId=film.id
   v.topic=film.topic
   film.shortIds.push(v.id)
  }
  return result
 }
 function choose(rows){
  const first=rows[0]
  if(!first)return []
  const other=rows.find(v=>v.type!==first.type)
  return [...new Set([first,other,...rows].filter(Boolean))].slice(0,3)
 }
 function blogPosts(blogs,terms,now,seen){
  const posts=[]
  for(const p of (Array.isArray(blogs)?[...blogs]:[]).sort((a,b)=>Date.parse(b?.published)-Date.parse(a?.published))){
   if(!key(p?.title)||!terms.some(t=>matches(p.title,t))||!(Date.parse(p.published)<=now)||
    !/^https:\/\/blog\.naver\.com\/48975_\/\d+$/.test(p.url)||seen.has(p.url)||seen.has(key(p.title)))continue
   seen.add(p.url);seen.add(key(p.title));posts.push(p)
  }
  return posts.slice(0,3)
 }
 function recommend(items,blogs,meta,id,now){
  const club=meta.clubs[id],player=meta.players[id]
  if(!club&&!player)return {videos:[],posts:[]}
  const terms=[...(club||[player]),...(alias[id]||[])]
  const videos=choose(items.filter(v=>v.tags.some(e=>e.id===id)||terms.some(t=>matches(v.title,t))))
  const posts=blogPosts(blogs,terms,now,new Set(videos.map(v=>key(v.title))))
  return {videos,posts}
 }
 function fixture(meta,match,record,lookup,live){
  const time=record?.[0]||live?.t
  if(live&&time!==live.t)live=null
  const title=record?.[1]||live?.names?.join(' vs ')||''
  const ids=new Set([...(lookup?.matches?.[match]||[]),...(record?.[3]||[]).map(k=>meta.players[k]?k:'atlas/'+k)])
  if(live){
   for(const k of [live.a,live.b])ids.add(meta.teams[k]||k)
   for(const p of live.kr||[])if(p[4])ids.add(p[4])
  }
  for(const a of articles(meta))if(a.match===match&&time&&a.time===time)for(const k of a.ids)ids.add(k)
  for(const t of tags(entities(meta),title))ids.add(t.id)
  return {ids,title,match,time}
 }
 function related(items,context){
  if(!context)return []
  const score=v=>relevance(v,context)
  return items.filter(score).sort((a,b)=>score(b)-score(a))
 }
 // Query aliases are deliberately separate from automatic video tagging.
 const spelling={
  'man-utd':['맨체스터 유나이티드','맨유나이티드','맨체스터 유나이티드 FC','manchesterunited','manunited','mufc'],
  'man-city':['mancity','manchestercity'],'tottenham':['토튼햄','토트넘 홋스퍼','스퍼스'],
  'bayern-munich':['바이에른 뮌헨','바이언','바이에른','바이에른 뮨헨'],
  atletico:['아틀레티꼬','at마드리드','atm'],
  valencia:['발랜시아','발렌시아cf'],rangers:['글래스고레인저스','레인져스'],
  'real-madrid':['레알','레알마드리드cf'],'fc-seoul':['서울fc'],barcelona:['바르샤'],
  'son-heung-min':['쏘니','손흥민선수','sonny','heungminson'],
  'lee-kang-in':['강인이','강인','이강잉','kanginlee'],'kim-min-jae':['김민제','minjaekim'],
  'kim-min-su':['김민수선수','minsukim'],'eom-ji-sung':['엄지성선수','umjisung','jisungeom']
 }
 const fold=text=>clean(text).replace(/[\p{P}\p{S}]/gu,'')
 const namesFor=t=>[...new Set([...t.terms,...(spelling[t.id]||[]),/^[a-z-]+$/.test(t.id)?t.id:''].map(fold).filter(s=>s.length>1))]
 function queryParts(query,people){
  const aliases=new Map()
  for(const tag of people)for(const name of namesFor(tag)){
   if(!aliases.has(name))aliases.set(name,new Set())
   aliases.get(name).add(tag.id)
  }
  const names=[...aliases.keys()].sort((a,b)=>b.length-a.length)
  const raw=String(query||'').slice(0,160).normalize('NFKC').toLowerCase()
  const type=/숏츠|쇼츠|shorts/.test(raw)?'shorts':/롱폼|긴\s*영상/.test(raw)?'long':''
  const words=raw.replace(/(?:경기\s*)?(?:하이라이트|하일라이트|highlights?)|긴\s*영상|동영상|영상|유튜브|쇼츠|숏츠|shorts|롱폼|축구창고/g,' ')
   .split(/[\s\p{P}\p{S}]+/u).filter(Boolean)
  const terms=[],groups=[]
  const input=words.join('')
  // Longest entity first, even across spaces. Keep every other word as a
  // separate constraint so that reversing a name and an action still works.
  const breaks=new Set()
  let end=0
  for(const word of words)breaks.add(end+=word.length)
  for(let i=0;i<input.length;){
   const name=names.find(n=>input.startsWith(n,i))
   if(name){
    groups.push(aliases.get(name))
    i+=name.length
    const suffix=input.slice(i).match(/^(?:전에서|와의|과의|에서|선수|의|와|과|vs|전)/)?.[0]
    if(suffix&&(breaks.has(i+suffix.length)||names.some(n=>input.startsWith(n,i+suffix.length))||
      /^(?:골|득점|도움|어시스트)$/.test(input.slice(i+suffix.length))))i+=suffix.length
    continue
   }
   const start=i++
   while(i<input.length&&!breaks.has(i)&&!names.some(n=>input.startsWith(n,i)))i++
   terms.push(input.slice(start,i))
  }
  return {type,groups,terms:terms.filter(t=>!groups.length||!['vs','관련','경기','장면','모음'].includes(t))}
 }
 function action(title,term,player,stats){
  if(term==='골'||term==='득점'){
   if(stats?.goals===0)return false
   if(/(?<![0무])득점|(?<!0)골(?!키퍼|대|라인)|해트트릭|멀티골/.test(title))return true
   // Do not attribute one player's goal to a different person in the title.
   const scored=/^(?:가|이|은|는)(?:또|다시)?넣었/
   return player?player.terms.some(t=>scored.test(title.split(fold(t))[1]||'')):/(?:가|이|은|는)(?:또|다시)?넣었/.test(title)
  }
  if(/^(?:도움|어시|어시스트)$/.test(term))return stats?.assists!==0&&/(?<!0)(?:도움|어시스트)|떠먹여준/.test(title)
  if(/^(?:슛|슈팅)$/.test(term))return /슛|슈팅/.test(title)
  return false
 }
 function searchVideos(rows,query){
  if(!clean(query))return rows
  const tags=new Map(rows.flatMap(v=>v.tags.map(t=>[t.id,t])))
  const {groups,terms,type}=queryParts(query,tags.values())
  if(!terms.length&&!groups.length&&!type&&!/영상|하이라이트|하일라이트|highlight|축구창고|유튜브/i.test(query))return []
  return rows.filter(v=>{
   if(type&&type!==v.type||!groups.every(ids=>v.tags.some(t=>ids.has(t.id))))return false
   const title=fold(v.title),topic=fold(v.topic)
   const people=v.tags.filter(t=>t.url?.startsWith('/players/')&&groups.some(ids=>ids.has(t.id)))
   const player=people.length===1?people[0]:null
   let rows=player?v.actions?.get(player.id.replace(/^atlas\//,'')):null
   // A multi-game clip may mention two players who never faced each other.
   if(v.games?.length>1&&rows?.length){
    const clubs=v.tags.filter(t=>t.url?.startsWith('/teams/')&&groups.some(ids=>ids.has(t.id)))
    rows=rows.filter(r=>clubs.every(c=>c.id===r.club||c.terms.some(t=>matches(r.opponent,t))))
    if(!rows.length)return false
   }
   const stats=rows?.length===1?rows[0]:null
   return terms.every(term=>{
    if(/^(?:골|득점|도움|어시|어시스트|슛|슈팅)$/.test(term))return action(title,term,player,stats)
    return title.includes(term)||topic.includes(term)||v.tags.some(t=>t.terms.some(n=>fold(n).includes(term)))
   })
  })
 }
 function gameSuggestions(query,meta,records,target){
  if(!records?.appearances||!clean(query))return []
  const all=entities(meta),{groups,terms}=queryParts(query,all)
  if(target)groups.push(new Set([target]))
  const includes=t=>groups.some(ids=>ids.has(t.id))
  const players=all.filter(t=>t.url.startsWith('/players/')&&includes(t))
  if(players.length!==1)return []
  const player=players[0],id=player.id.replace(/^atlas\//,'')
  const clubs=all.filter(t=>t.url.startsWith('/teams/')&&includes(t))
  const rows=records.appearances[id]||[]
  return rows.filter(([mid,time,opponent,league,status,,,goals,assists,oid])=>{
   if(!/^\d+$/.test(mid)||!/^\d{4}-\d\d-\d\dT/.test(time)||!['선발','교체','출전'].includes(status))return false
   if(!clubs.every(t=>meta.teams?.[oid]===t.id||t.terms.some(name=>matches(opponent,name))))return false
   return terms.every(t=>/^(?:골|득점)$/.test(t)?goals>0:/^(?:도움|어시|어시스트)$/.test(t)?assists>0:
    t.length>1&&(fold(opponent).includes(t.replace(/전$/,''))||fold(league).includes(t)))
  }).slice(0,2).map(([mid,time,opponent])=>({
   url:'/players/analysis/?player='+encodeURIComponent(id)+'&game='+mid,
   title:player.title+' · '+opponent+'전',date:time.slice(0,10)
  }))
 }
 catalog.search=searchVideos
 if(typeof module!=='undefined'&&module.exports){module.exports={catalog,topic,recommend,articles,followups,fixture,related,blogPosts,entities,tags,verified};return}
 // The finder uses the same tags, channel check and deduplication as the gallery.
 window.ccVideoCatalog103=(feed,meta)=>catalog(feed,meta,entities(meta),[])
 window.ccVideoCatalog103.search=searchVideos
 if(document.currentScript?.hasAttribute('data-catalog137'))return
 const {el,div,note,link,button,select,load,protect}=window.cc103
 const main=document.querySelector('#center103'),slot=document.querySelector('[data-video-player],[data-video-article],[data-video-club],[data-video-match]')
 const host=main?document.getElementById('body103'):slot
 if(!host)return
 const params=new URLSearchParams(location.search)
 const byId=new Map()
 let latest,archive,lookup
 function companion(v,seen){
  const film=byId.get(v.fullId)
  let a
  if(film&&!seen?.has(film.id)){
   a=link(videoUrl(film),'본편 보기')
   a.setAttribute('aria-label','본편 보기 · '+film.title+' (새 창)')
   seen?.add(film.id)
  }else if(v.shortIds.length){
   a=link('/videos/shorts/?full='+v.id,'관련 쇼츠 '+v.shortIds.length+'편')
   a.setAttribute('aria-label',v.title+' 관련 쇼츠 '+v.shortIds.length+'편')
  }
  if(a)a.classList.add('pair162')
  return a
 }
 function matchLinks(related,v,g){
  const row=archive?.[g.id]
  let player
  if(row&&row[0]===g.time){
   const detail=link('/records/matches/'+g.id+'/',row[1])
   detail.setAttribute('aria-label',row[1]+' 경기 기록')
   related.append(detail)
   const featured=(row[3]||[]).filter(id=>v.tags.some(tag=>tag.id===id||tag.id==='atlas/'+id))
   if(featured.length===1)player=featured[0]
  }else if(!row&&g.route==='player'){
   player=g.player
  }else if(!row&&g.route==='calendar'){
   related.append(link('/match/?fixture='+g.id,g.time.slice(0,10)+' 경기 기록'))
  }
  if(player&&/^[a-z0-9-]+$/.test(player)&&latest?.players?.[player]){
   const name=v.tags.find(tag=>tag.id===player||tag.id==='atlas/'+player)?.title
   related.append(link('/players/analysis/?player='+player+'&game='+g.id,(name||g.time.slice(0,10))+' 경기 분석'))
  }
 }
 function tile(v,compact=false,used=new Set(),seen,reserved){
  const url=videoUrl(v)
  const a=el('a',null,'play103')
  a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  const image=el('img')
  image.loading='lazy';image.alt='';image.referrerPolicy='no-referrer'
  image.onerror=()=>{image.parentNode?.classList.add('missing103');image.remove()}
  image.src='https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'
  a.append(div('thumb103',el('span',v.topic),image,el('b',v.type==='long'?'롱폼'+(v.duration?' · '+v.duration:''):'쇼츠')),el('strong',v.title))
  const card=div('movie103',a)
  if(main){
   const detail=el('a',null,'detail173')
   detail.href='/videos/'+(v.id.startsWith('_')?'v':'')+v.id+'/'
   detail.setAttribute('aria-label',v.title+' 영상 상세')
   if(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v.published)){
    const stamp=el('time',v.published.slice(0,10).replaceAll('-','.'))
    stamp.dateTime=v.published+':00+09:00'
    detail.append(stamp)
   }
   detail.append(el('span','영상 상세 ›'))
   card.append(detail)
  }
  const pairLink=companion(v,seen)
  if(pairLink)card.append(pairLink)
  if(!compact){
   const reports=v.articles.filter(x=>sameGame(v,x))
   const picked=[]
   for(const x of reports.length?reports:v.articles){
    if(used.has(x.url)||!reports.length&&(used.has(key(x.title))||reserved?.has(x.url)))continue
    if(archive?.[x.match]&&archive[x.match][0]!==x.time)continue
    used.add(x.url);used.add(key(x.title))
    picked.push(x)
    if(picked.length===2)break
   }
   for(const g of v.games){
    const row=div('tags103')
    matchLinks(row,v,g)
    if(row.childElementCount)card.append(row)
    if(reports.length)for(const x of picked){
     if(x.match!==g.id)continue
     const label=x.type==='preview'?'이 경기 프리뷰':x.type==='review'?'이 경기 리뷰':'이 경기 기사'
     card.append(link(x.url,x.title,label))
    }
   }
   const related=div('tags103')
   for(const tag of v.tags){
    if(v.games.length>1&&!tag.url.startsWith('/players/'))continue
    related.append(link(tag.url,tag.title))
    if(v.games.length>1)continue
    if(latest?.players?.[tag.id.replace(/^atlas\//,'')]){
     const key=tag.id.replace(/^atlas\//,'')
     related.append(link('/players/season/?player='+encodeURIComponent(key),tag.title+' 시즌 기록'))
    }else if(latest?.clubs?.[tag.id])related.append(link('/records/schedule/'+encodeURIComponent(tag.id)+'/',tag.title+' 경기 기록'))
   }
   const pair=v.tags.filter(t=>t.url.startsWith('/teams/')).map(t=>t.id).sort().join('--')
   if(v.games.length<2&&lookup?.duels?.includes(pair))related.append(link('/records/duels/'+pair+'/','두 팀 상대 전적'))
   related.append(link('/videos/series/?series='+encodeURIComponent(v.topic),v.topic))
   if(v.games.length&&related.childElementCount>4){
    const more=el('details')
    more.append(el('summary','선수·구단 기록 더 보기'),related)
    card.append(div('tags103',more))
   }else card.append(related)
   if(!reports.length)for(const x of picked)card.append(link(x.url,x.title,'관련 기사'))
  }
  return card
 }

 function videoUrl(v){return 'https://www.youtube.com/'+(v.type==='long'?'watch?v=':'shorts/')+v.id}
 function contextual(items,meta,blogs,all,stories,context){
  const {videoPlayer:id,videoArticle:article,videoClub:club,videoMatch:match}=slot.dataset
  const target=club||(/^\d+$/.test(id)?'atlas/'+id:id)
  const seen=new Set()
  const scope=(article&&document.querySelector('main article'))||document.querySelector('main')
  for(const a of scope?.querySelectorAll('a[href]')||[]){
   const u=new URL(a.href,location.origin)
   if(a.querySelector('strong'))seen.add(key(a.querySelector('strong').textContent))
   seen.add(u.origin===location.origin?u.pathname:u.href.split('#')[0])
   if(u.hostname.endsWith('youtube.com'))seen.add(u.searchParams.get('v')||u.pathname.split('/').pop())
  }
  if(article){seen.add(article);seen.add(key(context?.title))}
  const reports=context?.match?stories.filter(x=>sameGame(x,context)&&x.url!==article):[]
  const next=[...reports,...followups(context,stories)].filter(x=>{
   if(seen.has(x.url)||seen.has(key(x.title)))return false
   seen.add(key(x.title));seen.add(x.url);return true
  }).slice(0,2)
  const available=items.filter(v=>!seen.has(v.id)&&(!seen.has(key(v.title))||context&&sameGame(v,context)))
  const exact=context?.match?available.filter(v=>sameGame(v,context)):[]
  let videos=target?recommend(available,[],meta,target,Date.now()).videos:choose(exact.length?exact:related(available,context))
  const squad=!videos.length&&meta.squads?.[target]
  if(squad)videos=choose(available.filter(v=>v.tags.some(tag=>tag.id===squad)))
  for(const v of videos){seen.add(key(v.title));seen.add(v.id)}
  const terms=all.filter(t=>target?t.id===target:context?.ids.has(t.id)).flatMap(t=>t.terms)
  const posts=blogPosts(blogs,terms,Date.now(),seen).slice(0,target?3:2)
  if(!videos.length&&!posts.length&&!next.length)return
  const title=target?(meta.players[target]||meta.clubs[target]?.[0])+' 관련 콘텐츠':
   exact.length||next.some(x=>reports.includes(x))?'이 경기 더 보기':match?'두 팀과 선수 이야기':'관련 콘텐츠'
  const content=div('card103',el('h2',title))
  for(const story of next.filter(x=>reports.includes(x))){
   const label=story.type==='preview'?'이 경기 프리뷰':story.type==='review'?'이 경기 리뷰':'이 경기 기사'
   content.append(link(story.url,story.title,label+' · '+story.date))
  }
  if(squad&&videos.length)content.append(note('소속팀 '+meta.clubs[squad][0]+' 관련 영상'))
  if(videos.length)content.append(div('videos103',...videos.map(v=>{
   const card=tile(v,true,undefined,seen)
   if(context){
    const names=v.tags.filter(t=>context.ids.has(t.id)).map(t=>t.title).slice(0,2)
    card.append(el('small',sameGame(v,context)?'이 경기 영상':names.join(' · ')+' 관련 영상','scope131'))
   }
   return card
  })))
  for(const story of next.filter(x=>!reports.includes(x)))content.append(link(story.url,story.title,'선수 후속 기사 · '+story.date))
  for(const p of posts)content.append(link(p.url,p.title,'블로그 · '+p.published.slice(0,10)))
  if(videos.length){
   const query=target?{entity:squad||target}:article?{article}:{match}
   content.append(link('/videos/?'+new URLSearchParams(query),'관련 영상 모아보기'))
  }
  host.classList.add('hub103','content131')
  host.replaceChildren(content)
  if(article)for(const a of document.querySelectorAll('main>a.next')){
   if(a.origin===location.origin&&next.some(x=>x.url===a.pathname)&&a!==document.activeElement)a.remove()
  }
  protect(content)
 }
 async function getFixture(meta,id,items){
  const [archive,lookup,live]=await Promise.all(['/records/archive.json','/records/lookup104.json','/pulse/lineups.json'].map(path=>load(path).catch(()=>({}))))
  const row=archive[id],current=live[id]
  const game=items.flatMap(v=>v.games).find(g=>g.id===id&&g.route)
  // Once the live feed rotates, verify the fixture again against the season
  // or the player's retained match log before labelling a clip as this game.
  if(!row&&!current&&game){
   if(game.route==='calendar'){
    const calendar=await load('/teams/data41/season47/calendar.json').catch(()=>({}))
    for(const league of Object.values(calendar)){
     const g=league.games?.find(v=>String(v[4])===id&&v[0]===game.time)
     if(!g||league.interruptions?.[id]||league.tentative?.map(String).includes(id))continue
     return fixture(meta,id,[g[0],[league.teams[g[1]],league.teams[g[2]]].join(' vs ')],lookup)
    }
   }else if(game.route==='player'&&/^[a-z0-9-]+$/.test(game.player)&&meta.players[game.player]){
    const data=await load('/records/players/'+game.player+'/games135.json').catch(()=>({}))
    const g=data.games?.find(v=>v.id===id&&Date.parse(v.kickoff)===Date.parse(game.time+':00+09:00'))
    if(g&&data.id===game.player)return fixture(meta,id,[game.time,(g.home===false?[g.opponent,g.club]:[g.club,g.opponent]).join(' vs '),'',[game.player]],lookup)
   }
  }
  return fixture(meta,id,row,lookup,current)
 }
 async function gallery(items,meta,stories){
  const mode=main.dataset.mode
  let rows=items
  if(['long','shorts'].includes(mode))rows=rows.filter(x=>x.type===mode)
  const target=params.get('entity'),article=params.get('article'),match=params.get('match')
  const film=byId.get(params.get('full'))
  const paired=film?.type==='long'&&film.shortIds.length
  let banner=''
  if(paired){
   rows=rows.filter(v=>v.id===film.id||v.fullId===film.id)
   banner='관련 영상'
  }else if(target){
   rows=rows.filter(x=>x.tags.some(t=>t.id===target))
   banner=meta.players[target]||meta.clubs[target]?.[0]||'관련 영상'
  }else if(article){
   rows=related(rows,stories.find(a=>a.url===article))
   banner='기사와 관련된 영상'
  }else if(/^\d+$/.test(match)){
   const context=await getFixture(meta,match,items)
   rows=related(rows,context)
   banner=context.title||'경기 관련 영상'
  }
  const tabs=[...main.querySelectorAll('.menu103 a[href^="/videos/"]')]
  const search=el('input'),total=el('p',null,'note103'),out=div('library103')
  search.type='search';search.placeholder='선수, 구단, 영상 제목 검색';search.setAttribute('aria-label',search.placeholder)
  search.value=params.get('q')||''
  total.setAttribute('role','status')
  const series=[...new Set(rows.map(v=>v.topic))]
  const selected=params.get('series')
  if(selected&&!series.includes(selected)&&items.some(v=>v.topic===selected))series.push(selected)
  const filter=select('주제 선택',[['','모든 주제'],...series.map(s=>[s,s])],selected,change)
  const panel=div('library103')
  if(paired&&mode==='shorts')panel.append(link(videoUrl(film),film.title,'본편 보기'))
  if(banner)panel.append(link('/videos/',banner+' · 전체 영상으로 돌아가기'))
  panel.append(div('filters103',search,filter),total,out,link('https://www.youtube.com/channel/'+channel,'축구창고 유튜브 채널'))
  host.replaceChildren(panel);protect(panel)
  const groupKey=v=>mode==='series'?v.topic:v.type
  const label=k=>k==='long'?'롱폼':k==='shorts'?'쇼츠':k
  const limits=new Map(),previous=window.ccReturn66?.list?.videos138
  // Restore only this history entry. If new uploads have shifted a row,
  // include its old last video before the shared scroll restoration runs.
  function pageSize(){
   const columns=host.clientWidth>=800?3:host.clientWidth>=520?2:1
   return columns*(mode==='all'?2:mode==='series'?1:4)
  }
  let batch=pageSize()
  function reach(target){
   target.focus({preventScroll:true})
   target.scrollIntoView({block:'start',behavior:'instant'})
  }
  function change(){
   limits.clear()
   draw()
  }
  function draw(restore){
   const term=clean(search.value)
   const list=searchVideos(rows,search.value).filter(v=>!filter.value||filter.value===v.topic)
   const u=new URL(location.href)
   for(const [k,value] of [['q',search.value],['series',filter.value]])if(value)u.searchParams.set(k,value);else u.searchParams.delete(k)
   if(u.href!==location.href)history.replaceState(history.state,'',u)
   for(const tab of tabs){
    const url=new URL(tab.href)
    for(const name of ['entity','article','match','q','series','full']){
     if(u.searchParams.has(name))url.searchParams.set(name,u.searchParams.get(name))
     else url.searchParams.delete(name)
    }
    tab.href=url.pathname+url.search
   }
   total.textContent=(term||filter.value?'검색 결과 ':'전체 ')+list.length+'편'
   out.replaceChildren()
   if(!list.length){
    out.append(note('조건에 맞는 영상이 없어요.'))
    if(!article&&!match&&!paired){
     for(const g of gameSuggestions(search.value,meta,latest,target))out.append(link(g.url,g.title,'관련 경기 기록 · '+g.date))
    }
    out.append(link('/videos/','전체 영상 보기'))
   }
   const used=new Set(list.map(v=>key(v.title)))
   // A general player video can precede the exact clip, even on a different shelf.
   const reserved=new Set(list.flatMap(v=>v.articles.filter(a=>sameGame(v,a)).map(a=>a.url)))
   const sections=new Map()
   const snapshot={}
   for(const name of new Set(list.map(groupKey))){
    const group=list.filter(v=>groupKey(v)===name)
    const saved=restore?.[name]
    if(Number.isSafeInteger(saved?.count)&&saved.count>0){
     const tail=group.findIndex(v=>v.id===saved.last)+1
     if(saved.expanded||tail>batch)limits.set(name,Math.max(tail,saved.count))
    }
    const grid=div('videos103'),controls=div('pages138')
    const title=el('h2',label(name)+' · '+group.length+'편')
    title.tabIndex=-1
    const head=div('head138',title)
    const index=sections.size
    grid.id='videos138-'+index
    sections.set(name,{title,head})
    out.append(head,grid,controls)
    function append(count){
     const start=grid.childElementCount
     const end=Math.min(count,group.length)
     for(const v of group.slice(start,end))grid.append(tile(v,false,used,paired?new Set([film.id]):null,reserved))
     snapshot[name]={count:end,last:group[end-1].id,expanded:limits.has(name)}
     controls.replaceChildren()
     if(end<group.length){
      const more=button('더보기 · '+end+'/'+group.length,()=>{
       const next=end+Math.max(batch,4)
       limits.set(name,next)
       append(next)
       reach(grid.children[end].querySelector('.play103'))
      })
      more.className='more138'
      more.setAttribute('aria-label',label(name)+' 더보기 · '+group.length+'편 중 '+end+'편 표시')
      more.setAttribute('aria-controls',grid.id)
      controls.append(more)
     }
     if(end>batch){
      const less=button('접기',()=>{
       limits.delete(name)
       draw()
       reach(out.querySelectorAll('.head138 h2')[index])
      })
      less.setAttribute('aria-label',label(name)+' 접기')
      controls.append(less)
     }
     if(end>batch||end>=4)controls.append(button('검색으로 ↑',()=>reach(search)))
    }
    append(Math.max(batch,limits.get(name)||0))
   }
   if(mode==='all'&&sections.size>1){
    for(const [name,section] of sections){
     const other=name==='long'?'shorts':'long'
     section.head.append(button(label(other)+(other==='shorts'?'로 ↓':'으로 ↑'),()=>reach(sections.get(other).title)))
    }
   }
   window.ccReturn66?.bind(()=>({videos138:snapshot}))
  }
  search.oninput=change
  draw(previous)
  const index=document.getElementById('static173')
  if(index&&items.length)index.hidden=true
  window.ccReturn66?.ready()
  if(window.ResizeObserver)new ResizeObserver(()=>{
   const size=pageSize()
   if(host.clientWidth&&size!==batch){batch=size;draw()}
  }).observe(host)
 }
 async function start(){
  try{
   const [feed,meta]=await Promise.all([load('/news/youtube.json'),load('/records/links103.json')])
   const all=entities(meta),stories=articles(meta,all),items=catalog(feed,meta,all,stories)
   byId.clear()
   for(const v of items)byId.set(v.id,v)
   if(main){
    ;[latest,archive,lookup]=await Promise.all(['/records/finder105.json','/records/archive.json','/records/lookup104.json'].map(p=>load(p).catch(()=>({}))))
    await gallery(items,meta,stories)
   }else{
    const {videoMatch:match,videoArticle:article}=slot.dataset
    let context=stories.find(x=>x.url===article)
    if(match)context=await getFixture(meta,match,items)
    if(article&&!context){
     const title=document.querySelector('main h1')?.textContent
     context={title,ids:new Set(tags(all,title).map(t=>t.id))}
    }
    contextual(items,meta,await load('/news/blog.json').catch(()=>[]),all,stories,context)
   }
  }catch{
   if(main)host.replaceChildren(note('영상 목록을 불러오지 못했어요.'),button('다시 불러오기',start),link('https://www.youtube.com/channel/'+channel,'유튜브에서 보기'))
  }
 }
 start()
})()
