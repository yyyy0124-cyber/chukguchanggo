// Shared vocabulary for the finder and the operations report. Never build an event name from input.
;(()=>{
 const topics={
  broadcast:['중계',/중계|방송|시청|어디서봐/,'오늘의 축구 중계','/watch/'],
  lineup:['선발·라인업',/선발|라인업|출전명단/,'경기센터','/live/'],
  injury:['부상',/부상|복귀|결장/,'축구 뉴스','/news/'],
  transfer:['이적',/이적|영입|임대|재계약/,'이적시장','/transfer/'],
  schedule:['경기 일정',/일정|경기시간|몇시|킥오프/,'경기 일정','/live/'],
  score:['결과·스코어',/스코어|결과|몇대몇/,'경기센터','/live/'],
  analysis:['경기 분석',/프리뷰|리뷰|전술|분석|해설/,'경기 해설','/news/'],
  compare:['선수 비교',/선수비교|기록비교/,'선수 비교','/players/compare/'],
  korea:['한국 해외파',/해외파|손흥민|이강인|김민재|황인범|황희찬/,'오늘의 해외파','/players/today/'],
  club:['구단',/구단|선수단|맨유|토트넘|리버풀|아스널|뮌헨/,'구단 찾기','/teams/'],
  other:['기타',/.*/]
 }
 const features={live:'경기센터',match:'경기 상세',watch:'중계 안내',today:'오늘의 해외파',compare:'선수 비교',clubs:'구단 비교',reviews:'해외파 리뷰',club:'구단 상세',story:'경기 해설',transfer:'이적시장'}
 const engines={google:'Google',naver:'네이버',daum:'다음',bing:'Bing'}
 function track(name,params={}){
  try{
   if(typeof window.gtag!=='function'||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||window['ga-disable-G-TKC505GRGB']||document.documentElement.hasAttribute('data-local-console'))return
   window.gtag('event',name,{...params,page_location:location.origin+location.pathname,page_referrer:document.referrer?new URL(document.referrer).origin:''})
  }catch{}
 }

 // The counters contain only a fixed category code, never the user's search text.
 const words={
  starting:['선발 명단',/선발명단|라인업|선발진/],absent:['부상·결장',/부상|결장|복귀/],
  airtime:['중계 시간',/중계시간|몇시|방송시간/],free:['무료 중계',/무료중계|무료시청/],
  replay:['하이라이트·다시보기',/하이라이트|다시보기/],ratings:['선수 평점',/평점/],minutes:['출전 시간',/출전시간|몇분/],
  assists:['득점·도움',/득점|도움|공격포인트/],duel:['상대 전적',/상대전적|맞대결/],
  training:['친선 경기',/친선경기|평가전/],contract:['계약·이적료',/이적료|연봉|계약/],
  tickets:['예매',/티켓|예매/],table:['순위표',/순위|승점/],channel:['중계 채널',/중계|스포티비|쿠팡플레이|방송/],
  transfer:['이적 소식',/이적|영입/],plan:['경기 일정',/일정|경기날짜/],goals:['골 장면',/골장면|득점영상/]
 }
 window.ccInsights95={topics,features,engines,track,words}
 document.addEventListener('click',event=>{
  const a=event.target.closest?.('a[href]')
  if(!a||a.protocol!=='https:'||!a.closest('.movie103,#media94,[data-video-club],[data-video-player]'))return
  const url=new URL(a.href)
  if(url.hostname==='www.youtube.com'){
   const id=url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/shorts\/([\w-]{11})\/?$/)?.[1]
   if(/^[\w-]{11}$/.test(id||''))track('cc95_yt_'+id.replaceAll('_','_s').replaceAll('-','_h'))
  }else if(url.hostname==='blog.naver.com'){
   const id=url.pathname.match(/^\/48975_\/(\d{8,16})$/)?.[1]
   if(id)track('cc95_blog_'+id)
  }
 },true)
})()

