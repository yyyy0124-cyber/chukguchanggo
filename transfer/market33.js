window.ccTransfers33=[{"name":"황희찬","src":"울버햄프턴","to":"샬케 04","type":"임대","details":"2027.06까지","fee":"금액 미확인","url":"https://medien.schalke04.de/pressreleases/schalke-04-leiht-wm-teilnehmer-hee-chan-hwang-bis-saisonende-3464125","player":"hwang-hee-chan","srcId":null,"toId":"schalke-04"},{"name":"이강인","src":"PSG","to":"아틀레티코 마드리드","type":"완전 이적","details":"2031.06까지","fee":"금액 미확인","url":"https://www.atleticodemadrid.com/noticias/kang-in-lee-signs-with-atletico-de-madrid","player":"lee-kang-in","srcId":"psg","toId":"atletico"},{"name":"오현규","src":"헹크","to":"베식타시","type":"완전 이적","details":"3년 6개월 계약","fee":"금액 미확인","url":"https://bjk.com.tr/en/news/93547/welcome-to-besiktas-hyeon-gyu-oh.html","player":"oh-hyeon-gyu","srcId":null,"toId":"besiktas"},{"name":"파페 마타르 사르","src":"토트넘","to":"유벤투스","date":"09.01","type":"임대","details":"조건부 완전 이적 2,750만 유로","fee":"임대료 250만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/orm7qqdap0f4ldxbgc6z.pdf","srcId":"tottenham","toId":"juventus"},{"name":"다비드 마르티네스","src":"LAFC","to":"미트윌란","date":"09.01","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-transfers-forward-david-martinez-to-danish-club-fc-midtjylland","srcId":"lafc","toId":"midtjylland"},{"name":"카밀 그라바라","src":"볼프스부르크","to":"유벤투스","date":"08.25","type":"임대","details":"보너스 최대 30만 · 매입 옵션 1,150만 유로","fee":"임대료 50만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/mikcbqitthnc2oauvgdk.pdf","srcId":null,"toId":"juventus"},{"name":"세르히오 바스케스","src":"오렌세 SC","to":"LAFC","date":"08.25","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-signs-ecuadorian-midfielder-sergio-vasquez","srcId":null,"toId":"lafc"},{"name":"굴리엘모 비카리오","src":"토트넘","to":"유벤투스","date":"08.18","type":"임대","details":"매입 옵션 800만 · 추가 최대 200만 유로","fee":"무상 임대","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/zvyhbckftnojgsdwnlxr.pdf","srcId":"tottenham","toId":"juventus"},{"name":"존 루쿠미","src":"볼로냐","to":"유벤투스","date":"08.17","type":"완전 이적","details":"추가 보너스 최대 200만 유로","fee":"1,950만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/walx83cxjtoscfhmbmra.pdf","srcId":"bologna","toId":"juventus"},{"name":"아르민도 지프","src":"바이에른 뮌헨","to":"LAFC","date":"08.13","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-signs-german-forward-armindo-sieb-from-bayern-munich","srcId":"bayern-munich","toId":"lafc"},{"name":"랑달 콜로 무아니","src":"PSG","to":"유벤투스","date":"08.02","type":"완전 이적","details":"추가 보너스 최대 1,200만 유로","fee":"3,800만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/rmqn9frsqodxlg8wrvxf.pdf","srcId":"psg","toId":"juventus"},{"name":"케림 알라이베고비치","src":"레버쿠젠","to":"유벤투스","date":"08.02","type":"완전 이적","details":"추가 보너스 최대 500만 유로","fee":"3,000만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/xntz3elzh1behrbmnj53.pdf","srcId":"leverkusen","toId":"juventus"},{"name":"아민 부드리","src":"LAFC","to":"함마르뷔","date":"07.22","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-transfers-midfielder-amin-boudri-to-hammarby-if","srcId":"lafc","toId":null}];
window.renderTransfers33=(root,portrait)=>{
 const el=(tag,txt,cls='')=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=txt;return n}
 const items=window.ccTransfers33
 const reports=[
  {name:'안토니오 누사',src:'RB 라이프치히',to:'아스널',stage:'이적설',date:'2026.12.15',site:'Sky Sports',details:'아스널과 PSG의 영입 관심 보도',url:'https://www.skysports.com/football/news/13623854/arsenal-transfer-news-psg-join-race-for-gunners-target-rb-leipzig-winger-antonio-nusa-paper-talk'},
  {name:'브레누 살리스',src:'바스쿠 다 가마',to:'아스널',stage:'협상 보도',date:'2026.12.11',site:'CaughtOffside',details:'선수 측 접촉 및 구두 제안 보도',url:'https://www.livescore.com/en/news/football/premier-league/theyre-talking-fabrizio-romano-reveals-arsenals-verbal-offer-to-sign-brazilian-caughtoffside/'},
  {name:'라민 카마라',src:'AS 모나코',to:'리버풀',stage:'협상 보도',date:'2026.12.10',site:'FootballTransfers',details:'구단 간 논의 개시 보도',url:'https://www.livescore.com/en/news/football/premier-league/liverpool-open-talks-with-70m-midfielder-footballtransfers/'}
 ]
 const stage=el('div',null,'steps36'),help=el('p'),modes=['구단 발표','협상 보도','이적설']
 const params=new URLSearchParams(location.search),codes=['official','talks','rumor']
 let active=modes[codes.indexOf(params.get('stage'))]||modes[0]
 const search=el('input'),reset=el('button','초기화'),actions=el('div',null,'find39')
 search.type='search';search.setAttribute('aria-label','선수 또는 구단 검색');search.placeholder='선수 또는 구단 검색';search.maxLength=60
 search.value=(params.get('q')||'').slice(0,60)
 reset.type='button';actions.append(search,reset)
 const clubName=n=>({PSG:'파리 생제르맹',LAFC:'로스앤젤레스 FC'})[n]||n
 const clean=x=>x.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replaceAll('아스날','아스널').replaceAll('파리생제르맹','psg').replaceAll('로스앤젤레스fc','lafc')
 const hit=x=>[x.name,x.src,x.to,clubName(x.src),clubName(x.to),x.details].some(v=>clean(v).includes(clean(search.value))||v.toLowerCase().includes(search.value.trim().toLowerCase()))
 for(const t of modes){
  const b=el('button',t);b.type='button'
  b.dataset.mode=t;b.onclick=()=>{active=t;draw()};stage.append(b)
 }
 const menu=el('div',null,'filters33'),team=el('select'),type=el('select'),status=el('p'),grid=el('div',null,'deals33')
 status.setAttribute('role','status')
 team.setAttribute('aria-label','이적 구단')
 type.setAttribute('aria-label','이적 유형')
 for(const s of [...new Set([...items,...reports].flatMap(x=>[x.src,x.to]))].sort((a,b)=>a.localeCompare(b,'ko')))team.add(new Option(clubName(s),s))
 team.insertBefore(new Option('전체 구단','',true,true),team.firstChild)
 const mode=new URLSearchParams(location.search).get('club')
 const target=mode||window.ccClubs30?.[params.get('squad')]?.name
 const chooseTeam=name=>[...team.options].find(o=>name&&clean(o.value)===clean(name))?.value||''
 team.value=chooseTeam(target)
 for(const k of ['전체 유형','영입','방출','완전 이적','임대','한국 선수','금액 확인'])type.add(new Option(k,k))
 const link=(href,text)=>{const a=el('a',text);a.href=href;return a}
 const badge=(name,id)=>id?link('/teams/'+id+'/',clubName(name)):el('span',clubName(name))
 // Card titles must not inherit the site masthead's foreground and layout.
 const heading=(x,official)=>{
  const head=el('div',null,'dealHead33'),name=el('h3',null,'dealName33')
  if(x.player&&portrait)head.append(portrait(x.player,x.name))
  name.append(x.player?link('/players/'+x.player+'/',x.name):x.name)
  const tag=el('span',official?x.type:x.stage+' · 미확정','dealType33')
  if(!official)tag.classList.add('unconfirmed33')
  head.append(name,tag)
  if(x.date)head.append(el('small',x.date,'dealDate33'))
  return head
 }
 const evidence=(x,official)=>{
  const d=el('details',null,'evidence41')
  const domain=new URL(x.url).hostname.replace(/^www\./,'')
  d.append(el('summary',official?'계약·근거 보기':'보도 근거 보기'))
  if(official){
   const term=/까지|개월 계약|년 계약/.test(x.details)
   d.append(el('p',(x.fee==='금액 미확인'?(x.type==='임대'?'임대료':'이적료')+' 미확인':x.fee)+' · '+(term?x.details:'계약 기간 미확인')))
  }
  const line=el('div',null,'track41')
  for(const [i,title] of ['관심','협상','발표'].entries()){
   const item=el('span',title)
   if(i===(official?2:x.stage==='협상 보도'?1:0))item.dataset.current='true'
   line.append(item)
  }
  d.append(line,el('p',official?'구단이 직접 발표한 계약입니다. 이적료와 계약 기간은 공개된 범위만 표시합니다.':x.stage==='협상 보도'?'선수 또는 구단과 접촉했다는 보도입니다. 계약 체결 여부는 확인되지 않았습니다.':'영입 후보로 언급된 단계입니다. 구체적인 제안이나 협상 여부는 확인되지 않았습니다.'))
  d.append(el('small',(official?'공식 출처':'연결된 보도 1건')+' · '+domain))
  return d
 }
 const byTeam=x=>!team.value||[x.src,x.to].some(n=>clean(n)===clean(team.value))
 const openReports=reports.filter(x=>!items.some(v=>v.name===x.name&&v.to===x.to))
 const footer=(x,official)=>{
  const row=el('div',null,'dealFoot33')
  const label=official?(x.url.endsWith('.pdf')?'구단 공시':'구단 발표'):x.site
  const source=link(x.url,label+' ↗')
  source.target='_blank';source.rel='noopener noreferrer'
  source.setAttribute('aria-label',x.name+' '+label+' 원문 열기')
  row.append(evidence(x,official),source)
  return row
 }
 const draw=()=>{
  grid.replaceChildren()
  for(const b of stage.children){
   const mode=b.dataset.mode
   const total=(mode===modes[0]?items:openReports.filter(r=>r.stage===mode)).filter(byTeam).filter(hit).length
   b.setAttribute('aria-pressed',mode===active);b.textContent=mode+' '+total
  }
  if(location.pathname==='/transfer/'){
   const u=new URL(location.href)
   for(const [key,val] of Object.entries({stage:active===modes[0]?'':codes[modes.indexOf(active)],q:search.value.trim(),club:team.value,type:active===modes[0]&&type.selectedIndex>0?type.value:''})){
    if(val)u.searchParams.set(key,val);else u.searchParams.delete(key)
   }
   if(u.href!==location.href)history.replaceState(null,'',u.href)
  }
  const official=active===modes[0]
  menu.hidden=false;type.hidden=!official
  help.textContent=official?'기본 이적료와 임대료를 표시합니다. 옵션과 보너스는 계약 조건에 따로 표시합니다.':'보도 시점의 내용입니다. 계약이 확정되면 구단 발표에서 확인하세요.'
  if(!official){
   const rows=openReports.filter(r=>r.stage===active&&hit(r)&&byTeam(r))
   status.textContent=active+' · '+rows.length+'건'
   help.textContent=active==='이적설'?'관심이나 영입 가능성을 다룬 보도입니다. 협상 여부는 확인되지 않았습니다.':'선수 측 접촉이나 제안, 구단 간 논의를 보도한 기사입니다. 계약 여부는 구단 발표에서 확인하세요.'
   if(!rows.length)grid.append(el('p','검색어와 일치하는 보도가 없습니다.'))
   for(const x of rows){
    const card=el('article'),route=el('div',null,'route33')
    const stageText=x.stage==='협상 보도'?'협상 보도':'관심'
    route.append(el('span',clubName(x.src)),el('span','·'),el('span',clubName(x.to)+' '+stageText))
    card.append(heading(x,false),route,el('p',x.details.replaceAll('PSG','파리 생제르맹'),'dealNote33'),footer(x,false))
    grid.append(card)
   }
   return
  }
  const club=team.value,what=type.value
  const filtered=items.filter(x=>hit(x)&&byTeam(x))
  const incoming=filtered.filter(x=>x.to===club).length
  const list=filtered.filter(x=>what==='전체 유형'||x.type===what||what==='한국 선수'&&x.player||what==='금액 확인'&&x.fee!=='금액 미확인'||what==='영입'&&(!club||x.to===club)||what==='방출'&&(!club||x.src===club))
  if(!club&&['영입','방출'].includes(what)){
   const side=what==='영입'?'to':'src'
   list.sort((a,b)=>clubName(a[side]).localeCompare(clubName(b[side]),'ko'))
   help.textContent=what+' 구단 이름순입니다. 구단을 선택하면 해당 팀의 거래만 볼 수 있어요.'
  }
  status.textContent=(club?clubName(club)+' · 영입 '+incoming+'건 · 방출 '+(filtered.length-incoming)+'건':'2026년 주요 이적')+'　'+list.length+'건 표시'
  if(!list.length)grid.append(el('p','조건에 맞는 구단 발표가 없습니다.'))
  for(const x of list){
   const card=el('article'),route=el('div',null,'route33')
   const direction=club?(x.to===club?'영입':'방출'):what
   const side=(name,id,label)=>{
    const part=el('span',null,'dealClub33')
    part.append(badge(name,id))
    if(direction===label)part.append(el('small',label))
    return part
   }
   route.classList.add('dealPath33')
   route.append(side(x.src,x.srcId,'방출'),el('span','→','dealArrow33'),side(x.to,x.toId,'영입'))
   card.append(heading(x,true),route)
   const known=x.fee!=='금액 미확인'
   if(known)card.append(el('strong',/^\d/.test(x.fee)?'이적료 '+x.fee:x.fee,'fee33'))
   if(x.details&&!x.details.endsWith('발표')){
    const note=/까지$/.test(x.details)?'계약 '+x.details:x.details
    card.append(el('p',note,'dealNote33'))
   }
   card.append(footer(x,true))
   grid.append(card)
  }
  document.dispatchEvent(new Event('cc-transfer-faces'))
 }
 if([...type.options].some(o=>o.value===params.get('type')))type.value=params.get('type')
 reset.onclick=()=>{search.value='';team.value='';type.selectedIndex=0;active=modes[0];draw();search.focus()}
 search.oninput=draw
 function preferAvailable(){
  const available=m=> (m===modes[0]?items:openReports.filter(r=>r.stage===m)).some(x=>byTeam(x)&&hit(x))
  if(team.value&&!available(active))active=modes.find(available)||modes[0]
 }
 if(!params.has('stage'))preferAvailable()
 team.onchange=()=>{type.selectedIndex=0;preferAvailable();draw()}
 type.onchange=draw
 menu.append(team,type)
 const title=el('div',null,'mtitle33');title.append(el('h2','구단별 이적'))
 if(!document.querySelector('main .cc-title a[href="/teams/"]'))title.append(link('/teams/','구단 찾기 →'))
 root.append(title,actions,stage,menu,status,help,grid)
 const directory=window.ccClubs30
 if(directory&&location.pathname.startsWith('/transfer/')){
  const details=el('details',null,'moves43'),choose=el('select'),bar=el('div',null,'dir43'),result=el('div'),summary=el('summary','구단별 영입·방출 기록')
  choose.setAttribute('aria-label','이적 내역 구단 선택')
  const options=Object.entries(directory).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ko'))
  for(const [id,c] of options)choose.add(new Option(c.name+' · '+c.league,id))
  const chosen=params.get('squad')
  choose.value=options.find(([id])=>id===chosen)?.[0]||options.find(([,c])=>clean(c.name)===clean(team.value))?.[0]||'arsenal'
  let sequence=0,filter=0
  const files=new Map()
  async function loadMoves(){
   const id=choose.value,c=directory[id],order=++sequence
   if(!c)return
   result.textContent='이적 기록을 확인하고 있습니다.'
   const key=/^(eng|esp|ger|ita|fra)\.1$|^kor\.[12]$/.test(c.code)?c.code:'other'
   const read=async f=>{
    if(!files.has(f)){
     const response=await fetch('/teams/data41/'+f+'.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
     if(response.ok)files.set(f,await response.json())
    }
    return files.get(f)?.[id]
   }
   try{
    const data=await read(key)||await read('other')
    if(order!==sequence)return
    const rows=data.moves
    const paint=()=>{
     bar.replaceChildren();result.replaceChildren()
     for(const [i,t] of ['전체','영입','방출'].entries()){
      const label=t+' '+rows.filter(x=>!i||x[1]===i-1).length
      const b=el('button',label);b.type='button';b.setAttribute('aria-pressed',String(filter===i))
      b.onclick=()=>{filter=i;paint();bar.children[i].focus({preventScroll:true})};bar.append(b)
     }
     const view=rows.filter(x=>!filter||x[1]===filter-1)
     for(const [date,dir,player,club] of view){
      const row=el('div',null,'move43')
      row.dataset.type=dir
      row.append(el('b',dir?'방출':'영입'),el('span',player),el('small',date.slice(2).replaceAll('-','.')),el('small',club?(dir?'→ ':'← ')+club:'상대 구단 미확인'))
      result.append(row)
     }
     if(!view.length)result.append(el('p','수집된 이적 기록이 없습니다.'))
     const src=link('https://www.fotmob.com/teams/'+data.id+'/transfers','풋몹 ↗')
     src.target='_blank';src.rel='noopener noreferrer'
     const foot=el('p',data.day+' 기준 · 최근 최대 8건 · ')
     foot.append(src,' · ',link('/teams/'+id+'/',c.name+' 정보 →'))
     result.append(foot)
    }
    paint()
   }catch{if(order===sequence)result.textContent='이적 내역을 불러오지 못했습니다. 닫았다가 다시 열어 주세요.'}
  }
  choose.onchange=()=>{
   const url=new URL(location.href);url.searchParams.set('squad',choose.value);history.replaceState(null,'',url.href)
   const value=chooseTeam(directory[choose.value]?.name)
   if(value){team.value=value;type.selectedIndex=0;preferAvailable();draw()}
   filter=0;loadMoves()
  }
  team.addEventListener('change',()=>{
   const matched=options.find(([,c])=>clean(c.name)===clean(team.value))
   if(!matched){details.open=false;return}
   choose.value=matched[0];filter=0
   if(details.open)loadMoves()
  })
  reset.addEventListener('click',()=>{details.open=false;choose.value='arsenal'})
  details.append(summary,choose,bar,result);title.after(details)
  details.ontoggle=()=>{if(details.open)loadMoves()}
  if(chosen&&choose.value===chosen)details.open=true
 }

 draw()
}
if(location.pathname.startsWith('/transfer/')&&document.getElementById('market33'))window.renderTransfers33(document.getElementById('market33'))
