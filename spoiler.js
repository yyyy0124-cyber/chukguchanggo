// Display preferences only. Never change the result or the headline used for search.
;(()=>{
 'use strict'
 const hour=3600000, key='cc.spoiler.v1'
 const stamp=t=>typeof t==='string'?Date.parse(/^\d{4}-\d\d-\d\d$/.test(t)?t+'T21:59:59+09:00':t.length===16?t+':00+09:00':t):NaN
 const score=/(?<![0-9])\d{1,2}\s*[–—−-]\s*\d{1,2}(?!\d)|(?:^|\D)\d{1,2}\s+:\s+\d{1,2}(?!\d)/
 function outcome(text){
  const s=text.replace(/\d{4}[.\/-]\d{1,2}[.\/-]\d{1,2}|\b[1-5]-[1-5]-[1-5](?:-\d)?\b|\d+\s*[-–]\s*\d+위/g,'')
  return score.test(s)||/(?:^|\D)[0-9]:[0-9](?!\d)|[0-9]+\s*(?:대\s*\d+|골|도움|득점)|이변|대이변|침몰|무너진|승부를 갈랐|격파|멀티\s*골|선제골|결승골|동점골|역전골|극장골|골[을 ]*터뜨|해트트릭|해트 트릭|무득점|승부차기|무승부|연장승|승리|클린시트|무실점|결승포|선제포|쐐기골|멀티골|멀티 도움|동점포|역전승|완승|대승|신승|승점\s*3|패배|석패|완패|대패|역전패|충격패|탈락|우승 확정|결승 진출|(?:꺾|눌렀|이겼|무너졌)|\b(?:beat|defeated|scored|hat.trick|draw|victory)\b/i.test(s)
 }
 function expires(kick,finish,phase,hours){
  if(!hours||phase==='in')return Infinity
  const t=stamp(kick),end=stamp(finish)
  return (Number.isFinite(end)&&(!Number.isFinite(t)||end>=t)?end:Number.isFinite(t)?t+2*hour:Infinity)+hours*hour
 }
 function prefs(x){
  return {on:x?.on===true,mine:x?.mine===true,hours:[6,12,24].includes(x?.hours)?x.hours:0}
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={outcome,expires,prefs};return}
 const q=(s,n=document)=>n.querySelector(s),all=(s,n=document)=>n.querySelectorAll(s)
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 const ids=k=>{const a=read('cc.favorite'+k+'.v1');return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}
 const revealedKey=key+'.shown'
 const list=()=>new Map((Array.isArray(read(revealedKey))?read(revealedKey):[]).filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&a[1]>Date.now()-30*24*hour).slice(-150))
 let config=prefs(read(key)),shown=list(),people=[],clubs=[],terms=[],ready=false,players=[]
 let timer,scheduled=false
 const visibleNews=new Set()
 const clean=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s.·_-]/g,'').replace(/아스날/g,'아스널')
 const aliases={'man-utd':['맨유'],'man-city':['맨시티'],psg:['파리 생제르맹'],atletico:['AT마드리드'],'bayern-munich':['뮌헨'],besiktas:['베식타스','베식타쉬']}
 function favorites(){
  people=[...ids('Players'),...ids('Atlas')]
  clubs=ids('Clubs')
  const words=new Set()
  for(const id of clubs)for(const s of aliases[id]||[])words.add(s)
  for(const [id,c] of Object.entries(window.ccClubs30||{})){
   if(clubs.includes(id)||c.players?.some(p=>people.includes(p))){
    for(const s of [c.name,c.short,...(aliases[id]||[])])if(s)words.add(s)
   }
  }
  for(const p of players)if(people.includes(p.id)){words.add(p.club);words.add(p.name)}
  for(const x of window.ccReader?.interests(people,clubs,window.ccClubs30||{})||[])for(const t of x.terms)words.add(t)
  terms=[...words].filter(Boolean).map(clean)
 }
 const interested=(s,r,roster='')=>{
  if(!config.mine)return true
  if(!people.length&&!clubs.length)return false
  if(!ready||clubs.length&&!window.ccClubs30)return true
  if(clubs.some(id=>id===r?.a||id===r?.b))return true
  const members=[...roster.split(' '),...(r?.kr||[]).map(a=>a[4])]
  if(members.some(id=>people.includes(String(id).replace(/^atlas\//,''))))return true
  const hay=clean(s+' '+(r?.names||[]).join(' '))
  return terms.some(t=>t.length===1?r?.names?.includes(t)||s.includes(' '+t+' '):hay.includes(t))
 }
 function record(id){return window.ccLineups?.records?.()?.[id]}
 function meta(id){
  const r=record(id),g=window.ccPulse?.games?.[id]||window.ccLive?.games?.[id]
  return r||{a:g?.[1],b:g?.[2],t:g?.[0],names:g?.slice(1,3).map(k=>window.ccClubs30?.[k]?.name)}
 }
 const protects=(id,r=meta(id))=>config.on&&!shown.has(String(id))&&interested('',r)
 const params=new URLSearchParams(location.search)
 function gameId(n){
  const a=n.matches('.hero33,.cupMain')?null:n.matches('a')?n:q('a[href*="/match/"],a[href*="/live/?"]',n)
  const p=a?new URLSearchParams(a.search):n.matches('.hero33,.cupMain')?params:null
  return n.dataset.matchId||n.dataset.dayCup||p?.get('game')||p?.get('day')||p?.get('fixture')||p?.get('match')||(p?.get('player')?'p/'+p.get('player')+'/'+p.get('date'):'')
 }
 const css=make('style')
 css.textContent=`
 #sp-dialog,.sp-strip,.sp-watch{font:500 14px/1.55 system-ui,sans-serif;letter-spacing:-.025em;color:var(--cc-fg,#172a28);background:var(--cc-card,#fff);box-sizing:border-box;word-break:keep-all}
 #sp-dialog{position:fixed;inset:0;margin:auto;width:min(390px,calc(100vw - 28px));max-height:88dvh;overflow:auto;overscroll-behavior:contain;border:1px solid var(--cc-line,#ccc);border-radius:20px;padding:22px;box-shadow:0 16px 70px #0003}
 #sp-dialog::backdrop{background:#061f23a8}
 #sp-dialog h2{font-size:21px;margin:0 0 14px;color:inherit}
 #sp-dialog p,.sp-watch p{margin:6px 0;color:inherit;font-size:13px;line-height:1.6}
 #sp-dialog label{display:flex!important;grid-template-columns:none!important;align-items:center;gap:10px;min-height:44px;font-weight:700;margin:5px 0}
 #sp-dialog input{width:20px!important;height:20px!important;flex:none!important;margin:0;accent-color:#08775d;appearance:auto}
 #sp-dialog select{margin-left:auto;border:1px solid #87989288;background:inherit;color:inherit;min-height:44px;border-radius:10px;padding:6px 10px;font:inherit;appearance:auto}
 #sp-dialog nav,.sp-watch nav,.sp-strip{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
 #sp-dialog nav{margin-top:16px;justify-content:flex-end;background:none;padding:0} #sp-dialog button[hidden]{display:none!important} #sp-dialog button:disabled{opacity:.45} #sp-dialog p{font-size:13px!important} #sp-dialog label{justify-content:flex-start}
 .sp-strip,.sp-watch{padding:10px 14px;border:1px solid #829e953f;border-radius:14px;margin:10px auto;width:100%;text-align:left}
 .sp-strip{justify-content:space-between}.sp-strip b{color:inherit;font-size:14px}
 #sp-dialog button,.sp-strip button,.sp-watch a,.sp-watch button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;cursor:pointer;border:1px solid #829e9559;border-radius:11px;padding:6px 12px;font:650 14px system-ui;background:var(--cc-soft,#ebf3f0);color:var(--cc-key,#076550);text-decoration:none}
 #sp-dialog button[value=save],.sp-strip .sp-show{background:#067358;color:white}
 .sp-watch summary{cursor:pointer;padding:10px 0;font-weight:750}.sp-watch a{font-size:13px}
 .sp-watch small{display:block;margin:8px 0}
 html body .sp-hidden,html body .sp-detail#detail33>:not(.hero33,.sp-strip,.sp-watch,.near33),.sp-detail .hero33>:not(.duo33,small,.league44),.sp-detail .cupReport,.sp-detail .cupPaths,.sp-detail .cupScores,.sp-game .who38,.sp-game .last43,.sp-game.sp-pens .head38>b,.sp-game.sp-pens .total117>b,.game39>.sp-game.tile38~*,.sp-game.cupTie+.cupAdvance,.sp-game.cupTie>small,.sp-game.fx-game>:not(.duel28,.fx-line,.game33),.sp-game.spResult>strong,.sp-game .score em,.sp-game .mr,.sp-game.game>:not(.score,.pf-score,small),.sp-game[data-row] td:nth-child(n+3)>small,.sp-game.pick46>span small,.sp-game.cc-review>div:not(.cc-result){display:none!important}
 html body .sp-game .cupWon{background:none!important;color:inherit!important;font-weight:inherit!important}
 html body .sp-mask{position:relative!important;visibility:hidden!important;user-select:none!important}
 html body .sp-mask[data-sp-label]:after{content:attr(data-sp-label)!important;padding:0 5px} html body .sp-mask:after{position:absolute!important;display:grid!important;place-items:center;inset:0;visibility:visible!important;content:'가림'!important;color:var(--cc-key,#148264)!important;background:var(--cc-soft,#e2f4ed)!important;font:700 11px system-ui!important;border-radius:6px;min-height:18px;white-space:nowrap;min-width:25px}
 html body .sp-headline{position:relative!important;display:flex!important;align-items:center!important;justify-content:center!important;font-size:0!important;color:transparent!important;min-height:54px!important;cursor:pointer!important;background:var(--cc-soft,#edf5f0)!important;overflow:hidden}
 html body .sp-headline>*{display:none!important}
 html body .sp-headline:after{content:'결과가 포함된 콘텐츠 · 제목 보기'!important;position:static!important;display:block!important;color:var(--cc-key,#075c4e)!important;background:none!important;font:700 13px/1.55 system-ui!important;padding:9px;text-align:center;white-space:normal;opacity:1!important}
 html body .sp-headline:before{display:none!important}
 html body .sp-headline+.nr-save,html body .sp-headline~.nr-report-btn{visibility:hidden!important}
 html body .sp-headline[hidden]{display:none!important}
 html body .sp-headline[aria-hidden=true]{visibility:hidden!important}
 `
 document.head.append(css)
 const dialog=make('dialog')
 dialog.id='sp-dialog';dialog.setAttribute('aria-labelledby','sp-title')
 dialog.innerHTML=`<form method="dialog"><h2 id="sp-title">스포일러 방지</h2>
 <label><input type="checkbox" name="enabled">점수와 경기 결과가 담긴 제목 가리기</label>
 <label><input type="checkbox" name="mine">MY 관심 선수·구단 경기만</label>
 <p id="sp-count"></p>
 <label>자동 해제<select name="hours"><option value="0">직접 공개</option><option value="6">종료 후 6시간</option><option value="12">종료 후 12시간</option><option value="24">종료 후 24시간</option></select></label>
 <p>종료 확인 시각을 기준으로 해요. 없으면 시작 2시간 뒤, 날짜만 있으면 그날 자정을 기준으로 해요. 경기 정보가 없는 기사는 발행 시각을 사용해요.</p>
 <p>이 브라우저에 저장돼요. 순위표와 외부 사이트, 직접 연 기사 본문에는 결과가 보일 수 있어요.</p>
 <nav><button type="button" id="sp-reset">다시 가리기</button><button value="cancel" formnovalidate>취소</button><button value="save">적용</button></nav></form>`
 document.body.append(dialog)
 const form=q('form',dialog),fields=form.elements
 function validate(){
  const empty=fields.enabled.checked&&fields.mine.checked&&!people.length&&!clubs.length
  q('#sp-count').textContent=empty?'MY에 관심 선수나 구단을 먼저 등록해 주세요.':'관심 선수 '+people.length+'명 · 관심 구단 '+clubs.length+'개'
  q('[value=save]',form).disabled=empty
  fields.hours.disabled=fields.mine.disabled=!fields.enabled.checked
 }
 function open(){
  favorites()
  fields.enabled.checked=config.on;fields.mine.checked=config.mine;fields.hours.value=String(config.hours)
  q('#sp-reset').hidden=!shown.size&&!visibleNews.size
  validate();dialog.showModal()
 }
 form.onchange=validate
 function reset(){shown.clear();visibleNews.clear();write(revealedKey,[])}
 q('#sp-reset').onclick=()=>{reset();dialog.close();refresh()
  document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:config.on}))}
 form.onsubmit=e=>{
  if(e.submitter?.value!=='save')return
  e.preventDefault()
  config={on:fields.enabled.checked,mine:fields.mine.checked,hours:Number(fields.hours.value)}
  if(!config.on)reset()
  const saved=write(key,config)
  dialog.close();refresh()
  document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:config.on}))
  if(!saved)window.alert('브라우저 저장이 차단되어 이 화면에서만 적용돼요.')
 }
 const services=[
  ['쿠팡플레이','https://www.coupangplay.com/',/쿠팡플레이/],
  ['SPOTV NOW','https://www.spotvnow.co.kr/football',/spotv/i],
  ['Apple TV · MLS','https://tv.apple.com/kr/channel/mls/tvs.sbd.7000',/apple tv/i]
 ]
 function links(host,id,done){
  const kickoff=q('.hero33,.cupMain',host)?.dataset.kick
  const info=players.flatMap(p=>(p.fixtures||[]).map(f=>({p,f}))).find(({p,f})=>f.broadcast&&(
   id&&String(f.key||f.source?.match(/#(\d+)$/)?.[1])===id||
   id==='p/'+p.id+'/'+f.kickoff.slice(0,10)||
   stamp(kickoff)===stamp(f.kickoff)&&clean(q('.hero33,.cupMain',host)?.textContent).includes(clean(p.club))
  ))?.f.broadcast
  const preferred=services.find(s=>s[2].test(info?.name||''))
  const label=done?'다시보기':'중계'
  const sig=[id,label,info?.type,info?.name].join('|')
  let box=q('.sp-watch',host)
  if(box?.dataset.ref===sig)return
  if(!box){box=make('details',null,'sp-watch');host.append(box)}
  box.dataset.ref=sig
  const head=make('summary',label+' 찾기'+(preferred?' · '+preferred[0]:'')+' ↗')
  const note=make('p',info?.name?(({official:'중계 확인',guide:'예상 중계',league:'리그 중계사'})[info.type]||'중계 정보')+' · '+info.name:'이 경기의 국내 편성은 확인되지 않았어요.')
  const nav=make('nav')
  for(const [name,url] of preferred?[preferred,...services.filter(s=>s!==preferred)]:services){
   const a=make('a',name+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';nav.append(a)
  }
  if(info?.type==='official'&&/^https:\/\/(?:www\.)?(?:spotv\.net|lafc\.com|coupangplay\.com|spotvnow\.co\.kr|tv\.apple\.com)\//.test(info.url)){
   const a=make('a','공식 편성 안내 ↗');a.href=info.url;a.target='_blank';a.rel='noopener noreferrer';nav.prepend(a)
  }
  box.replaceChildren(head,note,nav,make('small','공식 플랫폼에서 두 팀 이름으로 찾아보세요. 편성·다시보기 제공 여부와 이용권은 서비스마다 달라요. 외부 화면에 결과가 보일 수 있어요.'))
 }
 const strip=make('div',null,'sp-strip'),label=make('b'),show=make('button','이 경기만 공개','sp-show'),settings=make('button','스포일러 방지')
 show.type=settings.type='button';settings.onclick=open
 strip.append(label,show,settings)
 show.onclick=()=>{
  const id=show.dataset.match
  if(!id)return
  shown.set(id,Date.now());write(revealedKey,[...shown].slice(-150))
  scan();settings.focus()
 }
 const news='#sg-videos-grid a,.related98,.media97 a[href^="https://www.youtube.com/"],.media97 a[href^="https://blog.naver.com/"],a.club-story30,a.story,.intl-story,a.my-story,a.nr-story,a.hr-news,.press a,a.story64,#nt-feed a,#knews-live a,#news-live a,#transfer-news-list a,.intl-news-item,#gs-out a,a.art,#world-roundup a,.my-news a,.news26 a,a[href^="/news/20"],a[href^="/mag/"]'
 const previous=new WeakMap()
 function title(a){
  const raw=a.textContent,source=a.href||raw
  const date=a.dataset.published||q('time',a)?.dateTime||a.pathname?.match(/^\/news\/(\d{4}-\d\d-\d\d)/)?.[1]
  const t=stamp(date)
  const masked=config.on&&!visibleNews.has(source)&&outcome(raw)&&interested(raw)&&(!config.hours||!Number.isFinite(t)||Date.now()<t+config.hours*hour)
  if(masked===a.classList.contains('sp-headline'))return
  a.classList.toggle('sp-headline',masked)
  if(masked){
   previous.set(a,[a.getAttribute('aria-label'),a.getAttribute('title')])
   a.setAttribute('aria-label','경기 결과가 포함된 콘텐츠 제목 보기');a.removeAttribute('title')
  }else{
   const p=previous.get(a)||[]
   for(const [i,k] of ['aria-label','title'].entries())if(p[i]!=null)a.setAttribute(k,p[i]);else a.removeAttribute(k)
   previous.delete(a)
  }
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('.sp-headline')
  if(!a)return
  e.preventDefault();e.stopImmediatePropagation()
  visibleNews.add(a.href||a.textContent);scan()
 },true)
 const rows='#last-game .game,.game:has(>.score>time),#form tr[data-row],#trend43>p,.tile38,.m-row,.match47,.match26,.score24:not(.upcoming),.score26,.score48,.pick46,.event51,.cupTie,.cupPaths a,.my-next30[data-kick],.spTeamRow,.fx-game[data-kick],.cc-review,.drow46,#now34 a,.hero33,.cupMain,a.spResult,.tv-game'
 const targets='.pf-score>b,.score>b,tr[data-row]>td:first-of-type,.teams38>strong,.total117>strong,.duo33>b,.duel28>b,.cc-result b,.score-info strong,.cupTie>div>b,.pick46>b,.match47>b,.match26>b,.m-row>strong,.event51>strong,.score26>b,.my-next30 strong,.spTeamRow>b,.drow46>span:last-child,.cupPaths a>span,#now34 a>b,.spResult>b'
 function mask(n,on){
  n.classList.toggle('sp-mask',on)
  if(on)n.setAttribute('aria-hidden','true')
  else if(n.hasAttribute('data-sp-covered'))n.removeAttribute('aria-hidden')
  n.toggleAttribute('data-sp-covered',on)
 }
 function shortDay(n){
  const d=n.textContent.match(/(?:^|[^0-9])([01]\d)[.]([0-3]\d)(?!\d)/)
  if(!d)return
  const now=new Date(Date.now()+9*hour)
  const day='-'+d[1]+'-'+d[2]
  const year=now.getUTCFullYear()-(day>now.toISOString().slice(4,10)?1:0)
  return year+day
 }
 function row(n){
  const detail=n.matches('.hero33,.cupMain')
  const id=gameId(n),r=meta(id)
  const live=n.dataset.phase==='in'||n.matches('#now34 a,.playing46')||!!q('.live38,.hot47,#state44[data-kind=in]',n)||r.state==='in'&&detail
  const cells=n.matches('.tv-game')?all('.tv-score',n):all(targets,n)
  const has=live||n.dataset.phase==='post'||n.matches('.score48,.cc-review,.fx-game[data-kick],.spResult')||
   [...cells].some(c=>score.test(c.textContent))||n.matches('.cupTie')&&[...cells].some(c=>/\d/.test(c.textContent))
  const kick=r.t||n.dataset.kick||n.dataset.row||q('time',n)?.dateTime||shortDay(n)
  const until=expires(kick,r.finishedAt,live?'in':'post',config.hours)
  const profile=location.pathname.match(/^\/(players|teams)\/([a-z0-9-]+)\//)
  const local=profile&&profile[1]==='players'?profile[2]:''
  const text=profile&&profile[1]==='teams'?(window.ccClubs30?.[profile[2]]?.name||'')+' '+n.textContent:n.textContent
  const hidden=config.on&&(has||n.matches('#trend43>p'))&&Date.now()<until&&!shown.has(id)&&interested(text,r,n.dataset.roster||local)
  n.classList.toggle('sp-game',hidden)
  n.classList.toggle('sp-pens',hidden&&/승부차기/.test(n.textContent))
  for(const cell of cells){
   if(n.matches('.my-next30,.spTeamRow')&&hidden)cell.dataset.spLabel=cell.textContent.split(' · ')[0].replace(score,'  VS  ')
   mask(cell,hidden)
  }
  if(n.matches('.score48')&&hidden)n.dataset.spLabel=n.textContent.split(' · ')[0].replace(score,'  VS  ')
  if(n.matches('.score48,#trend43>p'))mask(n,hidden)
  if(detail){
   const host=n.parentElement
   host.classList.toggle('sp-detail',hidden)
   if(strip.parentElement!==host)n.after(strip)
   show.dataset.match=id;show.hidden=!hidden||!id
   show.style.display=show.hidden?'none':''
   const text=hidden?(Number.isFinite(until)?'결과 가림 · '+new Date(until).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' 해제':'경기 결과 가림'):config.on?'스포일러 방지 켜짐':'시청 설정'
   if(label.textContent!==text)label.textContent=text
   links(host,id,has&&!live)
   const box=q('.sp-watch',host)
   if(box.previousElementSibling!==strip)strip.after(box)
  }
 }
 function scan(){
  observer.disconnect()
  try{
   const choice=q('#sp-choice')
   if(choice&&choice.dataset.mode!==String(config.on)){choice.dataset.mode=String(config.on);choice.textContent='스포일러 방지'+(config.on?' · 켜짐':'')
   }
   for(const n of all(config.on?rows:'.sp-game,.hero33,.cupMain'))row(n)
   for(const brief of all('.brief:has(~.game)'))brief.classList.toggle('sp-hidden',!!q('.game.sp-game',brief.parentElement))
   for(const n of all(config.on?news:'.sp-headline'))title(n)
   for(const n of all('.storyStatus42,.announce46'))n.classList.toggle('sp-hidden',config.on&&interested(n.textContent)&&outcome(n.textContent))
   const shortcut=q('#sp-quick')
   if(shortcut&&shortcut.dataset.mode!==String(config.on)){shortcut.dataset.mode=String(config.on);shortcut.textContent='스포일러 방지 · '+(config.on?'켜짐':'꺼짐')
   }
  }finally{
   document.documentElement.removeAttribute('data-sp-wait')
   if(config.on||q('#detail33,#domesticCups'))observer.observe(document.body,{childList:true,characterData:true,subtree:true})
  }
 }
 function queue(){
  if(scheduled)return
  scheduled=true
  queueMicrotask(()=>{scheduled=false;scan()})
 }
 const observer=new MutationObserver(queue)
 const quick=q('#hub39 .nav39,#play49[data-tool=my] #stage49')
 if(quick){
  const holder=make('div',null,'sp-strip'),b=make('button')
  b.id='sp-quick';b.type='button';b.onclick=open
  holder.append(make('b','시청 설정'),b)
  if(quick.id)quick.before(holder);else quick.after(holder)
 }
 let loading=false
 function refresh(){
  favorites()
  if(config.on&&config.mine&&clubs.length&&!window.ccClubs30&&!q('script[src*="teams/roster30.js"]')){
   const roster=make('script');roster.src='/teams/roster30.js?v=33';roster.onload=()=>{favorites();queue()};document.head.append(roster)
  }
  if(!loading&&(config.on&&config.mine||q('#detail33,#domesticCups'))){
   loading=true
   Promise.all(['overseas','coverage'].map(name=>fetch('/players/'+name+'.json',{signal:AbortSignal.timeout(7000)}).then(r=>r.json()).then(d=>d.players||[]).catch(()=>[]))).then(arrays=>{
    players=arrays.flat()
    ready=true;favorites();queue()
   })
  }
  clearInterval(timer)
  if(config.on&&config.hours)timer=setInterval(()=>{if(!document.hidden)scan()},15000)
  scan()
 }
 function restore(){
  config=prefs(read(key));shown=list();refresh()
 }
 for(const ev of ['cc-clubs','cc-favorites'])document.addEventListener(ev,()=>{favorites();queue()})
 document.addEventListener('cc-day',queue)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue()})
 addEventListener('pageshow',e=>{if(e.persisted)restore()})
 addEventListener('storage',e=>{if(!e.key||e.key===key||e.key===revealedKey||e.key.startsWith('cc.favorite'))restore()})
 window.ccSpoiler={open,protects}
 refresh()
})()