// Apply only at render time. Topic filters and duplicate detection need the source title.
;(()=>{
 const han=/\p{Script=Han}/u
 window.ccNewsTitle=value=>{
  const title=String(value??'')
  if(!han.test(title))return title
  const clean=title.replace(/(["'])\s*(?:\p{Script=Han}\s*)+\1/gu,'')
   .replace(/\p{Script=Han}[\uFE00-\uFE0F\u{E0100}-\u{E01EF}]?/gu,'')
   .replace(/\(\s*\)|\[\s*\]|（\s*）|【\s*】|「\s*」|“\s*”|‘\s*’/gu,'')
   .replace(/([(\[（【「“‘])\s+|\s+([)\]）】」”’.,!?…])/gu,'$1$2')
   .replace(/(^|\s)(["'])\s+(?=\S)/gu,'$1$2')
   .replace(/\s{2,}/gu,' ').trim()
  return /[\p{L}\p{N}]/u.test(clean)?clean:'기사 보기'
 }
 function archive(){
  for(const heading of document.querySelectorAll('.art > h3, #world-roundup a[data-source] > b')){
   if(han.test(heading.textContent)&&!heading.childElementCount)heading.textContent=window.ccNewsTitle(heading.textContent)
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',archive,{once:true})
 else archive()
})()
// Some embedded browsers implement AbortController without the static timeout method.
;(()=>{
 if(typeof AbortSignal==='undefined'||typeof AbortController==='undefined'||typeof AbortSignal.timeout==='function')return
 try{
  Object.defineProperty(AbortSignal,'timeout',{configurable:true,writable:true,value(ms){
   const controller=new AbortController()
   setTimeout(()=>controller.abort(),ms)
   return controller.signal
  }})
 }catch{}
})()
// Each history entry owns its list state. Do not carry a search into a fresh visit.
window.ccReturn66=(()=>{
 const enabled=()=>{
  try{return JSON.parse(localStorage.getItem('cc.recent.v1'))?.enabled!==false}catch{return false}
 }
 const route=()=>location.pathname+location.search+location.hash
 const prev=history.state?.ccReturn66
 const back=prev?.route===route()&&performance.getEntriesByType('navigation')[0]?.type==='back_forward'&&enabled()?prev:null
 let snapshot,restored=false,stopped=false
 // Live player summaries may add or remove links to the same profile
 // while the rankings are loading. Restore a ranking row within its list.
 const find=(path,rank)=>[...document.querySelectorAll(rank?'main #results a.rank-row[href]':'main a[href]')].filter(a=>a.getAttribute('href')===path&&a.getClientRects().length)
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  const a=e.target.closest?.('a[href]')
  if(!a||a.origin!==location.origin||(a.target&&a.target!=='_self')||a.hasAttribute('download'))return
  if(a.pathname===location.pathname&&a.search===location.search)return
  const panel=a.closest('#gs-out .discovery-result')?.closest('#gs-out')
  if(!panel&&!snapshot)return
  try{
   if(!enabled())return
   const href=a.closest('main')?a.getAttribute('href'):null
   const data={route:route(),y:scrollY,height:innerHeight,keyboard:e.detail===0,list:snapshot?.()}
   if(href&&href.length<512){
    if(a.matches('#ticker91 [data-match-id]'))data.match152=a.dataset.matchId
    const rank=a.matches('#results a.rank-row')
    data.anchor={href,rank,index:find(href,rank).indexOf(a),top:a.getBoundingClientRect().top}
   }
   if(panel){
    data.finder={term:document.getElementById('gsearch').value.slice(0,60),
     scope:panel.querySelector('[data-scope][aria-pressed=true]')?.dataset.scope,
     count:panel.querySelectorAll('.discovery-result').length,top:panel.scrollTop,href:a.getAttribute('href')}
   }
   history.replaceState({...history.state,ccReturn66:data},'')
  }catch{}
 },true)
 const abort=new AbortController()
 const stop=()=>{stopped=true;abort.abort()}
 if(back){
  for(const type of ['pointerdown','keydown','touchstart','wheel','input','pagehide','hashchange']){
   window.addEventListener(type,stop,{passive:true,capture:true,signal:abort.signal})
  }
 }
 const active=()=>back&&!stopped&&back.route===route()
 function ready(){
  if(!active()||restored||back.finder)return
  restored=true
  function align(){
   if(!active())return
   const mark=back.anchor
   const rows=mark?find(mark.href,mark.rank):[]
   const fixture=back.match152&&[...document.querySelectorAll('#ticker91 [data-match-id]')].find(n=>n.dataset.matchId===back.match152&&n.getClientRects().length)
   const a=fixture||rows[mark?.index]||rows[0]
   const top=a?scrollY+a.getBoundingClientRect().top-mark.top*innerHeight/back.height:back.y
   if(Number.isFinite(top))window.scrollTo({top,behavior:'instant'})
   if(a&&back.keyboard)a.focus({preventScroll:true})
  }
  function settle(){
   if(!active())return
   requestAnimationFrame(()=>requestAnimationFrame(align))
   if(back.match152)document.addEventListener('cc-day',()=>requestAnimationFrame(align),{signal:abort.signal})
   const main=document.querySelector('main')
   if(main&&window.ResizeObserver){
    const observer=new ResizeObserver(align)
    observer.observe(main)
    abort.signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
   }
   setTimeout(stop,1600)
  }
  if(document.readyState==='complete')settle()
  else window.addEventListener('pageshow',settle,{once:true,signal:abort.signal})
 }
 return {get list(){return active()?back.list:null},get finder(){return active()?back.finder:null},
  bind(fn){snapshot=fn},ready}
})()
;(()=>{
 const names={"duzyurtspor":"뒤쥐르트스포르","leicestercity":"레스터 시티","wiganathletic":"위건 애슬레틱","southampton":"사우샘프턴","millwall":"밀월","wolverhamptonwanderers":"울버햄프턴","bradfordcity":"브래드퍼드 시티","newportcounty":"뉴포트 카운티","swanseacity":"스완지 시티","middlesbrough":"미들즈브러","boltonwanderers":"볼턴 원더러스","burnley":"번리","shrewsburytown":"슈루즈베리 타운","birminghamcity":"버밍엄 시티","barnet":"바닛","yorkcity":"요크 시티","lutontown":"루턴 타운","portsmouth":"포츠머스","leytonorient":"레이턴 오리엔트","chesterfield":"체스터필드","charltonathletic":"찰턴 애슬레틱","rotherhamunited":"로더럼 유나이티드","blackpool":"블랙풀","queensparkrangers":"퀸즈 파크 레인저스","miltonkeynesdons":"밀턴킨스 돈스","cardiffcity":"카디프 시티","sheffieldunited":"셰필드 유나이티드","lincolncity":"링컨 시티","crewealexandra":"크루 알렉산드라","nottscounty":"노츠 카운티","wrexham":"렉섬","watford":"왓퍼드","bristolcity":"브리스틀 시티","exetercity":"엑서터 시티","barrow":"배로","mansfieldtown":"맨스필드 타운","grimsbytown":"그림즈비 타운","reading":"레딩","prestonnorthend":"프레스턴 노스 엔드","westhamunited":"웨스트햄","westbromwichalbion":"웨스트브로미치","stokecity":"스토크 시티","norwichcity":"노리치 시티","derbycounty":"더비 카운티","blackburnrovers":"블랙번 로버스","fleetwoodtown":"플리트우드 타운","castellon":"카스테욘","albacete":"알바세테","girona":"지로나","reus":"레우스","rayomajadahonda":"라요 마하다온다","cdmirandes":"미란데스","arosasc":"아로사","santandreu":"산트 안드레우","fcandorra":"안도라","tenerife":"테네리페","cadiz":"카디스","sportinggijon":"스포르팅 히혼","realavila":"레알 아빌라","granada":"그라나다","holsteinkiel":"홀슈타인 킬","darmstadt":"다름슈타트","hellasverona":"엘라스 베로나","romahellasverona":"로마·베로나 승자","acmilanmonza":"밀란·몬차 승자","cremonese":"크레모네세","atalantaudinese":"아탈란타·우디네세 승자","sscnapolifiorentina":"나폴리·피오렌티나 승자","winnerqf3":"8강 3경기 승자","winnerqf4":"8강 4경기 승자","winnerqf1":"8강 1경기 승자","winnerqf2":"8강 2경기 승자","winnersf1":"준결승 1경기 승자","winnersf2":"준결승 2경기 승자","nimes":"님","cannes":"칸","versailles":"베르사유","nantes":"낭트","stadebordelais":"스타드 보르들레","capontarlier":"퐁타를리에","saintetienne":"생테티엔","avironbayonnaisfc":"아비롱 바요네","clermontfoot":"클레르몽","redstar":"레드 스타","usoberlauterbacheberbach":"오베를로테르바흐·에베르바흐","thaon":"타옹","quevilly":"케비이","lesulis":"레 쥘리스","saintoueniaumone":"생투앙 로몬","montpellier":"몽펠리에","stadetamponnaise":"스타드 탐포네즈","chambly":"샹블리","epinal":"에피날","fclimonestdardillysaintdidier":"리모네 다르디 생디디에","annecyfc":"안시","stpryvesthilaire":"생프리베 생틸레르","orleans":"오를레앙","reims":"랭스","rouen":"루앙","cosneucsfootball":"콘","fcsaintpaulenjarez":"생폴앙자레","lannion":"라니옹","racingclubdefrance":"라싱 클뤼브 드 프랑스","voltigeursdechateaubriant":"샤토브리앙","saintpierremilizac":"생피에르 밀리작","sablefc":"사블레","castanetus":"카스타네","sochaux":"소쇼","nancy":"낭시","valenciennes":"발랑시엔","stomer":"생토메르","racingbesancon":"라싱 브장송","fcfleury91":"플뢰리 91","concarneau":"콩카르노","riviera":"리비에라","bressuire":"브레쉬르","genetsanglet":"주네 앙글레","usmarseilleendoumecatalans":"마르세유 앙둠","bourgenbresseperonnas":"부르캉브레스 페로나","usreipertswiller":"레페르트스빌러","cheongjushowkingfc":"청주 쇼킹","seoultnt":"서울 TNT","incheonseogot":"인천 서곶","yeosuareumfc":"여수 아름","yangsaneogok":"양산 어곡","anseongcitizensfc":"안성시민","yeonsusongdofc":"연수 송도","ulsanfc":"울산 FC","jincheonhrfc":"진천 HR","siheungcitizen":"시흥시민","changwoncity":"창원시청","geumsaninsam":"금산 인삼","pocheoncitizenfc":"포천시민","daejeonkorail":"대전 코레일","fcmokpo":"목포","gangneungcity":"강릉시민","jecheoncitizen":"제천시민","hamanfc":"함안","dangjincitizen":"당진시민","jinjucitizen":"진주시민","sejongsafc":"세종 SA","pyeongchangunited":"평창 유나이티드","ulsancitizen":"울산시민","chuncheonfc":"춘천시민","yangpyeong":"양평","geojecitizen":"거제시민","namyangjucitizen":"남양주시민","seouljungnang":"서울 중랑","busantransportcorp":"부산교통공사","gijangunited":"기장 유나이티드","gyeongjuhn":"경주 한수원","seosanpioneer":"서산 파이어니어","pyeongtaekcitizen":"평택시티즌","yeojufc":"여주","sontjehansen":"손체 한센","emiratesstadium":"에미레이츠 스타디움","gtechcommunitystadium":"지테크 커뮤니티 스타디움","oldtrafford":"올드 트래퍼드","anfield":"안필드","tottenhamhotspurstadium":"토트넘 홋스퍼 스타디움","etihadstadium":"에티하드 스타디움","stamfordbridge":"스탬퍼드 브리지","berndleno":"베른트 레노","kennytete":"케니 테테","davidaffengruber":"다비트 아펜그루버","jorgecuenca":"호르헤 쿠엔카","antoneerobinson":"앤토니 로빈슨","sanderberge":"산데르 베르게","sheacharles":"셰이 찰스","alexiwobi":"알렉스 이워비","cesarpalacios":"세사르 팔라시오스","kevin":"케빈","rodrigomuniz":"호드리구 무니스","caoimhinkelleher":"퀴빈 켈러허","michaelkayode":"마이클 카요데","seppvandenberg":"세프 판덴베르흐","vitalyjanelt":"비탈리 야넬트","keanelewispotter":"킨 루이스포터","yehoryarmoliuk":"예호르 야르몰류크","mamadousangare":"마마두 상가레","dangoouattara":"당고 와타라","mikkeldamsgaard":"미켈 담스고르","jaidonanthony":"제이든 앤서니","igorthiago":"이고르 치아구","alissonbecker":"알리송 베케르","josephgomez":"조 고메스","ronaldaraujo":"로날드 아라우호","jeremyjacquet":"제레미 자케","miloskerkez":"밀로시 케르케즈","dominikszoboszlai":"도미니크 소보슬러이","treynyoni":"트레이 니오니","victormunoz":"빅토르 무뇨스","florianwirtz":"플로리안 비르츠","codygakpo":"코디 학포","alexanderisak":"알렉산데르 이사크","jamestrafford":"제임스 트래퍼드","jamesjustin":"제임스 저스틴","nicoelvedi":"니코 엘베디","tarikmuharemovic":"타리크 무하레모비치","jaydenbogle":"제이든 보글","ethanampadu":"이선 암파두","aotanaka":"다나카 아오","gabrielgudmundsson":"가브리엘 구드문드손","seanlongstaff":"션 롱스태프","harrywilson":"해리 윌슨","dominiccalvertlewin":"도미닉 칼버트루인","gianluigidonnarumma":"잔루이지 돈나룸마","abdukodirkhusanov":"압두코디르 후사노프","rubendias":"후벵 디아스","marcguehi":"마크 게히","joskogvardiol":"요슈코 그바르디올","ayyoubbouaddi":"아유브 부아디","elliotanderson":"엘리엇 앤더슨","antoinesemenyo":"앙투안 세메뇨","enzofernandez":"엔소 페르난데스","jeremydoku":"제레미 도쿠","erlinghaaland":"엘링 홀란","emilianomartinez":"에밀리아노 마르티네스","marcopalestra":"마르코 팔레스트라","joshacheampong":"조시 아체암퐁","levicolwill":"리바이 콜윌","pepchavarria":"펩 차바리아","romeolavia":"로메오 라비아","moisescaicedo":"모이세스 카이세도","colepalmer":"콜 파머","morganrogers":"모건 로저스","pedroneto":"페드루 네투","emanuelemegha":"에마뉘엘 에메가","davidraya":"다비드 라야","benwhite":"벤 화이트","williamsaliba":"윌리엄 살리바","gabriel":"가브리엘","riccardocalafiori":"리카르도 칼라피오리","declanrice":"데클란 라이스","brunoguimaraes":"브루누 기마랑이스","nonimadueke":"노니 마두에케","martinodegaard":"마르틴 외데고르","christostzolis":"흐리스토스 촐리스","kaihavertz":"카이 하베르츠","djordjepetrovic":"조르제 페트로비치","adamsmith":"애덤 스미스","jameshill":"제임스 힐","antoniosilva":"안토니우 실바","adrientruffert":"아드리앵 트뤼페르","tyleradams":"타일러 애덤스","alexscott":"알렉스 스콧","rayan":"하얀","justinkluivert":"저스틴 클라위베르트","marcustavernier":"마커스 태버니어","evanilson":"에바니우송","deanhenderson":"딘 헨더슨","chrisrichards":"크리스 리처즈","axeldisasi":"악셀 디사시","jaydeecanvot":"제이디 캉보","oscarmingueza":"오스카르 밍게사","adamwharton":"애덤 워튼","daichikamada":"가마다 다이치","benchilwell":"벤 칠웰","darioosorio":"다리오 오소리오","yeremipino":"예레미 피노","jeanphilippemateta":"장필리프 마테타","sennelammens":"센네 라먼스","diogodalot":"디오구 달로","harrymaguire":"해리 매과이어","aydenheaven":"에이든 헤븐","lukeshaw":"루크 쇼","youritielemans":"유리 틸레만스","andreysantos":"안드레이 산투스","bryanmbeumo":"브라이언 음뵈모","brunofernandes":"브루누 페르난데스","masonmount":"메이슨 마운트","joshuazirkzee":"조슈아 지르크지","konstantinostzolakis":"콘스탄티노스 촐라키스","semiajayi":"세미 아자이","johnegan":"존 이건","nobelmendy":"노벨 멘디","lewiecoyle":"루이 코일","ryangiles":"라이언 자일스","mattcrooks":"맷 크룩스","lucasgournadouath":"뤼카 구르나두아트","reganslater":"리건 슬레이터","olimcburnie":"올리 맥버니","sorbathomas":"소르바 토머스","antoninkinsky":"안토닌 킨스키","pedroporro":"페드로 포로","tosinadarabioyo":"토신 아다라비오요","mickyvandeven":"미키 판더펜","andrewrobertson":"앤드루 로버트슨","archiegray":"아치 그레이","rodrigobentancur":"로드리고 벤탕쿠르","mohammedkudus":"모하메드 쿠두스","jamesmaddison":"제임스 매디슨","lucawilliamsbarnett":"루카 윌리엄스바넷","dominicsolanke":"도미닉 솔란케","ataberkdadakdeniz":"아타베르크 다다크데니즈","sabahattindestici":"사바하틴 데스티지","ardakizildag":"아르다 크즐다으","myentyabena":"미엔티 아베나","efesarikaya":"에페 사르카야","ulrichmeleke":"울리히 멜레케","deiansorescu":"데이안 소레스쿠","ogunozcicek":"오귄 외즈치체크","alexandrumaxim":"알렉산드루 막심","halildervisoglu":"할릴 데르비숄루","serdardursun":"세르다르 두르순","alexandernubel":"알렉산더 뉘벨","amirmurillo":"아미르 무리요","tiagodjalo":"티아구 잘로","yasinozcan":"야신 외즈잔","kassoumouattara":"카숨 와타라","salihozcan":"살리흐 외즈잔","vaclavcerny":"바츨라프 체르니","juniorolaitan":"주니오르 올라예탄","orkunkokcu":"오르쿤 쾨크취","ilhanfakili":"일한 파클르","dusanvlahovic":"두샨 블라호비치","joangarcia":"조안 가르시아","juleskounde":"쥘 쿤데","paucubarsi":"파우 쿠바르시","ericgarcia":"에릭 가르시아","gerardmartin":"제라르 마르틴","rodri":"로드리","ferminlopez":"페르민 로페스","daniolmo":"다니 올모","karimadeyemi":"카림 아데예미","raphinha":"하피냐","anthonygordon":"앤서니 고든","thibautcourtois":"티보 쿠르투아","federicovalverde":"페데리코 발베르데","antoniorudiger":"안토니오 뤼디거","deanhuijsen":"딘 하위선","alvarocarreras":"알바로 카레라스","bernardosilva":"베르나르두 실바","eduardocamavinga":"에두아르도 카마빙가","ardaguler":"아르다 귈레르","judebellingham":"주드 벨링엄","viniciusjunior":"비니시우스 주니오르","kylianmbappe":"킬리안 음바페","svenulreich":"스벤 울라이히","josipstanisic":"요시프 스타니시치","dayotupamecano":"다요 우파메카노","jonathantah":"요나탄 타","hirokiito":"이토 히로키","tombischof":"톰 비쇼프","aleksandarpavlovic":"알렉산다르 파블로비치","lennartkarl":"레나르트 카를","nathanielbrown":"너새니얼 브라운","luisdiaz":"루이스 디아스","noahcodjoevora":"노아 코조에보라","mathiasjensen":"마티아스 옌센","harrykane":"해리 케인","bukayosaka":"부카요 사카","lamineyamal":"라민 야말","lionelmessi":"리오넬 메시","cristianoronaldo":"크리스티아누 호날두","michaelolise":"마이클 올리세","jamalmusiala":"자말 무시알라","manuelneuer":"마누엘 노이어","pedri":"페드리","gavi":"가비","robertlewandowski":"로베르트 레반도프스키","mohamedsalah":"모하메드 살라","virgilvandijk":"버질 판데이크","federicochiesa":"페데리코 키에사","antoinegriezmann":"앙투안 그리즈만","julianalvarez":"훌리안 알바레스","philfoden":"필 포든","kevindebruyne":"케빈 더브라위너","jenscastrop":"옌스 카스트로프","hojaelee":"이호재","leehojae":"이호재","hyunjulee":"이현주","leehyunju":"이현주","hwanguijo":"황의조","uijohwang":"황의조","leeseungjoon":"이승준","seungjoonlee":"이승준","leetaeseok":"이태석","taeseoklee":"이태석","leekanghee":"이강희","kangheelee":"이강희","sangbinjeong":"정상빈","jeongsangbin":"정상빈","keeheekim":"김기희","kimkeehee":"김기희","jeongwooyeong":"정우영","wooyeongjeong":"정우영","kimjisoo":"김지수","jisookim":"김지수","hyeokkyukwon":"권혁규","kwonhyeokkyu":"권혁규","sonheungmin":"손흥민","heungminson":"손흥민","leekangin":"이강인","kanginlee":"이강인","kimminjae":"김민재","minjaekim":"김민재","hwangheechan":"황희찬","heechanhwang":"황희찬","hwanginbeom":"황인범","inbeomhwang":"황인범","yangminhyeok":"양민혁","minhyeokyang":"양민혁","ohhyeongyu":"오현규","hyeongyuoh":"오현규","leejaesung":"이재성","jaesunglee":"이재성","baejunho":"배준호","junhobae":"배준호","leehanbeom":"이한범","hanbeomlee":"이한범","eomjisung":"엄지성","jisungeom":"엄지성","kimminsu":"김민수","minsukim":"김민수","yanghyunjun":"양현준","hyunjunyang":"양현준","paikseungho":"백승호","seunghopaik":"백승호","choguesung":"조규성","guesungcho":"조규성","honghyunseok":"홍현석","hyunseokhong":"홍현석","castropjens":"옌스 카스트로프","leeyoungjun":"이영준","youngjunlee":"이영준","kimyegeon":"김예건","yegeonkim":"김예건","seolyoungwoo":"설영우","youngwooseol":"설영우","songminkyu":"송민규","minkyusong":"송민규","gaziantepfk":"가지안테프","fczurich":"취리히","lask":"라스크","eintrachtbraunschweig":"브라운슈바이크","herthabsc":"헤르타 베를린","casapiaac":"카사 피아","estreladaamadora":"에스트렐라 아마도라","samsunspor":"삼순스포르","wurzburgerkickers":"뷔르츠부르크","fckobenhavn":"코펜하겐","westbromwichalbion":"웨스트브로미치","charltonathletic":"찰턴 애슬레틱","hibernian":"히버니언","portsmouth":"포츠머스","stokecity":"스토크 시티","academicoviseu":"아카데미쿠 비제우","alemanniaaachen":"알레마니아 아헨","altach":"알타흐","amedsportif":"아메드","bochum":"보훔","borussiamonchengladbach":"묀헨글라트바흐","braga":"브라가","darmstadt":"다름슈타트","fcdallas":"댈러스","fcheidenheim":"하이덴하임","famalicao":"파말리캉","freiburg":"프라이부르크","fulhamu21":"풀럼 U21","grazerak":"그라처 AK","hamburgersv":"함부르크","hoffenheimii":"호펜하임 2군","houstondynamofc":"휴스턴 다이너모","isparta32spor":"으스파르타 32","kasimpasa":"카슴파샤","konyaspor":"코니아스포르","lagalaxy":"로스앤젤레스 갤럭시","losangelesfc":"로스앤젤레스 FC","mafra":"마프라","mainz05":"마인츠","paderborn":"파더보른","rbleipzig":"라이프치히","realsaltlake":"레알 솔트레이크","ried":"리트","rioave":"히우 아브","salzburg":"잘츠부르크","stokecityu21":"스토크 시티 U21","sturmgraz":"슈투름 그라츠","sunderlandu21":"선덜랜드 U21","vancouverwhitecaps":"밴쿠버 화이트캡스","vfbstuttgart":"슈투트가르트","viktoriakoln1904":"빅토리아 쾰른","wsgtirol":"티롤","wehenwiesbaden":"베헨 비스바덴","wolfsbergerac":"볼프스베르크"}
 Object.assign(names,{
  motherwell:'마더웰',blackburn:'블랙번 로버스',ohleuven:'OH 뢰번',oudheverleeleuven:'OH 뢰번',
  kilmarnock:'킬마녹',sportingcharleroi:'스포르팅 샤를루아',wolves:'울버햄프턴',
  aberdeen:'애버딘',hearts:'하츠',heartofmidlothian:'하츠',stjohnstone:'세인트 존스턴',
  dundeeunited:'던디 유나이티드',dundeefc:'던디 FC',preston:'프레스턴 노스 엔드',westham:'웨스트햄',
  hajduksplit:'하이두크 스플리트',trabzonspor:'트라브존스포르',uniaodeleiria:'우니앙 레이리아',luzern:'루체른'
 })
 const aliases={'아스날':'아스널','머더웰':'마더웰','블랙번':'블랙번 로버스','샤를루아':'스포르팅 샤를루아'}
 window.ccKo44=value=>{
  if(typeof value==='string'&&Object.hasOwn(aliases,value))return aliases[value]
  if(typeof value!=='string'||/[가-힣]/.test(value))return value
  const k=value.normalize('NFD').toLowerCase().replaceAll('ı','i').replaceAll('ø','o').replace(/[^a-z0-9]/g,'')
  return Object.hasOwn(names,k)?names[k]:value
 }
})()
// Localize player fields only. Original provider strings remain available for search and record matching.
;(()=>{
 const syllables={"ahn":"안","an":"안","ah":"아","bae":"배","baek":"백","back":"백","bak":"박","been":"빈","beom":"범","bin":"빈","bit":"빛","bo":"보","bon":"본","bong":"봉","bu":"부","bum":"범","byeon":"변","byeong":"병","byong":"병","byun":"변","byung":"병","cha":"차","chae":"채","chai":"채","chan":"찬","chang":"창","cheol":"철","cheon":"천","cheong":"청","chi":"치","cho":"조","choe":"최","choi":"최","chong":"종","chu":"추","chul":"철","chung":"정","da":"다","dae":"대","dam":"담","dan":"단","deok":"덕","do":"도","dong":"동","doo":"두","du":"두","dug":"덕","duk":"덕","eo":"어","eom":"엄","eon":"언","eui":"의","eun":"은","eung":"응","ga":"가","garam":"가람","geon":"건","geong":"경","geu":"그","geun":"근","gi":"기","gil":"길","go":"고","goh":"고","gong":"공","goo":"구","gook":"국","gu":"구","gue":"규","guk":"국","gun":"건","gwak":"곽","gwan":"관","gwang":"광","gwon":"권","gyeong":"경","gyu":"규","gyul":"결","gyun":"균","gyung":"경","ha":"하","hae":"해","hak":"학","ham":"함","han":"한","hee":"희","heo":"허","heon":"헌","her":"허","heung":"흥","ho":"호","hong":"홍","hoo":"후","hoon":"훈","hu":"후","hui":"희","hun":"훈","hwa":"화","hwan":"환","hwang":"황","hwi":"휘","hye":"혜","hyeok":"혁","hyeon":"현","hyeong":"형","hyeop":"협","hyo":"효","hyuck":"혁","hyuk":"혁","hyun":"현","hyung":"형","ik":"익","il":"일","in":"인","ja":"자","jae":"재","jang":"장","je":"제","jee":"지","jegal":"제갈","jei":"제","jeon":"전","jeong":"정","ji":"지","jick":"직","jih":"지","jik":"직","jin":"진","jo":"조","jong":"종","joo":"주","joon":"준","ju":"주","jun":"준","jung":"정","ka":"가","kang":"강","keon":"건","keun":"근","ki":"기","kim":"김","ko":"고","koo":"구","kook":"국","ku":"구","kun":"건","kwak":"곽","kwan":"관","kwang":"광","kwon":"권","kyeong":"경","kyo":"교","kyoung":"경","kyu":"규","kyum":"겸","kyun":"균","kyung":"경","lee":"이","lim":"임","lok":"록","ma":"마","maeng":"맹","man":"만","min":"민","mo":"모","moo":"무","mook":"묵","moon":"문","mu":"무","muk":"묵","mul":"물","mun":"문","myeong":"명","myong":"명","myung":"명","na":"나","nam":"남","no":"노","noh":"노","oh":"오","on":"온","ouk":"욱","paik":"백","park":"박","pil":"필","pyo":"표","pyung":"평","rae":"래","rak":"락","ram":"람","rao":"라오","ri":"리","rim":"림","ro":"로","roh":"노","rok":"록","ryeol":"열","ryu":"류","ryul":"률","ryun":"륜","san":"산","sang":"상","se":"세","seo":"서","seok":"석","seol":"설","seon":"선","seong":"성","seop":"섭","seul":"슬","seung":"승","shin":"신","si":"시","sik":"식","sim":"심","sin":"신","sol":"솔","son":"손","song":"송","soo":"수","soon":"순","su":"수","sub":"섭","suk":"석","sun":"선","sung":"성","tae":"태","taek":"택","ueom":"엄","ug":"욱","ui":"의","uk":"욱","um":"엄","un":"운","ung":"웅","wan":"완","wang":"왕","whan":"환","wi":"위","won":"원","woo":"우","wook":"욱","woon":"운","woong":"웅","woung":"웅","wu":"우","ya":"야","yang":"양","ye":"예","yeo":"여","yeol":"열","yeom":"염","yeon":"연","yeong":"영","yeop":"엽","yeung":"영","yi":"이","yo":"요","yong":"용","yoo":"유","yoon":"윤","you":"유","young":"영","yu":"유","yueng":"영","yuk":"육","yul":"율","yun":"윤","gyeol":"결","youl":"열","nil":"닐","neung":"능","yool":"율","uh":"어"}
 const words={"david":"다비드","daniel":"다니엘","lucas":"루카스","carlos":"카를로스","kevin":"케빈","lorenzo":"로렌초","pablo":"파블로","thomas":"토마스","matteo":"마테오","el":"엘","de":"데","diego":"디에고","gabriel":"가브리엘","hugo":"위고","patrick":"파트리크","matheus":"마테우스","luca":"루카","james":"제임스","alex":"알렉스","christian":"크리스티안","juan":"후안","joao":"주앙","fernandez":"페르난데스","florian":"플로리안","adam":"아담","martin":"마르틴","jose":"호세","garcia":"가르시아","ryan":"라이언","ben":"벤","alvaro":"알바로","miguel":"미겔","enzo":"엔소","marco":"마르코","dani":"다니","alexander":"알렉산더","jonathan":"조너선","silva":"실바","rodriguez":"로드리게스","mohamed":"모하메드","benjamin":"벤자민","paul":"폴","marc":"마르크","robin":"로빈","martinez":"마르티네스","rodrigo":"로드리고","anthony":"앤서니","luis":"루이스","pedro":"페드루","samuel":"사무엘","victor":"빅토르","bruno":"브루누","alessandro":"알레산드로","sebastian":"세바스티안","jack":"잭","tim":"팀","noah":"노아","jan":"얀","dominik":"도미니크","antonio":"안토니오","federico":"페데리코","manuel":"마누엘","perez":"페레스","nicolas":"니콜라스","van":"판","ivan":"이반","nicolo":"니콜로","junior":"주니오르","jr":"주니오르","joseph":"조지프","tom":"톰","felix":"펠릭스","alejandro":"알레한드로","lopez":"로페스","fofana":"포파나","alberto":"알베르토","mamadou":"마마두","mikel":"미켈","nathan":"네이선","justin":"저스틴","andrea":"안드레아","john":"존","oliver":"올리버","mattia":"마티아","arthur":"아르투르","lukas":"루카스","ethan":"이선","suzuki":"스즈키","chris":"크리스","emmanuel":"에마뉘엘","cristian":"크리스티안","angel":"앙헬","gonzalez":"곤살레스","jon":"욘","costa":"코스타","unai":"우나이","igor":"이고르","javi":"하비","nico":"니코","santiago":"산티아고","nikola":"니콜라","mario":"마리오","stefan":"슈테판","santos":"산투스","edoardo":"에도아르도","di":"디","michael":"마이클","camara":"카마라","william":"윌리엄","max":"막스","luke":"루크","fernandes":"페르난데스","marvin":"마르빈","jorge":"호르헤","diaz":"디아스","sergio":"세르히오","gomez":"고메스","luka":"루카","diallo":"디알로","simon":"시몬","bryan":"브라이언","tomas":"토마스","tiago":"티아구","lewis":"루이스","elias":"엘리아스","harry":"해리","coulibaly":"쿨리발리","josh":"조시","ibrahim":"이브라힘","jordan":"조던","louis":"루이","george":"조지","mark":"마크","liam":"리암","philipp":"필리프","maximilian":"막시밀리안","yuta":"유타","romero":"로메로","le":"르","eric":"에릭","lamine":"라민","iker":"이케르","giorgi":"기오르기","sanchez":"산체스","moussa":"무사","leo":"레오","marko":"마르코","omar":"오마르","aaron":"애런","abdoulaye":"압둘라예","axel":"악셀","diogo":"디오구","davide":"다비데","albert":"알베르트","aleksandar":"알렉산다르","marcus":"마커스","francesco":"프란체스코","jeremy":"제레미","fabio":"파비오","tommaso":"토마소","jay":"제이","simone":"시모네","giovanni":"조반니","sam":"샘","frank":"프랑크","djibril":"지브릴","arteta":"아르테타","raya":"라야","kepa":"케파","arrizabalaga":"아리사발라가","illan":"일란","meslier":"멜리에","saliba":"살리바","cristhian":"크리스티안","mosquera":"모스케라","white":"화이트","piero":"피에로","hincapie":"인카피에","jurrien":"위리엔","timber":"팀버르","ezri":"에즈리","konsa":"콘사","riccardo":"리카르도","calafiori":"칼라피오리","odegaard":"외데고르","declan":"데클런","rice":"라이스","zubimendi":"수비멘디","nwaneri":"은와네리","martinelli":"마르티넬리","trossard":"트로사르","kai":"카이","havertz":"하베르츠","gyokeres":"요케레스","viktor":"빅토르","jesus":"제주스","madueke":"마두에케","noni":"노니","ochoa":"오초아","saka":"사카","bukayo":"부카요","eze":"에제","eberechi":"에베레치","gordon":"고든","guler":"귈러","arda":"아르다","carvajal":"카르바할","vinicius":"비니시우스","rodrygo":"호드리구","jude":"주드","bellingham":"벨링엄","messi":"메시","ronaldo":"호날두","mbappe":"음바페","musiala":"무시알라","haaland":"홀란","yamal":"야말","neymar":"네이마르","salah":"살라","kane":"케인","courtois":"쿠르투아","thibaut":"티보","virgil":"버질","dijk":"데이크","szoboszlai":"소보슬러이","mac":"맥","allister":"알리스터","alexis":"알렉시스","alisson":"알리송","becker":"베케르","lewandowski":"레반도프스키","robert":"로베르트","modric":"모드리치","endrick":"엔드리크","rudiger":"뤼디거","valverde":"발베르데","kylian":"킬리안","lionel":"리오넬","erling":"엘링","cristiano":"크리스티아누","ousmane":"우스만","dembele":"뎀벨레","doue":"두에","desire":"데지레","hakimi":"하키미","achraf":"아슈라프","ramos":"라모스","kimmich":"키미히","joshua":"조슈아","neuer":"노이어","sane":"자네","davies":"데이비스","alvarez":"알바레스","julian":"훌리안","cherki":"셰르키","rayan":"라얀","bradley":"브래들리","connor":"코너","andy":"앤디","robertson":"로버트슨","frimpong":"프림퐁","isak":"이사크","joel":"조엘","curtis":"커티스","jones":"존스","cody":"코디","gakpo":"각포","darwin":"다르윈","nunez":"누녜스","wirtz":"비르츠","pep":"펩","guardiola":"과르디올라","rodri":"로드리","foden":"포든","phil":"필","bernardo":"베르나르두","ruben":"후벵","dias":"디아스","stones":"스톤스","grealish":"그릴리시","doku":"도쿠","erik":"에릭","matt":"매트","mason":"메이슨","mount":"마운트","maguire":"매과이어","casemiro":"카세미루","garnacho":"가르나초","rashford":"래시퍼드","amad":"아마드","mainoo":"마이누","kobbie":"코비","cunha":"쿠냐","mazraoui":"마즈라위","dalot":"달로트","shaw":"쇼","sesko":"셰슈코","brent":"브렌트","kyle":"카일","walker":"워커","reece":"리스","caicedo":"카이세도","moises":"모이세스","neto":"네투","jackson":"잭슨","palmer":"파머","cole":"콜","sancho":"산초","jadon":"제이든","sterling":"스털링","richarlison":"히샬리송","maddison":"매디슨","solanke":"솔란케","dominic":"도미닉","kulusevski":"쿨루셉스키","micky":"미키","ven":"벤","der":"더","den":"더","bayern":"바이에른","las":"라스","la":"라","del":"델","da":"다","dos":"두스","du":"뒤","al":"알","abdul":"압둘","lautaro":"라우타로","paz":"파스","matias":"마티아스","soule":"소울레","nick":"니크","woltemade":"볼테마데","oyarzabal":"오야르사발","jeff":"제프","ekhator":"에카토르","pascal":"파스칼","gross":"그로스","serhou":"세루","guirassy":"기라시","aleix":"알레이시","christopher":"크리스토퍼","nkunku":"은쿤쿠","clauss":"클로스","anastasios":"아나스타시오스","douvikas":"두비카스","akito":"아키토","baena":"바에나","randal":"랑달","kolo":"콜로","muani":"무아니","frizzo":"프리조","euller":"에울레르","serafim":"세라핌","cesinha":"세징야","leonard":"레오나르드","pllana":"플라나","valdivia":"발디비아","carles":"카를레스","gil":"힐","biel":"비엘","motoki":"모토키","nagakura":"나가쿠라","johan":"요한","manzambi":"만잠비","oliveira":"올리베이라","suarez":"수아레스","guilherme":"길례르메","augusto":"아우구스투","evander":"에반데르","ferreira":"페레이라","anders":"안데르스","dreyer":"드레이어","rafael":"하파엘","marcinho":"마르시뉴","nmecha":"은메차","matanovic":"마타노비치","noel":"노엘","futkeu":"푸트케우","hlozek":"흘로제크","zachary":"재커리","athekame":"아테카메","soma":"소마","anzai":"안자이","grimaldo":"그리말도","alphadjo":"알파조","cisse":"시세","pulisic":"풀리식","morgan":"모건","rogers":"로저스","belloumi":"벨루미","caci":"카시","said":"사이드","mala":"말라","fisnik":"피스니크","asllani":"아슬라니","forbs":"포르브스","fabian":"파비안","ruiz":"루이스","kamory":"카모리","doumbia":"둠비아","marcelo":"마르셀루","yan":"얀","diomande":"디오망데","valles":"바예스","georges":"조르주","mikautadze":"미카우타제","gustav":"구스타브","isaksen":"이삭센","moreira":"모레이라","gibbs":"깁스","renato":"헤나투","flekken":"플레컨","maza":"마자","grull":"그륄","olaitan":"올라이탄","jeffrey":"제프리","lange":"랑어","corentin":"코랑탱","tolisso":"톨리소","szymanski":"시만스키","gessime":"게심","yassine":"야신","yoshio":"요시오","koizumi":"고이즈미","tatsuya":"다쓰야","ito":"이토","ludwigson":"루드빅손","negueba":"네게바","iredale":"이레데일","adriel":"아드리엘","ba":"바","loua":"루아","giacomo":"자코모","calo":"칼로","fares":"파레스","ghedjemis":"게제미스","kvernadze":"크베르나제","vitinha":"비티냐","iliman":"일리만","ndiaye":"은디아예","mina":"미나","denisson":"데니손","lamas":"라마스","denis":"드니","bouanga":"부앙가","senny":"세니","mayulu":"마율루","casseres":"카세레스","yuki":"유키","ceara":"세아라","takuro":"다쿠로","kaneko":"가네코","yasuto":"야스토","wakizaka":"와키자카","boulaye":"불라예","dia":"디아","kristoffer":"크리스토페르","zachariassen":"자카리아센","tjaronn":"차론","chery":"체리","merino":"메리노","guimaraes":"기마랑이스","myles":"마일스","skelly":"스켈리","christos":"흐리스토스","tzolis":"촐리스","dowman":"다우먼","brad":"브래드","ansu":"안수","fati":"파티","sergi":"세르지","torres":"토레스","ferran":"페란","gavi":"가비","balde":"발데","araujo":"아라우호","ronald":"로날드","frenkie":"프렝키","jong":"용","raphinha":"하피냐","pedri":"페드리","cubarsi":"쿠바르시","olmo":"올모","pau":"파우","saul":"사울","kounde":"쿤데","jules":"쥘","szczesny":"슈체스니","wojciech":"보이치에흐","jamal":"자말","alphonso":"알폰소","upamecano":"우파메카노","dayot":"다요","gnabry":"그나브리","serge":"세르주","olise":"올리세","liverpool":"리버풀","sadio":"사디오","mane":"마네","raphael":"하파엘","marquinhos":"마르키뉴스","kvaratskhelia":"크바라츠헬리아","khvicha":"흐비차","donnarumma":"돈나룸마","gianluigi":"잔루이지","pacho":"파초","mendes":"멘데스","nuno":"누누","neves":"네베스","gregor":"그레고어","gregory":"그레고리","belotti":"벨로티","immobile":"임모빌레","ciro":"치로","bremer":"브레메르","griezmann":"그리에즈만","antoine":"앙투안","militao":"밀리탕","eder":"에데르","alaba":"알라바","carlo":"카를로","ancelotti":"안첼로티","arne":"아르네","slot":"슬롯","hans":"한스","hansi":"한지","flick":"플리크","vincent":"뱅상","kompany":"콩파니","xabi":"사비","alonso":"알론소","tottenham":"토트넘","calvert":"칼버트","lewin":"루인","leao":"레앙","jaidon":"제이든","cuenca":"쿠엥카","keane":"킨","potter":"포터","mateta":"마테타","jean":"장","philippe":"필리프","trevoh":"트레보","chalobah":"찰로바","koulibaly":"쿨리발리","randall":"랜들","koroma":"코로마","jake":"제이크","evans":"에번스","smyth":"스미스","cameron":"캐머런","wilson":"윌슨","burrowes":"버로스","charlie":"찰리","cummins":"커민스","magennis":"매기니스","taylor":"테일러","perry":"페리","gibson":"깁슨","mitchell":"미첼","clark":"클라크","mccormick":"매코믹","archie":"아치","callum":"캘럼","marshall":"마셜","jamie":"제이미","donley":"돈리","olley":"올리","xavier":"자비에","stewart":"스튜어트","cian":"키언","stephen":"스티븐","mclaughlin":"매클로플린","brown":"브라운","matty":"매티","jacob":"제이컵","jalen":"제일런","byers":"바이어스","forrester":"포레스터","harvey":"하비","rodgers":"로저스","mcjannet":"맥재닛","kavanagh":"캐버나","andrews":"앤드루스","cook":"쿡","cj":"시제이","hamilton":"해밀턴","yates":"예이츠","bowler":"볼러","bradshaw":"브래드쇼","austerfield":"오스터필드","spence":"스펜스","stokes":"스토크스","karl":"칼","darlow":"달로","heaton":"히턴","dermot":"더멋","fletcher":"플레처","tyler":"타일러","shea":"셰이","lacey":"레이시","woodman":"우드먼","conor":"코너","tsimikas":"치미카스","mcconnell":"매코널","rio":"리오","ngumoha":"응구모하","mcaidoo":"매카두","brandon":"브랜던","gallagher":"갤러거","bergvall":"베리발","williams":"윌리엄스","barnett":"바넷","sharman":"셔먼","lowe":"로","mike":"마이크","penders":"펜더르스","wesley":"웨슬리","lacroix":"라크루아","henderson":"헨더슨","geovany":"지오바니","quenda":"켄다","jarell":"자렐","quansah":"콴사","reitz":"라이츠","henrichs":"헨릭스","mbangula":"음방굴라","gregoritsch":"그레고리치","gabrielloni":"가브리엘로니","kubo":"구보","guillen":"기옌","rohr":"로어","vaz":"바스","tino":"티노","joey":"조이","owen":"오언","smith":"스미스","jason":"제이슨","cooper":"쿠퍼","hill":"힐","hall":"홀","dean":"딘","graham":"그레이엄","steven":"스티븐","steve":"스티브","scott":"스콧","matthew":"매슈","andrew":"앤드루","hughes":"휴스","young":"영","reed":"리드","foster":"포스터","thompson":"톰슨","benson":"벤슨","holmes":"홈스","robinson":"로빈슨","harrison":"해리슨","mills":"밀스","edwards":"에드워즈","murphy":"머피","sullivan":"설리번","nathaniel":"너새니얼","parker":"파커","watkins":"왓킨스","woods":"우즈","meyer":"마이어","schmidt":"슈미트","stein":"슈타인","schneider":"슈나이더","schmitt":"슈미트","wagner":"바그너","hoffmann":"호프만","schuster":"슈스터","kraus":"크라우스","baumann":"바우만","muller":"뮐러","mats":"마츠","timothy":"티머시","clarke":"클라크","tony":"토니","javier":"하비에르","raul":"라울","andres":"안드레스","giuseppe":"주세페","julio":"훌리오","ricardo":"히카르두","rasmus":"라스무스","henry":"헨리","turner":"터너"}
 const known={"hojaelee":"이호재","hyunjulee":"이현주","hwanguijo":"황의조","leeseungjoon":"이승준","leetaeseok":"이태석","leekanghee":"이강희","sangbinjeong":"정상빈","keeheekim":"김기희","jeongwooyeong":"정우영","kimjisoo":"김지수","hyeokkyukwon":"권혁규","erlinghaaland":"엘링 홀란","evanilson":"에바니우송","nicolasjackson":"니콜라 잭슨","olimcburnie":"올리 맥버니","thiernobarry":"티에르노 배리","brunofernandes":"브루누 페르난데스","dominiccalvertlewin":"도미닉 칼버트루인","patrikschick":"파트리크 시크","harrykane":"해리 케인","niclasfullkrug":"니클라스 퓔크루크","antonionusa":"안토니오 누사","michaelolise":"마이클 올리세","younesebnoutalib":"유네스 에브누탈리브","fabianrieder":"파비안 리더","raphinha":"하피냐","lamineyamal":"라민 야말","kylianmbappe":"킬리안 음바페","ferminlopez":"페르민 로페스","yassirzabiri":"야시르 자비리","ardaguler":"아르다 귈러","alexberenguer":"알렉스 베렝게르","donyellmalen":"도니얼 말런","gustavovarela":"구스타보 바렐라","nikolakrstovic":"니콜라 크르스토비치","marcusthuram":"마르쿠스 튀랑","tijjaninoslin":"티자니 노슬린","adrienrabiot":"아드리앵 라비오","mattiazaccagni":"마티아 자카니","aminegouiri":"아민 구이리","florianthauvin":"플로리안 토뱅","lassinesinayoko":"라신 시나요코","estebanlepaul":"에스테반 르폴","elyewahi":"엘리 와히","caspertengstedt":"카스페르 텡스테트","ferrantorres":"페란 토레스","mohamedsalah":"모하메드 살라","ousmanedembele":"우스만 뎀벨레","colepalmer":"콜 파머","florianwirtz":"플로리안 비르츠","alexanderisak":"알렉산데르 이사크","bukayosaka":"부카요 사카","judebellingham":"주드 벨링엄","pedri":"페드리","viniciusjunior":"비니시우스 주니오르","kevindebruyne":"케빈 더 브라위너","cristianoronaldo":"크리스티아누 호날두","jamalmusiala":"자말 무시알라","lionelmessi":"리오넬 메시","sonheungmin":"손흥민","heungminson":"손흥민","leekangin":"이강인","kanginlee":"이강인","kimminjae":"김민재","minjaekim":"김민재","hwangheechan":"황희찬","heechanhwang":"황희찬","hwanginbeom":"황인범","inbeomhwang":"황인범","yangminhyeok":"양민혁","minhyeokyang":"양민혁","ohhyeongyu":"오현규","hyeongyuoh":"오현규","leejaesung":"이재성","jaesunglee":"이재성","baejunho":"배준호","junhobae":"배준호","leehanbeom":"이한범","hanbeomlee":"이한범","eomjisung":"엄지성","jisungeom":"엄지성","kimminsu":"김민수","minsukim":"김민수","yanghyunjun":"양현준","hyunjunyang":"양현준","paikseungho":"백승호","seunghopaik":"백승호","choguesung":"조규성","guesungcho":"조규성","honghyunseok":"홍현석","hyunseokhong":"홍현석","jenscastrop":"옌스 카스트로프","castropjens":"옌스 카스트로프","leeyoungjun":"이영준","youngjunlee":"이영준","kimyegeon":"김예건","yegeonkim":"김예건","seolyoungwoo":"설영우","youngwooseol":"설영우","songminkyu":"송민규","minkyusong":"송민규","alyssonedward":"알리송 에드워드","yagocariello":"야고","mendergarcia":"멘데르 가르시아","bryanlinssen":"브리안 린선","leoceara":"레오 세아라","parkjanghangyeol":"박장한결","kimdonghyun":"김동현","davidraya":"다비드 라야","martinodegaard":"마르틴 외데고르","brunoguimaraes":"브루누 기마랑이스","virgilvandijk":"버질 판데이크","frenkiedejong":"프렝키 더 용","mickyvandeven":"미키 판더펜","matheusoliveirasantos":"마테우스","donggyeonglee":"이동경","patrickschick":"파트리크 시크","takumiminamino":"미나미노 다쿠미","kaorumitoma":"미토마 가오루","takefusakubo":"구보 다케후사","wataruendo":"엔도 와타루","khalidnoureddine":"칼리드 누레딘","khalid":"칼리드","tetomartin":"테토 마르틴","alexcano":"알렉스 카노","youssefzayzoun":"유세프 자이준","marcelsgro":"마르셀 스그로","carloslopez":"카를로스 로페스","adriapadillo":"아드리아 파디요","joanmascaro":"조안 마스카로","alexpastor":"알렉스 파스토르","rafarodriguez":"라파 로드리게스","flavioribeiro":"플라비우 히베이루","matthijsdeligt":"마테이스 더 리흐트","mateokovacic":"마테오 코바치치","mikemaignan":"마이크 메냥","jeremiefrimpong":"제레미 프림퐁","kojimiyoshi":"미요시 고지","xavisimons":"사비 시몬스","michaelgregoritsch":"미하엘 그레고리치","jonathanburkardt":"요나탄 부르카르트","douglasluiz":"도글라스 루이스","joshuakimmich":"요주아 키미히","jensodgaard":"옌스 오고르","jackfletcher":"잭 플레처","lucasbergvall":"루카스 베리발","mykhaylomudryk":"미하일로 무드리크","wilsonodobert":"윌송 오도베르","joshwilsonesbrand":"조시 윌슨에스브랜드","joaopedro":"주앙 페드루","federicobernardeschi":"페데리코 베르나르데스키","nicopaz":"니코 파스","gabrieljesus":"가브리에우 제주스","pierohincapie":"피에로 인카피에","martinzubimendi":"마르틴 수비멘디","vitezslavjaros":"비테슬라프 야로시","williamsaliba":"윌리엄 살리바","mikelarteta":"미켈 아르테타","pepguardiola":"펩 과르디올라","mikependers":"마이크 펜더르스","davidbeckham":"데이비드 베컴"}
 const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[ıİ]/g,'i').replace(/ø/g,'o').replace(/ß/g,'ss').replace(/[đð]/g,'d').replace(/ł/g,'l').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/þ/g,'th')
 const surnames=new Set('ahn an bae baek back bak byeon byun cha chang cheon cho choe choi chu chung eom gi go goh gu gwak gwon ha ham han heo her hong hwang jang jegal jeon jeong ji jin jo joo ju jung kang ki kim ko koo ku kwak kwon lee lim ma maeng min mo moon mun na nam no noh oh paik park rim ro roh ryu seo seol shin sim sin son song sung um wang yang yeo yeom yi yoo yoon you yu yun'.split(' '))
 function korean(s){
  const parts=s.split(/\s+/)
  if(parts.length===3&&!surnames.has(parts[0])&&surnames.has(parts[2]))parts.unshift(parts.pop())
  if(parts.length===2&&parts[0].includes('-'))parts.reverse()
  if(!surnames.has(parts[0]))return
  const split=parts.slice(1).join('-').split('-')
  if(split.length>2||!split.every(v=>Object.hasOwn(syllables,v)))return
  return [parts[0],...split].map(v=>syllables[v]).join('')
 }
 // Approximate unlisted names with Korean syllable blocks, retaining initials and word boundaries.
 const vowels={a:0,e:5,i:20,o:8,u:13,y:20,ya:2,yo:12,yu:17,ye:7,wa:9,we:15,wi:16,wo:14,ae:1,ee:20,oo:13,ou:13,ie:20,eu:18,au:8}
 const lead={b:7,c:15,d:3,f:17,g:0,h:18,j:12,k:15,l:5,m:6,n:2,p:17,q:15,r:5,s:9,t:16,v:7,w:11,x:9,z:12,'':11,ch:14,sh:9}
 const finals={m:16,n:4,l:8,ng:21,k:1,p:17}
 const initials='에이 비 시 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 아르 에스 티 유 브이 더블유 엑스 와이 제트'.split(' ')
 function spell(raw){
  if(Object.hasOwn(words,raw))return words[raw]
  if(raw.length===1)return initials[raw.charCodeAt(0)-97]
  let s=raw.replace(/ll$/,'l').replace(/sch/g,'sh').replace(/ph/g,'f').replace(/th/g,'t').replace(/ck/g,'k').replace(/qu/g,'k').replace(/ce/g,'se').replace(/ci/g,'si').replace(/x/g,'ks').replace(/([bcdfghjkmnpqrstvz])\1/g,'$1')
  let out=''
  const vowel=()=>Object.hasOwn(vowels,s.slice(0,2))?s.slice(0,2):Object.hasOwn(vowels,s[0])?s[0]:''
  while(s){
   let c=''
   if(!vowel()){
    c=/^(sh|ch)/.test(s)?s.slice(0,2):s[0]
    s=s.slice(c.length)
   }
   let v=vowel(),f=0
   if(v){
    s=s.slice(v.length)
    if(c==='sh')v=({a:'ya',o:'yo',u:'yu',e:'ye'})[v]||v
    const last=s.startsWith('ng')&&!/[aeiouy]/.test(s[2]||'')?'ng':s[0]
    if(Object.hasOwn(finals,last)&&!/[aeiouy]/.test(s[last.length]||'')&&!(last==='n'&&s[1]==='g')){
     f=finals[last];s=s.slice(last.length)
    }
   }else v=c==='ch'||c==='sh'?'i':'eu'
   const initial=lead[c]??11
   if(c==='l'&&out&&(out.charCodeAt(out.length-1)-44032)%28===0)out=out.slice(0,-1)+String.fromCharCode(out.charCodeAt(out.length-1)+8)
   out+=String.fromCharCode(44032+(initial*21+vowels[v])*28+f)
  }
  return out
 }
 window.ccPlayerName=value=>{
  if(typeof value!=='string'||document.documentElement.lang.startsWith('en')||!/[a-zA-ZÀ-ž]/.test(value))return value
  const raw=fold(value.trim()),key=raw.replace(/[^a-z0-9]/g,'')
  if(Object.hasOwn(known,key))return known[key]
  const alias=window.ccKo44(value)
  if(alias!==value&&/[가-힣]/.test(alias))return alias
  return korean(raw)||raw.replace(/[a-z]+/g,spell).replace(/[.’'-]/g,'').replace(/\s+/g,' ').trim()
 }
})()

;(() => {
  'use strict'
  const root=document.documentElement
  const theme=()=>{
    try {
      const value=localStorage.getItem('theme')
      if(value==='light'||value==='dark')return value
    }catch{}
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'
  }
  root.dataset.theme=theme()
  // Detail documents share one header. The plain links remain usable if this script fails.
  const bookMenu=document.querySelector('#book99 > nav')
  if(bookMenu){
    const center=document.createElement('a')
    center.href='/players/season/'
    center.textContent='데이터센터'
    bookMenu.append(center)
  }
  const fallback=document.getElementById('cc-fallback')
  if (fallback) {
    const fragment=document.createElement('template')
    fragment.innerHTML=`<header id="cc-head"><div class="topbar">
  <a href="/" class="logo" aria-label="축구창고 홈"><img src="/logo-clear.png" width="624" height="168" alt="축구창고"></a>
  <div class="cc-actions">
    <div id="gs-wrap"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="gsearch" autocomplete="off" aria-label="선수·경기·도구 검색" placeholder="선수·경기·도구 검색" aria-controls="gs-out" aria-expanded="false"><div id="gs-out" hidden></div></div>
    <div class="settings"><button type="button" id="settings-toggle" aria-label="화면 설정" aria-controls="settings-panel" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg></button>
    <div id="settings-panel" hidden><button type="button" data-theme-choice="light">화이트 모드</button><button type="button" data-theme-choice="dark">블랙 모드</button></div></div>
  </div>
</div></header>
<nav aria-label="주요 메뉴" id="main-navigation"><div class="cc-scroll"><ul><li><a href="/" data-nav="home">홈</a></li><li><a href="/#intl" data-nav="intl">해외축구</a></li><li><a href="/#domestic" data-nav="domestic">국내축구</a></li><li><a href="/#national" data-nav="national">국가대표</a></li><li><a href="/#transfer" data-nav="transfer">이적시장</a></li><li><a href="/#matches" data-nav="matches">일정·순위</a></li><li><a href="/players/korean/" data-nav="players">해외파</a></li><li><a href="/news/" data-nav="news">뉴스</a></li><li><a href="/tools/" data-nav="tools">게임·도구</a></li><li><a href="/teams/" data-nav="teams">구단 찾기</a></li></ul></div></nav>
<nav aria-label="모바일 메뉴" id="sg-bottomnav"><a href="/" data-nav="home"><span>홈</span></a><a href="/#matches" data-nav="matches"><span>일정·순위</span></a><a href="/players/korean/" data-nav="players"><span>해외파</span></a><a href="/news/" data-nav="news"><span>뉴스</span></a><a href="/tools/" data-nav="tools"><span>게임·도구</span></a></nav>`
    const section=fallback.dataset.section
    for(const link of fragment.content.querySelectorAll('a[data-nav]')){
      if(link.dataset.nav===section){
        link.classList.add('on')
        link.setAttribute('aria-current','page')
      }
    }
    fallback.replaceWith(fragment.content)
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const $=id=>document.getElementById(id)
    const menu=$('main-navigation')
    if(!menu)return
    const scroller=menu.querySelector('.cc-scroll')
    const reveal=()=>{
      const current=menu.querySelector('a[aria-current="page"]')
      if(!current)return
      const rect=current.getBoundingClientRect(),area=scroller.getBoundingClientRect()
      if(rect.left<area.left || rect.right>area.right)scroller.scrollLeft+=rect.left-area.left-(area.width-rect.width)/2
    }
    reveal()
    new MutationObserver(reveal).observe(menu,{attributes:true,subtree:true,attributeFilter:['aria-current']})
    window.addEventListener('resize',reveal)
    const home=document.body.classList.contains('cc-home')
    const sync=()=>{
      const mode=theme()
      if(home)window.applyTheme?.(mode)
      else root.dataset.theme=mode
      document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===mode)))
    }
    window.addEventListener('pageshow',e=>{if(e.persisted){sync();reveal()}})
    window.addEventListener('storage',e=>{if(e.key==='theme')sync()})
    bindSearch($('gsearch'),$('gs-out'),$('gs-wrap'))
    if(home)return
    // Directory pages retain their native catalog filter and settings controls.
    if(!$('catalog-search')){
      const toggle=$('settings-toggle'),panel=$('settings-panel')
      const show=visible=>{panel.hidden=!visible;toggle.setAttribute('aria-expanded',String(visible))}
      toggle.onclick=()=>show(panel.hidden)
      panel.querySelectorAll('button').forEach(b=>{
        b.onclick=()=>{
          const mode=b.dataset.themeChoice
          root.dataset.theme=mode
          try{localStorage.setItem('theme',mode)}catch{}
          for(const el of panel.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b))
          show(false)
          toggle.focus()
        }
      })
      sync()
      document.addEventListener('click',e=>{if(!e.target.closest('.settings'))show(false)})
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){show(false);toggle.focus()}})
    }
  })
  function bindSearch(input,out,wrap){
    if(!input||!out||!wrap)return
    input.placeholder=innerWidth<=370?'축구 검색':'선수·구단·경기 검색'
    input.setAttribute('aria-label','선수, 구단, 일정, 중계, 기록과 도구 검색')
    input.setAttribute('aria-controls',out.id)
    const placeholder=input.placeholder
    const key='cc.searchRecent.v1',frequentKey='cc.searchPlayers.v1'
    function frequent(){
      try{
        const stored=JSON.parse(localStorage.getItem(frequentKey))
        return enabled()&&Array.isArray(stored)?stored.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&x[0].length<=32&&Number.isSafeInteger(x[1])&&x[1]>0).slice(0,20):[]
      }catch{return []}
    }
    function rememberPlayer(name){
      if(!enabled()||!name)return
      const all=frequent(),score=all.find(([n])=>n===name)?.[1]||0
      try{localStorage.setItem(frequentKey,JSON.stringify([[name,score+1],...all.filter(([n])=>n!==name)].slice(0,20)))}catch{}
    }
    function enabled(){
      try{return JSON.parse(localStorage.getItem('cc.recent.v1'))?.enabled!==false}catch{return false}
    }
    function get(){
      try{
        const items=JSON.parse(localStorage.getItem(key))
        return enabled()&&Array.isArray(items)?items.filter(x=>typeof x==='string'&&x.length>0&&x.length<=60).slice(0,6):[]
      }catch{return []}
    }
    function save(items){
      try{
        if(items.length&&enabled())localStorage.setItem(key,JSON.stringify(items.slice(0,6)))
        else {localStorage.removeItem(key);localStorage.removeItem(frequentKey)}
      }catch{}
    }
    const make=(tag,text,cls)=>{
      const n=document.createElement(tag)
      if(text)n.textContent=text
      if(cls)n.className=cls
      if(tag==='button')n.type='button'
      return n
    }
    const viewport=window.visualViewport
    let frame=0,focusWidth=0,focusHeight=0
    const inset=side=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe68-'+side))||0
    const fit=()=>{
      frame=0
      const edit=document.activeElement?.matches('input:not([type=button],[type=checkbox],[type=radio]),textarea,[contenteditable=true]')
      const viewHeight=viewport?.height||innerHeight
      const sameWidth=Math.abs(innerWidth-focusWidth)<35
      const keyboard=edit&&(viewport?.scale||1)<=1.05&&Math.max(innerHeight,sameWidth?focusHeight:0)-viewHeight>105
      document.documentElement.classList.toggle('typing68',!!keyboard)
      if(out.hidden)return
      out.style.removeProperty('right')
      const rect=out.getBoundingClientRect()
      const left=inset('left')+6,right=document.documentElement.clientWidth-inset('right')-6
      const shift=Math.max(left-rect.left,Math.min(0,right-rect.right))
      if(shift)out.style.setProperty('right',((parseFloat(getComputedStyle(out).right)||0)-shift)+'px','important')
      const bar=document.getElementById('sg-bottomnav')
      const bottom=bar?.offsetHeight?bar.getBoundingClientRect().top:innerHeight-inset('bottom')
      const room=Math.floor(Math.min(bottom,viewHeight+(viewport?.offsetTop||0))-rect.top-8)
      const height=Math.max(68,Math.min(580,Math.floor(innerHeight*.62),room))
      out.style.setProperty('max-height',height+'px','important')
      out.classList.toggle('compact68',height<245)
      const filters=out.querySelector('.filters62')
      if(filters)out.style.scrollPaddingTop=filters.offsetHeight+'px'
    }
    const scheduleFit=()=>{if(!frame)frame=requestAnimationFrame(fit)}
    let submitted=''
    const open=flag=>{
      if(!flag)submitted=''
      out.hidden=!flag;input.setAttribute('aria-expanded',String(flag))
      if(flag)fit()
    }
    document.addEventListener('focusin',()=>{
      focusHeight=innerHeight;focusWidth=innerWidth;scheduleFit()
    })
    document.addEventListener('focusout',scheduleFit)
    for(const event of ['resize','orientationchange','pageshow'])window.addEventListener(event,scheduleFit)
    viewport?.addEventListener('resize',scheduleFit)
    viewport?.addEventListener('scroll',scheduleFit)
    window.addEventListener('online',()=>{
      if(!closed&&!out.hidden&&input.value.trim()&&(!window.ccSearchIndex||partial70)&&!pending){
        ready70=0
        load();draw()
      }
    })
    const marks={"arsenal":["ARS","#c3243a","#fff"],"atletico":["ATM","#c3243a","#fff"],"augsburg":["FCA","#c3243a","#fff"],"barcelona":["BAR","#152e57","#e4354c"],"bayern-munich":["FCB","#c3243a","#fff"],"besiktas":["BJK","#212935","#fff"],"birmingham-city":["BIR","#1653ad","#fff"],"celtic":["CEL","#078653","#fff"],"chelsea":["CHE","#1653ad","#fff"],"club-brugge":["CLU","#1957a1","#ffd643"],"gladbach":["BMG","#078653","#fff"],"grasshopper":["GCA","#1653ad","#fff"],"lafc":["LAFC","#212935","#fff"],"liverpool":["LIV","#c3243a","#fff"],"mainz-05":["M05","#c3243a","#fff"],"man-city":["MCI","#1979ad","#c1f0ff"],"man-utd":["MUN","#c3243a","#fff"],"midtjylland":["FCM","#23262f","#e02e47"],"nacional":["NAC","#f3f6f8","#1c3452"],"porto":["FCP","#1653ad","#fff"],"rangers":["RAN","#1653ad","#fff"],"real-madrid":["RMA","#f3f6f8","#1c3452"],"red-star-belgrade":["CZV","#c3243a","#fff"],"schalke-04":["S04","#1653ad","#fff"],"stoke-city":["STK","#c3243a","#fff"],"swansea-city":["SWA","#212935","#fff"],"tottenham":["TOT","#f3f6f8","#1c3452"],"westerlo":["WES","#ffd046","#1e252e"],"brighton":["BHA","#095546","#e6f4d3"],"brentford":["BRE","#095546","#e6f4d3"],"hull-city":["HUL","#095546","#e6f4d3"],"leeds":["LEE","#095546","#e6f4d3"],"aston-villa":["AVL","#095546","#e6f4d3"],"newcastle":["NEW","#095546","#e6f4d3"],"bournemouth":["BOU","#095546","#e6f4d3"],"everton":["EVE","#095546","#e6f4d3"],"nottingham-forest":["NFO","#095546","#e6f4d3"],"coventry":["COV","#095546","#e6f4d3"],"fulham":["FUL","#095546","#e6f4d3"],"sunderland":["SUN","#095546","#e6f4d3"],"ipswich":["IPS","#095546","#e6f4d3"],"crystal-palace":["CRY","#095546","#e6f4d3"],"real-betis":["BET","#095546","#e6f4d3"],"sevilla":["SEV","#095546","#e6f4d3"],"real-sociedad":["RSO","#095546","#e6f4d3"],"athletic-club":["ATH","#095546","#e6f4d3"],"villarreal":["VIL","#095546","#e6f4d3"],"alaves":["ALA","#095546","#e6f4d3"],"racing-santander":["RAC","#095546","#e6f4d3"],"deportivo":["DEP","#095546","#e6f4d3"],"osasuna":["OSA","#095546","#e6f4d3"],"espanyol":["ESP","#095546","#e6f4d3"],"rayo-vallecano":["RAY","#095546","#e6f4d3"],"valencia":["VAL","#095546","#e6f4d3"],"celta-vigo":["CEL","#095546","#e6f4d3"],"levante":["LEV","#095546","#e6f4d3"],"getafe":["GET","#095546","#e6f4d3"],"elche":["ELC","#095546","#e6f4d3"],"malaga":["MCF","#095546","#e6f4d3"],"dortmund":["DOR","#095546","#e6f4d3"],"leverkusen":["B04","#095546","#e6f4d3"],"freiburg":["SCF","#095546","#e6f4d3"],"leipzig":["RBL","#095546","#e6f4d3"],"frankfurt":["SGE","#095546","#e6f4d3"],"werder-bremen":["SVW","#095546","#e6f4d3"],"elversberg":["ELV","#095546","#e6f4d3"],"stuttgart":["VFB","#095546","#e6f4d3"],"koln":["KOE","#095546","#e6f4d3"],"hoffenheim":["TSG","#095546","#e6f4d3"],"hamburg":["HSV","#095546","#e6f4d3"],"paderborn":["SCP","#095546","#e6f4d3"],"union-berlin":["FCU","#095546","#e6f4d3"],"lazio":["LAZ","#095546","#e6f4d3"],"inter":["INT","#095546","#e6f4d3"],"ac-milan":["MIL","#095546","#e6f4d3"],"roma":["ROMA","#095546","#e6f4d3"],"como":["COMO","#095546","#e6f4d3"],"frosinone":["FRO","#095546","#e6f4d3"],"juventus":["JUV","#095546","#e6f4d3"],"bologna":["BOL","#095546","#e6f4d3"],"atalanta":["ATA","#095546","#e6f4d3"],"napoli":["NAP","#095546","#e6f4d3"],"genoa":["GEN","#095546","#e6f4d3"],"cagliari":["CAG","#095546","#e6f4d3"],"torino":["TOR","#095546","#e6f4d3"],"monza":["MON","#095546","#e6f4d3"],"lecce":["LEC","#095546","#e6f4d3"],"fiorentina":["FIO","#095546","#e6f4d3"],"sassuolo":["SAS","#095546","#e6f4d3"],"parma":["PAR","#095546","#e6f4d3"],"venezia":["VEN","#095546","#e6f4d3"],"udinese":["UDI","#095546","#e6f4d3"],"psg":["PSG","#095546","#e6f4d3"],"marseille":["OLM","#095546","#e6f4d3"],"paris-fc":["PAR","#095546","#e6f4d3"],"lyon":["LYON","#095546","#e6f4d3"],"monaco":["MON","#095546","#e6f4d3"],"rennes":["REN","#095546","#e6f4d3"],"lille":["LILL","#095546","#e6f4d3"],"lorient":["LOR","#095546","#e6f4d3"],"brest":["BRE","#095546","#e6f4d3"],"lens":["RCL","#095546","#e6f4d3"],"nice":["NICE","#095546","#e6f4d3"],"toulouse":["TOU","#095546","#e6f4d3"],"le-mans":["MNS","#095546","#e6f4d3"],"troyes":["TRY","#095546","#e6f4d3"],"strasbourg":["STR","#095546","#e6f4d3"],"auxerre":["AUX","#095546","#e6f4d3"],"angers":["ANG","#095546","#e6f4d3"],"le-havre":["HAC","#095546","#e6f4d3"],"fc-seoul":["SEO","#095546","#e6f4d3"],"daejeon":["DJU","#095546","#e6f4d3"],"ulsan":["ULS","#095546","#e6f4d3"],"gangwon":["GWN","#095546","#e6f4d3"],"jeonbuk":["JEO","#095546","#e6f4d3"],"incheon":["INC","#095546","#e6f4d3"],"jeju":["JEJ","#095546","#e6f4d3"],"anyang":["ANY","#095546","#e6f4d3"],"pohang":["POH","#095546","#e6f4d3"],"gimcheon":["GIM","#095546","#e6f4d3"],"bucheon":["BUC","#095546","#e6f4d3"],"gwangju":["GFC","#095546","#e6f4d3"],"suwon-samsung":["SSB","#095546","#e6f4d3"],"suwon-fc":["SUF","#095546","#e6f4d3"],"seoul-eland":["SEL","#095546","#e6f4d3"],"daegu":["DAE","#095546","#e6f4d3"],"hwaseong":["HWA","#095546","#e6f4d3"],"busan":["BUS","#095546","#e6f4d3"],"asan":["ASA","#095546","#e6f4d3"],"gimpo":["GMP","#095546","#e6f4d3"],"seongnam":["SEO","#095546","#e6f4d3"],"gyeongnam":["GYE","#095546","#e6f4d3"],"paju":["PAJ","#095546","#e6f4d3"],"cheonan":["CHE","#095546","#e6f4d3"],"cheongju":["CHJ","#095546","#e6f4d3"],"yongin":["YON","#095546","#e6f4d3"],"ansan":["ANS","#095546","#e6f4d3"],"jeonnam":["JEO","#095546","#e6f4d3"],"gimhae":["GHA","#095546","#e6f4d3"]}
    let pending=false, catalog, clubScript
    function clubImage(face,id){
      // The shared search also runs on pages without a fixture list.
      if(!window.ccMark?.searchURL&&!clubScript){
        clubScript=new Promise(resolve=>{
          const script=document.createElement('script')
          script.src='/club-mark.js?v=33'
          script.onload=script.onerror=()=>resolve()
          document.head.append(script)
        })
      }
      Promise.resolve(clubScript).then(()=>{
        const src=window.ccMark?.searchURL?.(id)
        if(!src||!face.isConnected)return
        const img=make('img')
        img.alt='';img.decoding='async';img.width=26;img.height=26
        img.onload=()=>{
          face.className='search-crest32'
          face.replaceChildren(img)
        }
        img.src=src
      })
    }
    function icon(item){
      const id=item.id.replace(/^(player|club)-/,'')
      const face=make('span','','finder30')
      face.setAttribute('aria-hidden','true')
      if(item.kind==='club'&&Object.hasOwn(marks,id)){
        const [name,color,trim]=marks[id]
        face.classList.add('crest30')
        face.style.setProperty('--team',color)
        face.style.setProperty('--accent',trim)
        face.append(make('i',name))
        clubImage(face,id)
      }else if(item.kind==='player'&&/^player-[a-z0-9-]+$/.test(item.id)&&['해외파','경기 일정'].includes(item.category)&&id!=='korean'){
        face.textContent=item.title.slice(0,2)
        catalog??=(window.ccPhotoCatalog??=fetch('/player-photos/catalog.json').then(r=>r.ok?r.json():{}).catch(()=>({})))
        catalog.then(data=>{
          const p=data?.[id]?.photo
          if(!face.isConnected||!p?.credit||!['CC0','CC BY 3.0','CC BY 4.0','CC BY-SA 4.0'].includes(p.license)||
            !p.terms?.startsWith('https://creativecommons.org/')||!p.source?.startsWith('https://commons.wikimedia.org/wiki/File:')||!Array.isArray(p.focus))return
          const file=id==='seol-young-woo'?p.file:p.small
          if(!/^[a-z0-9-]+\.(?:jpg|webp)$/.test(file))return
          const [x,y,side]=p.focus
          if(![x,y,side].every(Number.isFinite)||side<=0)return
          const img=make('img')
          img.alt='';img.decoding='async'
          img.style.height=10100/side+'%'
          img.style.setProperty('transform','translate(-'+x+'%, -'+y+'%)','important')
          img.onload=()=>face.replaceChildren(img)
          img.src='/player-photos/'+file
        })
      }else face.textContent=({video:'영상',record:'기록',match:'경기',story:'기사',tools:'도구',brief:'해설',club:'구단',player:'선수',page:'메뉴'})[item.kind]||'읽기'
      return face
    }
    function history(){
      const items=get()
      if(!items.length){open(false);return}
      const head=make('div','','finder-head30'),all=make('button','전체 삭제')
      all.onclick=()=>{save([]);input.focus();draw()}
      head.append(make('strong','최근 검색어'),all);out.append(head)
      const people=frequent().filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,4)
      if(people.length){
        const group=make('div','','frequent105')
        group.append(make('span','자주 찾는 선수'))
        for(const [name] of people){
          const pick=make('button',name)
          pick.onclick=()=>{input.value=name;input.focus();load();draw()}
          group.append(pick)
        }
        out.append(group)
      }
      for(const word of items){
        const row=make('div','','finder-recent30'),go=make('button',word),del=make('button','×')
        go.onclick=()=>{input.value=word;input.focus();load();draw()}
        del.setAttribute('aria-label',word+' 검색어 삭제')
        del.onclick=()=>{save(items.filter(x=>x!==word));input.focus();draw()}
        row.append(go,del);out.append(row)
      }
      open(true)
    }
    let timer40,closed=false,lastTerm='',counted=false
    const {topics,track}=window.ccInsights95
    let partial70=false,busy70=false,ready70=0,script70
    function extend(){
      if(!input.value.trim()||!window.ccSearchIndex||busy70)return
      const fresh=Date.now()-ready70<300000
      if(fresh&&!window.ccFinder70?.needs?.(input.value))return
      busy70=true
      if(!fresh)partial70=false
      out.setAttribute('aria-busy','true')
      const module=window.ccFinder70?Promise.resolve():new Promise((resolve,reject)=>{
        script70=document.createElement('script')
        script70.src='/finder70.js?v=173'
        script70.onload=resolve;script70.onerror=reject
        document.head.append(script70)
      })
      return module.then(()=>fresh?null:window.ccFinder70.load(window.ccSearchIndex)).then(n=>{
        if(!fresh){partial70=n>0;ready70=Date.now()}
        return window.ccFinder70.prepare?.(input.value)
      }).catch(()=>{partial70=true;ready70=Date.now();script70?.remove()}).finally(()=>{
        busy70=false;out.setAttribute('aria-busy','false')
        if(closed||out.hidden||!input.value.trim())return
        // The query can change while loading a lineup or the video library.
        if(window.ccFinder70?.needs?.(input.value))return extend()
        const active=document.activeElement
        const scope=out.querySelector('[data-scope][aria-pressed=true]')?.dataset.scope
        const count=out.querySelectorAll('.discovery-result').length,top=out.scrollTop
        const href=active?.getAttribute('href')
        const inside=out.contains(active)
        draw({scope,count})
        // A quick Enter should use the finished ranking, not a provisional profile.
        if(submitted&&submitted===input.value&&active===input&&!partial70){
          submitted=''
          out.querySelector('.discovery-result a:not([data-suggested])')?.click()
        }
        submitted=''
        if(inside){
          const target=href?[...out.querySelectorAll('a')].find(a=>a.getAttribute('href')===href):out.querySelector('[data-scope][aria-pressed=true]')
          ;(target||input).focus({preventScroll:true})
          out.scrollTop=top
        }
      })
    }
    function notice(){
      if(!partial70&&!busy70)return
      const p=make('p',busy70?'선수단과 관련 경기를 찾고 있어요.':'일부 검색 자료를 불러오지 못했어요.')
      p.setAttribute('role','status');out.append(p)
      if(partial70){
        const retry=make('button','추가 자료 다시 시도','retry62')
        retry.onclick=()=>{ready70=0;input.focus();load();draw()}
        out.append(retry)
      }
    }
    const groups={video:'영상',player:'선수',club:'구단',match:'경기',record:'기록',story:'기사',tools:'도구',page:'메뉴'}
    function hiddenResults(){
      try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}
    }
    function refreshResults(){
      if(!closed&&!out.hidden&&input.value.trim())draw()
    }
    document.addEventListener('cc-spoiler',refreshResults)
    addEventListener('storage',e=>{
      if(!e.key||e.key==='cc.spoiler.v1')refreshResults()
      if(!out.hidden&&!input.value.trim()&&(!e.key||[key,frequentKey,'cc.recent.v1'].includes(e.key)))draw()
    })
    const groupOf=item=>['mag','brief'].includes(item.kind)?'story':item.category==='경기 일정'?'match':item.kind
    function draw(resume){
      clearTimeout(timer40)
      const q=input.value.trim(),index=window.ccSearchIndex
      out.replaceChildren()
      out.scrollTop=0
      if(index)input.placeholder=placeholder
      const term=q.toLowerCase().replace(/\s/g,'')
      if(term!==lastTerm){lastTerm=term;counted=false}
      if(resume?.term)counted=true
      if(!q){history();return}
      const base=index?(window.ccStories.searchAll||window.ccStories.search)(q,index):[]
      const found=index&&window.ccFinder70?window.ccFinder70.search(q,base):base
      const masked=hiddenResults()
      const topic=Object.keys(topics).find(key=>topics[key][1].test(term))
      function countSearch(){
        if(counted||out.hidden||!index||term.length<2||(!found.length&&(busy70||partial70)))return
        counted=true
        const hit=found.find(x=>x.category==='경기 일정'&&x.url.includes('?player=')&&/^\/players\/schedule\//.test(x.url))||found.find(x=>['player','club','tools'].includes(x.kind)&&x.title.replace(/\s/g,'').toLowerCase().startsWith(term))
        const safe=hit?hit.title.split(' 경기')[0].replace(' 소속팀 일정·중계',' 일정').slice(0,38):['해외파','일정','순위','경기','이적시장','분석','칼럼','실시간'].includes(term)?term:'기타'
        track('search_summary',{search_term:safe,result_group:found.length?'hits':'empty'})
        track(found.length?'cc95_hit':'cc95_miss_'+topic)
        if(!found.length){
          const code=Object.keys(window.ccInsights95.words).find(k=>window.ccInsights95.words[k][1].test(term))
          if(code)track('cc95_word_'+code)
        }
      }
      if(index&&!busy70&&!counted)timer40=setTimeout(countSearch,750)
      if(index)notice()
      if(!found.length){
        if(index&&(busy70||partial70)){open(true);return}
        const msg=make('p',pending?'검색 목록을 불러오고 있어요.':index?'일치하는 결과가 없어요. 선수 이름이나 구단명, 초성 두 글자 이상으로 검색해 보세요.':'검색 목록을 불러오지 못했어요.')
        msg.setAttribute('role','status');out.append(msg)
        const [,,label,path]=topics[topic]
        if(index&&path){
          msg.textContent='일치하는 결과가 없어요. 관련 메뉴에서 찾아보세요.'
          const link=make('a',label+' 보기','retry62')
          link.href=path
          link.addEventListener('click',()=>{countSearch();track('cc95_recover')})
          out.append(link)
        }
        const name=q.replace(/\s+(기사|뉴스|해설|매거진)$/,'').trim()
        if(index&&name&&name!==q&&window.ccStories.search(name,index).length){
          msg.textContent='이 검색어와 일치하는 기사가 없어요.'
          const again=make('button','‘'+name.slice(0,32)+'’ 전체 검색','retry62')
          again.onclick=()=>{input.value=name;input.focus();draw()}
          out.append(again)
        }
        if(!index&&!pending){
          const retry=make('button','다시 시도','retry62')
          retry.onclick=()=>{input.focus();load();draw()}
          out.append(retry)
        }
        open(true)
        return
      }
      const filters=make('div','','filters62')
      filters.setAttribute('role','group')
      filters.setAttribute('aria-label','검색 결과 종류')
      const list=make('div','','results62')
      const counts=new Map([['all',found.length]])
      for(const item of found){
        const key=groupOf(item)
        counts.set(key,(counts.get(key)||0)+1)
      }
      for(const [id,label] of Object.entries({all:'전체',...groups})){
        if(!counts.has(id))continue
        const b=make('button',label+' '+counts.get(id))
        b.dataset.scope=id
        b.onclick=()=>render(id)
        filters.append(b)
      }
      if(found.every(item=>item.recommendation)){
        const msg=make('p',/영상|쇼츠|하이라이트|롱폼/.test(term)?
          '일치하는 영상이 없어 관련 경기를 모았어요.':'일치하는 결과가 없어 관련 경기를 모았어요.')
        msg.setAttribute('role','status')
        out.append(msg)
      }
      out.append(filters,list)
      if(filters.childElementCount>=6)filters.classList.add('wide62')
      function render(id,limit=8){
        const rows=id==='all'?found:found.filter(x=>groupOf(x)===id)
        for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.scope===id))
        list.replaceChildren()
        out.scrollTop=0
        let shown=0
        function appendPage(focus){
          const start=shown
          shown=Math.min(rows.length,start+(start?8:limit))
          for(let i=start;i<shown;i++)list.append(result(rows[i],i))
          if(shown<rows.length){
            const more=make('button','결과 더보기 · '+shown+' / '+rows.length,'more62')
            more.onclick=()=>{more.remove();appendPage(true)}
            list.append(more)
          }
          if(focus){
            const first=list.children[start].querySelector('a')
            first.focus({preventScroll:true})
            first.scrollIntoView({block:'nearest'})
          }
        }
        appendPage(false)
      }
      render(counts.has(resume?.scope)?resume.scope:'all',Number.isInteger(resume?.count)?Math.max(8,resume.count):8)
      open(true)
      out.style.scrollPaddingTop=filters.offsetHeight+'px'
      function result(item,i){
        const row=make('div','','discovery-result'),a=make('a'),copy=make('span','','finder-text30')
        a.href=item.url
        if(item.recommendation)a.setAttribute('data-suggested','')
        if(item.kind==='story'){a.target='_blank';a.rel='noopener noreferrer'}
        const kind={video:'영상',record:'기록',player:'선수',club:'구단',match:'경기',story:'기사',brief:'해설',tools:'도구',page:'메뉴'}[item.kind]||'매거진'
        const shortTitle=masked&&item.kind==='video'&&item.id?.startsWith('film-')?'영상 제목 숨김':
          item.kind==='club'&&item.url!=='/teams/'?item.title.split(' 경기')[0]:item.title
        const group=item.detail?'':kind+' · '
        copy.append(make('small',group+(item.category||'축구창고')+(item.kind==='brief'?' · '+item.date.replaceAll('-','.'):'')),make('strong',shortTitle))
        if(item.correction&&i===0)copy.prepend(make('span','‘'+item.correction+'’ 검색 결과','correct105'))
        if(item.detail){
          const summary=masked&&item.sensitive?'경기 결과 숨김':item.detail
          copy.append(make('span',(item.saved?'저장된 자료 · ':'')+summary,'detail105'))
          if(i===0)row.classList.add('answer105')
        }
        a.append(icon(item),copy)
        a.addEventListener('click',()=>{
          if(q.length<=60)save([q,...get().filter(s=>s.toLowerCase()!==q.toLowerCase())])
          if(q.length<=60)rememberPlayer(item.person||(item.kind==='player'&&/^\/players\/(?:atlas\/)?(?:\d+|[a-z]+-[a-z-]+)\/$/.test(item.url)?item.title.split(' 경기')[0]:null))
          countSearch()
          track('search_result_click',{result_path:a.pathname,result_position:i+1})
          if(term.length>=2)track('cc95_pick')
        })
        row.append(a)
        const tools=window.ccSearchTools
        if(item.kind==='tools'&&tools){
          const b=make('button')
          b.dataset.searchSave=item.id;b.setAttribute('aria-label',item.title+' 저장')
          const sync=()=>{const on=tools.has(item.id);b.textContent=on?'저장됨':'저장';b.setAttribute('aria-pressed',String(on))}
          b.onclick=()=>{tools.toggle(item.id);sync()};sync();row.append(b)
        }
        return row
      }
    }
    async function load(){
      if(pending||!window.ccStories)return
      if(window.ccSearchIndex)return extend()
      pending=true
      out.setAttribute('aria-busy','true')
      try{
        if(window.ccSearchLoading)await window.ccSearchLoading
        if(!window.ccSearchIndex){
          const rows=window.ccIndex55?await window.ccIndex55():await fetch('/discovery-index.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)}).then(r=>r.ok?r.json():null)
          if(rows)window.ccSearchIndex=window.ccStories.select(rows).index
        }
      }catch{}finally{
        pending=false;out.setAttribute('aria-busy','false')
        const job=extend()
        if(!closed&&(input===document.activeElement||!out.hidden))draw()
        await job
      }
    }
    const saved=window.ccReturn66.finder
    if(saved?.term&&enabled()){
      input.value=saved.term
      load().then(()=>{
        if(!window.ccReturn66.finder||!window.ccSearchIndex||input.value!==saved.term)return
        draw(saved)
        out.scrollTop=saved.top
        const row=[...out.querySelectorAll('.discovery-result a')].find(a=>a.getAttribute('href')===saved.href)
        row?.focus({preventScroll:true})
      })
    }
    const closeSearch=document.createElement('button')
    closeSearch.type='button'
    closeSearch.className='close91'
    closeSearch.setAttribute('aria-label','검색 닫기')
    closeSearch.textContent='닫기'
    closeSearch.onclick=()=>{
      closed=true
      open(false)
      closeSearch.blur()
      input.blur()
    }
    input.after(closeSearch)
    input.addEventListener('focus',e=>{closed=false;if(out.contains(e.relatedTarget)&&!out.hidden)return;load();draw()})
    input.addEventListener('input',()=>{submitted='';closed=false;load();draw()})
    input.addEventListener('click',()=>{if(out.hidden){closed=false;load();draw()}})
    document.addEventListener('click',e=>{if(!e.composedPath().includes(wrap))open(false)})
    wrap.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))open(false)})
    wrap.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229||out.hidden)return
      if(e.key==='Enter'&&e.target===input&&input.value.trim()&&(pending||busy70)){
        e.preventDefault();submitted=input.value;return
      }
      submitted=''
      const links=[...out.querySelectorAll('a,.frequent105 button,.finder-recent30 button:first-child')],i=links.indexOf(e.target)
      if(e.key==='Escape'){e.preventDefault();input.focus();closed=true;open(false);return}
      if(!links.length||e.target.closest('.filters62,.more62'))return
      if(e.key==='Enter'&&e.target===input&&input.value.trim()&&!links[0].matches('.retry62')){
        e.preventDefault()
        if(links[0].hasAttribute('data-suggested'))links[0].focus()
        else links[0].click()
      }
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        const next=i+(e.key==='ArrowDown'?1:-1)
        if(next===-1||next===links.length)input.focus()
        else links[next<0?links.length-1:next].focus()
      }
    })
  }
})()

