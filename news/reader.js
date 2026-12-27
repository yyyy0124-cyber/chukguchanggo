// Shared by the news desk, home and MY. No preferences are sent to news providers.
;(()=>{
 'use strict'
 const rules=typeof module==='object'&&module.exports?require('../news-filters.js'):window.SGNewsFilters
 const day=86400000
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 const terms=s=>s.trim().split(/\s+/).map(norm).filter(Boolean)
 const matches=(text,query)=>{
  const parts=terms(query)
  return parts.length?parts.every(t=>text.includes(t)):!query.trim()
 }
 function label(ms,dayOnly,now=Date.now()){
  const min=Math.floor((now-ms)/60000)
  if(!dayOnly&&min<1440)return min<1?'방금 전':min<60?min+'분 전':Math.floor(min/60)+'시간 전'
  return new Date(ms+9*3600000).toISOString().slice(0,10).replaceAll('-','.')
 }
 // Compare with the lead only. Never chain unrelated matches via a third headline.
 function signature(title){
  const plain=(rules?.canonical(title)||title).normalize('NFKC').toLowerCase().replace(/^\s*[\[【][^\]】]{1,14}[\]】]\s*/u,'')
   .replace(/(\d)\s*[-–:]\s*(?=\d)/g,'$1대')
  const key=norm(plain), nums=(plain.match(/\d+/g)||[]).join(',')
  const words=new Set((plain.match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w.replace(/^(.{2,})(은|는|을|를|이|가|의|에서|으로|와|과)$/u,'$1')).filter(w=>w.length>1))
  const pairs=new Set(Array.from({length:key.length-1},(_,i)=>key.slice(i,i+2)))
  const stage=rules?.transferStage(title)||''
  // Match a result only with the same two named clubs and outcome. Don't
  // fold line-ups, injury reports or transfers into the final whistle.
  const clubs=[...new Set(plain.replace(/아스날/g,'아스널').match(/맨유|맨시티|리버풀|토트넘|첼시|아스널|뉴캐슬|바르셀로나|레알\s*마드리드|아틀레티코|psg|뮌헨|도르트문트|lafc|울산\s*hd|fc\s*서울|전북\s*현대/g)||[])].map(norm).sort()
  const score=plain.match(/(?:^|[^\d])(\d{1,2}대\d{1,2})(?!\d)/)?.[1]
  const outcome=plain.match(/무승부|완승|역전승|승리|격파|완패|패배|꺾고|잡고|비겼/)?.[0]
  const result=clubs.length===2&&score&&outcome&&!stage&&!/전반|중간|속보|부상|징계|퇴장|평점|전망|예측|예상|선발|인터뷰|승부차기/.test(plain)
   ?clubs.join('/')+'/'+score+'/'+(/무승부|비겼/.test(outcome)?'무':/완패|패배/.test(outcome)?'패':'승'):''
  return {key,nums,words,pairs,stage,result,headline:rules?.headline(title)}
 }
 function similar(a,b){
  if(!a.key||!b.key||a.nums!==b.nums||a.stage!==b.stage)return false
  if(a.key===b.key||a.headline&&a.headline===b.headline)return true
  if(a.result&&a.result===b.result)return true
  if(Math.min(a.key.length,b.key.length)<10)return false
  let common=0
  for(const w of a.words)if(b.words.has(w))common++
  if(common>=4&&common>=.72*Math.max(a.words.size,b.words.size))return true
  if(common<2)return false
  let pairs=0
  for(const p of a.pairs)if(b.pairs.has(p))pairs++
  return pairs>=.74*Math.max(a.pairs.size,b.pairs.size)
 }
 function group(rows,deals=[],context){
  const groups=[]
  const confirmed=new Map()
  for(const x of rows){
   const sig=x.sig||signature(x.title)
   const deal=deals.length&&sig.stage==='확정 보도'?evidence({...x,sig},deals):null
   const info=context&&x.type!=='brief'?context(x):null
   const event=info?.event||''
   const g=deal?confirmed.get(deal):groups.find(g=>!g.deal&&Math.abs(g.lead.ms-x.ms)<=36*3600000&&
    (event||g.event?g.event===event:similar(g.sig,sig)))
   if(g){
    const same=y=>x.from&&norm(rules.publisher(x.from))===norm(rules.publisher(y.from))&&
     (y.sig||signature(y.title)).key===sig.key
    // The same article can arrive through both RSS and an original link.
    const duplicate=[g.lead,...g.related].find(same)
    if(!duplicate)g.related.push(x)
    else if(/^https:\/\/news\.google\.com\//.test(duplicate.url)&&!/^https:\/\/news\.google\.com\//.test(x.url)){
     if(duplicate===g.lead)g.lead=x
     else g.related[g.related.indexOf(duplicate)]=x
    }
   }
   else{
    const next={lead:x,sig,related:[],event,links:info?.links||[]}
    if(deal){next.deal=deal;confirmed.set(deal,next)}
    groups.push(next)
   }
  }
  return groups
 }
 // A publisher's "confirmed" headline is not evidence by itself. Attach a
 // separate source only for an unambiguous recent match in the transfer ledger.
 function evidence(x,deals){
  if(x.sig.stage!=='확정 보도')return
  const key=norm(rules.canonical(x.title))
  const matches=deals.filter(d=>{
   if(!d.day||!d.name||!d.to||!d.type||!rules.validLink(d.url)||!/^https:\/\//.test(d.url))return false
   const gap=x.ms-Date.parse(d.day+'T00:00:00+09:00')
   if(!(gap>=0&&gap<=7*day))return false
   const player=norm(rules.canonical(d.name)),team=norm(rules.canonical(d.to))
   if(player.length<2||team.length<2||!key.includes(player)||!key.includes(team))return false
   if(/재계약|계약연장/.test(key))return d.type==='재계약'
   if(/임대/.test(key))return d.type==='임대'&&!/복귀|종료/.test(key)
   return /영입|이적/.test(key)&&['이적','완전 이적','자유계약'].includes(d.type)
  })
  if(matches.length===1)return matches[0]
 }
 // Match saved IDs only against our catalog. A stored value never becomes markup or a URL.
 const players={"son-heung-min": "손흥민", "lee-kang-in": "이강인", "kim-min-jae": "김민재", "hwang-hee-chan": "황희찬", "hwang-in-beom": "황인범", "yang-min-hyeok": "양민혁", "oh-hyeon-gyu": "오현규", "lee-jae-sung": "이재성", "bae-jun-ho": "배준호", "lee-han-beom": "이한범", "eom-ji-sung": "엄지성", "kim-min-su": "김민수", "yang-hyun-jun": "양현준", "paik-seung-ho": "백승호", "cho-gue-sung": "조규성", "hong-hyun-seok": "홍현석", "jens-castrop": "옌스 카스트로프", "lee-young-jun": "이영준", "kim-ye-geon": "김예건", "seol-young-woo": "설영우", "song-min-kyu": "송민규", "1232390": "이호재", "1328820": "이현주", "433677": "황의조", "1440103": "이승준", "1107251": "이태석", "1149438": "이강희", "1109166": "정상빈", "253836": "김기희", "949673": "정우영", "1341538": "김지수", "1085809": "권혁규"}
 const clubNames={
  arsenal:['아스널'],tottenham:['토트넘'],psg:['파리 생제르맹'],barcelona:['바르셀로나','바르사'],
  'man-utd':['맨유','맨체스터 유나이티드','Man United'],'man-city':['맨시티'],lafc:['LA FC','로스앤젤레스 FC'],
  'bayern-munich':['뮌헨','바이에른'],atletico:['아틀레티코','AT 마드리드'],besiktas:['베식타스','베식타쉬'],
  coventry:['코벤트리'],brighton:['브라이튼'],inter:['인테르','인터 밀란'],'real-betis':['베티스'],
  'swansea-city':['스완지'],'mainz-05':['마인츠'],'fc-seoul':['서울FC'],ulsan:['울산 현대'],
  jeonbuk:['전북 현대'],pohang:['포항 스틸러스'],roma:['AS 로마'],gladbach:['묀헨글라트바흐']
 }
 function interests(ids,teams,roster){
  const result=[]
  for(const id of new Set(ids)){
   if(!Object.hasOwn(players,id))continue
   result.push({id:'player/'+id,label:players[id],terms:[players[id]]})
  }
  for(const id of new Set(teams)){
   if(!Object.hasOwn(roster,id))continue
   const label=rules.localize(roster[id].name).replace(/^아스날$/,'아스널')
   const terms=new Set([label,roster[id].name,...(clubNames[id]||[])])
   result.push({id:'team/'+id,label,terms:[...terms].map(t=>rules.canonical(t))})
  }
  return result
 }
 function subject(title){
  const raw=rules.canonical(title).toLowerCase()
  const focus=raw.replace(/제\s*2의\s*[가-힣]{3}|[가-힣]{3}\s*(?:의\s*)?(?:옛\s*|전\s*)?(?:절친|동료|스승|대체자|후계자|후임|친구|은사|닮은꼴)/g,'')
  return {player:focus.replace(/\s+/g,''),team:raw.replace(/\s+/g,''),tokens:raw.split(/[^\p{L}\p{N}]/u)}
 }
 function follows(star,item){
  const {player,team,tokens}=typeof item==='string'?subject(item):item
  const text=star.id.startsWith('player/')?player:team
  return star.terms.some(term=>{
   const word=term.toLowerCase().replace(/\s+/g,'')
   if(!word)return false
   if(word.length>2||['맨유','뮌헨'].includes(word))return text.includes(word)
   // Very short club names such as 렌 or 릴 should never match a syllable in another name.
   return tokens.some(t=>t===word||t.startsWith(word)&&/^(?:전|전서|전에서|과|와|에|의|이|가|은|는|을|를|에서|fc)$/.test(t.slice(word.length)))
  })
 }
 function reportText(x,category,reason){
  const field=s=>String(s||'').replace(/[\r\n\u2028\u2029]+/g,' ').trim()
  return ['축구창고 기사 오류 신고','신고 사유    '+field(reason),'현재 분류    '+field(category),
    '기사 제목    '+field(x.title),'언론사    '+field(x.from),'원문 주소    '+field(x.url)].join('\n')
 }

 // Match reports require a named player, a club and one unambiguous fixture.
 // A player name alone can link to a profile but never identifies a match.
 function catalog(meta){
  const teams=Object.entries(meta.clubs||{}).filter(([id,n])=>/^[a-z0-9-]+$/.test(id)&&Array.isArray(n))
   .map(([id,n])=>({id:'team/'+id,label:n[1]||n[0],terms:[...new Set([...n,...clubNames[id]||[]])].filter(Boolean)}))
  const known=new Map(teams.map(team=>[team.id.slice(5),team]))
  const people=interests(Object.keys(players),[],{})
  const fixtures=new Map()
  for(const row of meta.news157||[]){
   const [pid,key,t,club,opponent,score,slug,book,goals,assists]=row
   if(!Object.hasOwn(players,pid)||!/^\d+$/.test(key)||!club||!opponent)continue
   const start=Date.parse(t+':00+09:00')
   if(!Number.isFinite(start))continue
   if(!fixtures.has(pid))fixtures.set(pid,[])
   fixtures.get(pid).push({key,start,t,club,opponent,score,slug,book,goals,assists})
  }
  const keyOf=t=>norm(rules.canonical(t))
  const memo=new Map()
  return x=>{
   const cacheKey=x.ms+'|'+x.title
   if(memo.has(cacheKey))return memo.get(cacheKey)
   const subjectText=x.subject||subject(x.title),links=[]
   const text=subjectText.team
   const names=people.filter(p=>follows(p,subjectText))
   const clubs=teams.filter(c=>follows(c,subjectText))
   const addClub=c=>links.push([c.label,'/teams/'+c.id.slice(5)+'/'])
   const sig=x.sig||signature(x.title)
   let event=''
   for(const player of names.slice(0,2)){
    const pid=player.id.slice(7)
    links.push([player.label,/^\d+$/.test(pid)?'/players/atlas/'+pid+'/':'/players/'+pid+'/'])
   }
   if(names.length===1&&!sig.stage&&!/이적|부상|징계|명단|프리뷰|예상|전망|앞두|선발발표|인터뷰|이유|훈련|평점|승부차기|전반종료|중간결과/.test(text)){
    const pid=names[0].id.slice(7)
    const score=text.match(/(?:^|\D)(\d{1,2})\s*[-–:대]\s*(\d{1,2})(?!\d)/)
    const scored=/골|득점|쐐기포|멀티포|동점포|결승포/.test(text)&&!/무득점|골침묵|골대|골키퍼|실점/.test(text)
    const assist=/도움|어시스트/.test(text)
    const result=/승리|완승|완파|대승|역전승|패배|완패|무승부|비겼/.test(text)
    const matches=(fixtures.get(pid)||[]).filter(g=>{
     const age=(x.ms-g.start)/3600000
     if(age<1.5||age>36)return false
     const pair=g.score.split('–')
     if(score&&![pair.join('-'),pair.slice().reverse().join('-')].includes(score[1]+'-'+score[2]))return false
     if(scored&&!(g.goals>0)||assist&&!(g.assists>0))return false
     const margin=Number(pair[0])-Number(pair[1])
     if(/무승부|비겼/.test(text)&&margin!==0||/패배|완패/.test(text)&&margin>=0||
        /승리|완승|완파|대승|역전승/.test(text)&&margin<=0)return false
     if(!score&&!result&&!scored&&!assist)return false
     const namedClub=clubs.some(c=>c.id==='team/'+g.slug)||keyOf(g.club).length>=3&&text.includes(keyOf(g.club))
     const opponent=keyOf(g.opponent)
     return namedClub||opponent.length>=3&&text.includes(opponent)
    })
    if(matches.length===1){
     const g=matches[0]
     event=[g.key,pid,scored&&assist?'both':scored?'goal':assist?'assist':'result'].join('/')
     if(known.has(g.slug))addClub(known.get(g.slug))
     links.push(['경기 분석','/players/analysis/?player='+pid+'&game='+g.key])
     if(g.book)links.push(['경기 기록','/records/matches/'+g.key+'/'])
     const report=meta.articles?.find(a=>String(a[4])===g.key&&a[6]===g.t&&a[7]==='review'&&
      a[3]<=new Date(Date.now()+32400000).toISOString().slice(0,10)&&/^\/news\/[a-z0-9-]+\/$/.test(a[0]))
     if(report)links.push(['리포트',report[0]])
    }
   }
   if(!event)for(const c of clubs.slice(0,2))addClub(c)
   const info={event,links}
   if(memo.size>1200)memo.clear()
   memo.set(cacheKey,info)
   return info
  }
 }
 let pending157
 function loadCatalog(){
  if(!pending157)pending157=fetch('/records/links103.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
   .then(r=>r.ok?r.json():null).then(meta=>meta?.clubs&&catalog(meta)).catch(()=>null)
  return pending157
 }
 function safe(url){
  if(typeof url!=='string'||!/^https:\/\/|^\/(?:news|mag)\//i.test(url))return false
  try{const u=new URL(url,'https://chukguchanggo.com');return u.protocol==='https:'&&!u.username&&!u.password&&!url.includes('\\')}catch{return false}
 }
 if(typeof module==='object'&&module.exports){module.exports={catalog,interests,subject,follows,reportText,label,group,norm,matches,signature,safe,evidence};return}
 const key='cc.news.',readKey=key+'read',savedKey=key+'saved'
 function get(k){
  try{const x=JSON.parse(localStorage.getItem(k));if(Array.isArray(x))return x}catch{}
  return []
 }
 function set(k,value){
  try{localStorage.setItem(k,JSON.stringify(value));return true}catch{notice('브라우저 저장 공간과 설정을 확인해 주세요.');return false}
 }
 const el=(tag,text,cls)=>{
  const element=document.createElement(tag)
  if(text)element.textContent=text
  if(cls)element.className=cls
  return element
 }
 const note=el('div','','nr-notice')
 note.setAttribute('role','status')
 document.body.append(note)
 let timer
 function notice(text){
  note.textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>{note.textContent=''},2600)
 }
 const enabled=()=>{try{return JSON.parse(localStorage.getItem('cc.recent.v1'))?.enabled!==false}catch{return false}}
 const saved=()=>get(savedKey).filter(x=>safe(x?.url)&&typeof x.title==='string'&&typeof x.from==='string'&&Number.isFinite(x.ms)&&Math.abs(x.ms)<8e15)
 const reads=()=>enabled()?get(readKey).filter(x=>safe(x?.url)&&x.at>Date.now()-30*day):[]
 const canonical=url=>{
  const u=new URL(url,location.href)
  return u.origin===location.origin?u.pathname+u.search+u.hash:u.href
 }
 function mark(ev){
  if(ev.defaultPrevented||ev.button>1||!enabled())return
  const a=ev.target.closest('a.nr-story')
  if(!a)return
  const url=canonical(a.href)
  if(!safe(url))return
  const list=[{url,at:Date.now()},...reads().filter(x=>x.url!==url)].slice(0,200)
  try{localStorage.setItem(readKey,JSON.stringify(list))}catch{return}
  repaint()
  setTimeout(()=>document.dispatchEvent(new Event("cc-news-open")),0)
 }
 for(const type of ['click','auxclick'])document.addEventListener(type,mark)
 const shelf=document.getElementById('saved-news')
 function repaint(){
  const bookmarks=new Set(saved().map(x=>x.url)),seen=new Set(reads().map(x=>x.url))
  for(const a of document.querySelectorAll('a.nr-story')){
   const url=canonical(a.href)
   a.classList.toggle('nr-read',seen.has(url))
   const b=a.nextElementSibling
   if(!b?.classList.contains('nr-save'))continue
   const on=bookmarks.has(url)
   b.setAttribute('aria-pressed',String(on))
   b.title=on?'저장 해제':'MY에 저장'
   b.setAttribute('aria-label',b.title+' · '+b.dataset.headline)
  }
  for(const x of document.querySelectorAll('[data-news-count]'))x.textContent=bookmarks.size
 }
 function bookmark(a,x){
  a.classList.add('nr-story')
  const b=el('button','','nr-save')
  b.type='button'
  b.dataset.headline=window.ccNewsTitle(x.title)
  b.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>'
  b.onclick=()=>{
   const url=canonical(a.href),entries=saved()
   if(!safe(url))return notice('이 주소는 저장할 수 없어요.')
   const on=entries.some(v=>v.url===url)
   const entry={url,title:x.title,from:x.from||'외부 기사',ms:x.ms,dayOnly:!!x.dayOnly,unknownTime:!!x.unknownTime}
   if(!set(savedKey,on?entries.filter(v=>v.url!==url):[entry,...entries]))return
   const index=shelf?[...shelf.querySelectorAll('.nr-save')].indexOf(b):-1
   sync()
   if(index>=0){
    const buttons=shelf.querySelectorAll('.nr-save')
    ;(buttons[index]||buttons[index-1]||shelf.querySelector('a')).focus({preventScroll:true})
   }
   notice(on?'저장을 해제했어요.':'MY에 기사를 저장했어요.')
  }
  return b
 }
 function timestamp(x){
  if(x.unknownTime)return el('span','시각 미제공')
  const d=new Date(x.ms),t=el('time',label(x.ms,x.dayOnly))
  t.dateTime=x.dayOnly?label(x.ms,true).replaceAll('.','-'):d.toISOString()
  if(!x.dayOnly){
   t.dataset.newsMs=x.ms
   t.title=d.toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' 한국시간'
  }
  return t
 }
 function tick(){
  if(document.hidden)return
  for(const t of document.querySelectorAll('time[data-news-ms]')){
   const value=label(Number(t.dataset.newsMs),false)
   if(t.textContent!==value)t.textContent=value
  }
 }
 setInterval(tick,60000)
 document.addEventListener('visibilitychange',tick)
 function row(x,category){
  const box=el('div','','nr-row'),a=el('a'),meta=el('small'),strong=el('strong')
  a.href=x.url
  if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
  if(x.from)meta.title=x.from
  if(category)meta.append(el('b',category))
  meta.append(document.createTextNode(window.ccNewsSource(x.from||'외부 기사')+' · '),timestamp(x))
  if(a.target)meta.append(a.hostname==='news.google.com'?' · Google 뉴스 경유 ↗':' · 외부 기사 ↗')
  for(const part of window.ccNewsTitle(x.title).split(/(\d{1,2}[–-]\d{1,2})/))strong.append(/^\d{1,2}[–-]\d{1,2}$/.test(part)?el('span',part):document.createTextNode(part))
  a.append(meta,strong)
  box.append(a,bookmark(a,x))
  return box
 }
 function sync(){
  const history=get(readKey)
  if(history.length){
   const live=reads()
   if(live.length<history.length)try{localStorage.setItem(readKey,JSON.stringify(live))}catch{}
  }
  if(shelf){
   const list=shelf.querySelector('.nr-list'),items=saved()
   list.replaceChildren(...items.map(x=>row(x)))
   if(!items.length)list.append(el('p','뉴스 제목 옆의 책갈피를 누르면 이 브라우저에 저장돼요.'))
  }
  repaint()
 }
 window.addEventListener('storage',e=>{if(!e.key||[savedKey,readKey,'cc.recent.v1'].includes(e.key))sync()})
 window.addEventListener('pageshow',sync)
 document.addEventListener('cc-history',repaint)
 const pref=k=>get(key+k).filter(s=>typeof s==='string'&&s.trim())
 const store=(k,values)=>set(key+k,values)
 window.ccReader={loadCatalog,enabled,reads,interests,subject,follows,reportText,el,norm,matches,group,signature,safe,bookmark,timestamp,row,repaint,pref,store,notice,evidence}
 sync()
})()
