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
 const find=path=>[...document.querySelectorAll('main a[href]')].filter(a=>a.getAttribute('href')===path&&a.getClientRects().length)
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
    data.anchor={href,index:find(href).indexOf(a),top:a.getBoundingClientRect().top}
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
  for(const type of ['pointerdown','keydown','touchstart','wheel','pagehide','hashchange']){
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
   const rows=mark?find(mark.href):[]
   const a=rows[mark?.index]||rows[0]
   const top=a?scrollY+a.getBoundingClientRect().top-mark.top*innerHeight/back.height:back.y
   if(Number.isFinite(top))window.scrollTo({top,behavior:'instant'})
   if(a&&back.keyboard)a.focus({preventScroll:true})
  }
  function settle(){
   if(!active())return
   requestAnimationFrame(()=>requestAnimationFrame(align))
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
 const names={"sontjehansen":"손체 한센","emiratesstadium":"에미레이츠 스타디움","gtechcommunitystadium":"지테크 커뮤니티 스타디움","oldtrafford":"올드 트래퍼드","anfield":"안필드","tottenhamhotspurstadium":"토트넘 홋스퍼 스타디움","etihadstadium":"에티하드 스타디움","stamfordbridge":"스탬퍼드 브리지","berndleno":"베른트 레노","kennytete":"케니 테테","davidaffengruber":"다비트 아펜그루버","jorgecuenca":"호르헤 쿠엔카","antoneerobinson":"앤토니 로빈슨","sanderberge":"산데르 베르게","sheacharles":"셰이 찰스","alexiwobi":"알렉스 이워비","cesarpalacios":"세사르 팔라시오스","kevin":"케빈","rodrigomuniz":"호드리구 무니스","caoimhinkelleher":"퀴빈 켈러허","michaelkayode":"마이클 카요데","seppvandenberg":"세프 판덴베르흐","vitalyjanelt":"비탈리 야넬트","keanelewispotter":"킨 루이스포터","yehoryarmoliuk":"예호르 야르몰류크","mamadousangare":"마마두 상가레","dangoouattara":"당고 와타라","mikkeldamsgaard":"미켈 담스고르","jaidonanthony":"제이든 앤서니","igorthiago":"이고르 치아구","alissonbecker":"알리송 베케르","josephgomez":"조 고메스","ronaldaraujo":"로날드 아라우호","jeremyjacquet":"제레미 자케","miloskerkez":"밀로시 케르케즈","dominikszoboszlai":"도미니크 소보슬러이","treynyoni":"트레이 니오니","victormunoz":"빅토르 무뇨스","florianwirtz":"플로리안 비르츠","codygakpo":"코디 학포","alexanderisak":"알렉산데르 이사크","jamestrafford":"제임스 트래퍼드","jamesjustin":"제임스 저스틴","nicoelvedi":"니코 엘베디","tarikmuharemovic":"타리크 무하레모비치","jaydenbogle":"제이든 보글","ethanampadu":"이선 암파두","aotanaka":"다나카 아오","gabrielgudmundsson":"가브리엘 구드문드손","seanlongstaff":"션 롱스태프","harrywilson":"해리 윌슨","dominiccalvertlewin":"도미닉 칼버트루인","gianluigidonnarumma":"잔루이지 돈나룸마","abdukodirkhusanov":"압두코디르 후사노프","rubendias":"후벵 디아스","marcguehi":"마크 게히","joskogvardiol":"요슈코 그바르디올","ayyoubbouaddi":"아유브 부아디","elliotanderson":"엘리엇 앤더슨","antoinesemenyo":"앙투안 세메뇨","enzofernandez":"엔소 페르난데스","jeremydoku":"제레미 도쿠","erlinghaaland":"엘링 홀란","emilianomartinez":"에밀리아노 마르티네스","marcopalestra":"마르코 팔레스트라","joshacheampong":"조시 아체암퐁","levicolwill":"리바이 콜윌","pepchavarria":"펩 차바리아","romeolavia":"로메오 라비아","moisescaicedo":"모이세스 카이세도","colepalmer":"콜 파머","morganrogers":"모건 로저스","pedroneto":"페드루 네투","emanuelemegha":"에마뉘엘 에메가","davidraya":"다비드 라야","benwhite":"벤 화이트","williamsaliba":"윌리엄 살리바","gabriel":"가브리엘","riccardocalafiori":"리카르도 칼라피오리","declanrice":"데클란 라이스","brunoguimaraes":"브루누 기마랑이스","nonimadueke":"노니 마두에케","martinodegaard":"마르틴 외데고르","christostzolis":"흐리스토스 촐리스","kaihavertz":"카이 하베르츠","djordjepetrovic":"조르제 페트로비치","adamsmith":"애덤 스미스","jameshill":"제임스 힐","antoniosilva":"안토니우 실바","adrientruffert":"아드리앵 트뤼페르","tyleradams":"타일러 애덤스","alexscott":"알렉스 스콧","rayan":"하얀","justinkluivert":"저스틴 클라위베르트","marcustavernier":"마커스 태버니어","evanilson":"에바니우송","deanhenderson":"딘 헨더슨","chrisrichards":"크리스 리처즈","axeldisasi":"악셀 디사시","jaydeecanvot":"제이디 캉보","oscarmingueza":"오스카르 밍게사","adamwharton":"애덤 워튼","daichikamada":"가마다 다이치","benchilwell":"벤 칠웰","darioosorio":"다리오 오소리오","yeremipino":"예레미 피노","jeanphilippemateta":"장필리프 마테타","sennelammens":"센네 라먼스","diogodalot":"디오구 달로","harrymaguire":"해리 매과이어","aydenheaven":"에이든 헤븐","lukeshaw":"루크 쇼","youritielemans":"유리 틸레만스","andreysantos":"안드레이 산투스","bryanmbeumo":"브라이언 음뵈모","brunofernandes":"브루누 페르난데스","masonmount":"메이슨 마운트","joshuazirkzee":"조슈아 지르크지","konstantinostzolakis":"콘스탄티노스 촐라키스","semiajayi":"세미 아자이","johnegan":"존 이건","nobelmendy":"노벨 멘디","lewiecoyle":"루이 코일","ryangiles":"라이언 자일스","mattcrooks":"맷 크룩스","lucasgournadouath":"뤼카 구르나두아트","reganslater":"리건 슬레이터","olimcburnie":"올리 맥버니","sorbathomas":"소르바 토머스","antoninkinsky":"안토닌 킨스키","pedroporro":"페드로 포로","tosinadarabioyo":"토신 아다라비오요","mickyvandeven":"미키 판더펜","andrewrobertson":"앤드루 로버트슨","archiegray":"아치 그레이","rodrigobentancur":"로드리고 벤탕쿠르","mohammedkudus":"모하메드 쿠두스","jamesmaddison":"제임스 매디슨","lucawilliamsbarnett":"루카 윌리엄스바넷","dominicsolanke":"도미닉 솔란케","ataberkdadakdeniz":"아타베르크 다다크데니즈","sabahattindestici":"사바하틴 데스티지","ardakizildag":"아르다 크즐다으","myentyabena":"미엔티 아베나","efesarikaya":"에페 사르카야","ulrichmeleke":"울리히 멜레케","deiansorescu":"데이안 소레스쿠","ogunozcicek":"오귄 외즈치체크","alexandrumaxim":"알렉산드루 막심","halildervisoglu":"할릴 데르비숄루","serdardursun":"세르다르 두르순","alexandernubel":"알렉산더 뉘벨","amirmurillo":"아미르 무리요","tiagodjalo":"티아구 잘로","yasinozcan":"야신 외즈잔","kassoumouattara":"카숨 와타라","salihozcan":"살리흐 외즈잔","vaclavcerny":"바츨라프 체르니","juniorolaitan":"주니오르 올라예탄","orkunkokcu":"오르쿤 쾨크취","ilhanfakili":"일한 파클르","dusanvlahovic":"두샨 블라호비치","joangarcia":"조안 가르시아","juleskounde":"쥘 쿤데","paucubarsi":"파우 쿠바르시","ericgarcia":"에릭 가르시아","gerardmartin":"제라르 마르틴","rodri":"로드리","ferminlopez":"페르민 로페스","daniolmo":"다니 올모","karimadeyemi":"카림 아데예미","raphinha":"하피냐","anthonygordon":"앤서니 고든","thibautcourtois":"티보 쿠르투아","federicovalverde":"페데리코 발베르데","antoniorudiger":"안토니오 뤼디거","deanhuijsen":"딘 하위선","alvarocarreras":"알바로 카레라스","bernardosilva":"베르나르두 실바","eduardocamavinga":"에두아르도 카마빙가","ardaguler":"아르다 귈레르","judebellingham":"주드 벨링엄","viniciusjunior":"비니시우스 주니오르","kylianmbappe":"킬리안 음바페","svenulreich":"스벤 울라이히","josipstanisic":"요시프 스타니시치","dayotupamecano":"다요 우파메카노","jonathantah":"요나탄 타","hirokiito":"이토 히로키","tombischof":"톰 비쇼프","aleksandarpavlovic":"알렉산다르 파블로비치","lennartkarl":"레나르트 카를","nathanielbrown":"너새니얼 브라운","luisdiaz":"루이스 디아스","noahcodjoevora":"노아 코조에보라","mathiasjensen":"마티아스 옌센","harrykane":"해리 케인","bukayosaka":"부카요 사카","lamineyamal":"라민 야말","lionelmessi":"리오넬 메시","cristianoronaldo":"크리스티아누 호날두","michaelolise":"마이클 올리세","jamalmusiala":"자말 무시알라","manuelneuer":"마누엘 노이어","pedri":"페드리","gavi":"가비","robertlewandowski":"로베르트 레반도프스키","mohamedsalah":"모하메드 살라","virgilvandijk":"버질 판데이크","federicochiesa":"페데리코 키에사","antoinegriezmann":"앙투안 그리즈만","julianalvarez":"훌리안 알바레스","philfoden":"필 포든","kevindebruyne":"케빈 더브라위너","jenscastrop":"옌스 카스트로프","hojaelee":"이호재","leehojae":"이호재","hyunjulee":"이현주","leehyunju":"이현주","hwanguijo":"황의조","uijohwang":"황의조","leeseungjoon":"이승준","seungjoonlee":"이승준","leetaeseok":"이태석","taeseoklee":"이태석","leekanghee":"이강희","kangheelee":"이강희","sangbinjeong":"정상빈","jeongsangbin":"정상빈","keeheekim":"김기희","kimkeehee":"김기희","jeongwooyeong":"정우영","wooyeongjeong":"정우영","kimjisoo":"김지수","jisookim":"김지수","hyeokkyukwon":"권혁규","kwonhyeokkyu":"권혁규","sonheungmin":"손흥민","heungminson":"손흥민","leekangin":"이강인","kanginlee":"이강인","kimminjae":"김민재","minjaekim":"김민재","hwangheechan":"황희찬","heechanhwang":"황희찬","hwanginbeom":"황인범","inbeomhwang":"황인범","yangminhyeok":"양민혁","minhyeokyang":"양민혁","ohhyeongyu":"오현규","hyeongyuoh":"오현규","leejaesung":"이재성","jaesunglee":"이재성","baejunho":"배준호","junhobae":"배준호","leehanbeom":"이한범","hanbeomlee":"이한범","eomjisung":"엄지성","jisungeom":"엄지성","kimminsu":"김민수","minsukim":"김민수","yanghyunjun":"양현준","hyunjunyang":"양현준","paikseungho":"백승호","seunghopaik":"백승호","choguesung":"조규성","guesungcho":"조규성","honghyunseok":"홍현석","hyunseokhong":"홍현석","castropjens":"옌스 카스트로프","leeyoungjun":"이영준","youngjunlee":"이영준","kimyegeon":"김예건","yegeonkim":"김예건","seolyoungwoo":"설영우","youngwooseol":"설영우","songminkyu":"송민규","minkyusong":"송민규","gaziantepfk":"가지안테프","fczurich":"취리히","lask":"라스크","eintrachtbraunschweig":"브라운슈바이크","herthabsc":"헤르타 베를린","casapiaac":"카사 피아","estreladaamadora":"에스트렐라 아마도라","samsunspor":"삼순스포르","wurzburgerkickers":"뷔르츠부르크","fckobenhavn":"코펜하겐","westbromwichalbion":"웨스트브로미치","charltonathletic":"찰턴 애슬레틱","hibernian":"히버니언","portsmouth":"포츠머스","stokecity":"스토크 시티","academicoviseu":"아카데미쿠 비제우","alemanniaaachen":"알레마니아 아헨","altach":"알타흐","amedsportif":"아메드","bochum":"보훔","borussiamonchengladbach":"묀헨글라트바흐","braga":"브라가","darmstadt":"다름슈타트","fcdallas":"댈러스","fcheidenheim":"하이덴하임","famalicao":"파말리캉","freiburg":"프라이부르크","fulhamu21":"풀럼 U21","grazerak":"그라처 AK","hamburgersv":"함부르크","hoffenheimii":"호펜하임 2군","houstondynamofc":"휴스턴 다이너모","isparta32spor":"으스파르타 32","kasimpasa":"카슴파샤","konyaspor":"코니아스포르","lagalaxy":"로스앤젤레스 갤럭시","losangelesfc":"로스앤젤레스 FC","mafra":"마프라","mainz05":"마인츠","paderborn":"파더보른","rbleipzig":"라이프치히","realsaltlake":"레알 솔트레이크","ried":"리트","rioave":"히우 아브","salzburg":"잘츠부르크","stokecityu21":"스토크 시티 U21","sturmgraz":"슈투름 그라츠","sunderlandu21":"선덜랜드 U21","vancouverwhitecaps":"밴쿠버 화이트캡스","vfbstuttgart":"슈투트가르트","viktoriakoln1904":"빅토리아 쾰른","wsgtirol":"티롤","wehenwiesbaden":"베헨 비스바덴","wolfsbergerac":"볼프스베르크"}
 window.ccKo44=value=>{
  if(value==='아스날')return '아스널'
  if(typeof value!=='string'||/[가-힣]/.test(value))return value
  const k=value.normalize('NFD').toLowerCase().replaceAll('ı','i').replaceAll('ø','o').replace(/[^a-z0-9]/g,'')
  return Object.hasOwn(names,k)?names[k]:value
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
    input.placeholder=innerWidth<=370?'축구 검색':'선수·구단·도구 검색'
    input.setAttribute('aria-label','선수, 구단, 경기 해설과 도구 검색')
    input.setAttribute('aria-controls',out.id)
    const placeholder=input.placeholder
    const key='cc.searchRecent.v1'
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
        else localStorage.removeItem(key)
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
    const open=flag=>{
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
      if(!closed&&!out.hidden&&input.value.trim()&&!window.ccSearchIndex&&!pending){
        input.focus({preventScroll:true})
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
      }else face.textContent=({tools:'도구',brief:'해설',club:'구단',player:'선수',page:'메뉴'})[item.kind]||'읽기'
      return face
    }
    function history(){
      const items=get()
      if(!items.length){open(false);return}
      const head=make('div','','finder-head30'),all=make('button','전체 삭제')
      all.onclick=()=>{save([]);input.focus();draw()}
      head.append(make('strong','최근 검색어'),all);out.append(head)
      for(const word of items){
        const row=make('div','','finder-recent30'),go=make('button',word),del=make('button','×')
        go.onclick=()=>{input.value=word;input.focus();load();draw()}
        del.setAttribute('aria-label',word+' 검색어 삭제')
        del.onclick=()=>{save(items.filter(x=>x!==word));input.focus();draw()}
        row.append(go,del);out.append(row)
      }
      open(true)
    }
    let timer40,closed=false
    const groups={player:'선수',club:'구단',story:'기사',tools:'도구',page:'메뉴'}
    const groupOf=item=>['mag','brief'].includes(item.kind)?'story':item.kind
    function draw(resume){
      clearTimeout(timer40)
      const q=input.value.trim(),index=window.ccSearchIndex
      out.replaceChildren()
      out.scrollTop=0
      if(index)input.placeholder=placeholder
      if(!q){history();return}
      const found=index?(window.ccStories.searchAll||window.ccStories.search)(q,index):[]
      const term=q.toLowerCase().replace(/\s/g,'')
      if(!resume&&index&&term.length>=2){
        const hit=found.find(x=>x.category==='경기 일정'&&x.url.includes('?player=')&&/^\/players\/schedule\//.test(x.url))||found.find(x=>['player','club','tools'].includes(x.kind)&&x.title.replace(/\s/g,'').toLowerCase().startsWith(term))
        const safe=hit?hit.title.split(' 경기')[0].replace(' 소속팀 일정·중계',' 일정').slice(0,38):['해외파','일정','순위','경기','이적시장','분석','칼럼','실시간'].includes(term)?term:'기타'
        timer40=setTimeout(()=>{
          if(typeof window.gtag==='function')window.gtag('event','search_summary',{search_term:safe,result_group:found.length?'hits':'empty'})
        },750)
      }
      if(!found.length){
        const msg=make('p',pending?'검색 목록을 불러오고 있어요.':index?'일치하는 결과가 없어요. 선수 이름이나 구단명, 초성 두 글자 이상으로 검색해 보세요.':'검색 목록을 불러오지 못했어요.')
        msg.setAttribute('role','status');out.append(msg)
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
      out.append(filters,list)
      if(filters.childElementCount===6)filters.classList.add('wide62')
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
        const kind={player:'선수',club:'구단',brief:'해설',tools:'도구',page:'메뉴'}[item.kind]||'매거진'
        const shortTitle=item.kind==='club'&&item.url!=='/teams/'?item.title.split(' 경기')[0]:item.title
        copy.append(make('small',kind+' · '+(item.category||'축구창고')+(item.kind==='brief'?' · '+item.date.replaceAll('-','.'):'')),make('strong',shortTitle))
        a.append(icon(item),copy)
        a.addEventListener('click',()=>{
          if(q.length<=60)save([q,...get().filter(s=>s.toLowerCase()!==q.toLowerCase())])
          if(typeof window.gtag==='function')window.gtag('event','search_result_click',{result_path:a.pathname,result_position:i+1})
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
      if(window.ccSearchIndex||pending||!window.ccStories)return
      pending=true
      out.setAttribute('aria-busy','true')
      try{
        if(window.ccSearchLoading)await window.ccSearchLoading
        if(!window.ccSearchIndex){
          const rows=window.ccIndex55?await window.ccIndex55():await fetch('/discovery-index.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)}).then(r=>r.ok?r.json():null)
          if(rows)window.ccSearchIndex=window.ccStories.select(rows).index
        }
      }catch{}finally{pending=false;out.setAttribute('aria-busy','false');if(!closed&&input===document.activeElement)draw()}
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
    input.addEventListener('focus',e=>{closed=false;if(out.contains(e.relatedTarget)&&!out.hidden)return;load();draw()})
    input.addEventListener('input',()=>{closed=false;load();draw()})
    input.addEventListener('click',()=>{if(out.hidden){closed=false;load();draw()}})
    document.addEventListener('click',e=>{if(!e.composedPath().includes(wrap))open(false)})
    wrap.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))open(false)})
    wrap.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229||out.hidden)return
      const links=[...out.querySelectorAll('a,.finder-recent30 button:first-child')],i=links.indexOf(e.target)
      if(e.key==='Escape'){e.preventDefault();input.focus();closed=true;open(false);return}
      if(!links.length||e.target.closest('.filters62,.more62'))return
      if(e.key==='Enter'&&e.target===input&&input.value.trim()){e.preventDefault();links[0].click()}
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
  b.style.cssText='display:block;margin:12px auto;padding:11px 19px;border:1px solid #699586;border-radius:999px;font:700 14px system-ui;background:#10342e;color:#d6ff73;cursor:pointer'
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
   if(!Array.isArray(data.players))throw Error('players')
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
  const entry=items.find(i=>i.id===p.id&&i.team===p.profile.team)
  const news=(entry?.news||[]).filter(n=>/^https:\/\//.test(n.url))
  const g=p.form?.games?.[0]
  if(g&&!news.some(n=>n.url===g.source))news.push({date:g.date,url:g.source,source:'풋몹 경기 기록',title:window.ccKo44(g.opponent)+'전 '+g.status+(g.minutes?' '+g.minutes+'분':'')+' · '+g.score})
  news.sort((a,b)=>b.date.localeCompare(a.date))
  const fixtures=(entry?.fixtures||[]).filter(f=>/^https:\/\//.test(f.source)&&Date.parse(f.kickoff)>Date.now()-5*3600000&&(!g||g.date<f.kickoff.slice(0,10)))
  const next=p.profile.next
  if(next&&!fixtures.some(f=>String(f.key)===String(next[3])||f.kickoff.startsWith(next[0]))&&(!entry||entry.fixtures.every(x=>x.checked<p.checked))){
   const [t,h,a,key]=next
   if([h,a].includes(p.club)&&/^\d+$/.test(key)&&Date.parse(t+':00+09:00')>Date.now())fixtures.push({key,kickoff:t+':00+09:00',opponent:p.club===h?a:h,venue:p.club===h?'홈':'원정',competition:'소속팀 경기',source:'https://www.fotmob.com/match/'+key,checked:p.checked})
  }
  fixtures.sort((a,b)=>a.kickoff.localeCompare(b.kickoff))
  return {...p,news:news.slice(0,5),fixtures:raw?fixtures:fixtures.map(x=>({...x,opponent:window.ccKo44(x.opponent)})),club:raw?p.club:(p.clubKo||p.club)}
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
   ['홈·뉴스',['home','news','intl','domestic','national',['/mag/','매거진','book65']]],
   ['경기·도구',['matches',['/live/','실시간 경기','live'],['/my/','내 일정','matches'],
     ['/?favorites=1','관심 목록','star'],['/stats/','통계센터','rank'],'tools']],
   ['선수·구단',['players',['/players/today/','오늘의 해외파','ball'],
     ['/players/schedule/','해외파 일정','matches'],['/players/compare/','선수 비교','compare'],
     ['/players/atlas/','선수 찾기','find65'],'teams','transfer',['/transfer/','이적 검색','find65']]]
  ]
  const rows=[],seen=new Set(),grid=make('div',null,'groups65')
  for(const [label,items] of groups){
   const section=make('div',null,'group65'),links=make('div',null,'short42')
   section.setAttribute('role','group');section.setAttribute('aria-label',label)
   for(const item of items){
    const source=primary.get(item)
    if(!source&&!Array.isArray(item))continue
    const [url,text,name]=source?[source.href,source.textContent.trim(),item]:item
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
    const last=rows[rows.length-1]?.a
    if(e.shiftKey&&e.target===close){e.preventDefault();last?.focus()}
    else if(!e.shiftKey&&e.target===last){e.preventDefault();close.focus()}
   })
  }
  function dismiss(){
   if(native){box.close();return}
   veil.hidden=true
   box.removeAttribute('open')
   document.documentElement.classList.remove('menuOpen68')
   more.focus({preventScroll:true})
  }
  more.onclick=()=>{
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
  const data=(await res.json())[key]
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
  if(/^\/(ops|status)(\/|$)/.test(location.pathname))return
  function send(event){
    try{
      if(typeof window.gtag!=='function'||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||window['ga-disable-G-TKC505GRGB'])return
      window.gtag('event','cc57_'+event,{
        page_location:location.origin+location.pathname,
        page_referrer:document.referrer?new URL(document.referrer).origin:''
      })
    }catch{}
  }
  let active=null,ready=false,frozen=false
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