;(()=>{
 const event=(name,attrs)=>{if(typeof window.gtag==='function')window.gtag('event',name,attrs)}
 let loading
 window.ccCard40=(host,card)=>{
  if(!host||host.querySelector('.save40'))return
  const b=document.createElement('button')
  b.type='button';b.className='save40';b.textContent='↓ '+card.kind+' 카드 저장'
  b.style.cssText='display:block;margin:12px auto;padding:11px 19px;border:1px solid #699586;border-radius:999px;font:700 14px var(--cc-font,system-ui);background:#10342e;color:#d6ff73;cursor:pointer'
  b.onclick=async()=>{
   b.disabled=true
   try{
    if(!window.ccExport40)await (loading||=new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.onload=resolve;s.onerror=reject;s.src='/pulse/cards40.js';document.head.append(s)
    }))
    await window.ccExport40(b,card)
    event('card_preview',{card_type:card.kind})
   }catch{loading=null;b.textContent='카드 다시 만들기'}
   finally{b.disabled=false}
  }
  host.append(b)
 }
 function profile(p,host){
  if(!p||!host||![p.goals,p.assists].every(Number.isFinite))return
  const apps=p.apps??p.starts+p.subs
  window.ccCard40(host,{title:p.name,big:p.goals+'골  ·  '+p.assists+'도움',club:p.club,sub:p.season+'  /  정규리그',line:apps+'경기'+(p.minutes==null?'':'  ·  '+p.minutes+'분'),kind:'선수 기록',day:p.checked})
 }
 document.addEventListener('cc-players',e=>{
  const root=document.querySelector('#results[data-id]')
  if(root)profile(e.detail.find(p=>p.id===root.dataset.id),root.querySelector('.hero'))
 })
 document.addEventListener('cc-profile40',e=>profile(e.detail,document.querySelector('#career36>p')))
 document.addEventListener('click',e=>{
  const a=e.target.closest('#main-navigation a[data-nav],#sg-bottomnav a[data-nav]')
  if(a)event('menu_select',{menu_name:a.dataset.nav,menu_position:a.closest('#sg-bottomnav')?'bottom':'header'})
 },true)
 document.addEventListener('DOMContentLoaded',()=>{
  const path=location.pathname
  const player=path.match(/^\/players\/(atlas\/\d+|[a-z-]+)\/$/)
  if(player&&(document.querySelector('#career36')||document.querySelector('#results[data-id]')&&player[1]!=='korean'))event('player_view',{player_slug:player[1]})
  function visit(){
   if(document.hidden||document.prerendering)return
   try{
    const key='cc.visitDay40'
    if(JSON.parse(localStorage.getItem('cc.recent.v1'))?.enabled===false){
      localStorage.removeItem(key)
      return
    }
    if(typeof window.gtag!=='function'||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||window['ga-disable-G-TKC505GRGB'])return
    const day=new Date(Date.now()+32400000).toISOString().slice(0,10),prev=localStorage.getItem(key)
    if(prev===day)return
    const days=(Date.parse(day)-Date.parse(prev))/86400000
    const type=!Number.isFinite(days)||days<1?'first':days<=1?'next_day':days<=7?'within_week':'later'
    localStorage.setItem(key,day)
    event('daily_visit',{visit_type:type})
    document.dispatchEvent(new CustomEvent('cc-visit57',{detail:type}))
   }catch{}
  }
  if(document.hidden||document.prerendering){
    const visible=()=>{if(!document.hidden&&!document.prerendering){document.removeEventListener('visibilitychange',visible);visit()}}
    document.addEventListener('visibilitychange',visible)
    document.addEventListener('prerenderingchange',visible,{once:true})
  }else visit()
  const seen=new Set()
  document.querySelectorAll('#main-navigation a[data-nav],#sg-bottomnav a[data-nav]').forEach(a=>seen.add(a.dataset.nav))
  if(seen.size)event('menu_view',{menu_name:document.querySelector('[data-nav][aria-current=page]')?.dataset.nav||'home'})
 })
})()


