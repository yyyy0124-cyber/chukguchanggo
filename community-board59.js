// Archived board integration. The home page no longer mounts a community panel.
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


