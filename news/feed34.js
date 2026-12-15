(()=>{
 'use strict'
 const root=document.getElementById('feed34'),nav=root.querySelector('nav'),list=root.querySelector('ul'),state=root.querySelector('[role=status]'),more=root.querySelector('.action34')
 const topics={all:'전체',intl:'해외축구',domestic:'국내축구',korean:'해외파',transfer:'이적시장',national:'대표팀'}
 const source=new Map()
 let tab='all',count=6,busy=false
 const node=(s,t)=>{const el=document.createElement(s);el.textContent=t;return el}
 function add(type,date,title,url,from){
  if(!window.SGNewsFilters?.football({title,url,source:from}))return
  const ms=Date.parse(date.length===10?date+'T00:00:00+09:00':date)
  if(!title||!Number.isFinite(ms)||ms>Date.now()+300000||!/^https:\/\/[a-z0-9.-]+\/|^\/(news|mag)\//i.test(url))return
  const key=SGNewsFilters.headline(title)
  if(!key)return
  const tags=window.SGNewsFilters?.classify({title})||{}
  tags[type]=true
  const old=source.get(key)
  if(old)Object.assign(old.tags,Object.fromEntries(Object.entries(tags).filter(([,v])=>v)))
  else source.set(key,{type,ms,title,url,from,tags})
 }
 function render(){
  const seen=new Set(),all=[...source.values()].filter(v=>tab==='all'||v.tags[tab]).sort((a,b)=>b.ms-a.ms).filter(v=>!seen.has(v.url)&&seen.add(v.url))
  const rows=all.slice(0,count)
  for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.type===tab))
  list.replaceChildren()
  for(const x of rows){
   const item=node('li',''),a=node('a',''),date=new Date(x.ms+32400000).toISOString().slice(0,10).replaceAll('-','.')
   a.href=x.url
   if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
   const meta=node('small','')
   meta.append(node('b',topics[x.type]||'축구'),document.createTextNode((x.from||'외부 기사')+' · '+date+(a.target?' ↗':'')))
   const strong=node('strong','')
   for(const part of x.title.split(/(\d{1,2}[–-]\d{1,2})/))strong.append(/^\d{1,2}[–-]\d{1,2}$/.test(part)?node('span',part):document.createTextNode(part))
   a.append(meta,strong)
   item.append(a);list.append(item)
  }
  more.hidden=count>=all.length
  state.textContent=rows.length?topics[tab]+' · '+all.length+'건'+(busy?'　갱신 중':''):busy?'소식을 불러오는 중입니다.':'현재 표시할 기사가 없습니다.'
 }
 for(const [id,name] of Object.entries(topics)){
  const b=node('button',name);b.type='button';b.dataset.type=id;b.onclick=()=>{tab=id;count=6;render()};nav.append(b)
 }
 more.onclick=()=>{count+=8;render()}
 const load=async path=>{const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(8500)});if(!r.ok)throw Error();return r.json()}
 async function update(){
  if(busy||document.hidden)return
  busy=true
  for(const [key,x] of source)if(x.url.startsWith('https://news.google.com/')&&Date.now()-x.ms>72*3600000)source.delete(key)
  render()
  const queries={intl:'해외축구',domestic:'K리그',korean:'축구 (손흥민 OR 이강인 OR 김민재 OR 황희찬 OR 오현규)',transfer:'축구 이적 영입',national:'한국 축구 국가대표팀'}
  await Promise.allSettled([
   load('/news/feed34.json').then(rows=>rows.forEach(row=>add(...row))),
   load('/players/overseas.json').then(d=>{for(const p of d.players)for(const x of p.news||[])if(window.SGNewsFilters?.football(x))add('korean',x.date,x.title,x.url,x.source)}),
   ...([...Object.entries(queries),['intl','축구 (아스널 OR 리버풀 OR 맨시티 OR 레알 마드리드 OR 바르셀로나)'],['intl','축구 (음바페 OR 홀란드 OR 케인 OR 비니시우스 OR 벨링엄)']]).map(async([id,q])=>{
    const feed='https://news.google.com/rss/search?q='+encodeURIComponent(q)+'&hl=ko&gl=KR&ceid=KR:ko'
    const data=await load('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(feed))
    for(const x of data.items||[]){
     if(!x.title||!/^https:\/\/news\.google\.com\//.test(x.link))continue
     let t=String(x.pubDate).replace(' ','T')
     if(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(t))t+='Z'
     if(Date.parse(t)<Date.now()-72*3600000)continue
     const parts=x.title.split(' - '),from=parts.length>1?parts.pop():'Google 뉴스'
     const title=parts.join(' - '),summary=String(x.description||'').replace(/<[^>]*>/g,' ').slice(0,400)
     if(window.SGNewsFilters?.football({title,summary,url:x.link,categories:x.categories,source:from}))add(id,t,title,x.link,from)
    }
   })
  ])
  busy=false;render()
 }
 document.addEventListener('visibilitychange',()=>{if(!source.size)update()})
 setInterval(update,1800000);update()
})()