window.ccPlayers44=(()=>{
 const cache=new Map()
 return path=>{
  const prev=cache.get(path)
  if(prev&&Date.now()-prev.at<60000)return prev.task
  const task=fetch('/players/'+path+'.json',{cache:'no-cache',signal:AbortSignal.timeout(6000)}).then(async r=>{
   if(!r.ok)throw Error('players')
   const data=await r.json()
   if(!Array.isArray(data.players)||!data.players.length)throw Error('players')
   if(r.headers.get('X-CC-Saved')==='1'){
    data.players.saved=true
    if(cache.get(path)?.task===task)cache.delete(path)
   }
   return data.players
  }).catch(()=>{if(cache.get(path)?.task===task)cache.delete(path);return []})
  cache.set(path,{at:Date.now(),task})
  return task
 }
})()
window.ccExtraPlayers40=async(raw=false)=>{
 const read=window.ccPlayers44
 const [pool,items]=await Promise.all([read('atlas/pool'),read('coverage')])
 return pool.filter(p=>p.kr&&/^\d+$/.test(p.id)).map(p=>{
  const coverage=items.find(i=>i.id===p.id)
  const entry=coverage?.team===p.profile.team?coverage:null
  // The two feeds can refresh independently. A stale club must not supply a
  // personal fixture while its registration is paused or the team IDs differ.
  const registrations=[p.registration,coverage?.registration].filter(Boolean)
  const paused=registrations.find(r=>['out_of_contract','pending'].includes(r.status))
  const mismatch=(coverage&&!entry)||registrations.some(r=>r.clubId&&String(r.clubId)!==String(p.profile.team))
  const registration=paused||(mismatch?{status:'pending',label:'소속팀 확인 중'}:registrations[0])
  const news=(entry?.news||[]).filter(n=>/^https:\/\//.test(n.url)).map(n=>{
   if(raw||n.source!=='풋몹 경기 기록')return n
   const title=n.title.replace(/^(.+?)전(?=\s)/,(_,name)=>window.ccKo44(name)+'전')
   return {...n,title}
  })
  const g=p.form?.games?.[0]
  if(g&&!news.some(n=>n.url===g.source))news.push({date:g.date,url:g.source,source:'풋몹 경기 기록',title:window.ccKo44(g.opponent)+'전 '+g.status+(g.minutes?' '+g.minutes+'분':'')+' · '+g.score})
  news.sort((a,b)=>b.date.localeCompare(a.date))
  const fixtures=paused||mismatch?[]:(entry?.fixtures||[]).filter(f=>/^https:\/\//.test(f.source)&&Date.parse(f.kickoff)>Date.now()-5*3600000&&(!g||g.date<f.kickoff.slice(0,10)))
  const next=!paused&&!mismatch&&p.profile.next
  if(next&&!fixtures.some(f=>String(f.key)===String(next[3])||f.kickoff.startsWith(next[0]))&&(!entry||entry.fixtures.every(x=>x.checked<p.checked))){
   const [t,h,a,key]=next
   if([h,a].includes(p.club)&&/^\d+$/.test(key)&&Date.parse(t+':00+09:00')>Date.now())fixtures.push({key,kickoff:t+':00+09:00',opponent:p.club===h?a:h,venue:p.club===h?'홈':'원정',competition:'소속팀 경기',source:'https://www.fotmob.com/match/'+key,checked:p.checked})
  }
  fixtures.sort((a,b)=>a.kickoff.localeCompare(b.kickoff))
  return {...p,registration,news:news.slice(0,5),fixtures:raw?fixtures:fixtures.map(x=>({...x,opponent:window.ccKo44(x.opponent)})),club:raw?p.club:(p.clubKo||p.club)}
 })
}

