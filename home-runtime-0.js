
// ── ⚙️ 설정 드롭다운 (모바일 대응: 컨트롤 4종 묶음) ─────
function toggleCfg(){
  const p=document.getElementById("cfg-panel");
  if(p){p.hidden=!p.hidden;document.getElementById("cfg-btn").setAttribute("aria-expanded",String(!p.hidden));}
  return false;
}
document.addEventListener("click",function(e){
  const p=document.getElementById("cfg-panel");
  if(p&&!p.hidden&&!e.target.closest("#cfg-panel")&&!e.target.closest("#cfg-btn")) p.hidden=true;
  const g=document.getElementById("gs-out");
  if(g&&!g.hidden&&!e.target.closest("#gs-wrap")) g.hidden=true;
});

// ── 🔎 상단바 통합 검색 (도구 + 글 + 게시판) ─────────────
var GS_VIEWS=[["국가대표","national"],["경기 일정·순위","matches"],["해외축구","intl"],["국내축구","domestic"],["이적시장","transfer"],["커뮤니티","part"],["게시판","part"],
  ["킥오프 매거진","mag"],["추천 도구","hot"],["도구함","tools"],["소개","about"],["문의하기","contact"]];
function gSearch(){
  var inp=document.getElementById("gsearch"),out=document.getElementById("gs-out");
  if(!inp||!out) return;
  var q=(inp.value||"").trim().toLowerCase();
  if(q.length<1){out.hidden=true;out.innerHTML="";return;}
  var html="";
  var tools=(window.ALLT||[]).filter(function(t){return t[2].toLowerCase().indexOf(q)>-1;}).slice(0,6);
  if(tools.length){
    html+='<div class="gcat">🧰 도구</div>'+tools.map(function(t){
      return '<a href="#" onclick="return gsGo(\'tool\',\''+t[0]+'\')">'+t[1]+' '+t[2]+'</a>';
    }).join("");
  }
  var arts=[];
  try{
    Object.keys(ARTICLES).forEach(function(k){
      var a=ARTICLES[k];
      if((a.t+" "+(a.cat||"")).toLowerCase().indexOf(q)>-1) arts.push([k,a.t]);
    });
  }catch(e){}
  if(arts.length){
    html+='<div class="gcat">📖 글</div>'+arts.slice(0,5).map(function(a){
      return '<a href="#" onclick="return gsGo(\'art\',\''+a[0]+'\')">'+a[1]+'</a>';
    }).join("");
  }
  var views=GS_VIEWS.filter(function(v){return v[0].toLowerCase().indexOf(q)>-1;});
  if(views.length){
    html+='<div class="gcat">📂 게시판</div>'+views.map(function(v){
      return '<a href="#" onclick="return gsGo(\'view\',\''+v[1]+'\')">'+v[0]+'</a>';
    }).join("");
  }
  out.innerHTML=html||'<div class="gcat">검색 결과가 없습니다</div>';
  out.hidden=false;
}
function gsGo(kind,key){
  var inp=document.getElementById("gsearch"),out=document.getElementById("gs-out");
  if(out){out.hidden=true;out.innerHTML="";}
  if(inp) inp.value="";
  if(kind==="tool") location.assign("/tools/"+encodeURIComponent(key)+"/");
  else if(kind==="art") openArticle(key);
  else navTo(key);
  return false;
}
function gsKey(ev){
  if(ev.key==="Enter"){
    var first=document.querySelector("#gs-out a");
    if(first){ev.preventDefault();first.click();}
  }else if(ev.key==="Escape"){
    var out=document.getElementById("gs-out");
    if(out) out.hidden=true;
  }
}

// ── 📤 결과 공유 (모바일: 공유 시트 / PC: 클립보드 복사) ──
function shareText(t){
  const msg=t+"\n\n⚽ 축구창고 "+location.href.split("#")[0];
  if(navigator.share){
    navigator.share({text:msg}).catch(function(){});
  }else if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(msg).then(
      function(){alert("결과가 복사되었습니다! 원하는 곳에 붙여넣어 공유하세요.");},
      function(){prompt("아래 내용을 복사하세요:",msg);}
    );
  }else{
    prompt("아래 내용을 복사하세요:",msg);
  }
}
function shareQuiz(){
  shareText("🏟️ 축구 팬 레벨 테스트: "+(window.lastQuizScore||0)+"/10 — "+(window.lastQuizLevel||"")+"\n너도 도전해볼래?");
}
function sharePos(){
  shareText("🧬 나의 축구 포지션 테스트 결과: "+(window.lastPos||"?")+"\n너는 어느 포지션일까?");
}
function shareSplit(){
  if(window.lastSplit) shareText(window.lastSplit);
}

