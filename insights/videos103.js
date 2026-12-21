;(()=>{
 'use strict'
 const channel='UCrnWcWwlBUSvYra46zPqK_w'
 const clean=t=>String(t||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase()
 const alias={'man-utd':['맨유'],'man-city':['맨시티'],'bayern-munich':['뮌헨'],'barcelona':['바르사'],'crystal-palace':['팰리스'],
  'atlas/737066':['홀란드','홀란'],'atlas/1467236':['야말'],'atlas/701154':['음바페']}
 const exact={amxpTRqbWHc:['fc-seoul','suwon-samsung']}
 function topic(t){
  if(/모레노|국가대표|사우디|우간다|베네수엘라/.test(t))return '대표팀 경기 노트'
  if(/화장실|경기는 멈|골일까|못 뛴 이유|슛을 막/.test(t))return '경기 속 궁금증'
  if(/K리그|수원삼성/.test(t))return 'K리그 이야기'
  if(/맨유|맨체스터 유나이티드/.test(t))return '맨유 이야기'
  return '그라운드 안팎'
 }
 function catalog(feed,meta){
  if(feed?.channel!==channel)return []
  const entities=[]
  for(const [id,title] of Object.entries(meta.players)){
   const url=id.startsWith('atlas/')?'/players/atlas/?player='+id.slice(6):'/players/'+id+'/'
   entities.push({id,title,terms:[title,...(alias[id]||[])],url})
  }
  for(const [id,[name,short]] of Object.entries(meta.clubs)){
   entities.push({id,title:short,terms:[name,short,...(alias[id]||[])],url:'/teams/'+id+'/'})
  }
  const tags=(text,id)=>entities.filter(e=>exact[id]?.includes(e.id)||e.terms.some(s=>{
   const key=clean(s)
   return key.length>=2&&key!=='서울'&&key!=='수원'&&clean(text).includes(key)
  }))
  const articles=meta.articles.map(([url,title,clubs])=>({url,title,ids:new Set([...clubs,...tags(title).map(t=>t.id)])}))
  const seen=new Set(),result=[]
  for(const [type,list] of [['long',feed.videos],['shorts',feed.shorts]]){
   if(!Array.isArray(list))continue
   for(const v of list){
    if(!/^[\w-]{11}$/.test(v?.id)||!v.title||seen.has(v.id))continue
    seen.add(v.id)
    const people=tags(v.title,v.id)
    result.push({...v,type,tags:people,topic:topic(v.title),articles:articles.filter(a=>people.some(t=>a.ids.has(t.id)))})
   }
  }
  return result
 }

 function recommend(items,blogs,meta,id,now){
  const club=meta.clubs[id],player=meta.players[id]
  if(!club&&!player)return {videos:[],posts:[]}
  const keys=[...(club||[player]),...(alias[id]||[])].map(clean).filter(k=>k.length>=2&&!['서울','수원'].includes(k))
  const matches=t=>keys.some(k=>clean(t).includes(k))
  const related=items.filter(v=>v.tags.some(e=>e.id===id)||matches(v.title))
  const top=['long','shorts'].map(type=>related.find(v=>v.type===type)).filter(Boolean)
  const videos=[...new Set([...top,...related])].slice(0,3)
  const seen=new Set(),posts=[]
  for(const p of (Array.isArray(blogs)?[...blogs]:[]).sort((a,b)=>Date.parse(b?.published)-Date.parse(a?.published))){
   if(!p?.title||!matches(p.title)||!(Date.parse(p.published)<=now)||!/^https:\/\/blog\.naver\.com\/48975_\/\d+$/.test(p.url)||seen.has(p.url))continue
   seen.add(p.url);posts.push(p)
  }
  return {videos,posts:posts.slice(0,3)}
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={catalog,topic,recommend};return}
 const {el,div,note,link,button,select,load,protect}=window.cc103
 const main=document.querySelector('#center103'),slot=document.querySelector('[data-video-player],[data-video-article],[data-video-club]')
 const host=main?document.getElementById('body103'):slot
 if(!host)return
 const params=new URLSearchParams(location.search)
 let latest
 function tile(v,compact=false){
  const url='https://www.youtube.com/'+(v.type==='long'?'watch?v=':'shorts/')+v.id
  const a=el('a',null,'play103')
  a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  const image=el('img')
  image.loading='lazy';image.alt='';image.referrerPolicy='no-referrer'
  image.onerror=()=>{image.parentNode?.classList.add('missing103');image.remove()}
  image.src='https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'
  a.append(div('thumb103',el('span',v.topic),image,el('b',v.type==='long'?'롱폼'+(v.duration?' · '+v.duration:''):'쇼츠')),el('strong',v.title))
  const card=div('movie103',a)
  if(!compact){
   const related=div('tags103')
   for(const tag of v.tags){
    related.append(link(tag.url,tag.title))
    if(latest?.players?.[tag.id.replace(/^atlas\//,'')]){
     const key=tag.id.replace(/^atlas\//,'')
     related.append(link('/players/season/?player='+encodeURIComponent(key),tag.title+' 시즌 기록'))
    }else if(latest?.clubs?.[tag.id])related.append(link('/records/schedule/'+encodeURIComponent(tag.id)+'/',tag.title+' 경기 기록'))
   }
   related.append(link('/videos/series/?series='+encodeURIComponent(v.topic),v.topic))
   card.append(related)
   for(const x of v.articles.slice(0,2))card.append(link(x.url,x.title,'관련 기사'))
  }
  return card
 }

 function contextual(items,meta,blogs){
  const id=slot.dataset.videoPlayer,article=slot.dataset.videoArticle,club=slot.dataset.videoClub
  const target=club||(/^\d+$/.test(id)?'atlas/'+id:id)
  const {videos,posts}=target?recommend(items,blogs,meta,target,Date.now()):{videos:items.filter(v=>
   v.articles.some(a=>a.url===article)||v.tags.some(t=>t.terms.some(s=>clean(s).length>=2&&clean(document.querySelector('h1')?.textContent).includes(clean(s))))).slice(0,3),posts:[]}
  if(!videos.length&&!posts.length)return
  const title=target?(meta.players[target]||meta.clubs[target]?.[0])+' 관련 콘텐츠':'함께 볼 축구창고 영상'
  const content=div('card103',el('h2',title))
  if(videos.length)content.append(div('videos103',...videos.map(v=>tile(v,true))))
  for(const p of posts){
   const a=link(p.url,p.title,'블로그 · '+p.published.slice(0,10))
   a.target='_blank';a.rel='noopener noreferrer';content.append(a)
  }
  if(videos.length)content.append(link('/videos/?'+(target?'entity='+encodeURIComponent(target):'article='+encodeURIComponent(article)),'관련 영상 모아보기'))
  host.classList.add('hub103')
  host.replaceChildren(content)
  protect(content)
 }
 async function gallery(items,meta){
  const mode=main.dataset.mode
  let rows=items
  if(['long','shorts'].includes(mode))rows=rows.filter(x=>x.type===mode)
  const target=params.get('entity'),article=params.get('article'),match=params.get('match')
  let banner=''
  if(target){
   rows=rows.filter(x=>x.tags.some(t=>t.id===target))
   banner=meta.players[target]||meta.clubs[target]?.[0]||'관련 영상'
  }else if(article){
   rows=rows.filter(x=>x.articles.some(a=>a.url===article))
   banner='기사와 관련된 영상'
  }else if(/^\d+$/.test(match)){
   const r=(await load('/pulse/lineups.json'))[match]
   const ids=r?[r.a,r.b,meta.teams[r.a],meta.teams[r.b],...(r.kr||[]).map(p=>p[4])]:[]
   rows=rows.filter(x=>x.tags.some(t=>ids.includes(t.id))||r?.names?.some(n=>clean(n).length>=2&&clean(x.title).includes(clean(n))))
   banner=r?.names?.join(' vs ')||'경기 관련 영상'
  }
  const search=el('input'),total=el('p',null,'note103'),out=div('library103')
  search.type='search';search.placeholder='선수, 구단, 영상 제목 검색';search.setAttribute('aria-label',search.placeholder)
  search.value=params.get('q')||''
  total.setAttribute('role','status')
  const series=[...new Set(rows.map(v=>v.topic))]
  const filter=select('주제 선택',[['','모든 주제'],...series.map(s=>[s,s])],params.get('series'),draw)
  const panel=div('library103')
  if(banner)panel.append(link('/videos/',banner+' · 전체 영상으로 돌아가기'))
  panel.append(div('filters103',search,filter),total,out,link('https://www.youtube.com/channel/'+channel,'축구창고 유튜브 채널'))
  host.replaceChildren(panel);protect(panel)
  function draw(){
   const term=clean(search.value)
   const list=rows.filter(v=>(!filter.value||filter.value===v.topic)&&clean([v.title,v.topic,...v.tags.flatMap(t=>t.terms)].join(' ')).includes(term))
   const u=new URL(location.href)
   for(const [k,value] of [['q',search.value],['series',filter.value]])if(value)u.searchParams.set(k,value);else u.searchParams.delete(k)
   history.replaceState(history.state,'',u)
   total.textContent='최근 수집한 영상 중 '+list.length+'편 · 유튜브에서 재생'
   out.replaceChildren()
   if(!list.length)out.append(note('조건에 맞는 영상이 없어요.'),link('/videos/','전체 영상 보기'))
   for(const key of new Set(list.map(v=>mode==='series'?v.topic:v.type))){
    const group=list.filter(v=>(mode==='series'?v.topic:v.type)===key)
    const label=key==='long'?'롱폼':key==='shorts'?'쇼츠':key
    out.append(el('h2',label+' · '+group.length+'편'),div('videos103',...group.map(v=>tile(v))))
   }
  }
  search.oninput=draw
  draw()
 }
 async function start(){
  try{
   const [feed,meta]=await Promise.all([load('/news/youtube.json'),load('/records/links103.json')])
   const items=catalog(feed,meta)
   if(main){
    latest=await load('/records/finder105.json').catch(()=>null)
    await gallery(items,meta)
   }
   else contextual(items,meta,slot.dataset.videoArticle?[]:await load('/news/blog.json').catch(()=>[]))
  }catch{
   if(main)host.replaceChildren(note('영상 목록을 불러오지 못했어요.'),button('다시 불러오기',start),link('https://www.youtube.com/channel/'+channel,'유튜브에서 보기'))
  }
 }
 start()
})()