;(()=>{
 'use strict'
 const icons={
  book65:'M12 6q-5-4-10-1v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',
  find65:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  home:'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1Z',
  matches:'M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2ZM7 3v4m10-4v4M3 10h18M7 14h2m3 0h1m3 0h1M7 17h2m3 0h1',
  players:'M8 3l-6 3 2 6 3-1v10h10V11l3 1 2-6-6-3c-.7 4.1-7.3 4.1-8 0ZM10 10h4l-2 6',
  news:'M5 4h16v15a2 2 0 01-2 2H5a2 2 0 01-2-2V8h3v10M9 8h8m-8 4h8m-8 4h4m-7-8V4',
  tools:'M8 6h8q4 0 5 6l1 5q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-5q1-6 5-6ZM6 11h4m-2-2v4m8-3h.1M18 12h.1',
  star:'M12 2.7l3 6 6.4.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6L9 8.7Z',
  live:'M5 5a10 10 0 000 14m14-14a10 10 0 010 14M8 8a6 6 0 000 8m8-8a6 6 0 010 8M10 12a2 2 0 104 0 2 2 0 10-4 0',
  menu:'M3 5h18M3 12h18M3 19h18',close:'M5 5l14 14M19 5 5 19',
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',go:'M4 12h16m-6-6 6 6-6 6',
  compare:'M4 4h6v16H4ZM14 4h6v16h-6ZM4 10h6m4 4h6',
  transfer:'M3 7h17l-4-4M21 17H4l4 4',
  teams:'M12 2 3.5 5v6Q4 18 12 22q8-4 8.5-11V5ZM8 8h8m-4 0v7',
  rank:'M3 11h5v10H3ZM10 4h5v17h-5ZM17 14h4v7h-4Z',
  ball:'M2 12a10 10 0 1020 0 10 10 0 10-20 0ZM12 7l5 4-2 5H9l-2-5ZM12 2v5m5 4 4-2m-6 7 3 4m-9-4-3 4m1-9-4-2',
  intl:'M2 12a10 10 0 1020 0 10 10 0 10-20 0ZM2 12h20M12 2q-10 10 0 20 10-10 0-20',
  grid138:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
  up63:'M5 4h14M12 20V8m-6 6 6-6 6 6',
  domestic:'M3 20V8l4-4h10l4 4v12H3ZM3 9h18M8 20v-6h8v6',
  national:'M5 21V4q3-3 7 0t8 0v10q-4 3-8 0t-7 0'
 }
 function icon(name,size=20){
  const box=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path=document.createElementNS(box.namespaceURI,'path')
  const attrs={viewBox:'0 0 24 24',width:size,height:size,fill:'none',stroke:'currentColor','stroke-linecap':'round','stroke-linejoin':'round','stroke-width':1.8,'aria-hidden':'true',class:'glyph42'}
  for(const [k,v] of Object.entries(attrs))box.setAttribute(k,v)
  path.setAttribute('d',icons[name]||icons.ball);box.append(path)
  return box
 }
 window.ccIcon42=icon
 // Re-tapping the current mobile destination returns to the top without a reload.
 // Subpages retain the route to the parent listing, even when it is highlighted.
 function mobileReturn(bar){
  if(!bar)return
  const mobile=matchMedia('(max-width:760px)')
  let active=null,queued=false
  function update(){
   queued=false
   let next=null
   if(mobile.matches&&scrollY>=innerHeight){
    const a=bar.querySelector('a[aria-current="page"]')
    if(a&&a.pathname===location.pathname&&(!a.hash||a.hash==='#home'))next=a
   }
   if(next===active)return
   if(active){
    active.removeAttribute('data-return63')
    active.removeAttribute('aria-label')
   }
   active=next
   if(!active)return
   if(!active.querySelector('.return63')){
    const arrow=icon('up63',21)
    arrow.classList.add('return63')
    active.prepend(arrow)
   }
   active.dataset.return63=''
   active.setAttribute('aria-label',active.textContent.trim()+' 맨 위로')
  }
  const schedule=()=>{
   if(!queued){queued=true;requestAnimationFrame(update)}
  }
  bar.addEventListener('click',e=>{
   const a=e.target.closest('a[data-return63]')
   if(!a||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   window.scrollTo({top:0,behavior:'instant'})
   if(e.detail===0)document.querySelector('#cc-head .logo')?.focus({preventScroll:true})
   update()
  })
  const watch=()=>{
   if(mobile.matches)addEventListener('scroll',schedule,{passive:true})
   else removeEventListener('scroll',schedule)
   schedule()
  }
  new MutationObserver(schedule).observe(bar,{subtree:true,attributes:true,attributeFilter:['aria-current']})
  if(mobile.addEventListener)mobile.addEventListener('change',watch)
  else mobile.addListener?.(watch)
  addEventListener('resize',schedule)
  addEventListener('pageshow',schedule)
  watch()
 }
 function init(){
  const menu=document.getElementById('main-navigation'),head=document.querySelector('#cc-head .topbar')
  if(!menu||!head)return
  const make=(tag,label,cls)=>{const n=document.createElement(tag);n.className=cls||'';if(label)n.textContent=label;return n}
  for(const a of document.querySelectorAll('#sg-bottomnav a[data-nav]'))a.prepend(icon(a.dataset.nav,21))
  mobileReturn(document.getElementById('sg-bottomnav'))
  const star=make('a','관심 목록','saved42')
  star.href='/?favorites=1';star.prepend(icon('star',17))
  document.getElementById('gs-wrap')?.before(star)
  if(innerWidth<=370&&document.getElementById('gsearch'))document.getElementById('gsearch').placeholder='축구 검색'
  // Hide a top link on small screens only when the bottom bar offers the same destination.
  const primary=new Map([...menu.querySelectorAll('a[data-nav]')].map(a=>[a.dataset.nav,a]))
  for(const a of document.querySelectorAll('#sg-bottomnav a[data-nav]')){
   const other=primary.get(a.dataset.nav)
   if(other?.href===a.href)other.closest('li')?.classList.add('bottom65')
  }
  if(primary.has('news'))primary.get('news').textContent='뉴스'
  const more=make('button',null,'more42')
  more.type='button';more.setAttribute('aria-label','전체 메뉴');more.setAttribute('aria-haspopup','dialog')
  more.setAttribute('aria-controls','directory65')
  more.append(icon('menu',21));menu.append(more)
  const box=make('dialog',null,'menu42'),top=make('div'),title=make('strong','전체 메뉴'),close=make('button')
  box.id='directory65';box.setAttribute('aria-label','전체 메뉴')
  close.type='button';close.setAttribute('aria-label','메뉴 닫기');close.append(icon('close'))
  const groups=[
   ['홈·뉴스',['home','news','intl','domestic','national',['/mag/','매거진','book65'],['/briefing/','오늘의 브리핑','book65'],['/videos/','축구창고 영상','live']]],
   ['경기·도구',['matches',['/live/','실시간 경기','live'],['/watch/','오늘의 중계','live'],['/my/','내 일정','matches'],
     ['/?favorites=1','관심 목록','star'],['/competitions/','리그·대회','rank'],['/stats/','통계센터','rank'],'tools']],
   ['선수·구단',['players',['/players/today/','오늘의 해외파','ball'],
     ['/players/schedule/','해외파 일정','matches'],['/players/compare/','선수 비교','compare'],
     ['/players/atlas/','선수 찾기','find65'],'teams','transfer',['/transfer/','이적 검색','find65']]]
  ]
  const directoryNames={matches:'일정·순위',teams:'구단 찾기'}
  const rows=[],seen=new Set(),grid=make('div',null,'groups65')
  for(const [label,items] of groups){
   const section=make('div',null,'group65'),links=make('div',null,'short42')
   section.setAttribute('role','group');section.setAttribute('aria-label',label)
   for(const item of items){
    const source=primary.get(item)
    if(!source&&!Array.isArray(item))continue
    const [url,text,name]=source?[source.href,directoryNames[item]||source.textContent.trim(),item]:item
    const a=make('a',text)
    a.href=url
    if(seen.has(a.href))continue
    seen.add(a.href)
    a.prepend(icon(name,18))
    a.onclick=e=>{
     if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
     dismiss()
     if(source){e.preventDefault();source.click()}
    }
    rows.push({a,source})
    links.append(a)
   }
   section.append(make('div',label,'caption65'),links)
   grid.append(section)
  }
  // Use the same primary destinations in the masthead and the mobile bar.
  // The directory retains the full labels and all section shortcuts.
  const bottom=document.getElementById('sg-bottomnav')
  const actions=head.querySelector('#gs-wrap')?.parentElement
  if(bottom&&actions&&actions.parentElement===head&&primary.has('teams')){
   const labels={home:'홈',matches:'경기',players:'해외파',teams:'구단',news:'뉴스'}
   const shortcuts=[]
   for(const [key,label] of Object.entries(labels)){
    const a=primary.get(key)
    if(!a)continue
    const item=a.closest('li')
    item.classList.add('main91')
    a.textContent=label
    let tab=bottom.querySelector('[data-nav="'+key+'"]')
    if(!tab){
     tab=a.cloneNode(false)
     tab.append(icon(key,21),make('span',label))
    }else tab.querySelector('span').textContent=label
    shortcuts.push(tab)
   }
   if(shortcuts.length===5){
    bottom.replaceChildren(...shortcuts)
    const list=menu.querySelector('ul')
    for(const key of Object.keys(labels))list.append(primary.get(key).closest('li'))
    actions.classList.add('actions91')
    head.insertBefore(menu,actions)
    head.classList.add('mast91')
    star.setAttribute('aria-label','관심 목록')
    star.title='관심 목록'
   }
  }
  const quick=make('button',null,'quick138')
  quick.type='button'
  quick.setAttribute('aria-haspopup','dialog')
  quick.setAttribute('aria-controls',box.id)
  quick.append(icon('grid138',21),make('span','바로가기'))
  if(bottom?.children.length===5){
   bottom.append(quick)
   bottom.classList.add('hasQuick138')
  }
  // Reuse the directory's native modal and keyboard fallback, including when
  // the page is opened in an older embedded browser.
  let trigger=more
  const quickGrid=make('div',null,'groups65')
  function quickLinks(){
   const items=[
    ['/watch/','오늘의 중계','live'],['/live/','실시간 경기','ball'],
    ['/records/','기록실','book65'],['/videos/','영상 모음','live'],
    ['/players/compare/','선수 비교','compare'],['/teams/compare/','구단 비교','teams'],
    ['/records/roundups/','해외파 결산','rank'],['/players/season/','시즌 기록','book65'],
    ['/my/','내 일정','matches'],['/?favorites=1','관심 목록','star']
   ]
   const links=make('div',null,'short42')
   for(const [url,text,key] of items){
    const a=make('a',text)
    a.href=url
    a.prepend(icon(key,18))
    a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)dismiss()}
    if(a.pathname===location.pathname&&(a.pathname!=='/'||location.search===a.search))a.setAttribute('aria-current','page')
    links.append(a)
   }
   quickGrid.replaceChildren(links)
   const home=document.querySelector('#sg-home:not([hidden])')
   if(!home)return
   const local=make('div',null,'short42')
   for(const [id,text,key] of [['ticker91','오늘의 경기','matches'],['sg-newslinks-sec','축구 뉴스','news'],['analysis21','축구 가이드','book65'],['focus24','해외파 포커스','players'],['sg-videos-sec','영상','live'],['leisure153','게임·도구','ball']]){
    const target=document.getElementById(id)
    if(!target?.getClientRects().length)continue
    const a=make('a',text)
    a.href='#'+id
    a.prepend(icon(key,18))
    a.onclick=e=>{
     e.preventDefault()
     dismiss()
     if(target.matches('details'))target.open=true
     const focus=target.querySelector('summary')||target
     if(!focus.hasAttribute('tabindex')&&!focus.matches('summary'))focus.tabIndex=-1
     focus.focus({preventScroll:true})
     target.scrollIntoView({block:'start',behavior:'instant'})
    }
    local.append(a)
   }
   if(local.childElementCount){
    const section=make('div',null,'group65')
    section.append(make('div','홈에서 이동','caption65'),local)
    quickGrid.append(section)
   }
  }
  const native=typeof box.showModal==='function'&&typeof box.close==='function'
  const veil=native?null:make('div',null,'veil68')
  top.append(title,close);box.append(top,grid)
  if(native)document.body.append(box)
  else{
   box.setAttribute('role','dialog')
   box.setAttribute('aria-modal','true')
   veil.hidden=true;veil.append(box);document.body.append(veil)
   veil.onclick=e=>{if(e.target===veil)dismiss()}
   box.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();dismiss()}
    if(e.key!=='Tab')return
    const last=[...box.querySelectorAll('a')].at(-1)
    if(e.shiftKey&&e.target===close){e.preventDefault();last?.focus()}
    else if(!e.shiftKey&&e.target===last){e.preventDefault();close.focus()}
   })
  }
  function dismiss(){
   if(native){box.close();return}
   veil.hidden=true
   box.removeAttribute('open')
   document.documentElement.classList.remove('menuOpen68')
   trigger.focus({preventScroll:true})
  }
  function openMenu(button){
   trigger=button
   if(button===quick)quickLinks()
   title.textContent=button===quick?'바로가기':'전체 메뉴'
   box.setAttribute('aria-label',title.textContent)
   box.replaceChildren(top,button===quick?quickGrid:grid)
   const here=new URL(location.href)
   const active=rows.find(({source})=>source?.getAttribute('aria-current')==='page')
   const exact=here.pathname==='/'?
    (here.searchParams.get('favorites')==='1'&&!here.hash&&rows.find(({a,source})=>!source&&a.search==='?favorites=1')):
    rows.find(({a})=>a.pathname===here.pathname)
   const current=exact||active
   for(const row of rows){
    if(row===current)row.a.setAttribute('aria-current',exact||here.pathname==='/'?'page':'location')
    else row.a.removeAttribute('aria-current')
   }
   if(native)box.showModal()
   else{
    box.setAttribute('open','')
    veil.hidden=false
    document.documentElement.classList.add('menuOpen68')
   }
   box.scrollTop=0;close.focus({preventScroll:true})
  }
  quick.onclick=()=>openMenu(quick)
  more.onclick=()=>openMenu(more)
  close.onclick=dismiss
  box.onclick=e=>{if(e.target===box)dismiss()}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init)
 else init()
})()