// ── 화이트/블랙 모드 전환 ──────────────────────────────
// 우선순위: 저장된 선택 > OS 설정. 선택은 localStorage에 저장되어 재방문 시 유지.
function applyTheme(mode){
  document.documentElement.setAttribute("data-theme",mode);
  ['light','dark'].forEach(function(value){const button=document.getElementById('mode-'+value);if(button)button.setAttribute('aria-pressed',String(mode===value));});
}
function chooseTheme(mode){
  if(!['light','dark'].includes(mode))return;
  try{localStorage.setItem('theme',mode);}catch(e){}
  applyTheme(mode);
}
function toggleTheme(){chooseTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');}
(function(){
  let saved=null;
  try{saved=localStorage.getItem("theme");}catch(e){}
  const prefers=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(["light","dark"].includes(saved)?saved:(prefers?"dark":"light"));
})();

// 색상 팔레트·글꼴은 기본 디자인으로 고정한다.
document.documentElement.removeAttribute('data-palette');
document.documentElement.setAttribute('data-font','system');
// ── 뷰(탭) 전환: 항목 클릭 시 해당 내용만 표시 ──────────
let lastListView="home";
// ── 브라우저 뒤로가기 지원: 화면 전환을 URL 해시로 히스토리에 기록 ──
var NAV_SILENT=false; // true면 해시를 기록하지 않음 (뒤로가기로 인한 이동일 때)
function setHash(h){
  if(NAV_SILENT) return;
  if("#"+h===location.hash) return;
  try{history.pushState(null,"","#"+h);document.dispatchEvent(new Event("cc-route57"));}
  catch(e){NAV_SILENT=true;location.hash=h;setTimeout(function(){NAV_SILENT=false;},0);}
}
function navTo(v){
  if(v==="tools"){location.assign("/tools/");return false;}
  if(v==="matches" || v==="sg-newslinks-sec"){
    const target=document.getElementById(v==="matches"?"match-centre":v);
    const silent=NAV_SILENT; NAV_SILENT=true; navTo("home"); NAV_SILENT=silent; setHash(v);
    document.querySelectorAll("nav a[data-nav]").forEach(a=>{const on=a.dataset.nav===v;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
    requestAnimationFrame(()=>{target.scrollIntoView({behavior:"instant",block:"start"});target.focus({preventScroll:true})}); return false;
  }
  curView=v;
  if(v!=="article") setHash(v);
  if(v!=="article") lastListView=v;
  if(LANG==="en") setTimeout(function(){translateView(v);},80); // EN 모드: 새 화면 자동 번역
  document.querySelectorAll("[data-view]").forEach(el=>{
    el.hidden = !el.dataset.view.split(" ").includes(v);
  });
  document.querySelectorAll("nav a[data-nav]").forEach(a=>{
    a.classList.toggle("on", a.dataset.nav===v);
    if(a.dataset.nav===v)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
  window.scrollTo({top:0,behavior:"smooth"});
  return false; // 링크 기본 동작 방지
}
function navTool(id){
  location.assign(/^[a-z0-9-]+$/.test(id)?"/tools/"+id+"/":"/tools/");
}

// Standalone tools are indexed by the same catalog as the header search.
window.ALLT=[];
function renderSideDday(){
  const el=document.getElementById("side-dday");
  if(el)el.innerHTML='<a href="/#matches">경기 일정과 순위 보기 →</a>';
}
renderSideDday();
const ARTICLES={
 "kangin": {
  "t": "이강인 등 선수 소식, 기록과 보도를 대조하는 법",
  "cat": "기록·전술",
  "summary": "소속·출전·이적 이야기를 확인하는 순서를 정리했습니다."
 },
 "wchistory": {
  "t": "월드컵 결승, 90분 안에 끝난 경기는 몇 번일까?",
  "cat": "기록·전술",
  "summary": "2006~2026년 결승 6경기 중 5경기가 연장으로 갔습니다. 역대 결승 22경기를 정규시간·연장·승부차기로 나눠 비교합니다."
 },
 "stats": {
  "t": "승률 60%인 두 팀의 승점은 왜 다를까",
  "cat": "기록·전술",
  "summary": "승률·경기당 승점·순위를 한 가지 숫자로 혼동하지 않도록 가상 기록을 비교합니다."
 },
 "rules": {
  "t": "축구 판정, 위치·행동·재개를 나누어 보기",
  "cat": "기록·전술",
  "summary": "장면 한 컷만으로 결론을 내리기 전에 확인할 기준입니다."
 },
 "coachvoid": {
  "t": "대표팀 소집 소식, 발표와 출전을 구분하기",
  "cat": "기록·전술",
  "summary": "명단 발표부터 경기 기록까지 어떤 자료를 확인해야 할까요?"
 },
 "watch": {
  "t": "해외축구 시청, 결제 전에 확인할 순서",
  "cat": "관람·구매",
  "summary": "서비스 이름부터 고르기보다 보고 싶은 경기와 이용 조건을 기준으로 비교하세요."
 },
 "london": {
  "t": "런던 축구 여행, 경기 하나를 중심으로 계획하기",
  "cat": "관람·구매",
  "summary": "티켓·숙소·이동을 따로 확정하지 않도록 순서를 정리했습니다."
 },
 "calendar": {
  "t": "새벽 축구 일정, 날짜를 틀리지 않고 읽는 법",
  "cat": "관람·구매",
  "summary": "시간 숫자만 옮기지 말고 원본 시간대·한국 날짜·예상 종료 시점을 나누어 확인하세요."
 },
 "xg": {
  "t": "xG가 높은 팀이 졌다: 숫자를 해석하는 순서",
  "cat": "기록·전술",
  "summary": "득점 기회의 질과 실제 결과를 나누어 보면 경기 기록을 더 차분하게 읽을 수 있습니다."
 },
 "ucl": {
  "t": "챔스 리그 페이즈 순위별 16강 진출 조건과 대진",
  "cat": "기록·전술",
  "summary": "2026/27 챔피언스리그 1~8위는 16강 직행, 9~24위는 플레이오프에 진출합니다. 최종 순위를 입력해 상대 후보와 동률 기준을 확인하세요."
 },
 "kleague": {
  "t": "K리그 첫 직관 준비물과 예매 체크리스트",
  "cat": "관람·구매",
  "summary": "홈석과 원정석 선택부터 모바일 티켓, 경기장 반입 규정, 막차까지 확인하고 출발 시간을 계산해 보세요."
 },
 "seats": {
  "t": "축구장 좌석, 높이와 위치를 나눠 고르기",
  "cat": "관람·구매",
  "summary": "가까운 좌석과 경기 흐름이 잘 보이는 좌석은 다른 선택일 수 있습니다."
 },
 "futsal": {
  "t": "구장 예약 후 축구화 밑창 확인하기",
  "cat": "관람·구매",
  "summary": "발 사이즈와 구장에 맞는 밑창 선택을 서로 다른 단계로 나눕니다."
 },
 "fpl": {
  "t": "FPL 첫 스쿼드, 예산과 출전 구성을 함께 보기",
  "cat": "기록·전술",
  "summary": "비싼 선수 이름을 채우기 전에 필요한 자리와 마감 시간을 확인합니다."
 },
 "boots": {
  "t": "축구화 선택: 발 길이보다 먼저 확인할 것",
  "cat": "관람·구매",
  "summary": "사이즈 하나만으로 축구화를 결정하지 않도록 측정·제품 안내·구장 조건을 차례대로 확인합니다."
 },
 "jersey": {
  "t": "유니폼 구매, 실측표부터 비교하기",
  "cat": "관람·구매",
  "summary": "같은 M 사이즈여도 다른 옷입니다. 주문 전 비교할 기준을 정리했습니다."
 },
 "glossary": {
  "t": "축구 전술 용어, 장면으로 이해하기",
  "cat": "기록·전술",
  "summary": "용어를 외우기보다 어디에서 누가 무엇을 하는지 살펴봅니다."
 },
 "fm": {
  "t": "FM 전술을 경기 장면과 연결해 읽기",
  "cat": "기록·전술",
  "summary": "특정 버전의 필승 전술 대신 배치·역할·전환을 나누어 봅니다."
 },
 "dawn": {
  "t": "새벽 경기 시청, 알람과 다시보기 계획하기",
  "cat": "관람·구매",
  "summary": "시간 변환은 일정 가이드에 맡기고 실제 시청 준비에 집중합니다."
 }
};

/* ══════════════════════════════════════════════════════════════════════
   ↓↓↓ 재구성 복원 구간 ↓↓↓
   이전 세션에서 이 지점 이후 스크립트가 잘려 나갔습니다.
   아티클 리더 · 인기 랭킹 · 주간 챌린지 · 승부예측 · 뉴스 로더 ·
   경기일정 위젯 · 이적창 카운트다운 · i18n 을 계약(요소 id·주석)대로 복원.
   ══════════════════════════════════════════════════════════════════════ */

// ── 공용 헬퍼 ──────────────────────────────────────────
function escHtml(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function navToolA(id){navTool(id);return false;}
function nowT(){return new Date().toLocaleString("ko-KR",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});}
function stamp(id,txt){var e=document.getElementById(id);if(e)e.textContent=txt;}

// ── 아티클 리더 ────────────────────────────────────────
function openArticle(id){
  const path = Object.prototype.hasOwnProperty.call(ARTICLES,id) ? "/mag/"+id+"/" : "/mag/";
  if(location.hash==="#article-"+id)location.replace(path);
  else location.assign(path);
  return false;
}
// ── 매거진 전체 목록 ───────────────────────────────────
function buildMagList(){
  var box=document.getElementById("mag-list"); if(!box) return;
  var order=["watch","london","calendar","xg","ucl","boots","jersey","dawn","glossary","fm","fpl","kleague","seats","futsal","transfer"];
  var seen={}, ids=[];
  order.concat(Object.keys(ARTICLES)).forEach(function(id){ if(ARTICLES[id]&&!seen[id]){seen[id]=1;ids.push(id);} });
  box.innerHTML='<ul class="plist">'+ids.map(function(id){
    var a=ARTICLES[id];
    return '<li><span class="pill">'+escHtml(a.cat)+'</span><a href="#" onclick="return openArticle(\''+id+'\')"><b>'+escHtml(a.t)+'</b></a></li>';
  }).join("")+'</ul>';
}

// quality-preview.js supplies the editorial recommendations.
function renderRank(){}
function isoWeekKey(d){d=d||new Date();var dt=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));var day=dt.getUTCDay()||7;dt.setUTCDate(dt.getUTCDate()+4-day);var ys=new Date(Date.UTC(dt.getUTCFullYear(),0,1));var wk=Math.ceil((((dt-ys)/86400000)+1)/7);return dt.getUTCFullYear()+"-W"+(wk<10?"0"+wk:wk);}
var WK=isoWeekKey();
function bestChal(){var v=-1;try{v=parseInt(localStorage.getItem("chal-"+WK)||"-1",10);}catch(e){}return v;}
function renderChal(){
  var stat=document.getElementById("chal-stat"); if(!stat) return;
  var best=bestChal();
  var sh=document.getElementById("chal-share");
  if(best<0){
    stat.innerHTML="이번 주 아직 기록이 없습니다. <b>축구 팬 레벨 테스트</b> 10문제 한 라운드에 도전해 첫 기록을 세워보세요!";
    if(sh) sh.hidden=true;
  }else{
    stat.innerHTML="이번 주 최고 기록 <b style='font-size:20px;color:var(--pitch)'>"+best+" / 10</b> <span class='small' style='color:var(--sub)'>("+WK+" · 매주 월요일 초기화)</span>";
    if(sh) sh.hidden=false;
  }
}
function shareChal(){var b=bestChal();shareText("🏆 이번 주 축구 퀴즈 챌린지 최고 기록: "+(b<0?0:b)+"/10\n너도 도전해봐!");}

// ── ⚽ 이번 주 축구 취향 투표 ──────────────────────────
var VOTES=[
  {id:"preference-play",q:"선호하는 경기 스타일은?",a:"점유와 패스",b:"빠른 역습"},
  {id:"preference-watch",q:"더 즐기는 관전 방식은?",a:"현장 직관",b:"집에서 중계"},
  {id:"preference-time",q:"주로 보는 콘텐츠는?",a:"경기 생중계",b:"하이라이트"}
];
function curVote(){var w=0;try{w=parseInt((WK.split("W")[1]||"1"),10);}catch(e){}return VOTES[w%VOTES.length];}
function renderVote(){
  var v=curVote();
  var q=document.getElementById("vote-q"), btns=document.getElementById("vote-btns"), out=document.getElementById("vote-out");
  if(!q||!btns||!out) return;
  q.textContent=v.q;
  var voted=null; try{voted=localStorage.getItem("vote-"+v.id);}catch(e){}
  if(voted){btns.innerHTML="";showVoteResult(v,voted);}
  else{
    btns.innerHTML='<button class="go" onclick="castVote(\''+v.id+'\',\'a\')">'+escHtml(v.a)+'</button>'
      +'<button class="go" style="background:var(--green-2)" onclick="castVote(\''+v.id+'\',\'b\')">'+escHtml(v.b)+'</button>';
    out.innerHTML="";
  }
}
function castVote(id,side){try{localStorage.setItem("vote-"+id,side);}catch(e){}renderVote();}
function showVoteResult(v,side){var out=document.getElementById("vote-out");if(out)out.innerHTML='<p>내 선택: <b>'+escHtml(side==="a"?v.a:v.b)+'</b></p><p class="note">이 기기에만 저장되는 선택입니다. 다른 이용자의 응답은 집계하지 않습니다.</p>';}

// ── 📌 이번 주 추천 글 (홈 CTA) ────────────────────────
function renderWeeklyPick(){
  var box=document.getElementById("weekly-pick"); if(!box) return;
  var picks=["watch","london","xg","boots","ucl","fpl","kleague","dawn"];
  var w=0;try{w=parseInt((WK.split("W")[1]||"1"),10);}catch(e){}
  var id=picks[w%picks.length]; var a=ARTICLES[id]||ARTICLES.watch;
  box.innerHTML='<b>📌 이번 주 추천 글</b>'+escHtml(a.t)+'<a href="#" onclick="return openArticle(\''+id+'\')">읽어보기 →</a>';
}

// ── 💡 아이디어·제보 제출 ──────────────────────────────
function submitIdea(){
  var t=document.getElementById("idea-text"), out=document.getElementById("idea-out");
  if(!t||!out) return;
  var v=(t.value||"").trim();
  if(v.length<5){out.className="result show";out.innerHTML="조금 더 자세히(5자 이상) 적어 주세요.";return;}
  try{var arr=JSON.parse(localStorage.getItem("ideas")||"[]");arr.push({t:v,d:Date.now()});localStorage.setItem("ideas",JSON.stringify(arr));}catch(e){}
  t.value="";
  out.className="result show";
  out.innerHTML="✅ 소중한 의견 감사합니다! 확인 후 반영하겠습니다.<div class='small'>제안은 이 브라우저에 임시 저장되었습니다. 빠른 검토가 필요하면 문의 이메일도 이용해 주세요.</div>";
}

// ── 🌐 언어 전환(EN) — 기본 KO, EN은 best-effort 자동 번역 ──
var LANG="ko";

// ── 📰 뉴스 로더 (정적 큐레이션 미러 + 자동 분류) ───────
// 라이브 RSS는 프록시·CORS 환경에 따라 막힐 수 있어, 항상 큐레이션 헤드라인을
// 확실히 표시하고 홈/월드컵/이적 보드로 자동 분류합니다.
function domItems(ul){
  var out=[]; if(!ul) return out;
  [].slice.call(ul.querySelectorAll("li")).forEach(function(li){
    var a=li.querySelector("a"); if(!a) return;
    var pill=li.querySelector(".pill,.klcat"), meta=li.querySelector(".pmeta2");
    out.push({title:((a.querySelector("b")||a).textContent||"").trim(),link:a.href,src:pill?pill.textContent.trim():"",meta:meta?meta.textContent.trim():""});
  });
  return out;
}
function buildHomeNews(items){
  var box=document.getElementById("home-news"); if(!box||!items.length) return;
  var hero=items[0], rest=items.slice(1,6);
  var img="https://images.unsplash.com/photo-1522778119026-d647f0596c20?q=80&w=1600&auto=format&fit=crop";
  box.innerHTML='<div class="nmain">'
    +'<a class="nhero" href="'+hero.link+'" target="_blank" rel="noopener"><img src="'+img+'" alt="축구 뉴스 대표 이미지"><div class="nhero-t"><span class="pill">'+escHtml(hero.src||"뉴스")+'</span><b>'+escHtml(hero.title)+'</b><small>'+escHtml(hero.meta||"헤드라인")+'</small></div></a>'
    +'<ul class="nlist">'+rest.map(function(n){return '<li><a href="'+n.link+'" target="_blank" rel="noopener"><b>'+escHtml(n.title)+'</b><small>'+escHtml((n.src?n.src+" · ":"")+(n.meta||""))+'</small></a></li>';}).join("")+'</ul></div>';
}
function seedWC(){
  var wc=document.getElementById("wc-board"); if(!wc) return;
  var items=domItems(document.getElementById("news-live")).filter(function(n){return /월드컵|World Cup|R16|16강|8강|4강/.test(n.title+" "+n.meta);});
  if(!items.length){wc.innerHTML='<li><span class="pill">정보</span><b>현재 표시할 월드컵 헤드라인이 없습니다.</b><span class="pmeta2">대회 기간에 더 많이 표시됩니다</span></li>';}
  else wc.innerHTML=items.map(function(n){return '<li><span class="pill">'+escHtml(n.src||"뉴스")+'</span><a href="'+n.link+'" target="_blank" rel="noopener"><b>'+escHtml(n.title)+'</b></a><span class="pmeta2">'+escHtml(n.meta||"월드컵")+'</span></li>';}).join("");
  stamp("wc-stamp",nowT());
}
function seedTransfer(){
  var tl=document.getElementById("transfer-live"); if(!tl) return;
  var wRe=/women|wsl\b|nwsl|female|ladies|f[ée]?men[ií]|feminin|lioness|matildas|uswnt|\bshe\b|\bher\b|putellas|여자|위민/i;
  var items=domItems(document.getElementById("news-live")).filter(function(n){return /이적|영입|감독|transfer|sign|deal|loan|£|€/i.test(n.title+" "+n.meta)&&!wRe.test(n.title+" "+n.link);});
  if(!items.length){tl.innerHTML='<li><span class="pill">정보</span><b>현재 표시할 이적 헤드라인이 없습니다.</b><span class="pmeta2">해외축구 탭에서 전체 헤드라인 확인</span></li>';}
  else tl.innerHTML=items.map(function(n){return '<li><span class="pill">'+escHtml(n.src||"뉴스")+'</span><a href="'+n.link+'" target="_blank" rel="noopener"><b>'+escHtml(n.title)+'</b></a><span class="pmeta2">'+escHtml(n.meta||"이적")+'</span></li>';}).join("");
  stamp("tr-stamp",nowT());
}
function lgTab(c){
  document.querySelectorAll(".lg-tab").forEach(function(b){b.classList.toggle("on",b.dataset.c===c);});
  [].slice.call(document.querySelectorAll("#news-live li")).forEach(function(li){
    li.style.display=(c==="all"||li.textContent.indexOf(c)>-1)?"":"none";
  });
}

// ── K리그 공식/언론 보드 ───────────────────────────────
function klTab(c){
  document.querySelectorAll(".kl-tab").forEach(function(b){b.classList.toggle("on",b.dataset.c===c);});
  [].slice.call(document.querySelectorAll("#kl-board li")).forEach(function(li){
    var cat=((li.querySelector(".klcat")||{}).textContent||"");
    li.style.display=(c==="all"||cat.indexOf(c)>-1)?"":"none";
  });
}

// ── 📅 경기 일정·결과 위젯 (TheSportsDB, best-effort) ──
// 팀·국가명 한국어 사전 (미등록 이름은 영문 유지) — EN 모드에서는 영문 원명 표시
var FX_KO={
// K리그
"FC Seoul":"FC서울","Ulsan HD":"울산 HD","Ulsan HD FC":"울산 HD","Ulsan Hyundai":"울산 HD",
"Jeonbuk Hyundai Motors":"전북 현대","Jeonbuk Motors":"전북 현대","Pohang Steelers":"포항 스틸러스","Pohang":"포항 스틸러스",
"Gimcheon Sangmu":"김천 상무","Jeju SK":"제주 SK","Jeju United":"제주 SK","Gwangju FC":"광주 FC",
"Daejeon Hana Citizen":"대전 하나 시티즌","Daejeon Citizen":"대전 하나 시티즌","Suwon FC":"수원 FC","Gangwon FC":"강원 FC",
"Daegu FC":"대구 FC","FC Anyang":"FC안양","Incheon United":"인천 유나이티드","Seoul E-Land":"서울 이랜드",
"Jeonnam Dragons":"전남 드래곤즈","Suwon Samsung Bluewings":"수원 삼성","Suwon Bluewings":"수원 삼성",
// EPL
"Arsenal":"아스널","Aston Villa":"아스톤 빌라","AFC Bournemouth":"본머스","Bournemouth":"본머스",
"Brentford":"브렌트퍼드","Brighton and Hove Albion":"브라이턴","Brighton":"브라이턴","Burnley":"번리",
"Chelsea":"첼시","Crystal Palace":"크리스탈 팰리스","Everton":"에버턴","Fulham":"풀럼",
"Ipswich Town":"입스위치","Leeds United":"리즈 유나이티드","Leeds":"리즈 유나이티드","Leicester City":"레스터 시티",
"Liverpool":"리버풀","Luton Town":"루턴","Manchester City":"맨체스터 시티","Man City":"맨체스터 시티",
"Manchester United":"맨체스터 유나이티드","Man United":"맨체스터 유나이티드","Newcastle United":"뉴캐슬","Newcastle":"뉴캐슬",
"Nottingham Forest":"노팅엄 포레스트","Sheffield United":"셰필드 유나이티드","Southampton":"사우샘프턴","Sunderland":"선덜랜드",
"Tottenham Hotspur":"토트넘","Tottenham":"토트넘","West Ham United":"웨스트햄","West Ham":"웨스트햄",
"Wolverhampton Wanderers":"울버햄튼","Wolves":"울버햄튼",
// 국가대표 (월드컵)
"South Korea":"대한민국","Korea Republic":"대한민국","Japan":"일본","Brazil":"브라질","Argentina":"아르헨티나",
"Germany":"독일","France":"프랑스","England":"잉글랜드","Spain":"스페인","Portugal":"포르투갈",
"Netherlands":"네덜란드","Italy":"이탈리아","Belgium":"벨기에","Croatia":"크로아티아","Uruguay":"우루과이",
"Colombia":"콜롬비아","Mexico":"멕시코","USA":"미국","United States":"미국","Canada":"캐나다",
"Morocco":"모로코","Senegal":"세네갈","Ghana":"가나","Nigeria":"나이지리아","Egypt":"이집트",
"Norway":"노르웨이","Sweden":"스웨덴","Denmark":"덴마크","Switzerland":"스위스","Austria":"오스트리아",
"Poland":"폴란드","Ukraine":"우크라이나","Turkey":"튀르키예","Türkiye":"튀르키예","Scotland":"스코틀랜드",
"Wales":"웨일스","Ireland":"아일랜드","Republic of Ireland":"아일랜드","Australia":"호주","New Zealand":"뉴질랜드",
"Saudi Arabia":"사우디아라비아","Iran":"이란","Qatar":"카타르","Uzbekistan":"우즈베키스탄","Jordan":"요르단",
"Ecuador":"에콰도르","Chile":"칠레","Paraguay":"파라과이","Peru":"페루","Bolivia":"볼리비아","Venezuela":"베네수엘라",
"Panama":"파나마","Costa Rica":"코스타리카","Jamaica":"자메이카","Haiti":"아이티","Honduras":"온두라스",
"Algeria":"알제리","Tunisia":"튀니지","Ivory Coast":"코트디부아르","Cameroon":"카메룬","Cape Verde":"카보베르데","Curacao":"퀴라소",
// 추가 클럽 (승격·컵 상대 대비)
"Coventry City":"코번트리 시티","West Bromwich Albion":"웨스트브롬","Norwich City":"노리치 시티","Watford":"왓포드",
"Middlesbrough":"미들즈브러","Stoke City":"스토크 시티","Hull City":"헐 시티","Blackburn Rovers":"블랙번",
"Bucheon FC 1995":"부천 FC","Gyeongnam FC":"경남 FC","Busan IPark":"부산 아이파크","Seongnam FC":"성남 FC",
"Gimpo FC":"김포 FC","Ansan Greeners":"안산 그리너스","Cheonan City":"천안 시티","Chungbuk Cheongju":"충북 청주","Chungnam Asan":"충남 아산",
// 추가 국가
"Switzerland":"스위스","Colombia":"콜롬비아","Serbia":"세르비아","Slovenia":"슬로베니아","Slovakia":"슬로바키아",
"Czech Republic":"체코","Czechia":"체코","Hungary":"헝가리","Romania":"루마니아","Greece":"그리스",
"Georgia":"조지아","Albania":"알바니아","North Macedonia":"북마케도니아","Bosnia and Herzegovina":"보스니아",
"Finland":"핀란드","Iceland":"아이슬란드","Russia":"러시아","Israel":"이스라엘",
"Iraq":"이라크","United Arab Emirates":"아랍에미리트","China PR":"중국","China":"중국","Indonesia":"인도네시아",
"Thailand":"태국","Vietnam":"베트남","North Korea":"북한","Bahrain":"바레인","Oman":"오만","Lebanon":"레바논",
"South Africa":"남아공","Mali":"말리","Burkina Faso":"부르키나파소","DR Congo":"DR콩고","Guinea":"기니","Zambia":"잠비아",
"Angola":"앙골라","Gabon":"가봉","Benin":"베냉","Mozambique":"모잠비크",
"El Salvador":"엘살바도르","Guatemala":"과테말라","Trinidad and Tobago":"트리니다드 토바고","Suriname":"수리남","Cuba":"쿠바"
};
function fxName(n){ if(!n) return ""; return (LANG==="en") ? n : (FX_KO[n]||n); }
// 구단 로고 (TheSportsDB 공식 배지 CDN — 실측 수집) + 국기 이모지
var R2B="https://r2.thesportsdb.com/images/media/team/badge/";
var TEAM_BADGE={
"Arsenal":R2B+"uyhbfe1612467038.png","Chelsea":"https://www.thesportsdb.com/images/media/team/badge/pbf4ul1782638263.png",
"Liverpool":R2B+"kfaher1737969724.png","Manchester City":R2B+"vwpvry1467462651.png","Man City":R2B+"vwpvry1467462651.png",
"Manchester United":R2B+"xzqdr11517660252.png","Man United":R2B+"xzqdr11517660252.png","Man Utd":R2B+"xzqdr11517660252.png",
"Tottenham":R2B+"i8s9ub1626549748.png","Spurs":R2B+"i8s9ub1626549748.png","Newcastle":R2B+"lhwuiz1621593302.png",
"Aston Villa":R2B+"jykrpv1717309891.png","West Ham":R2B+"yutyxs1467459956.png","Everton":R2B+"eqayrf1523184794.png",
"Brighton":R2B+"zn0x7h1605371909.png","Nottingham Forest":R2B+"1i2kvh1719918076.png",
"Real Madrid":R2B+"vwvwrw1473502969.png","Barcelona":R2B+"wq9sir1639406443.png","Atletico":R2B+"0ulh3q1719984315.png",
"Bayern":R2B+"01ogkh1716960412.png","Dortmund":R2B+"tqo8ge1716960353.png","Juventus":R2B+"uxf0gr1742983727.png",
"Inter Milan":R2B+"ryhu6d1617113103.png","AC Milan":R2B+"wvspur1448806617.png","Napoli":R2B+"l8qyxv1742982541.png",
"PSG":R2B+"rwqrrq1473504808.png","Paris Saint-Germain":R2B+"rwqrrq1473504808.png",
"Rennes":R2B+"ypturx1473504818.png","FC Seoul":R2B+"31z1zf1579473186.png","Ulsan":R2B+"0wooic1706533767.png"
};
var FLAG_EMOJI={
"South Korea":"🇰🇷","Korea Republic":"🇰🇷","Japan":"🇯🇵","Brazil":"🇧🇷","Argentina":"🇦🇷","Germany":"🇩🇪","France":"🇫🇷",
"England":"🏴󠁧󠁢󠁥󠁮󠁧󠁿","Spain":"🇪🇸","Portugal":"🇵🇹","Netherlands":"🇳🇱","Italy":"🇮🇹","Belgium":"🇧🇪","Croatia":"🇭🇷",
"Uruguay":"🇺🇾","Colombia":"🇨🇴","Mexico":"🇲🇽","United States":"🇺🇸","USA":"🇺🇸","Canada":"🇨🇦","Morocco":"🇲🇦",
"Senegal":"🇸🇳","Ghana":"🇬🇭","Nigeria":"🇳🇬","Egypt":"🇪🇬","Norway":"🇳🇴","Sweden":"🇸🇪","Denmark":"🇩🇰",
"Switzerland":"🇨🇭","Austria":"🇦🇹","Poland":"🇵🇱","Ukraine":"🇺🇦","Turkey":"🇹🇷","Türkiye":"🇹🇷",
"Scotland":"🏴󠁧󠁢󠁳󠁣󠁴󠁿","Wales":"🏴󠁧󠁢󠁷󠁬󠁳󠁿","Australia":"🇦🇺","Saudi Arabia":"🇸🇦","Iran":"🇮🇷","Qatar":"🇶🇦",
"Ecuador":"🇪🇨","Chile":"🇨🇱","Paraguay":"🇵🇾","Panama":"🇵🇦","Costa Rica":"🇨🇷","Jamaica":"🇯🇲","Haiti":"🇭🇹",
"Algeria":"🇩🇿","Tunisia":"🇹🇳","Cameroon":"🇨🇲","Ivory Coast":"🇨🇮","New Zealand":"🇳🇿","Uzbekistan":"🇺🇿","Jordan":"🇯🇴"
};
// 헤드라인에서 팀/국가 감지 → 로고 img 또는 국기 이모지 반환 (영문 원제 기준)
function iconFor(t){
  if(!t) return "";
  var k;
  for(k in TEAM_BADGE){ if(t.indexOf(k)>-1) return '<img class="fxbdg" src="'+TEAM_BADGE[k]+'" alt="" loading="lazy">'; }
  for(k in FLAG_EMOJI){ if(t.indexOf(k)>-1) return '<span class="fxflag">'+FLAG_EMOJI[k]+'</span>'; }
  return "";
}

// 한글 구단명 → 배지 (오피셜 이적 제목용 — 이적 전·후 구단 모두 아이콘 표시)
var KO_CLUB={
"노팅엄":"Nottingham Forest","맨체스터 시티":"Manchester City","맨시티":"Manchester City",
"맨체스터 유나이티드":"Manchester United","맨유":"Manchester United",
"뉴캐슬":"Newcastle","토트넘":"Tottenham","웨스트햄":"West Ham","바르셀로나":"Barcelona",
"리버풀":"Liverpool","브라이턴":"Brighton","첼시":"Chelsea","레알 마드리드":"Real Madrid",
"아스널":"Arsenal","아스톤 빌라":"Aston Villa","에버턴":"Everton","렌":"Rennes",
"바이에른":"Bayern","도르트문트":"Dortmund","유벤투스":"Juventus","인테르":"Inter Milan",
"AC 밀란":"AC Milan","나폴리":"Napoli","아틀레티코":"Atletico","파리 생제르맹":"PSG"
};
function clubIconize(){
  var keys=Object.keys(KO_CLUB).sort(function(a,b){return b.length-a.length;});
  var items=document.querySelectorAll("#official-live a b");
  for(var i=0;i<items.length;i++){
    var el=items[i]; if(el.getAttribute("data-badged")) continue;
    var t=el.textContent, out="", pos=0;
    while(pos<t.length){
      var hitK="";
      var prev=pos>0?t.charAt(pos-1):"";
      if(!/[가-힣A-Za-z]/.test(prev)){
        for(var j=0;j<keys.length;j++){
          if(t.substr(pos,keys[j].length)===keys[j]){hitK=keys[j];break;}
        }
      }
      if(hitK&&TEAM_BADGE[KO_CLUB[hitK]]){
        out+='<img class="fxbdg" src="'+TEAM_BADGE[KO_CLUB[hitK]]+'" alt="" loading="lazy">'+escHtml(hitK);
        pos+=hitK.length;
      }else{ out+=escHtml(t.charAt(pos)); pos++; }
    }
    el.innerHTML=out; el.setAttribute("data-badged","1");
  }
}

// 오피셜 이적 보드 페이지네이션 — 10개 초과 시 페이지 분할 (맨 위 = 최신)
function ofPager(){
  var ul=document.getElementById("official-live"); if(!ul) return;
  var old=document.getElementById("of-pager"); if(old) old.parentNode.removeChild(old);
  var items=Array.prototype.slice.call(ul.children);
  items.forEach(function(li){li.style.display="";});
  var per=10; if(items.length<=per) return;
  var pages=Math.ceil(items.length/per), cur=0;
  var nav=document.createElement("div");
  nav.id="of-pager";
  nav.style.cssText="display:flex;justify-content:center;align-items:center;gap:14px;margin:10px 0 6px";
  var bst="border:1px solid var(--line);border-radius:99px;background:var(--card);color:var(--ink);cursor:pointer;font-family:inherit;font-size:12px;padding:4px 16px";
  nav.innerHTML='<button id="of-prev" style="'+bst+'">‹ 이전</button>'
    +'<span id="of-pgno" style="font-size:12px;color:var(--sub);font-weight:700"></span>'
    +'<button id="of-next" style="'+bst+'">다음 ›</button>';
  ul.parentNode.insertBefore(nav, ul.nextSibling);
  function show(p){
    cur=Math.max(0,Math.min(pages-1,p));
    items.forEach(function(li,i){ li.style.display=(i>=cur*per&&i<(cur+1)*per)?"":"none"; });
    document.getElementById("of-pgno").textContent=(cur+1)+" / "+pages;
    document.getElementById("of-prev").style.opacity=cur===0?".4":"1";
    document.getElementById("of-next").style.opacity=cur===pages-1?".4":"1";
  }
  document.getElementById("of-prev").onclick=function(){show(cur-1);};
  document.getElementById("of-next").onclick=function(){show(cur+1);};
  show(0);
}
var FX_TAG_EN={"월드컵":"World Cup","EPL":"EPL","K리그1":"K League 1"};
function fxT(ts){
  var d=new Date(ts.replace(" ","T")+(/Z$/.test(ts)?"":"Z"));
  var wd=(LANG==="en")?["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]:["일","월","화","수","목","금","토"][d.getDay()];
  return (d.getMonth()+1)+"/"+d.getDate()+"("+wd+") "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
}
var FX_LAST=[]; // 마지막 수집 데이터 — 언어 전환 시 재렌더용
function renderFixtures(){
  var box=document.getElementById("fx-box"), list=document.getElementById("fx-list");
  if(!box||!list) return;
  if(!FX_LAST.length){box.hidden=true;return;}
  var en=(LANG==="en");
  function bdg(u){return u?'<img class="fxbdg" src="'+escHtml(u)+'" alt="" loading="lazy">':"";}
  list.innerHTML=FX_LAST.map(function(r){
    var tag=en?(FX_TAG_EN[r.tag]||r.tag):r.tag;
    if(r.done){
      return '<div style="margin-bottom:4px"><span class="pill" style="margin-right:6px">'+tag+'</span><b>'
        +bdg(r.hb)+escHtml(fxName(r.h))+' '+r.hs+':'+r.as+' '+bdg(r.ab)+escHtml(fxName(r.a))+'</b> <span style="color:var(--sub)">'+(en?"FT":"종료")+'</span></div>';
    }
    return '<div style="margin-bottom:4px"><span class="pill" style="margin-right:6px">'+tag+'</span>'
      +bdg(r.hb)+escHtml(fxName(r.h))+' vs '+bdg(r.ab)+escHtml(fxName(r.a))+' <span style="color:var(--pitch);font-weight:700">'+fxT(r.ts)+'</span></div>';
  }).join("");
  box.hidden=false;
}
function loadFixtures(){
  var API="https://www.thesportsdb.com/api/v1/json/3/";
  var leagues=[{id:"4429",tag:"월드컵"},{id:"4328",tag:"EPL"},{id:"4689",tag:"K리그1"}];
  function get(u){
    return fetchDirect(u,6000).catch(function(){return fetchFeed(u);})
      .then(function(t){return JSON.parse(t);});
  }
  Promise.allSettled(leagues.map(function(L){
    return Promise.allSettled([get(API+"eventspastleague.php?id="+L.id),get(API+"eventsnextleague.php?id="+L.id)])
      .then(function(pr){
        var pa=(pr[0].status==="fulfilled"?pr[0].value:{}).events||[];
        var nx=(pr[1].status==="fulfilled"?pr[1].value:{}).events||[];
        var rows=[];
        pa.filter(function(e){return e.intHomeScore!=null;}).slice(0,2).forEach(function(e){
          rows.push({tag:L.tag,done:true,h:e.strHomeTeam,a:e.strAwayTeam,hs:e.intHomeScore,as:e.intAwayScore,
            ts:e.strTimestamp || (e.dateEvent ? e.dateEvent + "T" + (e.strTime || "00:00:00") : ""),hb:e.strHomeTeamBadge||"",ab:e.strAwayTeamBadge||""});
        });
        var now=Date.now();
        nx.filter(function(e){return e.strTimestamp&&new Date(e.strTimestamp+"Z")>now;})
          .sort(function(a,b){return a.strTimestamp<b.strTimestamp?-1:1;}).slice(0,2)
          .forEach(function(e){
            rows.push({tag:L.tag,done:false,h:e.strHomeTeam,a:e.strAwayTeam,ts:e.strTimestamp,
              hb:e.strHomeTeamBadge||"",ab:e.strAwayTeamBadge||""});
          });
        return rows;
      });
  })).then(function(results){
    FX_LAST=results.filter(function(r){return r.status==="fulfilled";})
      .reduce(function(a,r){return a.concat(r.value);},[]);
    renderFixtures();
  });
}

// ── ⏳ 이적창 D-day 카운트다운 ─────────────────────────
function fmtD(d){return d.getFullYear()+"."+(d.getMonth()+1)+"."+d.getDate();}
function renderTransferWindow(){var box=document.getElementById('tw-box');if(box)box.style.display='none';}

// ── 🔀 해시 라우팅(뒤로가기 지원) ──────────────────────
var VIEW_NAMES=["home","national","matches","sg-newslinks-sec","tools","hot","mag","intl","domestic","transfer","part","about","privacy","contact"];
function routeTo(h){
  if(h==="tools"){location.replace("/tools/");return;}
  if(h.indexOf("board-")===0){navTo("home");return;}
  if(h.indexOf("article-")===0) return openArticle(h.slice(8));
  if(h==="content55")return;
  if(VIEW_NAMES.indexOf(h)>-1){ navTo(h); }
  else if(document.getElementById(h)){
    document.getElementById(h).scrollIntoView({block:"start"});
  }else if(/^[a-z0-9-]+$/.test(h)&&window.ccSearchLoading){
    window.ccSearchLoading.then(function(){
      if(location.hash!=="#"+h)return;
      if(window.ALLT.some(t=>t[0]===h))navTool(h);
      else navTo("home");
    });
  }
  else { navTo("home"); }
}
window.addEventListener("popstate",function(){
  var h=(location.hash||"").replace(/^#/,"")||"home";
  NAV_SILENT=true; routeTo(h); NAV_SILENT=false;
});

// ═══════════ 📡 LIVE 뉴스 파이프라인 (RSS 자동 수집·번역·회전·매시 갱신) ═══════════
// 수집 실패 시 HTML에 들어있는 큐레이션 헤드라인이 그대로 유지되어 빈 화면이 나오지 않습니다.

// ① 프록시 레이스 수집기 (4곳 동시 요청, 먼저 "내용 있는" 응답을 사용, 9초 타임아웃)
// 빈 몸통(200인데 내용 없음)도 실패로 간주해 다음 프록시로 넘어갑니다.
var PROXIES=[
  {mk:function(u){return "https://api.allorigins.win/raw?url="+encodeURIComponent(u);}},
  {mk:function(u){return "https://corsproxy.io/?url="+encodeURIComponent(u);}},
  {mk:function(u){return "https://api.codetabs.com/v1/proxy?quest="+encodeURIComponent(u);}},
  {mk:function(u){return "https://api.allorigins.win/get?url="+encodeURIComponent(u);},
   unwrap:function(t){try{return JSON.parse(t).contents||"";}catch(e){return "";}}}
];
function fetchFeed(u){
  return Promise.any(PROXIES.map(function(p){
    return new Promise(function(resolve,reject){
      var t=setTimeout(function(){reject(new Error("timeout"));},9000);
      fetch(p.mk(u),{signal:AbortSignal.timeout(9000)}).then(function(r){
        clearTimeout(t);
        if(!r.ok){reject(new Error("http "+r.status));return;}
        r.text().then(function(txt){
          if(p.unwrap) txt=p.unwrap(txt);
          if(txt&&txt.length>200) resolve(txt); else reject(new Error("empty"));
        },reject);
      },function(e){clearTimeout(t);reject(e);});
    });
  }));
}
// 직접 수신 (ESPN·TheSportsDB처럼 CORS를 여는 소스는 프록시 없이 0.3초 수신)
function fetchDirect(u,ms){
  return new Promise(function(resolve,reject){
    var c=new AbortController(),t=setTimeout(function(){c.abort();reject(new Error("timeout"));},ms||5000);
    fetch(u,{signal:c.signal}).then(function(r){
      clearTimeout(t);
      if(!r.ok){reject(new Error("http "+r.status));return;}
      r.text().then(function(txt){
        if(txt&&txt.length>200) resolve(txt); else reject(new Error("empty"));
      },reject);
    },function(e){clearTimeout(t);reject(e);});
  });
}
// RSS→JSON 변환 서비스 (자체 CORS 허용이라 프록시가 전멸해도 동작 — 실측 0.3초)
function rss2json(u){
  return fetch("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(u),{signal:AbortSignal.timeout(8500)})
    .then(function(r){return r.json();})
    .then(function(j){
      if(!j||j.status!=="ok"||!Array.isArray(j.items)) throw new Error("rss2json fail");
      return j.items.map(function(it){
        var imgMatch=/<img[^>]*src="([^"]+)"/i.exec(it.description||"");
        var dimg=imgMatch ? imgMatch[1] : "";
        return {t:it.title||"",categories:it.categories,summary:String(it.description||"").replace(/<[^>]*>/g," ").slice(0,400),l:it.link||"",d:Date.parse(String(it.pubDate||"").replace(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)$/,"$1T$2Z")),
          img:(it.thumbnail||(it.enclosure&&it.enclosure.link)||dimg||""),tag:""};
      }).filter(function(n){return n.t&&n.l&&notWomen(n, u.indexOf("https://www.youtube.com/feeds/")===0);});
    });
}
// 🚫 여자축구 전면 제외 — 모든 수집 경로(rss2json·직접 XML·언론 발췌) 공통 적용
var WOMEN_RE=/women|wsl\b|nwsl|female|ladies|\bgirls?\b|f[ée]?men[ií]|feminin|frauen|femenil|lioness|matildas|uswnt|w-league|\bshe\b|\bher\b|여자|위민|우먼|putellas|bonmat[ií]|batlle|aitana|caldentey|parall?uelo|\bpajor\b|miedema|hegerberg|katoto|oberdorf|\bgwinn\b|earps|\bhampton\b|\brusso\b|toone|\bhemp\b|stanway|wiegman|bompastor|chawinga|\bgirma\b|rodman|macario|\bdiani\b|graham hansen|le sommer|wubben|shemanina|바틀레|푸테야스|본마티|아이타나|wk리그|여성\s?축구|여자부|여심|위민스|지소연|이금민|케이시 페어|추효주|문미라|손화연/i;
function notWomen(n, video){
  if(!window.SGNewsFilters || WOMEN_RE.test((n.t||"")+" "+(n.l||""))) return false;
  return video ? !SGNewsFilters.blocked(n) : SGNewsFilters.football(n);
}
// Keep the three editorial desks separate so one outage cannot erase another source.
const health55=new Map();
function updateDesk55(id,tasks){
  const acceptable=n=>n&&typeof n.t==="string"&&/^https:\/\//i.test(n.l)&&
    (!n.img||/^https:\/\//i.test(n.img))&&Number.isFinite(n.d)&&n.d>=Date.now()-72*3600000&&
    n.d<=Date.now()+300000&&notWomen(n);
  return ccData55.collect(id,tasks,acceptable).then(({rows,state})=>{
    health55.set(id,state);
    document.dispatchEvent(new CustomEvent("cc-news-health",{detail:[...health55.values()]}));
    return {items:rows,message:ccData55.message(state)};
  });
}

// ② 번역 (구글 gtx → MyMemory 폴백, localStorage 캐시) — EN 모드에서는 번역하지 않음
// v0710-P: 헤드라인 자연화 — 번역 전 고유명사를 한국어 정식 표기로 치환(기계번역 오역 차단) + 번역 후 다듬기
function trCache(k){try{return localStorage.getItem("tr4:"+k);}catch(e){return null;}}
function trSave(k,v){try{localStorage.setItem("tr4:"+k,v);}catch(e){}}
var KO_ENT=[ // [영어 표기, 한국어 정식 표기] — 번역기가 구단 별칭·인명을 직역(예: Gunners→포수)하는 것 방지
  [/\bManchester United\b|\bMan Utd\b|\bMan United\b/gi,"맨체스터 유나이티드"],
  [/\bManchester City\b|\bMan City\b/gi,"맨체스터 시티"],
  [/\bTottenham Hotspur\b|\bTottenham\b|\bSpurs\b/gi,"토트넘"],
  [/\bArsenal\b|\bGunners\b/gi,"아스널"],
  [/\bChelsea\b/gi,"첼시"],[/\bLiverpool\b/gi,"리버풀"],
  [/\bNewcastle United\b|\bNewcastle\b|\bMagpies\b/gi,"뉴캐슬"],
  [/\bWest Ham United\b|\bWest Ham\b|\bHammers\b/gi,"웨스트햄"],
  [/\bAston Villa\b|\bVillans\b/gi,"아스턴 빌라"],
  [/\bEverton\b|\bToffees\b/gi,"에버턴"],
  [/\bWolverhampton Wanderers\b|\bWolverhampton\b|\bWolves\b/gi,"울버햄프턴"],
  [/\bBrighton\b/gi,"브라이턴"],[/\bFulham\b/gi,"풀럼"],[/\bBrentford\b/gi,"브렌트퍼드"],
  [/\bCrystal Palace\b/gi,"크리스털 팰리스"],[/\bNottingham Forest\b/gi,"노팅엄 포레스트"],
  [/\bLeicester City\b|\bLeicester\b|\bFoxes\b/gi,"레스터"],
  [/\bBournemouth\b/gi,"본머스"],[/\bSunderland\b/gi,"선덜랜드"],[/\bLeeds United\b|\bLeeds\b/gi,"리즈"],
  [/\bReal Madrid\b/gi,"레알 마드리드"],[/\bBarcelona\b|\bBar[cç]a\b/gi,"바르셀로나"],
  [/\bAtl[eé]tico Madrid\b|\bAtl[eé]tico\b/gi,"아틀레티코 마드리드"],
  [/\bBayern Munich\b|\bBayern\b/gi,"바이에른 뮌헨"],
  [/\bBorussia Dortmund\b|\bDortmund\b/gi,"도르트문트"],
  [/\bLeverkusen\b/gi,"레버쿠젠"],[/\bRB Leipzig\b|\bLeipzig\b/gi,"라이프치히"],
  [/\bJuventus\b/gi,"유벤투스"],[/\bInter Milan\b|\bInter\b/gi,"인터 밀란"],[/\bAC Milan\b/gi,"AC밀란"],
  [/\bNapoli\b/gi,"나폴리"],[/\bAS Roma\b/gi,"로마"],
  [/\bParis Saint[- ]Germain\b/gi,"PSG"],[/\bMarseille\b/gi,"마르세유"],
  [/\bClub World Cup\b/gi,"클럽 월드컵"],[/\bWorld Cup\b/gi,"월드컵"],
  [/\bChampions League\b/gi,"챔피언스리그"],[/\bEuropa League\b/gi,"유로파리그"],
  [/\bPremier League\b/gi,"프리미어리그"],[/\bFA Cup\b/gi,"FA컵"],
  [/\bCarabao Cup\b|\bEFL Cup\b|\bLeague Cup\b/gi,"카라바오컵"],
  [/\bLa ?Liga\b/gi,"라리가"],[/\bSerie A\b/gi,"세리에A"],[/\bBundesliga\b/gi,"분데스리가"],
  [/\bLigue 1\b/gi,"리그1"],[/\bNations League\b/gi,"네이션스리그"],[/\bEuros?\b(?= \d{4})/g,"유로"],
  [/\bSon Heung[- ]?min\b|\bHeung[- ]?min Son\b/gi,"손흥민"],
  [/\bLee Kang[- ]?in\b|\bKang[- ]?in Lee\b/gi,"이강인"],
  [/\bKim Min[- ]?jae\b|\bMin[- ]?jae Kim\b/gi,"김민재"],
  [/\bHwang Hee[- ]?chan\b/gi,"황희찬"],
  [/\bHaaland\b/gi,"홀란"],[/\bMbapp[eé]\b/gi,"음바페"],[/\bBellingham\b/gi,"벨링엄"],
  [/\bYamal\b/gi,"야말"],[/\bMessi\b/gi,"메시"],[/\bRonaldo\b/gi,"호날두"],
  [/\bSalah\b/gi,"살라"],[/\bKane\b/gi,"케인"],[/\bSaka\b/gi,"사카"],
  [/\bVin[ií]cius( J[uú]nior)?\b/gi,"비니시우스"],[/\bLewandowski\b/gi,"레반도프스키"],
  [/\bGuardiola\b/gi,"과르디올라"],[/\bArteta\b/gi,"아르테타"],[/\bArne Slot\b/g,"아르네 슬롯"],
  [/\bAlexander[- ]Arnold\b/gi,"알렉산더아널드"],[/\bDe Bruyne\b/gi,"데브라위너"]
];
function koPrep(en){ // 번역 전: 언론사 꼬리표·피드 잡음만 제거 (혼합어 입력은 번역 품질을 떨어뜨려 치환하지 않음)
  return en.replace(/^\s*(Copy of\s*)+/i,"")
    .replace(/\s+[-–|]\s+(BBC Sport|Sky Sports( News)?|ESPN( FC)?|The Athletic)\s*$/i,"").trim();
}
function koEntFix(s){ // 번역 후: 결과에 남은 영어 고유명사를 한국 언론 표기로 치환
  for(var i=0;i<KO_ENT.length;i++) s=s.replace(KO_ENT[i][0],KO_ENT[i][1]);
  return s;
}
var KO_FIX=[ // 번역 결과 다듬기: 기계번역 특유의 어색한 표현 → 한국 축구 기사 관행 표기
  [/이적 시장/g,"이적시장"],[/이적 창(?![가-힣])/g,"이적시장"],
  [/프리미어 리그/g,"프리미어리그"],[/챔피언스 리그/g,"챔피언스리그"],[/유로파 리그/g,"유로파리그"],
  [/세리에 A/g,"세리에A"],[/리그 1/g,"리그1"],
  [/보스(?!니아|턴)/g,"감독"],[/매니저/g,"감독"],[/감독 감독/g,"감독"],
  [/서명했다/g,"계약했다"],[/서명하다/g,"계약하다"],[/와 서명/g,"와 계약"],[/에 서명/g,"과 계약"],
  [/사인했다/g,"계약했다"],
  [/승진/g,"승격"],[/강등당/g,"강등되"],
  [/무료 이적/g,"자유계약(FA) 이적"],[/대출(?= 이적|로|을 마| 계약)/g,"임대"],[/임대 대출/g,"임대"],
  [/부상 업데이트/g,"부상 소식"],[/팀 뉴스/g,"팀 소식"],
  [/할란드|홀랜드|하랜드/g,"홀란"],[/음바뻬|엠바페/g,"음바페"],[/손흥 민/g,"손흥민"],
  [/토트넘 홋스퍼/g,"토트넘"],[/맨 시티/g,"맨체스터 시티"],[/맨 유나이티드/g,"맨체스터 유나이티드"],
  [/【/g,"["],[/】/g,"]"],[/[“”]/g,'"'],[/[‘’]/g,"'"],
  [/감독가/g,"감독이"],[/감독를/g,"감독을"],[/감독는/g,"감독은"],
  [/준준결승/g,"8강"],[/준결승/g,"4강"],[/라운드 ?(오브 )?16/gi,"16강"],[/16강 라운드/g,"16강"],
  [/(골든 ?부[트츠]|Golden Boot)\s*(추적기|트래커|tracker)?/gi,"득점왕 레이스"],
  [/승부차기에서/g,"승부차기 끝에"],[/페널티 슛아웃/g,"승부차기"],
  [/ ,/g,","],[/\s{2,}/g," "],[/\.\s*$/,""]
];
function koPolish(s){
  for(var i=0;i<KO_FIX.length;i++) s=s.replace(KO_FIX[i][0],KO_FIX[i][1]);
  return s.trim();
}
async function translateKo(text){
  if(!text||/[가-힣]/.test(text)) return text;
  var c=trCache(text); if(c) return c;
  var q=koPrep(text);
  try{
    var r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q="+encodeURIComponent(q));
    var j=await r.json();
    var out=(j[0]||[]).map(function(s){return s[0];}).join("");
    if(out){out=koPolish(koEntFix(out));trSave(text,out);return out;}
  }catch(e){}
  try{
    var r2=await fetch("https://api.mymemory.translated.net/get?q="+encodeURIComponent(q.slice(0,480))+"&langpair=en|ko");
    var j2=await r2.json();
    var out2=j2&&j2.responseData&&j2.responseData.translatedText;
    if(out2){out2=koPolish(koEntFix(out2));trSave(text,out2);return out2;}
  }catch(e){}
  return text;
}
// 렌더 먼저, 번역은 뒤에: 화면의 각 항목을 순차적으로 한국어로 교체
function translateNodes(sel){
  if(LANG==="en") return; // EN 모드: 원문 유지
  var nodes=[].slice.call(document.querySelectorAll(sel));
  (function step(i){
    if(i>=nodes.length) return;
    var nd=nodes[i], en=nd.getAttribute("data-en")||nd.textContent;
    if(/[가-힣]/.test(en)){step(i+1);return;}
    translateKo(en).then(function(ko){
      if(LANG!=="en") nd.textContent=ko;
      step(i+1);
    },function(){step(i+1);});
  })(0);
}

// ③ RSS 파서 + 리그 자동 분류
var FEEDS=[
  {tag:"해외축구",url:"https://news.google.com/rss/search?q="+encodeURIComponent("해외축구")+"&hl=ko&gl=KR&ceid=KR:ko"},
  {tag:"EPL",url:"https://news.google.com/rss/search?q="+encodeURIComponent("프리미어리그")+"&hl=ko&gl=KR&ceid=KR:ko"},
  {tag:"유럽축구",url:"https://news.google.com/rss/search?q="+encodeURIComponent("라리가 OR 챔피언스리그 OR 분데스리가")+"&hl=ko&gl=KR&ceid=KR:ko"}
];
var LG_MAP=[
  [/arsenal|chelsea|liverpool|man (city|utd|united)|manchester|tottenham|spurs|newcastle|everton|west ham|aston villa|premier league|epl/i,"EPL"],
  [/real madrid|barcelona|atletico|sevilla|la liga|laliga/i,"라리가"],
  [/bayern|dortmund|leverkusen|leipzig|bundesliga/i,"분데스리가"],
  [/juventus|inter|milan|napoli|roma|lazio|serie a/i,"세리에A"],
  [/psg|paris|marseille|monaco|ligue 1/i,"리그1"],
  [/champions league|europa league|ucl|uel/i,"챔스·유로파"],
  [/world cup|월드컵/i,"월드컵"]
];
function lgDetect(t){
  for(var i=0;i<LG_MAP.length;i++) if(LG_MAP[i][0].test(t)) return LG_MAP[i][1];
  return "해외축구";
}
// 썸네일 고화질 업그레이드 (CDN별 고해상 URL 패턴 — BBC 976px 실측 확인)
function hiImg(u){
  if(!u) return "";
  if(u.indexOf("ichef.bbci.co.uk")>-1) return u.replace(/(\/standard\/)(?:240|480|624)(?=\/)/,function(_,prefix){return prefix+"976";});
  var m=u.match(/365dm\.com\/.*?\/(\d{3,4})x\d{3,4}\//);
  if(m&&parseInt(m[1],10)<1000) return u.replace(/(\/)\d{3,4}x\d{3,4}(?=\/)/,function(_,prefix){return prefix+"1600x900";});
  if(u.indexOf("espncdn.com/combiner")>-1) return u.replace(/([?&])w=\d+/,"$1w=1600");
  if(u.indexOf("images.unsplash.com")>-1) return u.replace(/([?&])q=\d+/,"$1q=80").replace(/([?&])w=\d+/,"$1w=1600");
  return u;
}
function rssImg(item){
  var sels=["media\\:thumbnail","media\\:content","thumbnail","content","enclosure"];
  for(var i=0;i<sels.length;i++){
    var n=item.querySelector(sels[i]);
    if(n&&n.getAttribute("url")&&/^https?:/.test(n.getAttribute("url"))) return n.getAttribute("url");
  }
  return "";
}
function parseRss(txt,tag){
  var xml=new DOMParser().parseFromString(txt,"text/xml");
        if(xml.querySelector("parsererror")||!xml.querySelector("rss, RDF, feed"))throw Error("invalid feed");
  return [].slice.call(xml.querySelectorAll("item")).map(function(it){
    var g=function(t){var n=it.querySelector(t);return n?n.textContent.trim():"";};
    return {t:g("title"),category:g("category"),summary:g("description").replace(/<[^>]*>/g," ").slice(0,400),l:g("link"),d:new Date(g("pubDate")||Date.now()).getTime(),img:rssImg(it),tag:tag};
  }).filter(function(n){return n.t&&n.l&&(/football|soccer/i.test(n.l)||/[가-힣]/.test(n.t))&&notWomen(n);});
}

// ④ 홈 히어로 캐러셀 (3초 회전, 마우스 올리면 정지) + 헤드라인 리스트
var HN_FALLBACK=[
  "https://images.unsplash.com/photo-1529663297269-6d349ec39b57?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1766756467595-fd3f1f62d562?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1653273056548-9af3f97dfdca?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1709495034740-f6e6c22f1d1f?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1676746424139-77f8bd8922a8?q=80&w=1600&auto=format&fit=crop"
];
var heroPool=[],heroIdx=0,heroTimer=null,heroPause=false;
function heroCard(n,i){
  var img=hiImg(n.img||HN_FALLBACK[i%HN_FALLBACK.length]);
  return '<a class="nhero hfade" href="'+escHtml(n.l)+'" target="_blank" rel="noopener" title="원문: '+escHtml(n.t)+'">'
    +'<img src="'+escHtml(img)+'" alt="" '+(i===0?'fetchpriority="high"':'loading="lazy"')+'>'
    +'<div class="nhero-t"><span class="pill">'+escHtml(n.tag)+'</span><b><span class="tr-t" data-en="'+escHtml(n.t)+'">'+escHtml(n.t)+'</span></b><small>'+lgDetect(n.t)+'</small></div></a>';
}
function showHero(i){
  var slot=document.getElementById("nhero-slot");
  if(!slot||!heroPool.length) return;
  heroIdx=(i+heroPool.length)%heroPool.length;
  slot.innerHTML=heroCard(heroPool[heroIdx],heroIdx);
  translateNodes("#nhero-slot .tr-t");
  slot.onmouseenter=function(){heroPause=true;};
  slot.onmouseleave=function(){heroPause=false;};
}
function startHeroRotate(){
  if(heroTimer) clearInterval(heroTimer);
  heroTimer=setInterval(function(){ if(!document.hidden&&!heroPause&&heroPool.length>1) showHero(heroIdx+1); },4000);
}
// 홈 뉴스: 해외·월드컵·국내 기사를 중요도 점수로 섞어 배치
var HOME_INTL=[],HOME_KR=[],HOME_NT=[];
function newsScore(n){
  var t=(n.t||"")+" "+(n.tag||"");
  var s=0;
  if(/world cup|월드컵/i.test(t)) s-=1;                                  // 대회 빅이슈
  if(/final|semi[- ]?final|결승|준결승|4강|8강/i.test(t)) s+=1;
  if(/손흥민|이강인|김민재|황희찬|이재성|국가대표|\bson\b|kang-in|min-jae/i.test(t)) s+=4; // 한국 관심사
  if(/official|completes?|signs?|done deal|오피셜|영입|이적/i.test(t)) s+=2;
  if(/record|역대|최고액|£\d|€\d/i.test(t)) s+=2;
  if(/arsenal|liverpool|man (city|utd)|manchester|chelsea|tottenham|real madrid|barcelona|bayern/i.test(t)) s+=2;
  if(/K리그|FC서울|울산|전북/i.test(t)) s+=1;
  if(n.img) s+=1;                                                        // 사진 있으면 가산
  return s;
}
function mixHomeNews(){
  var all=HOME_INTL.concat(HOME_KR,HOME_NT).filter(function(n){return window.SGNewsFilters && SGNewsFilters.football(n);});
  if(!all.length){window.SG_NEWS_CACHE=[];renderHomeNewsLive([]);return;}
  var seen=new Set();
  all=all.filter(function(n){if(seen.has(n.l)||seen.has(n.t))return false;seen.add(n.l);seen.add(n.t);return true;});
  all.sort(function(a,b){
    var d=newsScore(b)-newsScore(a);
    return d!==0?d:((b.d||0)-(a.d||0));
  });
  renderHomeNewsLive(all);
}
function renderHomeNewsLive(items){
  var box=document.getElementById("home-news");
  if(!box||!items.length) return;
  heroPool=items.filter(function(n){return n.img;}).slice(0,5);
  if(!heroPool.length) heroPool=items.slice(0,3);
  var heroSet=new Set(heroPool.map(function(n){return n.l;}));
  var rest=items.filter(function(n){return !heroSet.has(n.l);}).slice(0,5);
  box.innerHTML='<div class="nmain"><div id="nhero-slot"></div><ul class="nlist">'
    +rest.map(function(n){
      return '<li><a href="'+escHtml(n.l)+'" target="_blank" rel="noopener" title="원문: '+escHtml(n.t)+'">'
        +'<b>'+iconFor(n.t)+'<span class="tr-t" data-en="'+escHtml(n.t)+'">'+escHtml(n.t)+'</span></b><small>'+escHtml(n.tag)+' · '+lgDetect(n.t)+'</small></a></li>';
    }).join("")+'</ul></div>';
  showHero(0); startHeroRotate();
  translateNodes("#home-news .nlist .tr-t");
}

// ④-2 탭 상단 사진 헤드라인 캐러셀 (해외축구·국내축구·이적시장 공용, 4초 회전)
var TABHERO={};
function tabHeroShow(slot){
  var st=TABHERO[slot],el=document.getElementById(slot);
  if(!st||!el||!st.pool.length) return;
  var n=st.pool[st.idx%st.pool.length];
  var img=hiImg(n.img||HN_FALLBACK[st.idx%HN_FALLBACK.length]);
  el.innerHTML='<a class="nhero hfade" href="'+escHtml(n.l)+'" target="_blank" rel="noopener" title="원문: '+escHtml(n.t)+'">'
    +'<img src="'+escHtml(img)+'" alt="" loading="lazy">'
    +'<div class="nhero-t"><span class="pill">'+escHtml(n.tag||"뉴스")+'</span>'
    +'<b><span class="tr-t" data-en="'+escHtml(n.t)+'">'+escHtml(n.t)+'</span></b></div></a>';
  el.onmouseenter=function(){st.pause=true;};
  el.onmouseleave=function(){st.pause=false;};
  translateNodes("#"+slot+" .tr-t");
}
function setTabHero(slot,items){
  var el=document.getElementById(slot);
  if(!el) return;
  var pool=(items||[]).filter(function(n){return n.img;}).slice(0,5);
  if(!pool.length) pool=(items||[]).slice(0,4); // 기사 사진이 없으면 대체 이미지와 함께 회전
  if(!pool.length){clearInterval(TABHERO[slot]?.timer);el.replaceChildren();el.style.display="none";return;}
  el.style.display="";
  var st=TABHERO[slot]=TABHERO[slot]||{idx:0,pause:false,timer:null};
  st.pool=pool; st.idx=0;
  tabHeroShow(slot);
  if(st.timer) clearInterval(st.timer);
  st.timer=setInterval(function(){ if(!document.hidden&&!st.pause&&st.pool.length>1){st.idx++;tabHeroShow(slot);} },4000);
}

// ⑤ 해외축구 보드 + 월드컵 + 이적 + 오피셜 자동 감지
var OFFICIAL_RE=/\b(completes?|signs?|confirmed?|done deal|joins?|agrees? deal|seals?|unveil(s|ed)?|announce(s|d)?)\b/i;
var RUMOUR_RE=/\b(in talks|close in|closing in|target(s|ed)?|linked|interest(ed)?|considering|monitor(s|ing)?|could|rumou?r|want(s|ed)?|eye(s|ing)?|bid|offer(ed)?|race|battle)\b/i;
OFFICIAL_RE=new RegExp(OFFICIAL_RE.source+"|오피셜|공식 ?발표|영입 ?완료|이적 ?완료|입단","i");
RUMOUR_RE=new RegExp(RUMOUR_RE.source+"|루머|이적설|영입설|관심|협상|접촉|추진|임박|유력","i");
function extractFee(t){
  var m=t.match(/[£€]\s?(\d+(?:\.\d+)?)\s?m\b/i);
  return m?(t.match(/[£€]/)[0]+m[1]+"m"):"";
}
var OF_SEED_HTML=null;
function liIntl(n,meta){
  return '<li class="intl-news-row"><div class="intl-news-meta"><span>'+escHtml(meta||lgDetect(n.t))+'</span><span>'+escHtml(n.tag||'')+'</span></div>'
    +'<a href="'+escHtml(n.l)+'" target="_blank" rel="noopener" title="원문: '+escHtml(n.t)+'">'
    +'<b class="tr-t" data-en="'+escHtml(n.t)+'">'+escHtml(n.t)+'</b></a>'
    +'</li>';
}
var LG_GROUPS=["EPL","라리가","분데스리가","세리에A","리그1","챔스·유로파"];
function renderIntlLive(items){
  setTabHero("intl-hero",items); // 해외축구 탭 상단 사진 캐러셀
  var lgWrap=document.getElementById("lg-boards");
  if(items.length){
    if(lgWrap) lgWrap.replaceChildren();
    var seenIntl=new Set();
    var combined=items.slice().sort(function(a,b){return (Number(b.d)||0)-(Number(a.d)||0);}).filter(function(n){if(seenIntl.has(n.l))return false;seenIntl.add(n.l);return true;});
    var ul=document.getElementById("news-live");
    if(ul) ul.innerHTML=combined.map(function(n){return liIntl(n);}).join("");
    translateNodes("#news-live .tr-t");
    stamp("news-stamp",nowT()+" 업데이트");
  }
  var wc=document.getElementById("wc-board");
  var wcItems=items.filter(function(n){return /world cup/i.test(n.t)||lgDetect(n.t)==="월드컵";}).slice(0,8);
  if(wc&&wcItems.length){
    wc.innerHTML=wcItems.map(function(n){
      return '<li><span class="pill">'+escHtml(n.tag)+'</span>'+iconFor(n.t)+'<a href="'+escHtml(n.l)+'" target="_blank" rel="noopener" title="원문: '+escHtml(n.t)+'"><b class="tr-t" data-en="'+escHtml(n.t)+'">'+escHtml(n.t)+'</b></a><span class="pmeta2">월드컵</span></li>';
    }).join("");
    translateNodes("#wc-board .tr-t");
    stamp("wc-stamp",nowT());
  }
  var trWords=/\btransfer|sign(s|ed|ing)?|deal|loan|fee|move(s)?|join(s|ed)?|swap|release clause|bid\b/i;
  // 이적 보드는 남자축구만 — 리그·팀명·인칭대명사·주요 선수명까지 다중 감지
  var womenRe=/women|wsl\b|nwsl|female|ladies|f[ée]?men[ií]|feminin|lioness|matildas|uswnt|w-league|\bshe\b|\bher\b|putellas|bonmat[ií]|여자|위민/i;
  var trItems=items.filter(function(n){return trWords.test(n.t)&&!womenRe.test(n.t+" "+n.l);}).slice(0,14);
  setTabHero("tr-hero",trItems); // 이적시장 탭 상단 사진 캐러셀
  var tl=document.getElementById("transfer-live");
  if(tl&&trItems.length){
    tl.innerHTML=trItems.map(function(n){
      return '<li><span class="pill">'+escHtml(n.tag)+'</span>'+iconFor(n.t)+'<a href="'+escHtml(n.l)+'" target="_blank" rel="noopener" title="원문: '+escHtml(n.t)+'"><b class="tr-t" data-en="'+escHtml(n.t)+'">'+escHtml(n.t)+'</b></a><span class="pmeta2">'+(extractFee(n.t)||"이적")+'</span></li>';
    }).join("");
    translateNodes("#transfer-live .tr-t");
    stamp("tr-stamp",nowT()+" 업데이트");
  }
  var ol=document.getElementById("official-live");
  if(ol){
    if(OF_SEED_HTML===null) OF_SEED_HTML=ol.innerHTML; // 검수(파란 배지) 원본 보존
    var offs=trItems.filter(function(n){return OFFICIAL_RE.test(n.t)&&!RUMOUR_RE.test(n.t);}).slice(0,6);
    if(offs.length){
      ol.innerHTML=OF_SEED_HTML+offs.map(function(n){
        var fee=extractFee(n.t);
        return '<li><span class="klcat" style="background:#1f7a33;color:#fff">관련 보도</span>'+iconFor(n.t)+'<a href="'+escHtml(n.l)+'" target="_blank" rel="noopener" title="원문: '+escHtml(n.t)+'"><b class="tr-t" data-en="'+escHtml(n.t)+'">'+escHtml(n.t)+'</b></a><span class="pmeta2">'+(fee?'<span class="feechip">'+fee+'</span> · ':'')+escHtml(n.tag)+'</span></li>';
      }).join("");
      translateNodes("#official-live .tr-t");
    }
    stamp("of-stamp", window.__tmStamp || "수집한 기사 · 확정 여부는 구단 발표 확인");
    try{ofPager();}catch(e){}
  }
}
function loadNews(){
  return ccData55.once("intl",function(){
  return updateDesk55("intl",FEEDS.map(function(f){
    // 실측 최적 순서: ① 직접 수신 → ② rss2json → ③ 프록시 레이스
    return fetchDirect(f.url).then(function(txt){return parseRss(txt,f.tag);})
      .then(function(items){if(!items.length) throw new Error("no items"); return items;})
      .catch(function(){
        return rss2json(f.url).then(function(arr){
          return arr.map(function(n){n.tag=f.tag;return n;})
            .map(function(n){ n.t = String(n.t || ""); var di = n.t.lastIndexOf(" - "); if (di > 5 && n.t.length - di < 34) n.t = n.t.slice(0, di); return n; }).filter(function(n){return /football|soccer/i.test(n.l) || /[가-힣]/.test(n.t);});
        });
      })
      .catch(function(){
        return fetchFeed(f.url).then(function(txt){return parseRss(txt,f.tag);});
      });
  })).then(function({items,message}){
    HOME_INTL=items;
    if(!items.length)mixHomeNews();
    if(!items.length){
      setTabHero("intl-hero",[]);
      const box=document.getElementById("news-live");
      if(box){const item=document.createElement("li");item.textContent=message.includes("실패")?"해외축구 소식을 불러오지 못했어요.":"최근 3일간 표시할 해외축구 기사가 없어요.";box.replaceChildren(item);}
      stamp("news-stamp",message);return;
    }
    items.sort(function(a,b){return b.d-a.d;});
    // 중복 제거 (같은 링크)
    var seen=new Set();
    items=items.filter(function(n){if(seen.has(n.l))return false;seen.add(n.l);return true;});
    HOME_INTL=items; mixHomeNews(); // 홈은 해외+국내 중요도 혼합
    renderIntlLive(items);
    stamp("news-stamp",message);
  });
  });
}

// ⑥ 국내축구: 구글뉴스 한국어 피드 (K리그·국가대표·여자축구) + 4초 회전
// K리그 기사는 위의 K LEAGUE 보드가 전담 → 여기는 국가대표·여자축구 (중복 방지: KL_USED 제외)
var KFEEDS=[{cat:"국가대표",q:"대한민국 축구 대표팀 OR 한국 축구 국가대표"},{cat:"여자축구",q:"여자축구"}];
var knPool=[],knIdx=0,knTimer=null;
function knRow(n){
  return '<li><span class="pill">'+escHtml(n.cat)+'</span><a href="'+escHtml(n.l)+'" target="_blank" rel="noopener"><b>'+escHtml(n.t)+'</b></a><span class="pmeta2">'+escHtml(n.src||"언론 보도")+'</span></li>';
}
function knShow(){
  var ul=document.getElementById("knews-live");
  if(!ul||!knPool.length) return;
  var out=[];
  for(var i=0;i<Math.min(5,knPool.length);i++) out.push(knRow(knPool[(knIdx+i)%knPool.length]));
  ul.innerHTML=out.join("");
}
function loadKNews(){
  return ccData55.once("national",function(){
  return updateDesk55("national",KFEEDS.map(function(f){
    var url="https://news.google.com/rss/search?q="+encodeURIComponent(f.q)+"&hl=ko&gl=KR&ceid=KR:ko";
    function toRow(t,l,d){
      var src="",m=t.match(/^(.*)\s-\s([^-]+)$/);
      if(m){t=m[1];src=m[2];}
      return {t:t,l:l,cat:f.cat,src:src,d:d};
    }
    // 실측: 구글뉴스는 rss2json이 가장 빠르고 안정적 → 우선 사용, 실패 시 프록시
    return rss2json(url).then(function(arr){
      
      return arr.slice(0,6).map(function(n){return toRow(n.t,n.l,n.d);});
    }).catch(function(){
      return fetchFeed(url).then(function(txt){
        var xml=new DOMParser().parseFromString(txt,"text/xml");
        if(xml.querySelector("parsererror")||!xml.querySelector("rss, RDF, feed"))throw Error("invalid feed");
        return [].slice.call(xml.querySelectorAll("item")).slice(0,6).map(function(it){
          var g=function(t){var n=it.querySelector(t);return n?n.textContent.trim():"";};
          var row=toRow(g("title"),g("link"),new Date(g("pubDate")||Date.now()).getTime());
          row.category=g("category");
          row.summary=g("description").replace(/<[^>]*>/g," ").slice(0,400);
          return row;
        }).filter(function(n){return n.t&&n.l&&notWomen(n);});
      });
    });
  })).then(function({items,message}){
    HOME_NT=items;
    if(!items.length)mixHomeNews();
    items=items.filter(function(n){return !(window.KL_USED&&window.KL_USED.has(n.t));}); // K리그 보드와 중복 제거
    if(knTimer)clearInterval(knTimer);
    if(!items.length){
      knPool=[];HOME_NT=[];mixHomeNews();
      document.getElementById("knews-live").textContent=message.includes("실패")?"대표팀 소식을 불러오지 못했어요.":"최근 3일간 표시할 기사가 없어요.";
      stamp("k-stamp",message);return;
    }
    items.sort(function(a,b){return b.d-a.d;});
    knPool=items; knIdx=0; knShow();
    HOME_NT=items;
    mixHomeNews();
    // 국내축구 캐러셀은 K리그 보드(연합뉴스 사진)가 전담 — 그쪽이 실패했을 때만 대신 채움
    if(!(TABHERO["dom-hero"]&&TABHERO["dom-hero"].pool&&TABHERO["dom-hero"].pool.length)){
      setTabHero("dom-hero",items.map(function(n){return {t:n.t,l:n.l,tag:n.cat,img:""};}));
    }
    if(knTimer) clearInterval(knTimer);
    knTimer=setInterval(function(){if(document.hidden||window.curView!=="domestic")return;knIdx=(knIdx+1)%knPool.length;knShow();},4000);
    stamp("k-stamp",message);
  });
  });
}

// ⑦ K리그 공식 뉴스 발췌 (kleague.com — 서버 렌더링 페이지 파싱)
// K리그 보드: 언론사 기사 자동 발췌 (네이버스포츠에 유통되는 동일 언론사 원문)
// 소스 ①: 구글뉴스 "K리그" 검색 피드  ②: 연합뉴스 스포츠 RSS(축구만 선별) — 둘 다 실측 검증됨
window.KL_USED=new Set(); // 아래 언론 로테이터와의 중복 방지용
function klCat(t){
  if(/이적|영입|임대|완전\s?이적|FA\b|재계약|계약 기간/.test(t)) return "이적";
  if(/K리그2|2부/.test(t)) return "K리그2";
  return "K리그1";
}
function loadKLeague(){
  return ccData55.once("league",function(){
  var srcs=[
    rss2json("https://news.google.com/rss/search?q="+encodeURIComponent("K리그")+"&hl=ko&gl=KR&ceid=KR:ko")
      .then(function(arr){
        return arr.map(function(n){
          var t=n.t,src="",m=t.match(/^(.*)\s-\s([^-]+)$/);
          if(m){t=m[1];src=m[2];}
          return {t:t,summary:n.summary,l:n.l,src:src,d:n.d,img:"",category:"domestic"};
        });
      }),
    rss2json("https://www.yna.co.kr/rss/sports.xml")
      .then(function(arr){
        return arr.filter(function(n){
          return /K리그|프로축구|축구/.test(n.t)&&!/야구|배구|농구|골프|롯데|한화|삼성 라이온즈|KBO/.test(n.t);
        }).map(function(n){return {t:n.t,l:n.l,src:"연합뉴스",d:n.d,img:n.img||""};});
      })
  ];
  return updateDesk55("league",srcs).then(function({items,message}){
    HOME_KR=items;
    if(!items.length)mixHomeNews();
    if(!items.length){
      window.KL_USED.clear();document.getElementById("kl-board").replaceChildren();stamp("kl-stamp", message+" · 표시할 기사 없음");
      klTab("all"); return;
    }
    var seen=new Set();
    items=items.filter(function(n){if(seen.has(n.l)||seen.has(n.t))return false;seen.add(n.l);seen.add(n.t);return true;});
    items.sort(function(a,b){return b.d-a.d;});
    // 국내축구 탭 사진 캐러셀: 연합뉴스 실사진 기사 우선
    setTabHero("dom-hero",items.map(function(n){return {t:n.t,l:n.l,tag:n.src||"K리그",img:n.img||""};}));
    // Keep the complete pool: category filtering must happen before the home limit.
    HOME_KR=items.map(function(n){return {t:n.t,l:n.l,src:n.src,category:n.category,img:n.img||"",d:n.d};});
    mixHomeNews();
    items=items.slice(0,12);
    window.KL_USED=new Set(items.map(function(n){return n.t;}));
    var ul=document.getElementById("kl-board");
    if(ul){
      ul.innerHTML=items.map(function(n){
        return '<li><span class="klcat">'+klCat(n.t)+'</span><a href="'+escHtml(n.l)+'" target="_blank" rel="noopener"><b>'+escHtml(n.t)+'</b></a><span class="pmeta2">'+escHtml(n.src||"언론 보도")+'</span></li>';
      }).join("");
    }
    klTab("all");
    stamp("kl-stamp",message);
  });
  });
}

// ⑧ 🎬 공식 하이라이트 (유튜브 공식 채널 RSS — 실패 시 섹션 자동 숨김)
var HL_CH=[
  {tag:"FIFA",id:"UCpcTrCXblq78GZrTUTLWeBw"},   // FIFA 공식 (월드컵 하이라이트)
  {tag:"EPL",id:"UCG5qGWdu8nIRZqJ_GgDwQ-w"},
  {tag:"K리그",id:"UCak5ZEX4BjijJcf7fdppuIQ"}
];
function loadHighlights(){
  var wrap=document.getElementById("hl-wrap"),inner=document.getElementById("hl-inner");
  if(!wrap||!inner) return;
  Promise.allSettled(HL_CH.map(function(c){
    var fu="https://www.youtube.com/feeds/videos.xml?channel_id="+c.id;
    // 실측: 유튜브 피드는 rss2json 경유가 안정적 (직접 수신은 CORS 차단)
    return rss2json(fu).then(function(arr){
      return arr.slice(0,2).map(function(n){
        var vid=(n.l.match(/[?&]v=([\w-]{6,})/)||[])[1]||"";
        return {tag:c.tag,t:n.t,l:n.l,img:n.img||(vid?"https://i.ytimg.com/vi/"+vid+"/hqdefault.jpg":"")};
      }).filter(function(v){return v.t&&v.img;});
    }).catch(function(){
      return fetchFeed(fu).then(function(txt){
        var xml=new DOMParser().parseFromString(txt,"text/xml");
        return [].slice.call(xml.getElementsByTagNameNS("*","entry")).slice(0,3).map(function(e){
          var q=function(t){var n=e.getElementsByTagNameNS("*",t)[0];return n?n.textContent:"";};
          var vid=q("videoId");
          var ln=e.getElementsByTagNameNS("*","link")[0];
          return {tag:c.tag,t:q("title"),l:ln?ln.getAttribute("href"):"https://youtu.be/"+vid,
            img:vid?"https://i.ytimg.com/vi/"+vid+"/hqdefault.jpg":""};
        }).filter(function(v){return v.t&&v.img;});
      });
    });
  })).then(function(results){
    var vids=results.filter(function(r){return r.status==="fulfilled";})
      .reduce(function(a,r){return a.concat(r.value);},[]).slice(0,6);
    if(!vids.length){inner.style.display="none";return;}
    wrap.innerHTML=vids.map(function(v){
      return '<a href="'+escHtml(v.l)+'" target="_blank" rel="noopener" style="display:block;background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden">'
        +'<img src="'+escHtml(v.img)+'" alt="" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block">'
        +'<div style="padding:8px 10px"><span class="pill">'+v.tag+'</span> <span style="font-size:12px;font-weight:600">'+escHtml(v.t)+'</span></div></a>';
    }).join("");
    inner.style.display="";
  });
}

// ⑧-2 🌐 고속 영문 모드 (아래 재선언이 위의 느린 버전을 대체)
// 3단: ① PRE_EN 내장 사전(0ms) → ② tren: 캐시 → ③ 25개 묶음 배치 API (요청 수 1/25)
// 한국어 복귀: EN_NODES 레지스트리로 원문 즉시 복원 (새로고침 없음)
var PRE_EN={
"도구함":"Tools","🔥 추천 도구":"🔥 Popular","📖 킥오프 매거진":"📖 Kickoff Magazine","해외축구":"World Football","국내축구":"K-Football","이적시장":"Transfers","💬 커뮤니티":"💬 Community","커뮤니티":"Football Community","주제별 방에서 익명으로 실시간 대화":"Anonymous real-time chat by topic",
"⚙️ 설정":"⚙️ Settings","🌙 다크모드":"🌙 Dark mode","☀️ 라이트모드":"☀️ Light mode",
"축구 팬을 위한 도구 · 뉴스 · 커뮤니티":"Tools · News · Community for football fans",
"필요한 축구 도구, 전부":"Every football tool you need — all in the","창고":"Warehouse","에 있습니다":"",
"축구 팬의":"The football fan's","축구팬들의":"The football fans'","를 열었습니다":"is now open","를 열었습니다.":"is now open.","창고 열어보기 →":"Open the Warehouse →","도구함 바로가기 →":"Go to Tools →",
"📰 오늘 들어온 소식":"📰 Today's News","🧰 오늘의 도구":"🧰 Today's Tools","바로 쓰기 →":"Use now →","61종 전체 보기 →":"Browse all 61 →","개인정보처리방침":"Privacy Policy","문의":"Contact","⏳ 개막 D-day":"⏳ Kickoff D-day","전체 일정 보기 →":"See all dates →","오늘의 도구":"Tool of the Day","🧰 카테고리별 도구 찾기":"🧰 Browse Tools by Category","📚 창고에서 골라둔 글":"📚 Picked from the Warehouse","🔥 많이 꺼내 쓴 도구":"🔥 Most Used Tools","📖 함께 보면 좋은 글":"📖 Recommended Reads","📅 경기 일정 · 결과":"📅 Fixtures & Results","🎬 공식 하이라이트":"🎬 Official Highlights","🏆 이번 주 퀴즈 챌린지":"🏆 Weekly Quiz Challenge",
"🔎 도구 빠른 검색":"🔎 Quick Tool Search","⭐ 즐겨찾기":"⭐ Favorites","전체":"All","일간":"Daily","주간":"Weekly","월간":"Monthly",
"도전하러 가기 →":"Take the challenge →","📤 기록 공유":"📤 Share Score","📤 결과 공유하기":"📤 Share Result","📤 팀 배정 공유하기":"📤 Share Teams",
"다음 문제 →":"Next →","새 라운드 시작 →":"New round →","채점하기":"Grade","이번 라운드":"This round","누적 정답률":"Accuracy",
"K리그 뉴스":"K League News","공식 소식":"Official News","언론 보도 헤드라인":"Media Headlines","이적":"Transfer","이적시장 콘텐츠":"Transfer Content",
"소개":"About","개인정보처리방침":"Privacy Policy","문의하기":"Contact","축구창고 — 모든 콘텐츠는 무료입니다.":"ChukguChanggo — All content is free.",
"홈으로":"Home","월드컵":"World Cup","한국시간 기준 · 출처: TheSportsDB":"Korea time · Source: TheSportsDB"
};
var EN_NODES=[]; // {n:노드, ko:원문} — 복귀용
function markEN(nd){
  if(!/[가-힣]/.test(nd.nodeValue||"")) return; // 이미 영문이면 기록 안 함(이중 등록 방지)
  EN_NODES.push({n:nd,ko:nd.nodeValue});
}
function collectKo(root,out){
  (function walk(n){
    for(var c=n.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3){ if(/[가-힣]/.test(c.nodeValue||"")) out.push(c); }
      else if(c.nodeType===1&&c.tagName!=="SCRIPT"&&c.tagName!=="STYLE"&&!c.hasAttribute("data-notranslate")&&!c.hidden) walk(c);
    }
  })(root);
}
function translateView(v){
  if(LANG!=="en") return;
  var nodes=[];
  var roots=[].slice.call(document.querySelectorAll('[data-view~="'+v+'"]'));
  ["header","nav","aside","footer"].forEach(function(s){var e=document.querySelector(s);if(e)roots.push(e);});
  if(!roots.length) roots=[document.body];
  roots.forEach(function(r){collectKo(r,nodes);});
  var pend=[];
  nodes.forEach(function(nd){
    var txt=nd.nodeValue,key=txt.trim();
    if(PRE_EN[key]!==undefined){markEN(nd);nd.nodeValue=txt.replace(key,PRE_EN[key]);return;}
    var c=null; try{c=localStorage.getItem("tren:"+key);}catch(e){}
    if(c){markEN(nd);nd.nodeValue=txt.replace(key,c);return;}
    pend.push({n:nd,k:key});
  });
  trBatchEN(pend);
}
function trBatchEN(pend){
  var CH=25;
  (function run(start){
    if(start>=pend.length||LANG!=="en") return;
    var part=pend.slice(start,start+CH);
    var joined=part.map(function(p){return p.k.replace(/\n/g," ");}).join("\n");
    fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=en&dt=t&q="+encodeURIComponent(joined))
      .then(function(r){return r.json();})
      .then(function(d){
        var en=(d[0]||[]).map(function(s){return s[0];}).join("");
        var lines=en.split("\n");
        if(lines.length===part.length){
          part.forEach(function(p,i){
            var val=(lines[i]||"").trim();
            if(!val) return;
            try{localStorage.setItem("tren:"+p.k,val);}catch(e){}
            if(LANG==="en"&&/[가-힣]/.test(p.n.nodeValue||"")){markEN(p.n);p.n.nodeValue=p.n.nodeValue.replace(p.k,val);}
          });
          run(start+CH);
        }else{ trOneByOne(part,function(){run(start+CH);}); } // 줄 수 불일치 → 개별 처리
      })
      .catch(function(){ trOneByOne(part,function(){run(start+CH);}); });
  })(0);
}
function trOneByOne(part,done){
  (function step(i){
    if(i>=part.length||LANG!=="en"){if(done)done();return;}
    var p=part[i];
    fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=en&dt=t&q="+encodeURIComponent(p.k))
      .then(function(r){return r.json();})
      .then(function(d){
        var val=((d[0]||[]).map(function(s){return s[0];}).join("")||"").trim();
        if(val){
          try{localStorage.setItem("tren:"+p.k,val);}catch(e){}
          if(LANG==="en"&&/[가-힣]/.test(p.n.nodeValue||"")){markEN(p.n);p.n.nodeValue=p.n.nodeValue.replace(p.k,val);}
        }
        step(i+1);
      },function(){step(i+1);});
  })(0);
}
function setLang(l){
  LANG=l;
  try{localStorage.setItem("cc-ui-language",l);}catch(e){}
  document.documentElement.lang=(l==="en"?"en":"ko");
  var btn=document.getElementById("lang-btn");
  if(btn) btn.textContent=(l==="en")?"한국어":"English · 자동 번역";
  var gs=document.getElementById("gsearch");
  if(gs) gs.placeholder=(l==="en")?"🔎 Search tools & articles":"선수·경기 해설·도구 검색";
  try{renderFixtures();}catch(e){} // 경기 위젯: 팀명 언어 즉시 전환
  if(l==="en"){
    translateView(lastListView||"home");
  }else{
    // 역순 복원: 가장 먼저 기록된 원문이 최종 승자
    for(var i=EN_NODES.length-1;i>=0;i--){ try{EN_NODES[i].n.nodeValue=EN_NODES[i].ko;}catch(e){} }
    EN_NODES=[];
    // EN 모드 동안 밀린 헤드라인 한국어 번역 재개
    ["#nhero-slot .tr-t","#home-news .nlist .tr-t","#news-live .tr-t","#wc-board .tr-t","#transfer-live .tr-t","#official-live .tr-t"]
      .forEach(function(s){try{translateNodes(s);}catch(e){}});
  }
}
// 저장된 언어 복원
(function(){
  // The previous "lang" flag was also set by browser auto-detection.
  // Only an explicit choice in the settings menu opts into translation.
  var btn=document.getElementById("lang-btn");
  if(!btn)return;
  btn.onclick=function(){setLang(LANG==="en"?"ko":"en");toggleCfg()};
  try{if(localStorage.getItem("cc-ui-language")==="en")setTimeout(function(){setLang("en");},200)}catch(e){}
})();

// ⑧-3 🧰 홈 도구 스포트라이트 + 바로가기 카드 (매일 자동 교체)
var TOOL_SPOT=[
  {id:"kickoff",ic:"🕐",n:"킥오프 한국시간 변환기",d:"현지 킥오프 시간을 서머타임까지 반영해 한국시간으로 바꿔 드립니다."},
  {id:"boot-size",ic:"👟",n:"축구화 사이즈 변환기",d:"mm — EU — UK — US 사이즈를 한 번에. 직구 전에 꼭 확인하세요."},
  {id:"uniform",ic:"👕",n:"유니폼 사이즈 가이드",d:"아시아·미국·유럽 사이즈 차이, 표 하나로 정리했습니다."},
  {id:"fanquiz",ic:"🧠",n:"축구 팬 레벨 테스트",d:"9만 가지 조합에서 무작위 10문제 — 오늘의 등급에 도전하세요."},
  {id:"futsal-split",ic:"⚽",n:"풋살 팀 나누기 + 1/N",d:"이름만 붙여넣으면 팀 배정과 대관비 정산이 3초 만에 끝납니다."},
  {id:"pos-test",ic:"🧬",n:"나의 포지션 테스트",d:"5문항으로 알아보는 내 축구 성향 — 결과를 친구와 공유해 보세요."},
  {id:"fx-calc",ic:"💱",n:"직구 환율 계산기",d:"£·€ 가격을 오늘 환율로 즉시 원화로 바꿔 드립니다."},
  {id:"dday",ic:"📅",n:"경기·개막 D-day",d:"확인한 경기 날짜까지 남은 일수를 계산합니다."},
  {id:"points-sim",ic:"🧮",n:"승점 시뮬레이터",d:"남은 경기 결과를 가정하면 최종 승점과 순위권을 예측해 줍니다."},
  {id:"stud-pick",ic:"🥾",n:"스터드 선택기",d:"구장 바닥에 맞는 축구화 밑창(FG·AG·TF)을 골라 드립니다."},
  {id:"winrate",ic:"📊",n:"승률 계산기",d:"승·무·패만 넣으면 승률과 경기당 승점을 계산합니다."},
  {id:"marking",ic:"🔤",n:"유니폼 마킹 미리보기",d:"등번호와 이름을 유니폼 위에 미리 얹어 봅니다."}
];
function renderToolSpot(){
  var spot=document.getElementById("tool-spot"),grid=document.getElementById("tool-quick");
  if(!spot||!grid) return;
  var pool=TOOL_SPOT.filter(function(t){return document.getElementById(t.id);});
  if(!pool.length) return;
  // 로컬(한국) 날짜 기준 일별 시드 → 매일 자정에 무작위 재배치
  var n0=new Date(), daySalt=n0.getFullYear()*10000+(n0.getMonth()+1)*100+n0.getDate();
  var shuffled=pool.slice().sort(function(a,b){return rankScore(a.id,daySalt)-rankScore(b.id,daySalt);});
  var s=shuffled[0];
  // 실사용 횟수(Firebase 집계)는 100회 이상일 때만 표시 — 배포 초기엔 숨김
  function useTag(id){
    var n=(window.TOOL_USES||{})[id]||0;
    return n>=100 ? '<small style="color:var(--pitch);font-weight:700">누적 '+n.toLocaleString()+'회 꺼냄</small>' : '<small>무료 · 가입 없음</small>';
  }
  spot.innerHTML='<div class="spot"><span class="sic">'+s.ic+'</span>'
    +'<div><b>오늘의 도구 · '+s.n+'</b><div class="small" style="margin-top:4px">'+s.d+'</div>'
    +'<div style="margin-top:2px">'+useTag(s.id)+'</div></div>'
    +'<button class="go" onclick="return navToolA(\''+s.id+'\')">바로 쓰기 →</button></div>';
  var others=shuffled.slice(1,7);
  grid.innerHTML=others.map(function(t){
    return '<div class="tqcard" onclick="navToolA(\''+t.id+'\')"><span class="ic">'+t.ic+'</span><b>'+t.n+'</b>'+useTag(t.id)+'</div>';
  }).join("");
}
renderToolSpot();
// 자정(00:00:05)마다 오늘의 도구·추천 도구 재배치 — 주간은 월요일, 월간은 1일 자정에 시드가 바뀌며 함께 반영
// ═══════════ SG 공통 컴포넌트 (홈 개편 준비 · v0728-A) ═══════════
// 이 블록은 컴포넌트 정의만 담는다. 아직 어떤 뷰에도 렌더링하지 않는다.
var SG_TRANSFER_STATUS = {
  official:    { label: "오피셜",     bg: "#1d75a3", fg: "#fff" },
  likely:      { label: "유력",       bg: "#0e7a3d", fg: "#fff" },
  negotiating: { label: "협상 중",    bg: "#b45309", fg: "#fff" },
  interest:    { label: "관심",       bg: "#6d28d9", fg: "#fff" },
  rumor:       { label: "루머",       bg: "#6b7280", fg: "#fff" },
  unknown:     { label: "상태 미확인", bg: "#e5e7eb", fg: "#374151" }
};
var SG_SOCIAL_PLATFORMS = [
  { key: "youtube",    label: "YouTube",      url: "https://www.youtube.com/@%EC%B6%95%EA%B5%AC%EC%B0%BD%EA%B3%A0" },
  { key: "instagram",  label: "Instagram",    url: "https://www.instagram.com/chukguchanggo/" },
  { key: "naver_clip", label: "네이버 클립",  url: "https://clip.naver.com/@chukguchanggo" },
  { key: "naver_blog", label: "네이버 블로그", url: "https://blog.naver.com/48975_" }
];
function sgExtAttr(external){ return external ? ' target="_blank" rel="noopener noreferrer"' : ""; }
function sgThumb(src, alt, cls){
  if (src) return '<img class="' + cls + '" src="' + escHtml(src) + '" alt="' + escHtml(alt || "") + '" loading="lazy">';
  return '<div class="' + cls + ' sg-ph" role="img" aria-label="' + escHtml(alt || "이미지 준비 중") + '">⚽</div>';
}
function SGSectionHeader(o){
  var more = o.moreHref
    ? '<a class="sg-more" href="' + escHtml(o.moreHref) + '"' + sgExtAttr(o.external) + '>' + escHtml(o.moreLabel || "전체 보기") + " →</a>" : "";
  return '<div class="sg-sechead"><div><h2 class="sec" style="margin:0">' + escHtml(o.title) + "</h2>"
    + (o.desc ? '<div class="sg-secdesc">' + escHtml(o.desc) + "</div>" : "") + "</div>" + more + "</div>";
}
function SGContentCard(c){
  var inner = sgThumb(c.thumb, c.title, "sg-cc-thumb")
    + '<div class="sg-cc-body"><span class="sg-cat">' + escHtml(c.category || "") + "</span>"
    + "<b>" + escHtml(c.title) + "</b>"
    + (c.summary ? "<p>" + escHtml(c.summary) + "</p>" : "")
    + (c.date ? '<small class="sg-date">' + escHtml(c.date) + "</small>" : "") + "</div>";
  return c.href
    ? '<a class="sg-cc" href="' + escHtml(c.href) + '"' + sgExtAttr(c.external) + ">" + inner + "</a>"
    : '<div class="sg-cc">' + inner + "</div>";
}
function SGVideoCard(vd){
  var plat = { youtube: "▶ YouTube", instagram: "◎ Reels", naver_clip: "N 클립" }[vd.platform] || escHtml(vd.platform || "");
  var inner = sgThumb(vd.thumb, vd.title, "sg-vc-thumb")
    + '<div class="sg-vc-body"><span class="sg-cat">' + plat + "</span>"
    + "<b>" + escHtml(vd.title) + "</b>"
    + (vd.desc && vd.desc !== vd.title ? "<p>" + escHtml(vd.desc) + "</p>" : "")
    + (vd.date ? '<small class="sg-date">' + escHtml(vd.date) + "</small>" : "") + "</div>";
  return vd.href
    ? '<a class="sg-vc" href="' + escHtml(vd.href) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>"
    : '<div class="sg-vc">' + inner + "</div>";
}
function SGPlayerCard(p){
  var inner = sgThumb(p.img, p.name, "sg-pc-img")
    + '<div class="sg-pc-body"><b>' + escHtml(p.name) + "</b>"
    + (p.nameEn ? '<small class="sg-pc-en">' + escHtml(p.nameEn) + "</small>" : "")
    + '<div class="sg-pc-meta">' + escHtml([p.team, p.position].filter(Boolean).join(" · ")) + "</div></div>";
  return p.href
    ? '<a class="sg-pc" href="' + escHtml(p.href) + '">' + inner + "</a>"
    : '<div class="sg-pc">' + inner + "</div>";
}
function SGToolCard(t){
  return '<a class="sg-tc" href="#' + escHtml(t.id) + '" onclick="return navToolA(&quot;' + escHtml(t.id) + '&quot;)">'
    + '<span class="sg-tc-ic">' + (t.icon || "🧰") + "</span><span><b>" + escHtml(t.name) + "</b>"
    + (t.desc ? "<small>" + escHtml(t.desc) + "</small>" : "") + "</span></a>";
}
function SGTransferBadge(status){
  var st = SG_TRANSFER_STATUS[status] || SG_TRANSFER_STATUS.unknown;
  return '<span class="sg-badge" style="background:' + st.bg + ";color:" + st.fg + '">' + st.label + "</span>";
}
function SGEmptyState(o){
  o = o || {};
  return '<div class="sg-empty"><div class="sg-empty-ic">📭</div><p>' + escHtml(o.message || "표시할 내용이 아직 없습니다.") + "</p>"
    + (o.ctaHref ? '<a class="sg-empty-cta" href="' + escHtml(o.ctaHref) + '"' + sgExtAttr(o.external) + ">" + escHtml(o.ctaLabel || "더 보기") + "</a>" : "") + "</div>";
}
function SGSocialLinks(platforms){
  var list = (platforms || SG_SOCIAL_PLATFORMS).filter(function(p){ return p && p.url; });
  if (!list.length) return SGEmptyState({ message: "연결된 채널이 없습니다." });
  return '<div class="sg-social">' + list.map(function(p){
    return '<a href="' + escHtml(p.url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(p.label) + "</a>";
  }).join("") + "</div>";
}
function SG_selfTest(){
  var results = [], box = document.createElement("div");
  function t(name, fn){
    try { var h = fn(); box.innerHTML = h; results.push({ name: name, ok: !!(h && box.firstChild) }); }
    catch(e){ results.push({ name: name, ok: false, err: String(e) }); }
  }
  t("SectionHeader", function(){ return SGSectionHeader({ title: "테스트", desc: "설명", moreHref: "#tools" }); });
  t("ContentCard", function(){ return SGContentCard({ category: "뉴스", title: "제목", href: "https://example.com", external: true }); });
  t("ContentCard-noURL", function(){ return SGContentCard({ category: "뉴스", title: "제목만" }); });
  t("VideoCard", function(){ return SGVideoCard({ title: "영상", platform: "youtube" }); });
  t("PlayerCard", function(){ return SGPlayerCard({ name: "선수", team: "팀", position: "MF" }); });
  t("ToolCard", function(){ return SGToolCard({ id: "kickoff", name: "킥오프 변환기", icon: "🕐" }); });
  t("Badge-all", function(){ return Object.keys(SG_TRANSFER_STATUS).map(SGTransferBadge).join(""); });
  t("EmptyState", function(){ return SGEmptyState({ message: "없음", ctaHref: "/links", ctaLabel: "채널 보기" }); });
  t("SocialLinks", function(){ return SGSocialLinks(); });
  t("SocialLinks-empty", function(){ return SGSocialLinks([]); });
  var fail = results.filter(function(r){ return !r.ok; });
  return { pass: results.length - fail.length, fail: fail.length, detail: results };
}
if (location.search.indexOf("sgtest=1") > -1) {
  try { console.log("[SG]", SG_selfTest()); } catch(e){ console.error("SG test err", e); }
}

// ═══════ SG 3단계: 홈 상단 데이터·렌더러 (v0728-B) ═══════
// 최신 축구창고 영상 — 관리: 아래 배열에 항목 추가/삭제 (href 없는 항목은 렌더되지 않음)
// 전 항목 실제 채널 영상 (2026-07-28 채널에서 수집)
var SG_VIDEOS = [
  {
    "title": "서울이 우승한 해, 수원삼성도 돌아왔다｜2026 K리그 총결산",
    "platform": "youtube",
    "href": "https://www.youtube.com/watch?v=amxpTRqbWHc",
    "thumb": "https://i.ytimg.com/vi/amxpTRqbWHc/mqdefault.jpg"
  },
  {
    "title": "둘 다 계약이 끝났는데, 왜 음바페만 떠날 수 있었을까?",
    "platform": "youtube",
    "href": "https://www.youtube.com/watch?v=oi0tmt2Ibw4",
    "thumb": "https://i.ytimg.com/vi/oi0tmt2Ibw4/mqdefault.jpg"
  },
  {
    "title": "두 번 파산한 코모가 챔스에서 맨유를 꺾기까지",
    "platform": "youtube",
    "href": "https://www.youtube.com/watch?v=hfJuZPAKids",
    "thumb": "https://i.ytimg.com/vi/hfJuZPAKids/mqdefault.jpg"
  },
  {
    "title": "모레노 6경기 총평｜3승 1무 2패, 정식 감독 맡겨도 될까?",
    "platform": "youtube",
    "href": "https://www.youtube.com/watch?v=A6dL4qyLDN0",
    "thumb": "https://i.ytimg.com/vi/A6dL4qyLDN0/mqdefault.jpg"
  }
];
// 한국 선수 — 소속팀은 프로젝트 데이터로 검증된 선수만 표기(미확인 정보 미표시 원칙). 상세 페이지 미구현 → 링크 없음
/*SG_PLAYERS_DB_JSON*/
var SG_PLAYERS_DB = [
  {
    "id": "son-heung-min",
    "slug": "son-heung-min",
    "nameKo": "손흥민",
    "nameEn": "Son Heung-Min",
    "team": "LAFC",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "lee-kang-in",
    "slug": "lee-kang-in",
    "nameKo": "이강인",
    "nameEn": "Lee Kang-In",
    "team": "아틀레티코 마드리드",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "kim-min-jae",
    "slug": "kim-min-jae",
    "nameKo": "김민재",
    "nameEn": "Kim Min-Jae",
    "team": "바이에른 뮌헨",
    "position": "DF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "hwang-hee-chan",
    "slug": "hwang-hee-chan",
    "nameKo": "황희찬",
    "nameEn": "Hwang Hee-Chan",
    "team": "샬케 04",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "hwang-in-beom",
    "slug": "hwang-in-beom",
    "nameKo": "황인범",
    "nameEn": "Hwang In-Beom",
    "team": "FC 포르투",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "yang-min-hyeok",
    "slug": "yang-min-hyeok",
    "nameKo": "양민혁",
    "nameEn": "Yang Min-Hyeok",
    "team": "베스테를로",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "oh-hyeon-gyu",
    "slug": "oh-hyeon-gyu",
    "nameKo": "오현규",
    "nameEn": "Oh Hyeon-Gyu",
    "team": "베식타시",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "lee-jae-sung",
    "slug": "lee-jae-sung",
    "nameKo": "이재성",
    "nameEn": "Lee Jae-Sung",
    "team": "마인츠 05",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "bae-jun-ho",
    "slug": "bae-jun-ho",
    "nameKo": "배준호",
    "nameEn": "Bae Jun-Ho",
    "team": "스토크 시티",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "lee-han-beom",
    "slug": "lee-han-beom",
    "nameKo": "이한범",
    "nameEn": "Lee Han-Beom",
    "team": "클럽 브뤼헤",
    "position": "DF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "eom-ji-sung",
    "slug": "eom-ji-sung",
    "nameKo": "엄지성",
    "nameEn": "Eom Ji-Sung",
    "team": "스완지 시티",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "kim-min-su",
    "slug": "kim-min-su",
    "nameKo": "김민수",
    "nameEn": "Kim Min-Su",
    "team": "레인저스",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "yang-hyun-jun",
    "slug": "yang-hyun-jun",
    "nameKo": "양현준",
    "nameEn": "Yang Hyun-Jun",
    "team": "셀틱",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "paik-seung-ho",
    "slug": "paik-seung-ho",
    "nameKo": "백승호",
    "nameEn": "Paik Seung-Ho",
    "team": "버밍엄 시티",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "cho-gue-sung",
    "slug": "cho-gue-sung",
    "nameKo": "조규성",
    "nameEn": "Cho Gue-Sung",
    "team": "미트윌란",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "hong-hyun-seok",
    "slug": "hong-hyun-seok",
    "nameKo": "홍현석",
    "nameEn": "Hong Hyun-Seok",
    "team": "미트윌란",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "jens-castrop",
    "slug": "jens-castrop",
    "nameKo": "옌스 카스트로프",
    "nameEn": "Jens Castrop",
    "team": "묀헨글라트바흐",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "lee-young-jun",
    "slug": "lee-young-jun",
    "nameKo": "이영준",
    "nameEn": "Lee Young-Jun",
    "team": "그라스호퍼",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "kim-ye-geon",
    "slug": "kim-ye-geon",
    "nameKo": "김예건",
    "nameEn": "Kim Ye-Geon",
    "team": "츠르베나 즈베즈다",
    "position": "MF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "seol-young-woo",
    "slug": "seol-young-woo",
    "nameKo": "설영우",
    "nameEn": "Seol Young-Woo",
    "team": "아우크스부르크",
    "position": "DF",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  },
  {
    "id": "song-min-kyu",
    "slug": "song-min-kyu",
    "nameKo": "송민규",
    "nameEn": "Song Min-Kyu",
    "team": "CD 나시오날",
    "position": "FW",
    "relatedVideoIds": [],
    "relatedArticleIds": []
  }
];
/*END_SG_PLAYERS_DB_JSON*/
var SG_PLAYERS = SG_PLAYERS_DB.map(function(p){ return { name: p.nameKo, nameEn: p.nameEn, team: p.team, position: p.position }; });
function sgScrollTo(id){
  var el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  return false;
}
function sgRenderVideos(){
  var grid = document.getElementById("sg-videos-grid");
  if (!grid) return;
  var list = SG_VIDEOS.filter(function(x){ return x && x.href; });
  if (!list.length) {
    grid.innerHTML = SGEmptyState({ message: "등록된 영상이 아직 없습니다.",
      ctaHref: "https://www.youtube.com/@%EC%B6%95%EA%B5%AC%EC%B0%BD%EA%B3%A0",
      ctaLabel: "유튜브 채널 보기", external: true });
    return;
  }
  grid.innerHTML = list.map(SGVideoCard).join("");
}
// 기존 함수 무수정 확장: 뉴스 렌더 시 핵심 이슈도 함께 갱신
if (typeof renderHomeNewsLive === "function") {
  var _sgOrigRHNL = renderHomeNewsLive;
  renderHomeNewsLive = function(items){
    _sgOrigRHNL(items);
    try { sgRenderIssues(items); } catch (e) {}
  };
}
// 초기 렌더 (뉴스 도착 전엔 Empty State)
try { sgRenderIssues(null); sgRenderVideos(); sgRenderPlayers(); } catch (e) {}

// ═══════ SG 4단계: 홈 중·하단 렌더러 (v0728-D) ═══════
// 추천 도구 6종 — 전부 실존 도구 id (정적 5 + 미니 1), 로직 무변경·카드 진입만
var SG_POPULAR_TOOLS = [
  { id: "kickoff",      icon: "🕐", name: "킥오프 한국시간 변환기", desc: "현지 킥오프를 한국시간으로" },
  { id: "boot-size",    icon: "⚽", name: "축구화 사이즈 변환기",   desc: "발 길이(mm)로 EU·UK·US 확인" },
  { id: "fee-convert",  icon: "💱", name: "이적료 원화 환산기",     desc: "€m·£m를 억 원으로 (실시간 환율)" },
  { id: "points-sim",   icon: "📊", name: "승점 시뮬레이터",        desc: "남은 경기 결과별 승점 계산" },
  { id: "uniform",      icon: "👕", name: "유니폼 사이즈 가이드",   desc: "가슴둘레로 사이즈 찾기" },
  { id: "futsal-split", icon: "🤝", name: "풋살 팀 나누기",         desc: "공평한 팀 배정과 회비 1/N" }
];
function sgRenderTools(){
  var g = document.getElementById("sg-tools-grid");
  if (g) g.innerHTML = SG_POPULAR_TOOLS.map(SGToolCard).join("");
}
// 이적시장 — 기존 검수 오피셜 목록(#official-live)에서 상위 4건 재사용. 상태는 원본 칩 텍스트 기준(임의 판단 없음)
function sgRenderTransfers(){
  var box = document.getElementById("sg-transfer-list");
  if (!box) return;
  var lis = document.querySelectorAll("#official-live li");
  var rows = [];
  for (var i = 0; i < lis.length && rows.length < 4; i++) {
    var li = lis[i];
    var b = li.querySelector("b"), a = li.querySelector("a");
    if (!b || !a) continue;
    var chip = li.querySelector(".klcat");
    var st = chip && chip.textContent.indexOf("오피셜") > -1 ? "official" : "unknown";
    var fee = li.querySelector(".feechip");
    rows.push('<div class="sg-tr">' + SGTransferBadge(st)
      + '<a href="' + escHtml(a.getAttribute("href") || "#") + '" target="_blank" rel="noopener noreferrer"><b>'
      + escHtml(b.textContent) + "</b></a>"
      + (fee ? '<small class="sg-date">' + escHtml(fee.textContent) + "</small>" : "") + "</div>");
  }
  if (!rows.length) {
    box.innerHTML = "";
    box.style.border = "none";
    box.insertAdjacentHTML("beforeend", SGEmptyState({ message: "표시할 이적 소식이 아직 없습니다." }));
    return;
  }
  box.innerHTML = rows.join("");
}
// 매거진 — 기존 ARTICLES 데이터 재사용 (t=제목, cat=카테고리, body=본문). 발행일·읽기시간 데이터 없음 → 미표시
// 커뮤니티 — 게시물 데이터는 토론방 진입 시 로드되는 구조(기능 재구현 금지 원칙) → 홈에서는 안내+이동 버튼
function sgRenderComm(){
  var box = document.getElementById("sg-comm-list");
  if (!box) return;
  box.innerHTML = '<div class="sg-empty"><div class="sg-empty-ic">💬</div>'
    + "<p>리그별·한국축구 게시판은 커뮤니티에서 이용할 수 있습니다.</p>"
    + '<a class="sg-empty-cta" href="#" onclick="return navTo(&quot;part&quot;)">커뮤니티 가기</a></div>';
}
function sgRenderSNS(){
  var box = document.getElementById("sg-sns-links");
  if (box) box.innerHTML = SGSocialLinks();
}
try { sgRenderTools(); sgRenderTransfers(); sgRenderMag(); sgRenderComm(); sgRenderSNS(); } catch (e) {}

// ═══════ SG 5단계: 헤더·내비게이션 (v0728-E) ═══════
function sgNavPlayers(){ location.assign("/players/korean/");return false; }
(function sgMoreMenu(){
  var btn = document.getElementById("sg-more-btn"), menu = document.getElementById("sg-more-menu");
  if (!btn || !menu) return;
  function open(){ menu.hidden = false; btn.setAttribute("aria-expanded","true"); var f = Array.prototype.find.call(menu.querySelectorAll("a"), function(x){ return x.offsetParent !== null; }); if (f) f.focus(); }
  function close(back){ menu.hidden = true; btn.setAttribute("aria-expanded","false"); if (back) btn.focus(); }
  btn.addEventListener("click", function(e){ e.stopPropagation(); if (menu.hidden) open(); else close(false); });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !menu.hidden) close(true); });
  document.addEventListener("click", function(e){ if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) close(false); });
  window.sgMoreGo = function(v){ close(false); return navTo(v); };
})();
(function sgSheet(){
  var btn = document.getElementById("sg-sheet-btn"), sheet = document.getElementById("sg-sheet"), bd = document.getElementById("sg-sheet-backdrop");
  if (!btn || !sheet || !bd) return;
  function open(){ sheet.hidden = false; bd.hidden = false; btn.setAttribute("aria-expanded","true"); document.body.style.overflow = "hidden"; var f = sheet.querySelector("a"); if (f) f.focus(); }
  function close(back){ sheet.hidden = true; bd.hidden = true; btn.setAttribute("aria-expanded","false"); document.body.style.overflow = ""; if (back) btn.focus(); }
  window.sgSheetClose = close;
  btn.addEventListener("click", function(){ if (sheet.hidden) open(); else close(true); });
  bd.addEventListener("click", function(){ close(false); });
  document.addEventListener("keydown", function(e){
    if (sheet.hidden) return;
    if (e.key === "Escape") { close(true); return; }
    if (e.key === "Tab") {
      var f = sheet.querySelectorAll("a, button"); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.sgSheetGo = function(v){ close(false); return navTo(v); };
})();
function sgSyncAria(){
  try {
    document.querySelectorAll("nav a[data-nav]").forEach(function(a){
      if (a.classList.contains("on")) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
  } catch(e){}
}
if (typeof navTo === "function") {
  var _sgOrigNavTo = navTo;
  navTo = function(v){
    var r = _sgOrigNavTo(v);
    try { if (window.sgSheetClose) sgSheetClose(false); } catch(e){}
    sgSyncAria();
    return r;
  };
}
sgSyncAria();
(function sgInitActive(){
  try {
    if (document.querySelector("nav a.on")) { sgSyncAria(); return; }
    var h = (location.hash || "").replace("#", "");
    var cur;
    if (typeof VIEW_NAMES !== "undefined" && VIEW_NAMES.indexOf(h) > -1) cur = h;
    else if (h && document.getElementById(h)) cur = "tools";
    else cur = "home";
    document.querySelectorAll("nav a[data-nav]").forEach(function(a){
      a.classList.toggle("on", a.dataset.nav === cur);
    });
    sgSyncAria();
  } catch(e){}
})();

// ═══════ SG 6단계: 한국 선수 허브·상세 (v0728-G) ═══════
function sgPlayerBySlug(sl){ for (var i = 0; i < SG_PLAYERS_DB.length; i++) if (SG_PLAYERS_DB[i].slug === sl) return SG_PLAYERS_DB[i]; return null; }
function sgVideoById(id){ return SG_VIDEOS.filter(function(vd){ return vd.href.indexOf(id) > -1; })[0] || null; }
function sgLatestVideoFor(p){
  var ids = p.relatedVideoIds || [];
  for (var i = 0; i < ids.length; i++) { var vd = sgVideoById(ids[i]); if (vd) return vd; }
  return null;
}
function sgSetMetaDesc(txt){
  var m = document.querySelector('meta[name="description"]'); if (!m) return;
  if (!m.getAttribute("data-sg-default")) m.setAttribute("data-sg-default", m.getAttribute("content") || "");
  m.setAttribute("content", txt || m.getAttribute("data-sg-default"));
}
function sgRenderPlayers(){
  var g = document.getElementById("sg-players-row");
  if (!g) return;
  g.innerHTML = SG_PLAYERS_DB.map(function(p){
    return '<a href="/players/' + p.slug + '/" class="sg-pc-link" onclick="return openPlayer(&quot;' + p.slug + '&quot;)" aria-label="' + escHtml(p.nameKo) + ' 선수 상세 페이지">'
      + SGPlayerCard({ name: p.nameKo, nameEn: p.nameEn, team: p.team, position: p.position }) + "</a>";
  }).join("");
}
function sgRenderPlayersHub(){
  var g = document.getElementById("sg-phub-grid");
  if (!g) return;
  g.innerHTML = SG_PLAYERS_DB.map(function(p){
    var meta = [p.team, p.position].filter(Boolean).join(" · ");
    var vd = sgLatestVideoFor(p);
    return '<div class="sg-phub-card">'
      + '<a href="/players/' + p.slug + '/" onclick="return openPlayer(&quot;' + p.slug + '&quot;)" class="sg-phub-top" aria-label="' + escHtml(p.nameKo) + ' 선수 상세 페이지">'
      + '<div class="sg-pc-img sg-ph" role="img" aria-label="' + escHtml(p.nameKo) + ' (' + escHtml(p.nameEn) + ') 프로필 이미지 준비 중">⚽</div>'
      + "<b>" + escHtml(p.nameKo) + '</b><small class="sg-pc-en">' + escHtml(p.nameEn) + "</small>"
      + (meta ? '<div class="sg-pd-meta">' + escHtml(meta) + "</div>" : "")
      + "</a>"
      + (vd ? '<a class="sg-phub-latest" href="' + escHtml(vd.href) + '" target="_blank" rel="noopener noreferrer">▶ ' + escHtml(vd.title) + "</a>" : "")
      + '<a class="sg-more" href="/players/' + p.slug + '/" onclick="return openPlayer(&quot;' + p.slug + '&quot;)">상세 보기 →</a>'
      + "</div>";
  }).join("");
}
function openPlayer(slug){
  const p=sgPlayerBySlug(slug);
  if(!p)return navTo("home");
  const path="/players/"+p.slug+"/";
  if(location.hash==="#player-"+slug)location.replace(path);
  else location.assign(path);
  return false;
}

if (typeof renderHomeNewsLive === "function") {
  var _sgPrevRHNL6 = renderHomeNewsLive;
  renderHomeNewsLive = function(items){ try { if (items && items.length) window.SG_NEWS_CACHE = items; } catch(e){} return _sgPrevRHNL6(items); };
}
if (typeof VIEW_NAMES !== "undefined") { VIEW_NAMES.push("players"); VIEW_NAMES.push("player"); }
if (typeof routeTo === "function") {
  var _sgOrigRouteTo = routeTo;
  routeTo = function(h){
    if (h && h.indexOf("player-") === 0 && sgPlayerBySlug(h.slice(7))) return openPlayer(h.slice(7));
    return _sgOrigRouteTo(h);
  };
}
if (typeof navTo === "function") {
  var SG_DEFAULT_TITLE = document.title;
  var _sgNavTo6 = navTo;
  navTo = function(vw){
    var r = _sgNavTo6(vw);
    if (vw !== "player") { try { document.title = SG_DEFAULT_TITLE; sgSetMetaDesc(null); } catch(e){} }
    return r;
  };
}
try { sgRenderPlayers(); sgRenderPlayersHub(); } catch(e){}
try {
  var _h0 = (location.hash || "").replace("#", "");
  if (_h0.indexOf("player-") === 0 && sgPlayerBySlug(_h0.slice(7))) openPlayer(_h0.slice(7));
  else if (_h0 === "players") location.replace("/players/korean/");
} catch(e){}

// ═══════ SG 7단계: 뉴스 내부 요약(브리지) 페이지 (v0728-I) ═══════
/* SGNewsItem 데이터 타입 (향후 저장/백엔드 확장용 계약):
   { t: 제목(필수), u: 원문 URL(필수), src: 출처 언론사, cat: 카테고리,
     d: 발행 타임스탬프(ms), img: 대표 이미지 URL,
     summary: 핵심 요약 — 실제 데이터가 있을 때만, 자동 생성 금지,
     why: 왜 중요한지 — 실제 데이터가 있을 때만, 임의 해석 금지,
     relatedArticleIds: [매거진 키] }
   현재 RSS 파이프라인은 t/l/tag/img/d만 제공 → summary·why는 렌더러가 지원하되 표시되지 않음 */
function sgFindCachedNews(u){
  var c = window.SG_NEWS_CACHE || [];
  for (var i = 0; i < c.length; i++) if (c[i].l === u) return c[i];
  return null;
}
function sgNewsMatchPlayers(t){
  if (typeof SG_PLAYERS_DB === "undefined") return [];
  var low = String(t).toLowerCase();
  return SG_PLAYERS_DB.filter(function(p){
    return t.indexOf(p.nameKo) > -1 || (p.nameEn && low.indexOf(p.nameEn.toLowerCase()) > -1);
  });
}
function sgFmtDate(d){
  var x = new Date(d);
  if (isNaN(x.getTime())) return "";
  function p2(n){ return n < 10 ? "0" + n : "" + n; }
  return x.getFullYear() + "-" + p2(x.getMonth() + 1) + "-" + p2(x.getDate());
}
function openNewsView(item){
  var box = document.getElementById("sg-news-detail");
  if (!box || !item || !item.t || !/^https?:/.test(item.u || "")) return false;
  try { sessionStorage.setItem('sg-last-news',JSON.stringify(item)); } catch(e){}
  var cached = sgFindCachedNews(item.u) || {};
  var src = item.src || cached.tag || "";
  var d = item.d || cached.d || null;
  var img = item.img || cached.img || sgFbImg(item.t);
  var html = '<div class="wrap sg-pd">';
  html += '<nav class="sg-crumb" aria-label="현재 위치"><a href="#" onclick="return navTo(&quot;home&quot;)">홈</a> › <span aria-current="page">기사</span></nav>';
  var chips = [];
  if (item.cat) chips.push('<span class="pill">' + escHtml(item.cat) + "</span>");
  if (src) chips.push('<span class="sg-nd-src">출처: ' + escHtml(src) + "</span>");
  var ds = d ? sgFmtDate(d) : "";
  if (ds) chips.push('<span class="sg-nd-date">' + ds + "</span>");
  if (chips.length) html += '<div class="sg-nd-chips">' + chips.join(" ") + "</div>";
  html += '<h2 class="sg-nd-title">' + escHtml(item.t) + "</h2>";
  if (img) html += '<img class="sg-nd-img" src="' + escHtml(img) + '" alt="기사 대표 이미지 (' + escHtml(src || "출처 제공") + ')" loading="lazy">';
  if (item.summary) html += '<h3 class="sec">핵심 요약</h3><p>' + escHtml(item.summary) + "</p>";
  if (item.why) html += '<h3 class="sec">왜 중요한가</h3><p>' + escHtml(item.why) + "</p>";
  if (!item.summary) html += '<p class="sg-nd-note">저작권 보호를 위해 기사 본문은 제공하지 않습니다. 전체 내용은 아래 원문에서 확인해 주세요.</p>';
  html += '<p><a class="hbtn" href="' + escHtml(item.u) + '" target="_blank" rel="noopener noreferrer">원문 기사 보기 ↗' + (src ? " (" + escHtml(src) + " · 외부 사이트로 이동)" : " (외부 사이트로 이동)") + "</a></p>";
  var players = sgNewsMatchPlayers(item.t);
  if (players.length) {
    html += '<h3 class="sec">👤 관련 선수</h3><div class="sg-hscroll">' + players.map(function(p){
      return '<a href="/players/' + p.slug + '/" class="sg-pc-link" onclick="return openPlayer(&quot;' + p.slug + '&quot;)" aria-label="' + escHtml(p.nameKo) + ' 선수 상세 페이지">'
        + SGPlayerCard({ name: p.nameKo, nameEn: p.nameEn, team: p.team, position: p.position }) + "</a>";
    }).join("") + "</div>";
    var vids = [];
    players.forEach(function(p){ (p.relatedVideoIds || []).forEach(function(id){ var vd = sgVideoById(id); if (vd && vids.indexOf(vd) === -1) vids.push(vd); }); });
    if (vids.length) html += '<h3 class="sec">📺 관련 축구창고 영상</h3><div class="sg-vgrid">' + vids.map(SGVideoCard).join("") + "</div>";
  }
  var arts = (item.relatedArticleIds || []).filter(function(k){ return typeof ARTICLES !== "undefined" && ARTICLES[k]; });
  if (arts.length) {
    html += '<h3 class="sec">📖 관련 매거진</h3><div class="sg-mgrid">' + arts.map(function(k){
      var a = ARTICLES[k];
      return '<a href="#" style="display:block" onclick="return openArticle(&quot;' + k + '&quot;)">' + SGContentCard({ category: a.cat || "매거진", title: a.t || k }) + "</a>";
    }).join("") + "</div>";
  }
  html += '<p style="margin-top:16px"><a class="hbtn" href="#" onclick="return navTo(&quot;intl&quot;)">해외축구 뉴스 목록</a> <a class="hbtn" href="#" onclick="return navTo(&quot;domestic&quot;)">국내축구 뉴스 목록</a></p>';
  html += "</div>";
  box.innerHTML = html;
  try { translateNodes("#sg-news-detail .sg-nd-title"); } catch(e){}
  navTo("newsitem");
  try { history.replaceState(null, "", "#newsitem"); } catch(e){}
  window.scrollTo({ top: 0 });
  return false;
}
document.addEventListener("click", function(e){
  var t = e.target;
  var a = t && t.closest ? t.closest('a[href^="http"]') : null;
  if (!a) return;
  if (a.closest("#sg-news-detail")) return;
  if (a.classList && a.classList.contains("sg-orig")) return;
  var host = a.closest("#intl-hero, #news-live, #dom-hero, #knews-live, #kl-board, #sg-issues-grid, #sg-pd-news");
  if (!host) return;
  var li = a.closest("li") || a.closest(".sg-tr") || a;
  var title = a.getAttribute("title") || "";
  if (title.indexOf("원문: ") === 0) title = title.slice(4);
  if (!title) { var b = a.querySelector("b"); title = (b ? b.textContent : a.textContent) || ""; }
  title = title.replace(/\s+/g, " ").trim();
  if (!title) return;
  var pill = li.querySelector ? li.querySelector(".pill") : null;
  var pm = li.querySelector ? li.querySelector(".pmeta2") : null;
  var pillT = pill ? pill.textContent.trim() : "", pmT = pm ? pm.textContent.trim() : "";
  var INTL_SRC = ["ESPN", "Sky", "BBC"];
  var src, cat;
  if (INTL_SRC.indexOf(pillT) > -1) { src = pillT; cat = pmT; }
  else { cat = pillT; src = pmT; }
  e.preventDefault();
  e.stopPropagation();
  openNewsView({ t: title, u: a.href, src: src, cat: cat });
}, true);
try {
  if ((location.hash || "") === "#newsitem") {
    var _nb = document.getElementById("sg-news-detail");
    if (_nb && !_nb.innerHTML) {
      _nb.innerHTML = '<div class="wrap sg-pd">' + SGEmptyState({ message: "기사 정보가 만료되었습니다. 뉴스 목록에서 다시 선택해 주세요." })
        + '<p style="text-align:center"><a class="hbtn" href="#" onclick="return navTo(&quot;intl&quot;)">해외축구 뉴스</a> <a class="hbtn" href="#" onclick="return navTo(&quot;domestic&quot;)">국내축구 뉴스</a></p></div>';
      navTo("newsitem");
    }
  }
} catch(e){}
if (typeof VIEW_NAMES !== "undefined") VIEW_NAMES.push("newsitem");

// ═══════ SG: 폴백 이미지 + 영상 자동 최신화 (v0728-Q) ═══════
var SG_FB = { transfer: "img/fb-transfer.jpg", goal: "img/fb-goal.jpg", match: "img/fb-match.jpg", net: "img/fb-net.jpg", record: "img/fb-record.jpg", sad: "img/fb-sad.jpg" };
function sgFbImg(txt){
  var t = String(txt || "");
  if (/이적|영입|오피셜|계약|임대|방출|transfer|sign/i.test(t)) return SG_FB.transfer;
  if (/골|득점|해트트릭|goal/i.test(t)) return SG_FB.goal;
  if (/패배|탈락|부상|경질|참사/.test(t)) return SG_FB.sad;
  if (/승리|경기|맞대결|격돌|리그|매치|더비|결승/.test(t)) return SG_FB.match;
  var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return [SG_FB.match, SG_FB.net, SG_FB.record][h % 3];
}
function sgImgGuard(scope){
  try {
    (scope || document).querySelectorAll("img").forEach(function(im){
      if (!im.getAttribute("data-sg-guard")) { im.setAttribute("data-sg-guard","1");
        im.onerror = function(){ this.onerror = null; this.src = "hero.jpg"; };
        if (im.complete && im.naturalWidth === 0) { im.onerror = null; im.src = "hero.jpg"; }
      }
    });
  } catch(e){}
}
function sgRenderIssues(items){
  var g = document.getElementById("sg-issues-grid");
  if (!g || !items || !items.length) return;
  g.innerHTML = items.slice(0, 3).map(function(it){
    var t = String(it.title || it.t || "");
    var u = it.link || it.l || it.u || "";
    var src = it.source || it.src || it.tag || "";
    return SGContentCard({ category: src || "뉴스", title: t, href: u || undefined, external: true, thumb: it.img || sgFbImg(t) });
  }).join("");
  sgImgGuard(g);
  try { translateNodes("#sg-issues-grid .sg-cc b"); } catch(e){}
}
function sgRenderMag(){
  var g = document.getElementById("sg-mag-grid");
  if (!g || typeof ARTICLES === "undefined") return;
  var keys = ["watch", "boots", "xg"].filter(function(k){ return ARTICLES[k]; });
  if (!keys.length) { g.innerHTML = SGEmptyState({ message: "매거진 글이 아직 없습니다." }); return; }
  g.innerHTML = keys.map(function(k){
    var a = ARTICLES[k];
    var summ = a.summary || "";
    return '<a href="#" style="display:block" onclick="return openArticle(&quot;' + k + '&quot;)">'
      + SGContentCard({ category: a.cat || "매거진", title: a.t || k, summary: summ || null, thumb: sgFbImg((a.t || "") + k) }) + "</a>";
  }).join("");
  sgImgGuard(g);
}
var SG_YT_CHANNEL = "UCrnWcWwlBUSvYra46zPqK_w";
function sgLoadVideos(){
  try {
    rss2json("https://www.youtube.com/feeds/videos.xml?channel_id=" + SG_YT_CHANNEL).then(function(res){
      var items = Array.isArray(res) ? res : ((res && res.items) || []);
      if (!items.length) return;
      var fresh = [];
      items.slice(0, 10).forEach(function(it){
        var link = String(it.link || it.l || "");
        var m = link.match(/[?&]v=([\w-]{6,})/) || link.match(/shorts\/([\w-]{6,})/);
        if (!m) return;
        var id = m[1];
        fresh.push({ title: String(it.title || it.t || ""), platform: "youtube", href: "https://www.youtube.com/watch?v=" + id, thumb: "https://i.ytimg.com/vi/" + id + "/oar2.jpg", date: it.d ? new Date(it.d).toLocaleDateString("ko-KR", {timeZone:"Asia/Seoul"}) : "" });
      });
      if (!fresh.length) return;
      fresh.forEach(function(v2){
        var vid = v2.href.split("v=")[1];
        if (!SG_VIDEOS.some(function(o){ return o.href.indexOf(vid) > -1; })) SG_VIDEOS.push(v2);
      });
      var g = document.getElementById("sg-videos-grid");
      if (g) {
        g.innerHTML = fresh.slice(0, 4).map(SGVideoCard).join("");
        g.querySelectorAll("img").forEach(function(im){
          im.onerror = function(){ this.onerror = null; this.src = this.src.replace("/oar2.jpg", "/hqdefault.jpg"); };
        });
      }
    }).catch(function(){});
  } catch(e){}
}
// Keep the bundled list until the visitor approaches the videos.
(function(){
  const section=document.getElementById('sg-videos-sec');
  if(!section)return;
  let next=0,visible=false;
  function refresh(){
    if(!visible||document.hidden||Date.now()<next)return;
    next=Date.now()+86400000;
    sgLoadVideos();
  }
  if(window.IntersectionObserver){
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();},{rootMargin:"400px"});
    io.observe(section);
  }else{visible=true;refresh();}
  document.addEventListener("visibilitychange",refresh);
  setInterval(refresh,3600000);
})();
try { sgRenderMag(); } catch(e){}

// ═══════ SG: 트랜스퍼마르크트 이적 뉴스 (v0728-X) ═══════
function sgLoadTM(){
  try {
    rss2json("https://www.transfermarkt.com/rss/news").then(function(res){
      var items = Array.isArray(res) ? res : ((res && res.items) || []);
      var ul = document.getElementById("official-live");
      if (!ul || !items.length) return;
      var have = {};
      ul.querySelectorAll("a").forEach(function(a){ have[a.href] = 1; });
      var html = "";
      items.slice(0, 8).forEach(function(it){
        var tt = String(it.t || it.title || "");
        var l = String(it.l || it.link || "");
        if (!tt || !l || have[l]) return;
        var cls = RUMOUR_RE.test(tt) ? "루머 보도" : "관련 보도";
        html += '<li><span class="klcat">' + cls + '</span><a href="' + escHtml(l) + '" target="_blank" rel="noopener"><b class="tr-t" data-en="' + escHtml(tt) + '">' + escHtml(tt) + '</b></a><span class="pmeta2">Transfermarkt</span></li>';
      });
      if (html) {
        ul.insertAdjacentHTML("beforeend", html);
        try { translateNodes("#official-live .tr-t"); } catch(e){}
          try { sgFillBadges(); } catch(e){}
      }
    }).catch(function(){});
  } catch(e){}
}
function whenTransferVisible48(fn){
  var target=document.getElementById('official-live');
  if(!target)return;
  if(!window.IntersectionObserver){fn();return;}
  var observer=new IntersectionObserver(function(entries){
    if(!entries.some(function(e){return e.isIntersecting;}))return;
    observer.disconnect();fn();
  },{rootMargin:'300px'});
  observer.observe(target.parentElement||target);
}
whenTransferVisible48(sgLoadTM);
document.addEventListener("error", function(e){
  var im = e.target;
  if (im && im.classList && im.classList.contains("sg-nthumb")) {
    if (im.getAttribute("data-fb")) return;
    im.setAttribute("data-fb", "1");
    im.src = sgFbImg(im.alt || "");
  }
}, true);

// ═══════ SG: 뉴스 목록 표시 개편 (v0728-Z) ═══════
function sgDecorateNews(root){
  try {
    root.querySelectorAll("li").forEach(function(li){
      if (li.getAttribute("data-sgdec")) return;
      var a = li.querySelector('a[href^="http"]');
      if (!a) return;
      li.setAttribute("data-sgdec", "1");
      var pm = li.querySelector(".pmeta2");
      if (pm) {
        var fee = (pm.textContent.match(/[£€$]\s?[\d.,]+m?\b|\d[\d.,]*\s*(?:mil\.|k|만|억)?\s*€|임대|자유이적/i) || [])[0] || "";
        pm.textContent = fee;
        if (!fee) pm.style.display = "none";
      }
      var o = document.createElement("a");
      o.className = "sg-orig";
      o.href = a.href;
      o.target = "_blank";
      o.rel = "noopener noreferrer";
      o.textContent = "원문기사 보러가기 ↗";
      li.appendChild(o);
    });
  } catch(e){}
}
(function sgArmDecorators(){
  ["news-live", "knews-live", "kl-board", "official-live", "lg-boards"].forEach(function(id){
    var el = document.getElementById(id);
    if (!el) return;
    sgDecorateNews(el);
    try {
      new MutationObserver(function(){ sgDecorateNews(el); }).observe(el, { childList: true, subtree: true });
    } catch(e){}
  });
})();

// ═══════ SG: TM 자동 수집 이적 표시 (v0729-A) ═══════
function sgKoClub(n){
  n = String(n || "").trim();
  if (typeof FX_KO === "undefined") return null;
  if (FX_KO[n]) return FX_KO[n];
  var st = n.replace(/^(FC|AFC|SC|CF|AC|RC|KV|KVC|VfB|VfL)\s+/i, "").replace(/\s+(FC|AFC|SC|CF|AC|KV|Enschede|Alsace)$/i, "").trim();
  if (FX_KO[st]) return FX_KO[st];
  var keys = Object.keys(FX_KO);
  for (var i = 0; i < keys.length; i++) {
    if (keys[i].length > 3 && n.indexOf(keys[i]) > -1) return FX_KO[keys[i]];
  }
  return null;
}
function sgKoFee(f){
  f = String(f || "");
  var m = f.match(/([\d.,]+)\s*mil\.\s*€/i);
  if (m) return Math.round(parseFloat(m[1].replace(",", ".")) * 100) + "만 €";
  m = f.match(/([\d.,]+)\s*k\s*€/i);
  if (m) return Math.round(parseFloat(m[1].replace(",", "")) / 10) + "만 €";
  return f;
}
function sgFillBadges(){
  var spans = document.querySelectorAll("#official-live .sg-club:not([data-bdg])");
  var i = 0;
  function next(){
    if (i >= spans.length) return;
    var sp = spans[i++];
    sp.setAttribute("data-bdg", "1");
    var club = sp.getAttribute("data-club") || "";
    var ic = iconFor(club);
    if (ic) { sp.insertAdjacentHTML("afterbegin", ic); next(); return; }
    var key = "sgBadge:" + club;
    var cached = null;
    try { cached = localStorage.getItem(key); } catch(e){}
    if (cached === "none") { next(); return; }
    if (cached) { sp.insertAdjacentHTML("afterbegin", "<img class=\"fxbdg\" src=\"" + cached + "\" alt=\"\" loading=\"lazy\">"); next(); return; }
    fetch("https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=" + encodeURIComponent(club))
      .then(function(r2){ return r2.ok ? r2.json() : null; })
      .then(function(j){
        var b = j && j.teams && j.teams[0] && (j.teams[0].strBadge || j.teams[0].strTeamBadge);
        if (b) {
          try { localStorage.setItem(key, b); } catch(e){}
          sp.insertAdjacentHTML("afterbegin", "<img class=\"fxbdg\" src=\"" + b + "\" alt=\"\" loading=\"lazy\">");
        } else { try { localStorage.setItem(key, "none"); } catch(e){} }
        next();
      }).catch(function(){ next(); });
  }
  next();
}
function sgLoadTMTable(){
  try {
    fetch("transfer/tm.json?d=" + Math.floor(Date.now() / 3600000), { cache: "no-store" })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){
        if (!j || !j.items || !j.items.length) return;
        var ul = document.getElementById("official-live");
        if (!ul) return;
        var exist = ul.textContent;
        var html = "";
        j.items.slice(0, 10).forEach(function(it){
          if (!it.name || !it.to) return;
          if (exist.indexOf(it.name) > -1) return;
          var fee = sgKoFee(it.fee);
          var lab = "외부 집계";
          var fromKo = sgKoClub(it.from), toKo = sgKoClub(it.to);
          var nameH = "<span class=\"tr-t\" data-en=\"" + escHtml(it.name) + "\">" + escHtml(it.name) + "</span>";
          var fromH = "<span class=\"sg-club\" data-club=\"" + escHtml(it.from) + "\">" + (fromKo ? escHtml(fromKo) : "<span class=\"tr-t\" data-en=\"" + escHtml(it.from) + "\">" + escHtml(it.from) + "</span>") + "</span>";
          var toH = "<span class=\"sg-club\" data-club=\"" + escHtml(it.to) + "\">" + (toKo ? escHtml(toKo) : "<span class=\"tr-t\" data-en=\"" + escHtml(it.to) + "\">" + escHtml(it.to) + "</span>") + "</span>";
          html += "<li><span class=\"klcat\">" + lab + "</span><a href=\"" + escHtml(it.url || "https://www.transfermarkt.co.kr/statistik/neuestetransfers") + "\" target=\"_blank\" rel=\"noopener\"><b>" + nameH + ": " + fromH + " → " + toH + "</b></a>" + (fee ? "<span class=\"pmeta2\">" + escHtml(fee) + "</span>" : "") + "</li>";
        });
        if (html) {
          ul.insertAdjacentHTML("afterbegin", html);
          if (j.updated) { window.__tmStamp = "Transfermarkt 자동 수집 " + String(j.updated).slice(0, 16) + " · 외부 집계"; try { stamp("of-stamp", window.__tmStamp); } catch(e){} }
          try { translateNodes("#official-live .tr-t"); } catch(e){}
          try { sgFillBadges(); } catch(e){}
          try { sgRenderTransfers(); } catch(e){}
        }
      }).catch(function(){});
  } catch(e){}
}
whenTransferVisible48(sgLoadTMTable);
setTimeout(function(){ try { sgFillBadges(); } catch(e){} }, 4000);
setTimeout(function(){ try { sgFillBadges(); } catch(e){} }, 9000);

(function armMidnight(){
  var now=new Date();
  var next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,5);
  setTimeout(function(){
    try{renderToolSpot();}catch(e){}
    try{
      var onTab=document.querySelector(".rk-tab.on");
      renderRank(onTab&&onTab.dataset?onTab.dataset.p:"day");
    }catch(e){}
    if(typeof renderSideDday==="function") renderSideDday();
    armMidnight();
  },next-now);
})();
// 실사용 카운터: 도구를 열 때마다 Firebase에 +1 (게시판 DB 연결 시 자동 활성화)
window.TOOL_USES={};
var _navToolA_cnt=navToolA;
navToolA=function(id){
  try{
    if(boardReady&&window.firebase){
      firebase.database().ref("counts/"+id).set(firebase.database.ServerValue.increment(1));
      window.TOOL_USES[id]=(window.TOOL_USES[id]||0)+1;
    }
  }catch(e){}
  return _navToolA_cnt(id);
};

// ⑧-4 💬 익명 채팅방 (Firebase 무료 실시간 DB — 설정 전에는 "오픈 준비 중" 표시)
var FB_CONFIG={
  apiKey:"AIzaSyC9PL_2SYwlXhVFuR9U03kb0oguS36r6p0",
  authDomain:"chukguchanggo-f1e56.firebaseapp.com",
  databaseURL:"https://chukguchanggo-f1e56-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId:"chukguchanggo-f1e56",
  storageBucket:"chukguchanggo-f1e56.firebasestorage.app",
  messagingSenderId:"650733600142",
  appId:"1:650733600142:web:19f80d9a569b020bf0f8df"
};

var BOARD_BAN=/시발|씨발|병신|지랄|개새|좆|꺼져|섹스|야동|도박|토토|카지노/;
var boardReady=false, boardCur="all", boardLoadVersion=0, boardSaving=false, boardLastComment=0;
var boardDrafts={};
function renderBoardCategories(){
 var wrap=document.getElementById("board-categories");if(!wrap)return;
 var topics=[SGBoards.find('all')].concat(SGBoards.categories);
 wrap.innerHTML=topics.map(function(c){return '<a href="#board-'+c.id+'" class="board-category'+(c.id===boardCur?' on':'')+'"'+(c.id===boardCur?' aria-current="page"':'')+' onclick="boardJoin(\''+c.id+'\');return false;">'+c.name+'</a>';}).join('');

}
function boardJoin(id,silent){
 var category=SGBoards.find(id);if(!category)return;
 if(boardSaving){alert("글 등록이 끝난 뒤 게시판을 이동해 주세요.");return;}
 var w=document.getElementById("board-write");
 if(w)boardDrafts[boardCur]={topic:document.getElementById("bw-topic").value,n:document.getElementById("bw-nick").value,t:document.getElementById("bw-title").value,b:document.getElementById("bw-body").value};
 boardCur=id;document.getElementById("bw-topic").value=id==='all'?'free':id;boardOpenId=null;boardPosts=[];boardCmts={};
 renderBoardCategories();
 document.getElementById("board-room-title").textContent=category.name;
 document.getElementById("board-room-desc").textContent="";
 document.getElementById("board-write-target").textContent="어떤 축구 이야기를 나누고 싶으세요?";
 if(w){w.hidden=true;var draft=boardDrafts[id]||{};document.getElementById("bw-topic").value=draft.topic||(id==='all'?'free':id);document.getElementById("bw-nick").value=draft.n||'';document.getElementById("bw-title").value=draft.t||'';document.getElementById("bw-body").value=draft.b||'';}
 if(!silent){var prev=NAV_SILENT;NAV_SILENT=true;navTo("part");NAV_SILENT=prev;setHash("board-"+id);}
 if(typeof curView!=='undefined'&&curView==='part')document.title=category.name+" | 축구창고 커뮤니티";
 boardLoad();
}
function boardInit(){
 renderBoardCategories();
 var hash=location.hash.slice(1),id=hash.indexOf('board-')===0?hash.slice(6):'all';
 boardJoin(SGBoards.find(id)?id:'all',true);
 var s1=document.createElement("script"),s2=document.createElement("script");
 s1.src="https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js";
 s2.src="https://www.gstatic.com/firebasejs/10.12.5/firebase-database-compat.js";
 function failed(){document.getElementById('board-list').innerHTML='<p class="board-empty">게시판에 연결하지 못했습니다. 페이지를 새로고침해 주세요.</p>';}
 s1.onerror=failed;s2.onerror=failed;
 s1.onload=function(){document.head.appendChild(s2);};
 s2.onload=function(){try{if(!firebase.apps.length)firebase.initializeApp(FB_CONFIG);boardReady=true;boardLoad();firebase.database().ref('counts').once('value').then(function(snap){window.TOOL_USES=snap.val()||{};}).catch(function(){});}catch(e){failed();}};
 document.head.appendChild(s1);
}
// ⑧-5 📝 자유게시판 (익명 · ㅇㅇ(IP) 표시 — 디시식) : posts/{id}, 댓글 pcmt/{postId}/{cmtId}
var BOARD_IP=null, boardLastWrite=0, boardOpenId=null, boardPosts=[], boardCmts={};
function boardIp(cb){ // IP 앞 두 자리만 (예: 112.150) — 전체 IP는 저장하지 않음
  if(BOARD_IP){cb(BOARD_IP);return;}
  var s=null; try{s=sessionStorage.getItem("my-ip");}catch(e){}
  if(s){BOARD_IP=s;cb(s);return;}
  fetch("https://api.ipify.org?format=json").then(function(r){return r.json();}).then(function(j){
    var m=String((j&&j.ip)||"").match(/^(\d+\.\d+)\./);
    BOARD_IP=m?m[1]:"0.0";
    try{sessionStorage.setItem("my-ip",BOARD_IP);}catch(e){}
    cb(BOARD_IP);
  }).catch(function(){BOARD_IP="0.0";cb("0.0");});
}
function fmtBd(d){
  var dt=new Date(d||0),now=new Date();
  return dt.toDateString()===now.toDateString()
    ? dt.toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})
    : (dt.getMonth()+1)+"."+dt.getDate();
}
function boardLoad(){
 var list=document.getElementById('board-list');if(!list)return;
 var version=++boardLoadVersion,category=boardCur;
 if(!boardReady||!window.firebase){list.innerHTML='<p class="board-empty">게시판에 연결하고 있습니다.</p>';return;}
 list.innerHTML='<p class="board-empty" role="status">글을 불러오고 있습니다.</p>';
 var query=firebase.database().ref(SGCommunitySecurity.enabled?'communityV2/public/posts':'posts');
 query=category==='all'?query.orderByChild('d'):query.orderByChild('board').equalTo(SGBoards.queryValue(category));
 query.limitToLast(100).once('value').then(function(snap){
  if(version!==boardLoadVersion)return null;
  var values=snap.val()||{};
  boardPosts=Object.keys(values).map(function(key){return Object.assign({},values[key],{_id:key});}).filter(function(p){return SGBoards.belongs(p,category);}).sort(function(a,b){return (b.d||0)-(a.d||0);});
  return Promise.all(boardPosts.map(function(p){return firebase.database().ref((SGCommunitySecurity.enabled?'communityV2/public/pcmt/':'pcmt/')+p._id).once('value').then(function(s){return [p._id,s.val()||{}];});}));
 }).then(function(comments){if(version!==boardLoadVersion||!comments)return;boardCmts={};comments.forEach(function(pair){boardCmts[pair[0]]=pair[1];});renderBoardList();}).catch(function(){if(version===boardLoadVersion)list.innerHTML='<p class="board-empty">글을 불러오지 못했습니다. 위의 새로고침 버튼으로 다시 시도해 주세요.</p>';});
}
function renderBoardList(){
  var list=document.getElementById("board-list"); if(!list) return;
  if(!boardPosts.length){
    document.getElementById("board-count").textContent="";
    list.innerHTML='<div class="small" style="text-align:center;padding:40px 0">등록된 글이 없습니다.</div>';
    return;
  }
  var search=(document.getElementById('board-search').value||'').trim().toLowerCase();
  var posts=boardPosts.filter(function(p){return (String(p.t||'')+' '+String(p.b||'')).toLowerCase().includes(search);});
  if(document.getElementById('board-sort').value==='comments')posts.sort(function(a,b){return Object.keys(boardCmts[b._id]||{}).length-Object.keys(boardCmts[a._id]||{}).length||(b.d||0)-(a.d||0);});
  document.getElementById('board-count').textContent='최근 불러온 '+boardPosts.length+'개 중 '+posts.length+'개';
  if(!posts.length){list.innerHTML='<p class="board-empty">검색 결과가 없습니다. 다른 검색어를 입력해 주세요.</p>';return;}
  var no=posts.length;
  list.innerHTML='<div class="bbs">'+posts.map(function(p,i){
    var id=p._id, cm=boardCmts[id]||{}, cn=Object.keys(cm).length;
    var row='<button type="button" class="bbs-row" aria-expanded="'+(boardOpenId===id)+'" onclick="boardOpen(\''+id+'\')">'
      +'<span class="bno">'+(no-i)+'</span>'
      +'<span class="btit"><span class="board-topic">'+escHtml((SGBoards.find(p.board||'free')||{name:'자유'}).name)+'</span>'+escHtml(String(p.t||"").slice(0,100))+(cn?' <em class="bcnt">['+cn+']</em>':'')+'</span>'
      +'<span class="bwho">'+escHtml(String(p.n||"ㅇㅇ").slice(0,10))+'</span>'
      +'<span class="bdate">'+fmtBd(p.d)+'</span></button>';
    if(boardOpenId===id){
      var carr=Object.keys(cm).map(function(k){return cm[k];}).sort(function(a,b){return (a.d||0)-(b.d||0);});
      row+='<div class="bbs-view">'
        +'<div class="bbody">'+escHtml(String(p.b||"").slice(0,2000)).replace(/\n/g,"<br>")+'</div>'
        +'<div class="bcmts">'+(carr.length?carr.map(function(c){
            return '<div class="bcmt"><b>'+escHtml(String(c.n||"ㅇㅇ").slice(0,10))+'</b>'
              +escHtml(String(c.t||"").slice(0,200))+'<span class="ctime">'+fmtBd(c.d)+'</span></div>';
          }).join(""):'<div class="small">아직 댓글이 없습니다.</div>')+'</div>'
        +'<div class="frow" style="margin-top:8px;margin-bottom:0">'
        +'<input id="bc-in" maxlength="200" placeholder="댓글 (200자 · Enter 등록)" style="flex:1;min-width:160px" onclick="event.stopPropagation()" onkeydown="if(event.key===\'Enter\')boardCmt(\''+id+'\')">'
        +'<button class="go" style="padding:8px 14px" onclick="event.stopPropagation();boardCmt(\''+id+'\')">등록</button></div>'
        +'</div>';
    }
    return row;
  }).join("")+'</div>';
}
function boardOpen(id){
  boardOpenId=(boardOpenId===id)?null:id;
  renderBoardList();
}
function boardToggleWrite(){
  var w=document.getElementById("board-write");
  if(w) w.hidden=!w.hidden;
}
function boardWrite(){
  if(!boardReady||!window.firebase){alert("게시판 연결 후 다시 시도해 주세요.");return;}
  if(boardSaving)return;
  var nk=(document.getElementById("bw-nick").value||"").trim()||"ㅇㅇ";
  var t=(document.getElementById("bw-title").value||"").trim();
  var b=(document.getElementById("bw-body").value||"").trim();
  if(!t){alert("제목을 입력해 주세요.");return;}
  if(!b){alert("내용을 입력해 주세요.");return;}
  if(BOARD_BAN.test(nk+" "+t+" "+b)){alert("부적절한 표현이 포함되어 등록할 수 없습니다.");return;}
  if(/https?:\/\//i.test(t+" "+b)){alert("링크는 넣을 수 없습니다. (스팸 방지)");return;}
  var now=Date.now();
  if(now-boardLastWrite<30000){alert("도배 방지: 30초에 한 번만 작성할 수 있어요.");return;}
  var targetBoard=document.getElementById("bw-topic").value;
  if(!SGBoards.categories.some(function(c){return c.id===targetBoard;})){alert("글 주제를 선택해 주세요.");return;}boardSaving=true;document.getElementById("board-submit").disabled=true;
  boardIp(function(ip){
    boardLastWrite=Date.now();
    firebase.database().ref("posts").push({
      board:SGBoards.queryValue(targetBoard),n:nk.slice(0,10),ip:ip,t:t.slice(0,100),b:b.slice(0,2000),d:firebase.database.ServerValue.TIMESTAMP
    }).then(function(){
      document.getElementById("bw-title").value="";
      document.getElementById("bw-body").value="";
      var w=document.getElementById("board-write"); if(w) w.hidden=true;
      boardLoad();
    }).catch(function(){boardLastWrite=0;alert("등록에 실패했습니다. 작성한 글은 유지됩니다. 잠시 후 다시 시도해 주세요.");}).finally(function(){boardSaving=false;document.getElementById("board-submit").disabled=false;});
  });
}
function boardCmt(id){
  if(!boardReady||!window.firebase) return;
  var el=document.getElementById("bc-in"); if(!el) return;
  var t=(el.value||"").trim(); if(!t) return;
  if(t.length>200){alert("200자 이내로 입력해 주세요.");return;}
  if(BOARD_BAN.test(t)){alert("부적절한 표현이 포함되어 있습니다.");return;}
  if(/https?:\/\//i.test(t)){alert("링크는 넣을 수 없습니다.");return;}
  var now=Date.now();
  if(now-boardLastComment<5000){alert("잠시 후 다시 시도해 주세요. (5초 간격)");return;}
  boardLastComment=now;
  boardIp(function(ip){
    firebase.database().ref("pcmt/"+id).push({
      n:"ㅇㅇ",ip:ip,t:t.slice(0,200),d:firebase.database.ServerValue.TIMESTAMP
    }).then(function(){
      return firebase.database().ref("pcmt/"+id).once("value");
    }).then(function(s){
      boardCmts[id]=s.val()||{};
      renderBoardList();
    }).catch(function(){});
  });
}


// News refresh runs only on a visible tab. Resume once if the deadline passed.
window.refreshNews55=ccData55.pulse(()=>Promise.allSettled([loadNews(),loadKNews(),loadKLeague()]));
if(document.getElementById("hl-wrap"))ccData55.pulse(loadHighlights,600000);

// ── 초기화 ─────────────────────────────────────────────
(function init(){
  try{renderChal();}catch(e){}
  try{buildMagList();}catch(e){}
  try{renderVote();}catch(e){}
  try{renderWeeklyPick();}catch(e){}
  try{renderTransferWindow();}catch(e){}
  try{clubIconize();}catch(e){}
  try{ofPager();}catch(e){}



  


  var h=(location.hash||"").replace(/^#/,"");
  if(h){ NAV_SILENT=true; routeTo(h); NAV_SILENT=false; }
})();
