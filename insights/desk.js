(()=>{
 'use strict'
 const root=document.querySelector('#desk52'),view=document.querySelector('#view52'),rec=document.querySelector('.rec52')
 const leagues={47:'프리미어리그',87:'라리가',54:'분데스리가',55:'세리에 A',53:'리그 1',9080:'K리그1',9116:'K리그2',42:'챔피언스리그',73:'유로파리그',130:'MLS',223:'J1리그'}
 const codes={'eng.1':47,'esp.1':87,'ger.1':54,'ita.1':55,'fra.1':53,'kor.1':9080,'kor.2':9116}
 const day=(offset=0)=>new Date(Date.now()+32400000+offset*86400000).toISOString().slice(0,10)
 const labels52=new Map([
  ['Toni Martínez','토니 마르티네스'],['Petar Ratkov','페타르 라트코프'],['Nicolas Jackson','니콜라 잭슨'],['Joey Veerman','요이 페이르만'],
  ['Mahamadou Nagida','마하마두 나기다'],['Alex Freeman','알렉스 프리먼'],['Samson Baidoo','삼손 바이두'],['Jacobo Ramón','하코보 라몬'],['Luka Vušković','루카 부슈코비치'],['Gerard Martín','제라르 마르틴'],
  ['Gaziantep FK','가지안테프'],['Süper Lig','튀르키예 쉬페르리그'],['Jan Oblak','얀 오블라크'],['Bart Verbruggen','바르트 페르브뤼헌'],['Patrik Schick','파트리크 시크'],['Gregor Kobel','그레고어 코벨'],
  ['Donyell Malen','도니얼 말런'],['Mattia Zaccagni','마티아 차카니'],['Guglielmo Vicario','굴리엘모 비카리오'],['Estéban Lepaul','에스테반 르폴'],['Florian Thauvin','플로리앙 토뱅'],['Amine Gouiri','아민 구이리'],['Cristian Cásseres','크리스티안 카세레스'],['Yvon Mvogo','이봉 음보고'],
  ['Yago Cariello','야고'],['Dong-Gyeong Lee','이동경'],['Sung-Yun Gu','구성윤'],['Ménder García','멘데르 가르시아'],['Matheus Serafim','마테우스 세라핌'],['Cesinha','세징야'],['Kim Joon-Hong','김준홍'],['Nico Paz','니코 파스'],['Désiré Doué','데지레 두에'],['Álvaro Vallés','알바로 바예스'],
  ['Bryan Linssen','브리안 린센'],['Omari Hutchinson','오마리 허친슨'],['Randal Kolo Muani','랑달 콜로 무아니'],['Veljko Birmančević','벨코 비르만체비치'],['Mark Flekken','마르크 플레컨'],['Evander Ferreira','에반데르'],['Antoine Griezmann','앙투안 그리즈만'],['Brian Schwake','브라이언 슈웨이크'],
  ['Léo Ceará','레오 세아라'],['Takuro Kaneko','가네코 다쿠로'],['Akito Suzuki','스즈키 아키토'],['Motoki Nagakura','나가쿠라 모토키'],['Kim Seung-Gyu','김승규']
 ])
 const ko=t=>labels52.get(t)||window.ccKo44?.(t)||t
 const el=(tag,t,c)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(c)n.className=c;return n}
 const a=(path,t,c)=>{const n=el('a',t,c);n.href=path;return n}
 const small=t=>el('p',t,'note52')
 const button=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b}
 const data=new Map()
 const load=url=>{
  if(url==='discovery-index'&&window.ccIndex55)return window.ccIndex55()
  if(!data.has(url))data.set(url,fetch('/'+url+'.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error();return r.json()}))
  return data.get(url)
 }
 const q=new URLSearchParams(location.search)
 const bar=(labels,active,choose)=>{
  const nav=el('div',null,'bar52')
  labels.forEach((label,i)=>{
   const b=button(label,()=>{for(const n of nav.children)n.setAttribute('aria-pressed',n===b);choose(i)})
   b.setAttribute('aria-pressed',i===active);nav.append(b)
  })
  return nav
 }
 const profile=id=>'/players/'+(/^\d+$/.test(id)?'atlas/':'')+id+'/'
 const heading=(title,path,text)=>{const row=el('div',null,'heading52');row.append(el('h2',title));if(path)row.append(a(path,text+' →'));return row}
 const img=(src,cls)=>{const i=el('img',null,cls);i.loading='lazy';i.src=src;i.alt='';i.onerror=()=>i.remove();return i}
 const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 function saved(k){const v=get('cc.favorite'+k+'.v1');return Array.isArray(v)?v:[]}
 const articles=rows=>rows.filter(v=>v.kind==='brief'&&v.date<=day()&&/^\/news\/\d{4}-\d\d-\d\d(?:-(?:weekly|(?:preview|review|tactics|player|overseas)-[1-9]\d{1,11}))?\/$/.test(v.url)||v.kind==='mag'&&/^\/mag\/[a-z0-9-]+\/$/.test(v.url))
 const pics={'/news/2026-12-15/':'oh','/news/2026-12-14/':'lee','/mag/palace-united-2026/':'palace','/mag/gwangju-seoul-e-2026/':'gwangju'}
 function story(v,reason){
  const link=a(v.url,null,'story52'),label=el('span')
  if(pics[v.url]){
   const visual=el('span',null,'photo52')
   visual.append(img('/assets/match24/'+pics[v.url]+'.webp'),el('small','AI'))
   link.append(visual)
  }
  label.append(el('small',reason||v.category),el('strong',v.short||v.title))
  link.append(label);return link
 }
 async function suggest(){
  const index=await load('discovery-index'),rows=articles(index)
  const user=new Set([...saved('Players'),...saved('Atlas')].map(profile).concat(saved('Clubs').map(k=>'/teams/'+k+'/')))
  const norm=s=>String(s||'').toLowerCase().replace(/\s/g,'').replaceAll('아스널','아스날').replaceAll('맨체스터유나이티드','맨유').replaceAll('맨체스터시티','맨시티')
  const words=index.filter(x=>user.has(x.url)).map(x=>norm(x.title.split(/ 경기| 순위| 일정/)[0])).filter(t=>t.length>=2)
  const league=saved('Leagues').map(k=>norm(leagues[k])).filter(Boolean)
  const state=window.ccHistory?.read()||get('cc.recent.v1')
  const seen=new Set(state?.enabled!==false&&Array.isArray(state?.items)?state.items.filter(x=>x.time<=Date.now()&&x.time>Date.now()-2592000000).map(x=>x.path):[])
  const related=rows.filter(v=>seen.has(v.url))
  const themes=['이강인','오현규','해외축구','K리그','챔스','전술','승점','선수 소식','직관','축구화','시청','평점','판정','월드컵','경기 기록','맨유','라리가'].map(norm)
  const recent=themes.filter(t=>related.some(x=>norm([x.title,x.desc,x.category].join(' ')).includes(t)))
  const shown=new Set([...document.querySelectorAll('#lead42 .press a,#reports91 .stories91 a,#special77 a')].map(a=>a.getAttribute('href')))
  const matches=rows.filter(v=>!seen.has(v.url)&&!shown.has(v.url)).map(v=>{
   const content=norm([v.title,v.desc,v.home,v.away,v.category,v.alias].join(' '))
   const interest=words.some(w=>content.includes(w)),competition=league.some(w=>content.includes(w))
   const topic=recent.some(t=>content.includes(t))||related.some(x=>x.category&&v.category===x.category)
   const score=interest?4:competition?3:topic?2:0
   return {v,score,reason:interest?'관심 선수·구단':competition?'관심 대회':topic?'최근 읽은 주제':v.category}
  }).filter(x=>x.score).sort((x,y)=>y.score-x.score).slice(0,3)
  rec.hidden=!matches.length;rec.replaceChildren()
  if(!matches.length)return
  const list=el('div',null,'suggest52')
  for(const row of matches)list.append(story(row.v,row.reason))
  rec.append(heading(matches[0].score?'나를 위한 추천 기사':'함께 읽을 기사','/?favorites=1','관심 설정'),list)
 }
 function initSuggestions(){
  let timer
  const refresh=()=>{clearTimeout(timer);timer=setTimeout(()=>suggest().catch(()=>{rec.hidden=true}),60)}
  if('IntersectionObserver' in window){
   const watcher=new IntersectionObserver(rows=>{if(rows.some(r=>r.isIntersecting)){watcher.disconnect();refresh()}},{rootMargin:'450px'})
   watcher.observe(rec.parentNode.querySelector('#analysis21,#feed34,.media-heading')||rec.parentNode)
  }else refresh()
  for(const ev of ['cc-favorites','cc-clubs','cc-history','cc-leagues'])document.addEventListener(ev,refresh)
  addEventListener('pageshow',e=>{if(e.persisted)refresh()})
  addEventListener('storage',e=>{if(!e.key||e.key.startsWith('cc.favorite')||e.key==='cc.recent.v1')refresh()})
 }
 function shortcuts(){
  const quick=document.querySelector('#sg-home #quick42'),insights=document.querySelector('#sg-home .home52')
  if(!quick||!insights)return
  const panel=el('section',null,'switch52')
  panel.setAttribute('aria-label','홈 바로가기')
  const show=i=>{
   quick.hidden=!i;insights.hidden=!!i
   try{localStorage.setItem('cc.homeShortcuts.v1',String(i))}catch{}
  }
  const initial=get('cc.homeShortcuts.v1')===1?1:0
  quick.before(panel)
  panel.append(bar(['기록·분석','일정·선수·구단'],initial,show),insights,quick)
  show(initial)
 }
 if(document.querySelector('.home52')){
  if(document.querySelector('#quick42'))shortcuts()
  else addEventListener('DOMContentLoaded',shortcuts,{once:true})
 }
 if(rec)initSuggestions()
 if(!root||!view)return
 const season='teams/data41/season47/'
 const pathFor=(mid,c)=>'/match/?'+(String(c).startsWith('x')?'day='+mid:'game='+mid+(/^\d+$/.test(c)?'&cup='+c:''))
 const validScore=s=>Array.isArray(s)&&s.length===2&&s.every(v=>Number.isInteger(v)&&v>=0)
 const edition=window.ccEdition98
 let masked=!!get('cc.spoiler.v1')?.on,shown=false,selected=0,redraw
 function mask(box,fn){
  if(!masked||shown)return false
  const reveal=button('이 화면에서만 결과 보기',()=>{shown=true;fn()})
  reveal.className='reveal98'
  box.append(small('스포일러 방지 설정으로 경기 결과와 선수 기록을 가렸어요.'),reveal)
  return true
 }
 function points(p){
  return [p.role,p.min>0?p.min+'분':'',p.goals?p.goals+'골':'',p.assists?p.assists+'도움':'',p.rate?'평점 '+p.rate.toFixed(1):''].filter(Boolean).join(' · ')
 }
 function morning(content,line,index,i,cal){
  const {night,picks}=edition.games(line,day(-i-1),day(-i),day(1-i),Date.now(),cal,leagues)
  const block=el('section',null,'daily98')
  content.append(block)
  if(!i){
   block.append(heading('오늘 주목할 경기'+(picks.length===3?' 3선':''),'/watch/','중계표'))
   const rail=el('div',null,'picks98')
   for(const r of picks){
    const item=a(r.calendar?'/match/?fixture='+r.id:pathFor(r.id,r.c))
    item.append(el('small',(r.t.startsWith(day())?'오늘 ':'내일 ')+r.t.slice(11)+' · '+ko(r.league)),el('strong',r.names.map(ko).join(' vs ')),el('span',r.reason))
    rail.append(item)
   }
   block.append(picks.length?rail:small('내일 오전 10시 전까지 새로 시작할 경기가 없어요.'))
   if(picks.length)block.append(small('내일 오전 10시 전까지 열리는 경기 중 해외파 소속팀 경기를 우선합니다. 출전 여부는 경기 상세에서 확인하세요.'))
  }
  block.append(heading('밤사이 해외축구','/week-xi/?tab=kr','해외파 베스트 11'))
  if(mask(block,redraw))return true
  const people=night.flatMap(r=>r.people).filter(p=>p.min>0)
  block.append(small(day(-i-1).slice(5).replace('-','.')+' 18시 ~ '+day(-i).slice(5).replace('-','.')+' 10시 킥오프 · 종료 '+night.length+'경기 · 해외파 출전 '+people.length+'명'))
  if(!night.length){block.append(small(line?'아직 종료가 확인된 해외 경기가 없어요.':'밤사이 경기 기록을 불러오지 못했어요.'));return}
  const scenes=el('div',null,'scenes98')
  const stories=articles(index||[])
  night.forEach((r,n)=>{
   const card=el('div',null,'scene98')
   const title=a(pathFor(r.id,r.c),ko(r.names[0])+'  '+r.score.join('–')+'  '+ko(r.names[1])+' ›')
   card.append(title)
   const scene=edition.scene(r,s=>window.ccPlayerName?.(s)||ko(s))
   if(scene)card.append(el('p',scene))
   const related=stories.find(x=>String(x.matchId)===r.id&&x.kickoff===r.t&&x.type!=='preview')
   if(related)card.append(a(related.url,(related.short||related.title)+' →','read98'))
   if(n>=3)card.hidden=true
   scenes.append(card)
  })
  block.append(scenes)
  if(night.length>3){
   const more=button('밤사이 경기 '+(night.length-3)+'개 더 보기',()=>{
    for(const row of scenes.children)row.hidden=false
    more.remove()
   })
   more.className='more98';block.append(more)
  }
  if(!people.length)return
  block.append(heading('해외파 경기 리포트','/players/reviews/','최근 활약'))
  const list=el('div',null,'lines98')
  for(const r of night)for(const p of r.people){
   if(!(p.min>0))continue
   const row=el('div'),who=a('/players/'+p.slug+'/',p.name),stats=el('span',points(p))
   const game=a(pathFor(r.id,r.c),r.names.map(ko).join(' '+r.score.join('–')+' ')+' ›')
   if(p.attempts>0&&Number.isInteger(p.passes))stats.append(' · 패스 '+p.attempts+'회 중 '+p.passes+'회 성공')
   row.append(who,stats,game);list.append(row)
  }
  block.append(list)
 }
 async function brief(){
  const [line,cal,feed,index]=await Promise.all(['pulse/lineups',season+'calendar','news/feed34','discovery-index'].map(k=>load(k).catch(()=>null)))
  if(!cal&&!line)throw Error()
  const content=el('div'),tabs=bar(['오늘','어제'],selected,draw)
  redraw=()=>draw(selected)
  view.replaceChildren(tabs,content)
  function draw(i){
   selected=i
   content.replaceChildren()
   if(edition&&morning(content,line,index,i,cal))return
   const date=day(-i),games=new Map()
   for(const [c,d] of Object.entries(cal||{}))for(const [t,h,b,s,key] of d.games){
    if(t.startsWith(date)&&/^\d{1,2}-\d{1,2}$/.test(s))games.set(String(key),{names:[d.teams[h],d.teams[b]],t,league:leagues[c],score:s.split('-').map(Number),url:'/match/?fixture='+key})
   }
   for(const [k,r] of Object.entries(line||{})){
    if(!/^\d+$/.test(k)||r.state!=='post'||!validScore(r.score)||!r.t.startsWith(date))continue
    const names=r.names.map(ko),kr=[]
    for(const v of r.kr||[]){
     const stat=r.stats?.find(x=>String(x[1])===String(v[1]))
     const text=[v[5],stat?.[4]>0?stat[4]+'분':'',stat?.[8]?stat[8]+'골':'',stat?.[9]?stat[9]+'도움':'',stat?.[3]?'평점 '+stat[3]:''].filter(Boolean).join(' · ')
     if(/^(atlas\/\d+|[a-z-]+)$/.test(v[4]))kr.push({name:v[2],text,url:'/players/'+v[4]+'/'})
    }
    games.set(k,{...r,names,kr,url:pathFor(k,r.c)})
   }
   const list=[...games.values()].sort((a,b)=>(b.kr?.length||0)-(a.kr?.length||0)||b.t.localeCompare(a.t))
   const players=list.flatMap(r=>r.kr||[])
   const count=el('div',null,'count52')
   for(const [n,name] of [[list.length,'종료 경기'],[list.reduce((v,r)=>v+r.score[0]+r.score[1],0),'총 득점'],[players.length,'해외파 기록']]){
    const spot=el('div');spot.append(el('b',n),el('small',name));count.append(spot)
   }
   content.append(heading('하루 전체 기록'),small(date.replaceAll('-','.')+' · 한국시간 킥오프 기준 · 수집된 종료 경기'),count)
   if(!cal||!line)content.append(small('일부 기록을 불러오지 못했어요. 확인된 기록만 표시합니다.'))
   if(players.length){
    content.append(heading('해외파 활약','/players/power/','파워랭킹'))
    for(const p of players){
     const row=a(p.url,null,'kr52')
     row.append(el('strong',p.name),el('span',p.text));content.append(row)
    }
   }
   content.append(heading('경기 결과','/live/','실시간 경기'))
   const results=el('div',null,'fixtures52')
   let limit=6
   function more(){
    results.replaceChildren()
    for(const r of list.slice(0,limit)){
     const row=a(r.url,null,'result52')
     row.append(el('small',ko(r.league)+' · '+r.t.slice(11)),el('span',r.names[0]),el('b',r.score.join(' – ')),el('span',r.names[1]))
     results.append(row)
    }
    if(list.length>limit)results.append(button('결과 더 보기 · '+(list.length-limit)+'경기',()=>{limit+=12;more()}))
   }
   more();content.append(results)
   if(!list.length)results.append(small('아직 확인된 종료 경기가 없어요. 어제 결과나 실시간 경기를 확인하세요.'))
   content.append(heading('주요 소식','/news/','뉴스 전체'))
   const news=el('div',null,'suggest52'),used=new Set()
   for(const v of articles(index||[]).filter(v=>v.date===date).slice(0,2))news.append(story(v,'축구창고 해설'))
   for(const [,when,title,url,source] of feed||[]){
    if(when!==date||news.childElementCount>=5||!/^https:\/\/[\w.-]+\//i.test(url)||used.has(url)||!window.SGNewsFilters?.football({title,url,source})||SGNewsFilters.duplicate(used,title))continue
    used.add(url);const n=story({title,url},source+' ↗');n.target='_blank';n.rel='noopener noreferrer';news.append(n)
   }
   if(!news.childElementCount)news.append(small('해당 날짜의 새 소식이 아직 없어요.'))
   content.append(news)
  }
  draw(selected)
 }
 async function power(){
  const [core,extra,photos]=await Promise.all([load('players/overseas'),load('players/atlas/pool'),load('player-photos/catalog').catch(()=>({}))])
  const players=[...core.players,...extra.players.filter(p=>p.kr)]
  const pool=players.map(p=>{
   const games=(p.form?.games||[]).slice(0,5)
   const played=games.filter(x=>['선발','출전','교체'].includes(x.status))
   const rates=played.map(x=>x.rating).filter(x=>Number.isFinite(x)&&x>0&&x<=10)
   const minutes=played.every(x=>Number.isInteger(x.minutes)&&x.minutes>=0)?played.reduce((s,x)=>s+x.minutes,0):null
   const avg=rates.length?rates.reduce((a,b)=>a+b,0)/rates.length:null
   const score=games.length===5&&rates.length>=2&&minutes!=null?Math.round((avg*8+Math.min(450,minutes)*20/450)*10)/10:null
   return {id:p.id,name:p.name,club:p.clubKo||ko(p.club),pos:p.pos||p.profile?.pos,minutes,rates:rates.length,avg,score,games,checked:p.checked}
  })
  const positions=['전체','FW','MF','DF','GK'],board=el('div')
  const tabs=bar(['전체','공격','중원','수비','골키퍼'],0,draw)
  function draw(i){
   const rows=pool.filter(p=>!i||p.pos===positions[i])
   const ranked=rows.filter(p=>p.score!=null).sort((a,b)=>b.score-a.score||b.minutes-a.minutes)
   const dates=rows.map(p=>p.checked).filter(Boolean).sort()
   board.replaceChildren(small(rows.length+'명 중 '+ranked.length+'명 집계 · '+(dates.length?[...new Set([dates[0],dates.at(-1)])].join(' ~ ')+' 확인':'기록 확인 전')))
   for(const [i,p] of ranked.entries()){
    const rank=ranked.findIndex(x=>x.score===p.score)+1
    const row=el('details',null,'player52'),head=el('summary'),main=el('span',null,'identity52'),meter=el('span',null,'meter52'),score=el('strong',p.score.toFixed(1))
    meter.style.setProperty('--value',p.score+'%')
    const file=photos[p.id]?.photo?.small
    const avatar=el('span',p.name[0],'avatar52')
    if(/^[\w-]+\.(?:webp|jpg|png)$/.test(file))avatar.append(img('/player-photos/'+file))
    main.append(el('b',p.name),el('small',p.club+' · '+p.minutes+'분'),meter)
    score.append(el('small','평점 '+p.avg.toFixed(2)))
    head.append(el('b',rank),avatar,main,score)
    const body=el('div',null,'split52')
    body.append(small('평점 '+p.rates+'경기 · 평점 점수 '+(p.avg*8).toFixed(1)+' + 출전 점수 '+(Math.min(450,p.minutes)*20/450).toFixed(1)+' · 합산 후 반올림'))
    for(const g of p.games){
     const line=el('div')
     line.append(el('small',g.date.slice(5).replace('-','.')),el('span',ko(g.opponent)),el('small',g.status+(g.minutes?' '+g.minutes+'분':'')),el('strong',Number.isFinite(g.rating)&&g.rating>0?g.rating.toFixed(1):'–'))
     body.append(line)
    }
    body.append(a(profile(p.id),'선수 기록 →'),a('/players/compare/?left='+p.id+'&mode=recent','비교하기 →'))
    row.append(head,body);board.append(row)
   }
   if(!ranked.length)board.append(small('선정 기준에 맞는 선수가 없어요.'))
   const others=rows.filter(p=>p.score==null)
   if(others.length){
    board.append(heading('기록 부족'))
    for(const p of others)board.append(a(profile(p.id),p.name+' · 최근 '+p.games.length+'경기, 평점 '+p.rates+'건 →','pending52'))
   }
   board.append(a('/player-photos/','선수 사진 출처 및 이용 조건 ↗','credit52'))
  }
  view.replaceChildren(tabs,board);draw(0)
 }
 async function eleven(){
  const [weekly,line,core,extra]=await Promise.all([season+'weekly','pulse/lineups','players/overseas','players/atlas/pool'].map(k=>load(k).catch(()=>null)))
  const players=[...(core?.players||[]),...(extra?.players||[]).filter(p=>p.kr)]
  const box=el('div')
  function draw(i){
   selected=i
   box.replaceChildren()
   if(mask(box,redraw))return
   if(!i){
    if(weekly)leagueEleven(weekly,box)
    else box.append(small('리그 기록을 불러오지 못했어요.'))
    return
   }
   if(!edition){box.append(small('해외파 기록을 불러오지 못했어요.'),button('다시 확인',()=>location.reload()));return}
   const list=edition.weekly(line,players,day(-6),day())
   box.append(heading('해외파 베스트 11','/players/reviews/','경기 리포트'),small(day(-6)+' ~ '+day()+' · '+list.length+'명 선정'))
   box.append(small('포지션 구분 없이 선수별 최고 평점으로 뽑습니다. 평점이 같으면 출전 시간이 긴 경기, 그다음엔 더 최근 경기를 우선합니다.'))
   if(!line||!core||!extra)box.append(small('일부 자료를 불러오지 못해 확인된 기록만 표시했어요.'))
   if(!list.length)box.append(small('이 기간에 평점이 확인된 선수가 없어요.'))
   const table=el('div',null,'lines98 team98')
   for(const [rank,p] of list.entries()){
    const row=el('div')
    row.append(el('b',rank+1),a(profile(p.id),p.name+' · '+p.pos),el('strong',p.rate.toFixed(1)))
    const url=p.key?pathFor(p.key,p.c):'/players/reviews/?player='+p.id
    row.append(a(url,p.date.slice(5).replace('-','.')+'  '+ko(p.club)+' vs '+ko(p.opponent)+' ›'),el('span',points({...p,rate:null})))
    table.append(row)
   }
   box.append(table)
  }
  redraw=()=>draw(selected)
  const tabs=bar(['전체 리그','해외파 베스트 11'],selected,i=>{
   history.replaceState(null,'',i?'?tab=kr':location.pathname)
   draw(i)
  })
  view.replaceChildren(tabs,box)
  redraw()
 }
 function leagueEleven(data,view){
  const pool=[],taken=new Set(),team=[]
  for(const [id,g] of Object.entries(data.games)){
   for(const [pos,pid,name,club,rate,min,goals,assists,side] of g.rows)pool.push({id,g,pos,pid,name:window.ccPlayerName?.(name)||ko(name),club,rate,min,goals,assists,side})
  }
  pool.sort((a,b)=>b.rate-a.rate||b.min-a.min||b.g.day.localeCompare(a.g.day)||a.pid.localeCompare(b.pid))
  const field=el('div',null,'pitch52'),card=el('div',null,'pick52')
  const buttons=[]
  function detail(i){
   const p=team[i]
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
   const stats=[p.min+'분',p.goals!=null?p.goals+'골':'',p.assists!=null?p.assists+'도움':''].filter(Boolean)
   const club=p.g.teams[p.side]||''
   card.replaceChildren(el('strong',p.name+' · '+p.rate.toFixed(1)),small(p.pos+' · '+stats.join(' · ')),a('/match/?game='+p.id,p.g.day.slice(5).replace('-','.')+'　'+p.g.teams[0]+' '+p.g.score.join(' – ')+' '+p.g.teams[1]+' →'),a('/teams/'+p.club+'/',(club||'소속 구단')+' 기록 →'))
  }
  for(const [pos,n] of [['FW',3],['MF',3],['DF',4],['GK',1]]){
   const line=el('div')
   for(let j=0;j<n;j++){
    const p=pool.find(x=>x.pos===pos&&!taken.has(x.pid))
    if(!p){line.append(el('span','선정 대기'));continue}
    const i=team.length
    taken.add(p.pid);team.push(p)
    const b=button('',()=>detail(i))
    b.title=p.name;b.setAttribute('aria-label',p.name+' '+pos+' 평점 '+p.rate.toFixed(1))
    b.append(el('b',p.rate.toFixed(1)),el('span',p.name));line.append(b);buttons.push(b)
   }
   field.append(line)
  }
  const summary=small(data.start+' ~ '+data.day+' · '+Object.keys(data.games).length+'경기 · 4-3-3')
  view.replaceChildren(summary)
  if(!team.length){view.append(small('이 기간에 선정 가능한 기록이 없어요.'));return}
  view.append(field,card,small('선수를 누르면 선정 경기로 연결돼요. 한 선수의 최고 평점 경기만 반영하며 동점은 출전 시간, 최근 경기, 선수 ID 순으로 정해요.'))
  detail(team.indexOf(pool[0]))
 }
 async function stats(){
  const data=await load(season+'leaders')
  const select=el('select'),out=el('div')
  select.setAttribute('aria-label','대회 선택')
  for(const [k,name] of Object.entries(leagues))if(data[k])select.add(new Option(name,k))
  select.value=Object.hasOwn(leagues,q.get('league'))&&data[q.get('league')]?q.get('league'):'47'
  const labels=['득점','도움','공격P','평점','무실점']
  let index=/^[0-4]$/.test(q.get('metric'))?Number(q.get('metric')):0
  const buttons=bar(labels,index,i=>{index=i;draw()})
  function draw(){
   const code=select.value,{boards,day,season}=data[code]
   const url=new URL(location.href);url.searchParams.set('league',code);url.searchParams.set('metric',index)
   history.replaceState(null,'',url)
   out.replaceChildren(small(season+' · '+day+' 기준 · 풋몹'+(index===2?' · 골과 도움 합계':index===4?' · 골키퍼 무실점 경기 수':'')))
   const list=boards[index]
    if(code==='130'&&!list?.length){
     out.append(small(season+' MLS '+labels[index]+' 기록은 아직 없어요.'),a('/competitions/130/','MLS 일정 보기 →','credit52'))
     return
    }
   if(!list?.length){out.append(small('해당 항목을 확인하고 있어요.'));return}
   const unit=['골','도움','P','점','경기'][index]
   for(const [place,value,id,name,club] of list){
    const link=a('https://www.fotmob.com/players/'+id,null,'stat52'),who=el('span',null,'identity52'),meter=el('span',null,'meter52')
    link.target='_blank';link.rel='noopener noreferrer'
    const mark=el('span',null,'badge52')
    if(window.ccMark?.match)mark.innerHTML=ccMark.match(club)
    meter.style.setProperty('--value',value/(index===3?10:list[0][1])*100+'%')
    who.append(el('b',window.ccPlayerName?.(name)||ko(name)),el('small',ko(club)),meter)
    link.append(el('b',place),mark,who,el('strong',(index===3?value.toFixed(2):value)+unit))
    out.append(link)
   }
   out.append(a('/tools/table-lab/?league='+code,leagues[code]+' 가상 순위 →','credit52'))
  }
  select.onchange=draw;view.replaceChildren(select,buttons,out);draw()
 }
 const run={'briefing':brief,'players/power':power,'week-xi':eleven,'stats':stats}[root.dataset.page]
 if(run===brief||run===eleven){
  if(run===eleven&&q.get('tab')==='kr')selected=1
  const protect=on=>{masked=on;shown=false;redraw?.()}
  document.addEventListener('cc-spoiler',e=>protect(e.detail))
  addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')protect(!!get('cc.spoiler.v1')?.on)})
  let last=Date.now(),date=day()
  const refresh=()=>{
   if(document.hidden||!redraw||day()===date&&Date.now()-last<300000)return
   last=Date.now();date=day();data.clear()
   run().catch(()=>{})
  }
  document.addEventListener('visibilitychange',refresh)
  setInterval(refresh,60000)
 }
 run().catch(()=>view.replaceChildren(small('기록을 불러오지 못했어요.'),button('다시 확인',()=>location.reload()))).finally(()=>view.setAttribute('aria-busy','false'))
})()