;(()=>{
 async function show(){
  const host=document.querySelector('#results[data-id],#atlas34[data-player] #career36')
  if(!host||document.getElementById('career47'))return
  const key=host.dataset.id||host.parentElement.dataset.player
  if(!key)return
  const res=await fetch('/teams/data41/season47/careers.json',{cache:'no-cache',signal:AbortSignal.timeout(7500)})
  if(!res.ok)return
  const careers=await res.json()
  const data=careers[key]
  if(!data?.rows?.length||!/^\d+$/.test(data.id)||document.getElementById('career47'))return
  const mk=(tag,t)=>{const e=document.createElement(tag);e.textContent=t??'–';return e}
  const block=mk('details','');block.id='career47'
  block.append(mk('summary','시즌별 기록 · 이적 이력'))
  const {form,rows,moves}=data
  if(form?.length){
   const sum=i=>form.reduce((total,row)=>total+row[i],0)
   block.append(mk('h3','소속팀 최근 '+form.length+'경기 출전'),mk('p',sum(0)+'분 · '+sum(1)+'골 · '+sum(2)+'도움'))
  }
  const local=name=>({'Beşiktaş':'베식타시','Genk':'헹크','Celtic':'셀틱','Tottenham':'토트넘','LAFC':'LAFC','Los Angeles FC':'LAFC','Atlético Madrid':'아틀레티코 마드리드','Mallorca':'마요르카','Valencia':'발렌시아','Paris Saint-Germain':'PSG','Bayern München':'바이에른 뮌헨','Napoli':'나폴리','Fenerbahçe':'페네르바체','FC Porto':'포르투','Feyenoord':'페예노르트','Wolverhampton Wanderers':'울버햄프턴','Schalke 04':'샬케 04','Darmstadt':'다름슈타트','Mainz 05':'마인츠','Stoke City':'스토크 시티','Birmingham City':'버밍엄 시티'}[name]||ccKo44(name))
  block.append(mk('h3','시즌별 성인팀 기록'),mk('small','유럽·북미 구단별 대회 합산 · 미제공 항목은 – 표시'))
  const table=mk('table','')
  table.setAttribute('aria-label','시즌별 출전과 공격포인트')
  for(const [i,values] of [['시즌','출전','골','도움'],...rows].entries()){
   const tr=table.insertRow()
   if(!i){for(const label of values)tr.append(mk('th',label));continue}
   const [season,club,...stats]=values,cell=mk('td',season)
   cell.append(mk('small',local(club)));tr.append(cell)
   for(const value of stats)tr.append(mk('td',value))
  }
  block.append(table)
  if(moves.length){
   block.append(mk('h3','최근 이적 이력'))
   for(const [date,from,to,loan] of moves){
    const line=mk('div','')
    line.append(mk('small',date.replaceAll('-','.')+(loan?' · 임대':'')),mk('b',local(from)+' → '+local(to)))
    block.append(line)
   }
  }
  const link=mk('a',data.day+' 기준 · 풋몹 원문 ↗')
  link.href='https://www.fotmob.com/players/'+data.id;link.target='_blank';link.rel='noopener noreferrer'
  block.append(link);host.after(block)
  const archive=mk('a','시즌별 그래프와 최근 10경기 ›')
  archive.href='/records/players/'+encodeURIComponent(key)+'/'
  archive.className='record99'
  archive.style.cssText='display:flex;align-items:center;min-height:46px;padding:10px 15px;font-weight:750;color:var(--cc-key);background:var(--cc-soft);border-radius:12px;margin:12px 0'
  block.before(archive)
  const analysis=archive.cloneNode(false)
  analysis.href='/players/korean/?analysis='+encodeURIComponent(key)+'#analysis102'
  analysis.className='report102'
  analysis.textContent='선발 비율과 포지션 경쟁 보기 ›'
  archive.before(analysis)
  const seasonLink=archive.cloneNode(false)
  seasonLink.className='season106'
  seasonLink.href='/players/season/?player='+encodeURIComponent(key)
  seasonLink.textContent='시즌 전체 경기와 월별 기록 ›'
  if(!document.querySelector('a[href="'+seasonLink.getAttribute('href')+'"]'))archive.before(seasonLink)
  const clips=document.querySelector('[data-video-player]')||document.createElement('div')
  clips.dataset.videoPlayer=key
  analysis.before(clips)
  document.dispatchEvent(new Event('cc-video-slot'))
  block.careers=careers
  document.dispatchEvent(new Event('cc-careers'))
 }
 const init=()=>show().catch(()=>{})
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true})
 else init()
})()

