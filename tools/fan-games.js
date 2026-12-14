(() => {
'use strict';
const players=[
 ['손흥민','뒷공간을 찌르는 질주','골키퍼와 마주한 순간, 어느 발로 마무리할지 끝까지 지켜보는 재미.','SON','#ff5966','#171933'],
 ['이강인','압박을 벗기는 왼발','상대가 달려오는 순간 몸을 돌리고 반대편으로 길게 보내는 패스.','LEE','#4352bb','#f7e296'],
 ['김민재','먼저 끊는 수비','상대 공격수가 공을 받기 직전 한 발 먼저 나와 흐름을 바꾸는 장면.','KIM','#99d8fa','#173973'],
 ['박지성','빈틈을 메우는 움직임','동료가 비운 자리를 채웠다가 어느새 상대 골문까지 달려가는 움직임.','PARK','#e23a45','#fff1ce'],
 ['리오넬 메시','좁은 틈의 드리블','짧게 공을 건드려 수비 둘을 끌어들인 뒤 열린 동료에게 건네는 패스.','MESSI','#9fe1ff','#ffffff'],
 ['크리스티아누 호날두','타점 높은 헤더','수비수 시야 밖에서 출발해 크로스가 떨어지는 지점을 먼저 차지하는 순간.','RONALDO','#d63548','#164a41'],
 ['킬리안 음바페','순식간의 가속','잠깐 걸음을 멈췄다가 첫 두 걸음으로 수비와 간격을 벌리는 장면.','MBAPPE','#224894','#ef7179'],
 ['엘링 홀란','문전 한 번의 터치','센터백 사이에 숨어 있다가 낮은 크로스를 한 번에 끝내는 움직임.','HAALAND','#7ed6ea','#213e5c'],
 ['케빈 더 브라위너','수비 뒤로 감기는 패스','골키퍼도 수비수도 나서기 어려운 곳으로 빠르게 휘어지는 공.','DE BRUYNE','#c33535','#fad766'],
 ['루카 모드리치','발등 바깥쪽 패스','시선과 다른 방향으로 공을 휘어 보내는 순간 드러나는 빈 공간.','MODRIC','#faf8e9','#e24350'],
 ['네이마르','리듬을 바꾸는 돌파','상대의 무게중심이 기울어질 때까지 기다렸다가 반대로 빠져나가는 발놀림.','NEYMAR','#ffdb58','#13906c'],
 ['호나우지뉴','시선을 속이는 창의성','한쪽을 바라본 채 예상 밖의 방향으로 동료를 살리는 패스.','RONALDINHO','#ffcd36','#2347ae'],
 ['지네딘 지단','첫 터치와 회전','튀어 오른 공을 부드럽게 잡아 수비가 없는 쪽으로 빠져나가는 첫 터치.','ZIDANE','#374888','#f9f3d9'],
 ['티에리 앙리','대각선 감아차기','왼쪽에서 골문을 향해 좁혀 들어와 반대쪽 구석으로 감기는 슛.','HENRY','#b72343','#fff8e3'],
 ['버질 판다이크','끝까지 기다리는 수비','성급하게 발을 내밀지 않고 패스 길과 슈팅 각을 동시에 좁히는 판단.','VAN DIJK','#fa823b','#142040'],
 ['마누엘 노이어','골문 밖의 판단','수비 뒤로 넘어가는 공을 향해 먼저 뛰어나와 공격 기회로 바꾸는 장면.','NEUER','#70deac','#21324c']
];
const fanQuestions=[
 ['큰 경기를 앞두고 제일 먼저 하는 일은?','친구에게 같이 보자고 연락한다','양 팀 선발 명단을 맞춰 본다','최근 다섯 경기 기록을 펼친다','두 팀이 처음 만났던 경기를 찾아본다'],
 ['전반 10분, 화면에서 내 시선이 머무는 곳은?','원정석까지 가득 채운 팬들','공 없는 쪽에서 움직이는 풀백','지금까지 나온 슈팅 위치','부상에서 돌아온 선수의 첫 터치'],
 ['0–0으로 끝난 전반, 친구에게 보낼 말은?','후반엔 우리도 목소리 좀 내자','측면에 한 명 더 붙이면 풀리겠어','슈팅은 많은데 유효 슈팅은 한 개네','오늘 유스 출신 선수가 데뷔할까?'],
 ['후반에 실점했다. 가장 궁금한 건?','관중석에서 어떤 응원가가 나올까?','압박이 어디서 풀렸지?','이번에도 세트피스였나?','실수한 동료를 누가 먼저 다독일까?'],
 ['추가시간 역전골! 다시 보고 싶은 장면은?','서로 얼싸안은 관중석','수비 두 명을 끌고 간 동료','공이 골문에 꽂힌 거리와 위치','벤치를 향해 달려간 득점자'],
 ['경기가 끝난 뒤 간직하고 싶은 한 가지는?','다 같이 부른 응원가 녹음','내가 그린 역전골 전개도','경기별 기록을 정리한 표','첫 골을 넣은 선수의 인터뷰']
];
const fans=[
 ['응원형','경기장에 온도를 더하는 사람','결과와 함께 그 순간을 누구와 보냈는지가 오래 남아요. 다음 직관에서는 실점 뒤 처음 다시 시작되는 응원가에 귀를 기울여 보세요.','/mag/kleague/','K리그 직관 체크리스트'],
 ['전술형','공이 없는 곳까지 보는 사람','패스를 받는 선수보다 공간을 열어 준 동료가 먼저 보이는 편이에요. 다음 공격에서는 반대편 날개의 출발 지점을 따라가 보세요.','/teams/','팀별 관전 노트'],
 ['기록형','느낌을 숫자로 확인하는 사람','인상 깊은 장면을 다른 경기와 비교하는 재미를 알아요. 다음에는 슈팅 수가 비슷한 두 팀의 슈팅 위치를 비교해 보세요.','/mag/xg/','기대 득점 읽는 법'],
 ['이야기형','한 골 뒤의 사연을 찾는 사람','경기 전후에 달라지는 선수들의 표정과 관계까지 기억해요. 오늘 주목한 선수의 다음 경기에서 첫 선택이 어떻게 바뀌는지 살펴보세요.','/players/korean/','한국 선수 관전 노트']
];
const clubQuestions=[
 ['가장 기다려지는 공격은?','짧은 패스로 압박을 풀어내는 공격','공을 따낸 순간 시작하는 역습','약속한 동작이 맞아떨어지는 세트피스'],
 ['중계 화면을 직접 잡는다면?','터치라인 쪽을 넓게 잡는다','중앙에서 오가는 패스를 따라간다','골문 앞 수비와 공격을 함께 잡는다'],
 ['득점 장면을 어디부터 되감아 볼까?','후방에서 첫 패스를 시작한 순간','공격수가 속도를 올린 순간','여러 선수가 동시에 움직인 순간'],
 ['직접 한 자리에서 경기를 본다면?','측면 돌파가 코앞인 자리','양쪽 진영이 보이는 중앙 좌석','골대 바로 뒤에서 보는 자리'],
 ['우리 팀이 한 골 앞선 후반, 어떤 장면이 좋을까?','공을 돌려 상대가 뛰게 만든다','상대가 올라온 틈에 한 번 더 치고 나간다','간격을 좁혀 상대가 갈 곳을 없앤다'],
 ['경기 후 친구와 그림을 그려 본다면?','측면에서 누가 바깥으로 돌아 뛰었는지','중앙의 두 줄 사이에 누가 숨어 있었는지','골대 앞에서 누가 먼저 자리를 잡았는지']
];
const clubs=[
 ['맨체스터 시티','man-city','터치라인 가까이 벌려 선 동료가 공을 받으면 안쪽 수비수가 따라 나오는지 보세요. 다음 패스가 들어갈 중앙 공간이 보일 거예요.'],
 ['FC 바르셀로나','barcelona','중앙에서 패스하는 선수가 고개를 들 때 수비 라인과 공격수의 첫발을 비교해 보세요.'],
 ['첼시','chelsea','엔드라인까지 연결된 패스가 뒤로 돌아오는 순간, 페널티 지역에 늦게 도착하는 동료를 찾아보세요.'],
 ['레알 마드리드','real-madrid','왼쪽에서 한 명이 수비를 제칠 때 반대편에서 골문 쪽으로 들어오는 동료를 함께 보세요.'],
 ['맨체스터 유나이티드','man-utd','역습에서 공을 잡은 선수 뒤를 따라 중앙으로 뛰는 두 번째 주자를 찾아보세요.'],
 ['토트넘 홋스퍼','tottenham','풀백이 높이 올라가고 공을 잃었을 때 누가 골문 쪽으로 가장 먼저 돌아오는지 살펴보세요.'],
 ['리버풀','liverpool','상대가 측면으로 패스할 때 누가 먼저 압박을 걸고 누가 돌아가는 패스를 차단하는지 찾아보세요.'],
 ['아틀레티코 마드리드','atletico','상대가 중앙으로 들어올 때 미드필더와 수비수 사이 간격이 얼마나 좁아지는지 살펴보세요.'],
 ['아스널','arsenal','코너킥이 출발하기 전에 골문 앞 첫 움직임을 보세요. 누가 수비를 끌고 가고 누가 그 자리를 채우나요?']
];
function draw(seed,size){
  const order=players.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const j=Math.floor((seed/4294967296)*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order.slice(0,size);
}
function bracket(seed,size,picks){
  let round=draw(seed,size),i=0;
  const path=[];
  while(round.length>1){
    const next=[];
    for(let j=0;j<round.length;j+=2){
      const pair=round.slice(j,j+2);
      if(i===picks.length)return {pair,match:j/2+1,round:round.length};
      const chosen=picks[i++];
      path.push([pair[chosen],pair[1-chosen]]);
      next.push(pair[chosen]);
    }
    round=next;
  }
  return {champ:round[0],path};
}
function major(list,n){
  const counts=Array(n).fill(0);
  for(const x of list)counts[x]++;
  const max=Math.max(...counts);
  return [...list].reverse().find(x=>counts[x]===max);
}
function clubResult(picks){
  const axis=r=>major(picks.filter((_,i)=>i%2===r),3);
  return axis(0)*3+axis(1);
}
function parseFriend(hash,mode){
  const v=/^#v1-(\d{1,2})(?:-(8|16)-(\d{1,10}))?$/.exec(hash);
  if(!v)return null;
  const id=Number(v[1]);
  if(mode==='player-cup'){
    const seed=Number(v[3]),size=Number(v[2]);
    if(!v[2]||seed>4294967295||!draw(seed,size).includes(id))return null;
    return {id,seed,size};
  }
  return !v[2]&&id<(mode==='fan-type'?fans:clubs).length?{id}:null;
}

const $=id=>document.getElementById(id),mode=document.body.dataset.game;
const cup=mode==='player-cup',fan=mode==='fan-type',questions=fan?fanQuestions:clubQuestions;
const names=cup?players:fan?fans:clubs;
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const track=action=>{if(typeof window.gtag==='function')window.gtag('event',mode.replaceAll('-','_')+'_'+action,{game_id:mode})};
const friend=parseFriend(location.hash,mode);
let seed=friend?.seed??randomSeed(),size=friend?.size??16,answers=[],complete=false,shared=!!friend;
const title=document.querySelector('h1').textContent;
const canonical=document.querySelector('link[rel=canonical]').href;
function jersey(id){
  const [, , ,text,base,accent]=players[id];
  const stripes=['M20 2L120 118','M70 0V125','M5 44H135','M25 106L115 10'][id%4];
  return '<svg aria-hidden="true" viewBox="0 0 140 126"><defs><clipPath id="kit'+id+'"><path d="M51 8Q70 23 89 8L115 17 137 45 115 61 106 50V116H34V50L25 61 3 45 25 17Z"/></clipPath></defs><g clip-path="url(#kit'+id+')"><rect width="140" height="126" fill="'+base+'"/><path d="'+stripes+'" stroke="'+accent+'" stroke-width="25"/><path d="M51 8Q70 33 89 8" stroke="#10281f" fill="none" stroke-width="6"/><path d="M0 38L29 60M111 60L140 38M34 112H106" stroke="#0b2926" stroke-width="5" opacity=".35"/><rect x="35" y="41" width="70" height="23" rx="3" fill="#10281f"/><text x="70" y="56" fill="#fff" text-anchor="middle" font-size="10" font-family="Arial,sans-serif" font-weight="bold">'+text+'</text></g></svg>';
}
function show(focus){
  const i=answers.length,total=cup?size-1:6,done=i===total;
  const b=cup?bracket(seed,size,answers):null;
  $('play').hidden=done;$('finish').hidden=!done;
  $('undo').disabled=!i;$('reset').disabled=!i&&!cup;
  $('challenge').hidden=!shared||done;
  if(shared)$('challenge').textContent='공유받은 결과 · '+names[friend.id][0]+(cup?'  /  같은 대진으로 도전':'  /  나도 해 보기');
  $('meter').max=total;$('meter').value=i;
  $('number').textContent=i+' / '+total+' 완료';
  $('stage').textContent=done?'최종 결과':cup?(b.round===2?'결승':b.round+'강 · '+b.match+'경기'):'질문 '+(i+1);
  if(cup){
    $('sizes').hidden=i>0;
    for(const el of document.querySelectorAll('[data-size]'))el.setAttribute('aria-pressed',String(Number(el.dataset.size)===size));
  }
  if(done){
    const id=cup?b.champ:fan?major(answers,4):clubResult(answers);
    result(id,b);
    if(!complete)track('complete');
    complete=true;
  }else{
    $('outcome').replaceChildren();$('preview').replaceChildren();$('notice').textContent='';
    $('prompt').textContent=cup?(b.round===2?'딱 한 명만 남긴다면?':'한 경기를 더 보고 싶은 선수는?'):questions[i][0];
    const options=cup?b.pair:questions[i].slice(1);
    $('answers').innerHTML=options.map((x,j)=>'<button type="button" data-answer="'+j+'">'+(cup?
      jersey(x)+'<strong>'+players[x][0]+'</strong><small>'+players[x][1]+'</small>':
      '<b>'+String.fromCharCode(65+j)+'</b><span>'+x+'</span>')+'</button>').join('');
  }
  if(focus){
    const head=done?$('winner'):$('prompt');
    head.focus({preventScroll:true});
    if($('game').getBoundingClientRect().top<0)$('game').scrollIntoView({block:'start'});
  }
}
function result(id,b){
  const name=names[id][0];
  const detail=cup?players[id][2]:fan?fans[id][2]:clubs[id][2];
  const badge=cup?size+'강 우승':fan?fans[id][1]:['패스','속도','조직력'][Math.floor(id/3)]+' × '+['측면','중앙','골문 앞'][id%3];
  let extra='';
  if(cup){
    extra='<details><summary>결승까지 이긴 상대</summary><ol>'+b.path.filter(p=>p[0]===id).map(p=>'<li>'+players[p[1]][0]+'</li>').join('')+'</ol></details>';
  }else if(fan){
    extra='<ul class="tally">'+fans.map((f,j)=>'<li>'+f[0]+' <b>'+answers.filter(x=>x===j).length+'표</b></li>').join('')+'</ul><a class="note" href="'+fans[id][3]+'">'+fans[id][4]+' →</a>';
  }else extra='<a class="note" href="/teams/'+clubs[id][1]+'/">'+name+' 관전 노트 열기 →</a>';
  const compare=shared?'<p class="compare">'+(id===friend.id?'친구와 같은 결과예요!':'친구의 결과는 '+names[friend.id][0]+'! 서로 다른 선택을 이야기해 보세요.')+'</p>':'';
  $('outcome').innerHTML=(cup?jersey(id):'')+'<p class="badge">'+badge+'</p><h2 id="winner" tabindex="-1">'+name+'</h2><p>'+detail+'</p>'+compare+extra;
  const link=canonical+'#v1-'+id+(cup?'-'+size+'-'+seed:'');
  const caption=title+' · '+name+'\n'+(cup?'같은 대진에서 너의 우승자는?':'너의 결과도 궁금해!');
  const text=caption+'\n'+link;
  $('share').hidden=typeof navigator.share!=='function';
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(text);$('notice').textContent='결과와 도전 링크를 복사했어요.';track('copy');}
    catch{$('manual').hidden=false;$('manual').value=text;$('manual').select();$('notice').textContent='선택된 내용을 직접 복사해 주세요.';}
  };
  $('share').onclick=async()=>{
    try{await navigator.share({title,text:caption,url:link});track('share');}
    catch(e){if(e.name!=='AbortError')$('notice').textContent='공유할 수 없어요. 결과 복사를 이용해 주세요.';}
  };
  $('image').onclick=()=>{
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#103b30';ctx.fillRect(0,0,1080,1350);
    ctx.strokeStyle='#356050';ctx.lineWidth=6;ctx.strokeRect(52,52,976,1246);
    ctx.beginPath();ctx.arc(540,655,375,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#ffde68';ctx.textAlign='center';
    function line(t,y,px,w=890){ctx.font='bold '+px+'px sans-serif';ctx.fillText(t,540,y,w)}
    line('축구창고',183,54);
    ctx.fillStyle='#fff';line(title,385,54);line(badge,527,44);
    ctx.fillStyle='#ffde68';line(name,695,112);
    ctx.fillStyle='#fff';line(cup?players[id][1]:'친구의 결과는 어떨까?',831,48);
    line('chukguchanggo.com/tools/'+mode+'/',1162,36);
    const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=mode+'.png';a.textContent='PNG 저장하기 ↓';
    const img=document.createElement('img');img.alt=title+' · '+name;img.src=a.href;
    $('preview').replaceChildren(img,a);$('notice').textContent='이미지를 저장하고 도전 링크를 함께 보내세요.';track('image');
  };
}
$('answers').addEventListener('click',e=>{
  const btn=e.target.closest('[data-answer]');if(!btn||!$('answers').contains(btn)||$('play').hidden)return;
  if(!answers.length)track('start');
  answers.push(Number(btn.dataset.answer));show(true);
});
$('undo').onclick=()=>{if(answers.length){answers.pop();$('manual').hidden=true;show(true);}};
function reset(n){
  if(answers.length&&!$('play').hidden&&!confirm('진행 중인 선택을 지우고 처음부터 시작할까요?'))return;
  answers=[];size=n;complete=false;shared=false;seed=randomSeed();
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  $('manual').hidden=true;show(true);
}
$('reset').onclick=()=>reset(size);
document.querySelectorAll('[data-size]').forEach(el=>el.onclick=()=>{const n=Number(el.dataset.size);if(n!==size)reset(n);});
show(false);
if(shared)track('challenge');

})();