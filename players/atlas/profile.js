;(()=>{
 const text=x=>String(x??'–').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const digits=x=>/^\d+$/.test(String(x))
 const paused=p=>['out_of_contract','pending'].includes(p.registration?.status)
 function seasonView(p,translate){
  const key=p.id
  const f=p.profile,[apps,g,a,m]=p.stats
  const club=p.clubKo||p.club,link=p.slug?'/teams/'+encodeURIComponent(p.slug)+'/':'https://www.fotmob.com/teams/'+Number(f.team)+'/overview'
  const metrics=[['출전',apps],['선발',f.starts],...(f.pos==='GK'?[['무실점',f.shut],['실점',f.conceded]]:[['골',g],['도움',a]])]
  const status=paused(p)?p.registration.label||'소속팀 확인 중':''
  const bio=[{GK:'골키퍼',DF:'수비수',MF:'미드필더',FW:'공격수'}[f.pos],!status&&f.no?'등번호 '+f.no:'',f.height?f.height+'cm':'',({left:'왼발',right:'오른발',both:'양발'})[f.foot]].filter(Boolean)
  const next=!status&&!p.kr&&f.next&&Date.parse(f.next[0]+':00+09:00')>Date.now()&&digits(f.next[3])?'<h2>다음 경기</h2><a class="next36" href="https://www.fotmob.com/match/'+f.next[3]+'"><b>'+text(f.next[1])+' vs '+text(f.next[2])+'</b><small>'+text(f.next[0].replace('T',' '))+' 한국시간 · 경기 정보 ↗</small></a>':''
  const competitions={'Süper Lig':'튀르키예 쉬페르리그','Liga Portugal':'포르투갈 프리메이라리가','Major League Soccer':'MLS',
   '2. Bundesliga':'독일 2부','3. Liga':'독일 3부','Premier League 2':'프리미어리그 2',
   Bundesliga:Number(f.team)===10011?'오스트리아 분데스리가':'분데스리가'}
  const league=p.kr&&['Major League Soccer','MLS'].includes(p.league)?'MLS 정규리그':
   p.kr&&Object.hasOwn(competitions,p.league)?competitions[p.league]:p.league
  const games=p.kr&&p.form?.games?.slice(0,5)
  const recent=games?.length?games.map(game=>{
   const [x,y]=game.score.split(/[-–:]/).map(Number)
   const played=['선발','교체','출전'].includes(game.status)
   const label=game.status==='벤치'?'벤치 미출전':game.status
   const details=[game.date.slice(5).replace('-','.'),game.competition,label,
    played&&game.minutes!=null?game.minutes+'분':'',game.goals?game.goals+'골':'',game.assists?game.assists+'도움':'']
   const rating=played&&game.rating>0?Number(game.rating).toFixed(1):'–'
   return '<div class="appearance36"><b data-result="'+(x>y?'W':x===y?'D':'L')+'">'+(x>y?'승':x===y?'무':'패')+'</b><span><strong>'+text(translate?.(game.opponent)||game.opponent)+'</strong><small>'+text(details.filter(Boolean).join(' · '))+'</small></span><b>'+text(game.score)+'</b><strong>'+rating+'</strong></div>'
  }).join(''):p.recent.map(([date,r,score,min,goals,assists,id])=>{
   const [x,y]=score,rate=Number(f.ratings[id])
   return '<div class="appearance36"><b data-result="'+(x>y?'W':x===y?'D':'L')+'">'+(x>y?'승':x===y?'무':'패')+'</b><span><strong>'+text(translate?.(r)||r)+'</strong><small>'+text(date.slice(5).replace('-','.'))+' · '+text(min)+'분'+(goals?' · '+text(goals)+'골':'')+(assists?' · '+text(assists)+'도움':'')+'</small></span><b>'+score.map(text).join(' – ')+'</b><strong>'+(rate>0?rate.toFixed(1):'–')+'</strong></div>'
  }).join('')
  const team='<a href="'+link+'">'+text(club)+' '+(p.slug?'→':'↗')+'</a>'
  const heading=status?'<h2>'+text(status)+'</h2><small>직전 소속팀 · '+team+'</small>':'<h2>'+team+'</h2>'
  return heading+'<p>'+bio.map(text).join(' · ')+'</p><h2>시즌 기록</h2><small>'+(p.season?text(p.season.replace('2026/2027','2026/27'))+(league?' · '+text(league):'')+' · '+text(m)+'분':'이번 시즌 기록 확인 중')+'</small><div class="metrics36">'+metrics.map(([l,v])=>'<span>'+l+'<b>'+text(v)+'</b></span>').join('')+'</div>'+next+(recent?'<h2>'+(games?.length?'최근 '+games.length+'경기 · 소속팀 공식전':'최근 출전')+'</h2><small>소속팀 점수 먼저 · 오른쪽은 풋몹 평점</small>'+recent:'')+'<p>'+text(p.checked)+' 기준　<a href="https://www.fotmob.com/players/'+key+'">풋몹 기록 ↗</a></p>'
 }
 if(typeof module==='object'&&module.exports){module.exports={seasonView,paused};return}
;(async()=>{
 const host=document.querySelector('#career36'),key=host.parentNode.dataset.player
 let previous='',busy=false,recordDay=host.dataset.checked,matchDay=host.dataset.latest
 function warning(show){
   let msg=host.querySelector('.refresh133')
   if(!show){msg?.remove();return}
   if(!msg){msg=document.createElement('p');msg.className='refresh133';msg.setAttribute('role','status');host.prepend(msg)}
   msg.textContent='선수 기록을 갱신하지 못했어요. 표시된 기준일을 확인해 주세요.'
 }
 async function refresh(){
 if(busy||previous&&document.hidden)return
 busy=true
 try{
  const pool=window.ccPlayers44?await window.ccPlayers44('atlas/pool'):(await (await fetch('/players/atlas/pool.json',{cache:'no-cache'})).json()).players
  const raw=pool.find(i=>i.id===key)
  const p=raw?.kr?(await window.ccLeague163.load([raw]))[0]:raw
  if(!p||recordDay&&(!p.checked||p.checked<recordDay||matchDay&&(p.form?.games?.[0]?.date||'')<matchDay||
     pool.saved&&p.checked===recordDay&&(p.form?.games?.[0]?.date||'')<=matchDay))throw Error('missing or older profile')
  const more=p.kr?(await window.ccExtraPlayers40().catch(()=>[])).find(a=>a.id===key):null
  const dates=more&&window.ccDates165
  const view=dates?dates.project(await dates.load(),more):{fixtures:more?.fixtures,waiting:[]}
  const version=JSON.stringify([p,more,view.fixtures,view.waiting.map(g=>g.event)])
  if(version===previous){warning(Boolean(pool.saved));return}
  const [apps,g,,m]=p.stats,club=p.clubKo||p.club
  const player=more?.registration?{...p,registration:more.registration}:p
  host.innerHTML=seasonView(player,window.ccKo44)
  if(p.kr){
   if(more){
    const section=document.createElement('section')
    const add=(label,href,body)=>{
     const n=document.createElement(href?'a':'h2')
     n.textContent=label
     if(href){n.href=href;n.className='next36';n.style.cssText='display:block;line-height:1.6;margin-bottom:8px;overflow-wrap:anywhere'
      const small=document.createElement('small');small.textContent=body;small.style.display='block';n.append(small)}
     section.append(n)
    }
    if(!paused(player))add('다음 경기 · 한국시간')
    if(!paused(player)&&!view.fixtures.length&&!view.waiting.length)add('확정 일정 대기','/players/schedule/?player='+key,'선수별 일정 보기 →')
    for(const f of paused(player)?[]:view.fixtures){
     const name=f.broadcast?.name
     const href=f.event?.clubFixture?'/match/?fixture='+f.event.id:
      f.event?.changes?.length?'/players/schedule/?player='+key+'&date='+f.kickoff.slice(0,10):'/match/?player='+key+'&date='+f.kickoff.slice(0,10)
     add(f.kickoff.slice(5,16).replace('T',' ')+' · '+(window.ccKo44?.(f.opponent)||f.opponent),href,f.competition+' · '+f.venue+' · '+(name?({official:'국내 중계',league:'리그 중계사',guide:'예상 중계'}[f.broadcast.type]||'중계 정보')+' '+name:'국내 중계 미확인'))
    }
    for(const g of paused(player)?[]:view.waiting)add(g.date.slice(5).replace('-','.')+' · '+g.opponent+'전','/players/schedule/?player='+key+'&view=changes&date='+g.date,g.competition+' · '+dates.stateText(g.event.state))
    if(more.news.length)add('최근 소식')
    for(const n of more.news)add(window.ccNewsTitle(n.title),n.url,n.date+' · '+n.source+' ↗')
    if(section.childElementCount)host.querySelector('.metrics36').after(section)
   }
   const nav=document.createElement('p'),a=document.createElement('a')
   nav.className='links112'
   a.href='/players/schedule/?player='+key
   a.textContent='일정·중계'
   const review=document.createElement('a')
   review.href='/players/analysis/?player='+key;review.textContent='경기 분석'
   if(!paused(player))nav.append(a)
   nav.append(review)
   const season=document.createElement('a')
   season.href='/players/season/?player='+key;season.textContent='대회별 기록'
   nav.append(season)
   const last=p.form?.games?.[0]
   if(last&&/^\d{4}-\d{2}-\d{2}$/.test(last.date)){
    const match=document.createElement('a')
    match.href='/match/?player='+key+'&date='+last.date
    match.textContent='직전 경기'
    nav.append(match)
   }
   host.prepend(nav)
   const first=host.querySelector('.appearance36')
   if(first)first.id='last-game'
   const anchor=document.createElement('span');anchor.id='form';if(first)first.before(anchor);else host.append(anchor)
   document.dispatchEvent(new CustomEvent('cc-profile40',{detail:{name:p.name,club,registration:player.registration,season:p.season,apps,goals:g,assists:p.stats[2],minutes:m,checked:p.checked}}))
  }
  previous=version;recordDay=p.checked;matchDay=p.form?.games?.[0]?.date||''
  warning(Boolean(pool.saved))
 }catch{warning(true)}
 finally{busy=false}
 }
 if(host.dataset.checked){
  setInterval(refresh,60000)
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('online',refresh)
 }
 await refresh()
})()

// Keep player cards, search and individual profiles on the same credited photo.
;(()=>{
 const host=document.querySelector('#career36'),id=host?.parentNode.dataset.player
 const title=document.querySelector('.cc-title')
 if(!title||!/^\d+$/.test(id))return
 const source=window.ccPhotoCatalog??=fetch('/player-photos/catalog.json',{cache:'no-cache'})
   .then(r=>r.ok?r.json():{}).catch(()=>({}))
 source.then(data=>{
  const p=data?.[id]
  if(!p)return
  const wrap=document.createElement('a')
  if(!p.photo){
   if(id==='1328820'&&p.profile?.startsWith('https://www.ligaportugal.pt/')){
    wrap.href=p.profile
    wrap.target='_blank';wrap.rel='noopener';wrap.textContent='공식 프로필 ↗'
    title.append(wrap)
   }
   return
  }
  const {file,focus,credit,license,terms,source}=p.photo
  if(!credit||!['CC0','CC BY 3.0','CC BY 4.0','CC BY-SA 4.0'].includes(license)||
    !terms?.startsWith('https://creativecommons.org/')||!source?.startsWith('https://commons.wikimedia.org/wiki/File:')||
    !/^[a-z0-9-]+\.(?:webp|jpg)$/.test(file)||!Array.isArray(focus))return
  const [x,y,side]=focus
  if(![x,y,side].every(Number.isFinite)||side<=0)return
  const img=new Image()
  wrap.href='/player-photos/#'+id
  wrap.setAttribute('aria-label',p.name+' 사진 출처')
  wrap.style.cssText='position:absolute;display:block;right:5%;top:50%;transform:translateY(-50%)!important;width:clamp(58px,17vw,84px);aspect-ratio:1;border-radius:50%;overflow:hidden'
  img.alt='';img.decoding='async'
  img.style.cssText='position:absolute;left:50%;top:50%;height:'+10100/side+'%;width:auto;max-width:none;max-height:none;transform:translate(-'+x+'%,-'+y+'%)!important'
  img.onerror=()=>wrap.remove()
  wrap.append(img);title.prepend(wrap);img.src='/player-photos/'+file
 })
})()

})()