// 57. Only fixed groups go into the new event names. No browser or account ID.
;(()=>{
  const groups=new Set(['home','intl','domestic','national','transfer','matches','players','news','tools','teams','mag','my','other'])
  const page=()=>{
    const path=location.pathname.replace(/index\.html$/,'')
    const name=path.split('/')[1]
    if(name==='live'||name==='match')return 'matches'
    if(name)return groups.has(name)?name:'other'
    const hash=location.hash.slice(1)
    return hash==='sg-newslinks-sec'?'news':groups.has(hash)?hash:'home'
  }
  if(document.documentElement.hasAttribute('data-local-console'))return
  const {track}=window.ccInsights95
  const send=event=>track('cc57_'+event)
  function entry(){
    const path=location.pathname.replace(/index\.html$/,'')
    const id=({'/live/':'live','/match/':'match','/watch/':'watch','/players/today/':'today','/players/compare/':'compare','/teams/compare/':'clubs','/players/reviews/':'reviews','/transfer/':'transfer'})[path]||
      (/^\/teams\/[\w-]+\/$/.test(path)?'club':/^\/news\/\d[\w-]+\/$/.test(path)?'story':null)
    if(id)track('cc95_view_'+id)
    if(!document.referrer||performance.getEntriesByType('navigation')[0]?.type!=='navigate')return
    try{
      const host=new URL(document.referrer).hostname
      const engine=[['google',/^(www\.)?google\.(com|co\.kr)$/],['naver',/^(m\.)?search\.naver\.com$/],['daum',/^(m\.)?search\.daum\.net$/],['bing',/^(www\.)?bing\.com$/]].find(([,re])=>re.test(host))
      if(engine)track('cc95_entry_'+engine[0])
    }catch{}
  }
  let active=null,ready=false,frozen=false,entered=false
  const clock=()=>performance.now()
  function pause(){
    if(active&&active.start!=null){
      active.ms+=Math.max(0,clock()-active.start)
      active.start=null
    }
  }
  function finish(internal){
    if(!active)return
    pause()
    const kind=internal?'next':active.ms<10000&&!active.action?'brief':'other'
    send(kind+'_'+active.name)
    active=null
  }
  function sync(){
    if(!ready||frozen||document.hidden||document.prerendering)return
    if(!entered){entered=true;entry()}
    const name=page()
    if(active&&active.name!==name)finish(true)
    if(!active){
      active={name,start:clock(),ms:0,action:false,linkAt:-Infinity}
      send('open_'+name)
    }else if(active.start==null)active.start=clock()
  }
  document.addEventListener('click',e=>{
    if(!active)return
    const a=e.target.closest?.('a[href]')
    if(e.target.closest?.('a,button,input,select,textarea,[role=button]'))active.action=true
    if(!a)return
    if(a.matches('#main-navigation [data-nav],#sg-bottomnav [data-nav]')&&groups.has(a.dataset.nav))send('menu_'+a.dataset.nav)
    if(a.matches('#continue57 a'))send('resume_open')
    if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&a.origin===location.origin&&
       (!a.target||a.target==='_self')&&!a.hasAttribute('download')&&a.pathname!==location.pathname)active.linkAt=clock()
    queueMicrotask(sync)
  },true)
  document.addEventListener('input',()=>{if(active)active.action=true},true)
  document.addEventListener('visibilitychange',()=>document.hidden?pause():sync())
  document.addEventListener('prerenderingchange',sync)
  document.addEventListener('cc-route57',sync)
  window.addEventListener('popstate',sync)
  window.addEventListener('hashchange',sync)
  window.addEventListener('pagehide',()=>{
    frozen=true
    if(active)finish(clock()-active.linkAt<3000)
  })
  window.addEventListener('pageshow',()=>{frozen=false;sync()})
  function start(){
    ready=true
    sync()
    const card=document.getElementById('continue57')
    if(!card||!window.IntersectionObserver)return
    let seen=false
    const io=new IntersectionObserver(entries=>{
      if(!seen&&entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.5)&&!document.hidden&&!card.hidden){
        seen=true;send('resume_show');io.disconnect()
      }
    },{threshold:.5})
    io.observe(card)
    document.addEventListener('visibilitychange',()=>{
      if(!seen&&!document.hidden){io.unobserve(card);io.observe(card)}
    })
  }
  document.addEventListener('DOMContentLoaded',()=>queueMicrotask(start),{once:true})
  document.addEventListener('cc-visit57',e=>{
    if(['first','next_day','within_week','later'].includes(e.detail))send('visit_'+e.detail)
  })
})()
// Domestic cup fixtures share provider IDs with the season calendar.
;(()=>{
 const titles={'132':'잉글랜드 FA컵','133':'잉글랜드 리그컵','138':'스페인 국왕컵','209':'독일 DFB 포칼','141':'코파 이탈리아','9551':'코리아컵'}
 const ids=['132','133','138','209','141','9551']
 const request=async path=>{
  const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error('Cup data unavailable')
  return r.json()
 }
 let task
 function load(refresh=false){
  if(refresh)task=null
  if(!task)task=Promise.all([request('/teams/data41/domestic.json'),request('/teams/cup-names.json').catch(()=>({}))]).then(([data,names])=>{
   const cups={}
   for(const id of ids){
    const d=data[id]
    if(!d)continue
    cups[id]=d
    for(const team of Object.values(d.teams)){
     const n=team[0]
     team[2]=n
     team[0]=Object.hasOwn(names,n)?names[n]:window.ccKo44(n)
    }
   }
   return cups
  }).catch(error=>{task=null;throw error})
  return task
 }
 const stage=(round,id)=>{
  const common={'final':'결승','semi-finals':'준결승','quarter-finals':'8강','round of 16':'16강','round of 32':'32강','round of 64':'64강','round of 128':'128강','preliminary round':'예선'}
  const mapped={'132':{3:'64강',4:'32강',5:'16강'},'133':{3:'32강',4:'16강'},'138':{16:'32강',8:'16강'},'9551':{8:'16강'},'209':{1:'64강',2:'32강'}}
  return common[String(round).toLowerCase()]||mapped[id]?.[round]||(/^\d+$/.test(round)&&+round?round+'라운드':'')
 }
 const url=(id,mid)=>'/live/?cup='+encodeURIComponent(id)+'&match='+encodeURIComponent(mid)
 function fixtures(data,test){
  const rows=[]
  for(const id of ids){
   const d=data[id]
   if(!d)continue
   for(const row of d.games){
    const [t,a,b,score,mid,round]=row
    const teams=[d.teams[a],d.teams[b]]
    if(test&&!test(teams,id,row))continue
    rows.push({id,row,t,mid,score,teams,names:teams.map(team=>team[0]),league:titles[id],stage:stage(round,id),href:url(id,mid),decision:d.decisions?.[mid]||{}})
   }
  }
  return rows.sort((a,b)=>a.t.localeCompare(b.t))
 }
 const scoreText=(g,decision=g.decision||{})=>{
  const s=g.score.replace('-',' – ')
  if(!s)return 'VS'
  if(decision.pens)return s+' · 승부차기 '+decision.pens.join('–')
  if(decision.shootout)return s+' · 승부차기'
  return s+(decision.extra?' · 연장':'')
 }
 function matchText(g){
  const base=g.names.join(g.score?'  '+g.score.replace('-',' – ')+'  ':' VS ')
  const d=g.decision||{}
  return base+(d.pens?' · 승부차기 '+d.pens.join('–'):d.shootout?' · 승부차기':d.extra?' · 연장':'')
 }
 window.ccCupBook={ids,titles,load,request,stage,url,fixtures,scoreText,matchText}
})()

// Result protection is optional. Keep the usual home load free of additional requests.
;(()=>{
 const enabled=()=>{try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}}
 let pending=false,request=false
 function load(open){
  if(window.ccSpoiler){if(open)window.ccSpoiler.open();return}
  request=request||open
  if(pending)return
  pending=true
  const script=document.createElement('script')
  script.src='/spoiler.js?v=154'
  script.onload=()=>{pending=false;if(request)window.ccSpoiler?.open();request=false}
  script.onerror=()=>{
   pending=false;script.remove()
   document.documentElement.removeAttribute('data-sp-wait')
   const warning=document.createElement('p')
   warning.setAttribute('role','alert')
   warning.textContent='시청 설정을 불러오지 못했어요. 경기 결과가 보일 수 있어요. 새로고침해 주세요.'
   document.body.prepend(warning)
  }
  document.head.append(script)
 }
 function init(){
  const panel=document.querySelector('#cfg-panel,#settings-panel')
  if(panel&&!document.getElementById('sp-choice')){
   const b=document.createElement('button')
   b.type='button';b.id='sp-choice';b.setAttribute('aria-haspopup','dialog')
   b.textContent='스포일러 방지'+(enabled()?' · 켜짐':'')
   b.onclick=()=>{
    panel.hidden=true
    const toggle=document.querySelector('#cfg-btn,#settings-toggle')
    toggle?.setAttribute('aria-expanded','false');toggle?.focus()
    load(true)
   }
   panel.append(b)
  }
  if(enabled()||/^\/(match|live)\//.test(location.pathname)||location.pathname==='/my/')load(false)
  else document.documentElement.removeAttribute('data-sp-wait')
  addEventListener('storage',e=>{if(e.key==='cc.spoiler.v1'&&enabled()&&!window.ccSpoiler)load(false)})
  addEventListener('pageshow',()=>{if(enabled()&&!window.ccSpoiler)load(false)})
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true})
 else queueMicrotask(init)
})()

// Load reminder code only for readers with saved kickoff alerts.
;(()=>{
 function boot(){
  try{
   if(window.ccKickoff||document.querySelector('script[src^="/pulse/remind.js"]'))return
   if(!Object.values(JSON.parse(localStorage.getItem('cc.matchAlerts.v1')||'{}')).some(x=>x?.kick))return
   const s=document.createElement('script');s.src='/pulse/remind.js?v=163';document.head.append(s)
  }catch{}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot)
 else boot()
 addEventListener('storage',e=>{if(e.key==='cc.matchAlerts.v1')boot()})
})()

;(()=>{
 function attach(){
  const path=location.pathname
  if(/^\/(?:(?:news|mag|teams)\/[^/]+|players\/(?:atlas\/)?[^/]+|match|records\/matches\/\d+)\/$/.test(path))import('/records/related104.js?v=162').catch(()=>{})
  const core=()=>import('/insights/hub103.js?v=162')
  const home=new URLSearchParams(location.search).get('favorites')==='1'?document.querySelector('#sg-home #my-home'):null
  if(home||path==='/briefing/'){
   const start=()=>{
    if(home){
     try{
      if(!['Players','Atlas','Clubs','Leagues'].some(k=>JSON.parse(localStorage.getItem('cc.favorite'+k+'.v1'))?.length))return
     }catch{return}
    }
    core().then(()=>import('/insights/brief103.js?v=162')).catch(()=>{})
   }
   for(const type of ['cc-favorites','cc-clubs','cc-leagues'])document.addEventListener(type,start)
   addEventListener('storage',start)
   start()
  }
  if(/^\/(news|mag)\/[^/]+\/$/.test(path)&&document.querySelector('main article')){
   const box=document.createElement('div')
   box.dataset.videoArticle=path
   document.querySelector('main article').after(box)
  }
  const params=new URLSearchParams(location.search)
  function watch(){
   let slot=document.querySelector('[data-video-player],[data-video-article],[data-video-club],[data-video-match]')
   const match=path.match(/^\/records\/matches\/(\d+)\/$/)?.[1]||
    (path==='/match/'&&(document.querySelector('#detail33 .hero33')?.dataset.matchId||
     params.get('game')||params.get('day')||params.get('fixture')))
   if(!slot&&/^\d+$/.test(match)){
    slot=document.createElement('div')
    slot.dataset.videoMatch=match
    document.querySelector('main')?.after(slot)
   }
   const team=document.querySelector('main[data-team]')
   if(!slot&&team?.dataset.team){
    slot=document.createElement('div')
    slot.dataset.videoClub=team.dataset.team
    const summary=team.querySelector('.season33')
    if(summary)summary.after(slot)
    else team.append(slot)
   }
   const player=document.querySelector('#results[data-id]:not([data-id="korean"])')
   const archive=path.match(/^\/records\/(?:players|appearances)\/([^/]+)\/$/)?.[1]
   if(!slot&&(player||archive)){
    slot=document.createElement('div')
    slot.dataset.videoPlayer=archive||player.dataset.id
    if(player)player.after(slot)
    else document.querySelector('main')?.append(slot)
   }
   const atlas=document.querySelector('#atlas34[data-player] #career36')
   if(!slot&&atlas){
    slot=document.createElement('div')
    slot.dataset.videoPlayer=atlas.parentNode.dataset.player
    atlas.after(slot)
   }
   if(!slot||slot.dataset.checked)return
   slot.dataset.checked='1'
   const run=()=>core().then(()=>import('/insights/videos103.js?v=173')).catch(()=>{})
   if(!window.IntersectionObserver){run();return}
   const observer=new IntersectionObserver(entries=>{
    if(entries.some(x=>x.isIntersecting)){observer.disconnect();run()}
   },{rootMargin:'420px'})
   observer.observe(slot)
  }
  document.addEventListener('cc-video-slot',watch)
  if(path==='/match/')document.addEventListener('cc-match-hero',watch)
  watch()
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach)
 else attach()
})()

// Preserve each section's help and attribution links when adding the shared footer.
;(()=>{
 function footer(){
  if(!document.body.matches('.cc-site')||document.getElementById('end117'))return
  const old=document.querySelector('body>footer,main>footer')
  const el=document.createElement('footer')
  el.id='end117'
  el.innerHTML=`<div class="footbox117">
   <div class="identity"><a class="footbrand" href="/"><img src="/logo-clear.png" width="150" height="40" alt="축구창고"></a>
   <nav aria-label="바로가기"><a href="/live/">경기 일정</a><a href="/players/korean/">해외파</a><a href="/news/">뉴스</a></nav>
   <button class="totop" type="button">맨 위로 <span aria-hidden="true">↑</span></button></div>
   <div class="legal"><nav aria-label="사이트 안내"><a href="/about.html">소개</a><a href="/contact.html">문의·광고 제휴</a><a href="/privacy.html">개인정보처리방침</a><a href="/terms.html">이용약관</a><a href="/player-photos/">사진 출처</a></nav>
   <small>© ${new Date().getFullYear()} 축구창고</small></div></div>`
  const nav=el.querySelector('.legal nav')
  const seen=new Set([...el.querySelectorAll('a')].map(a=>a.href))
  if(old){
   const channels=old.querySelector('#foot153')
   if(channels)el.querySelector('.legal').before(channels)
   for(const a of old.querySelectorAll('a[href]')){
    if(!seen.has(a.href)){seen.add(a.href);nav.append(a)}
   }
   old.remove()
  }
  el.querySelector('button').onclick=()=>{
   const logo=document.querySelector('#cc-head .logo')
   logo?.focus({preventScroll:true})
   window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  }
  document.body.append(el)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',footer,{once:true})
 else footer()
})()
