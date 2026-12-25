(()=>{'use strict';
const $=id=>document.getElementById(id),kind=document.body.dataset.tool;
const track=action=>{if(typeof window.gtag==='function')window.gtag('event','tool_'+action,{tool_id:kind});};
let started=false;const start=()=>{if(!started){started=true;track('start');}};
document.querySelector('.tool-panel').addEventListener('input',start);
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
if(kind==='best11'){
 const layouts={'4-3-3':[['GK'],['LB','LCB','RCB','RB'],['LCM','CM','RCM'],['LW','ST','RW']], '4-4-2':[['GK'],['LB','LCB','RCB','RB'],['LM','LCM','RCM','RM'],['LST','RST']], '3-5-2':[['GK'],['LCB','CB','RCB'],['LWB','LCM','CM','RCM','RWB'],['LST','RST']], '4-2-3-1':[['GK'],['LB','LCB','RCB','RB'],['LDM','RDM'],['LAM','CAM','RAM'],['ST']]};
 let rendered=false;
 function fields(){const old=[...$('names').querySelectorAll('input')].map(x=>x.value);$('names').replaceChildren();layouts[$('formation').value].flat().forEach((pos,i)=>{const label=document.createElement('label'),inp=document.createElement('input');inp.id='player-'+i;inp.maxLength=30;inp.value=old[i]||'';label.textContent=`${i+1}. ${pos}`;inp.placeholder='선수 이름';label.append(inp);$('names').append(label);});}
 function draw(){const cv=$('pitch'),c=cv.getContext('2d'),rows=layouts[$('formation').value];c.fillStyle='#082a24';c.fillRect(0,0,900,1200);c.fillStyle='#ffc534';c.fillRect(35,144,830,6);c.fillStyle='#13533d';c.fillRect(35,160,830,960);for(let y=170;y<1100;y+=150){c.fillStyle='#1d593e';c.fillRect(35,y,830,75);}c.strokeStyle='#b7d6bd';c.lineWidth=3;c.strokeRect(35,160,830,960);c.beginPath();c.moveTo(35,640);c.lineTo(865,640);c.stroke();c.beginPath();c.arc(450,640,95,0,Math.PI*2);c.stroke();c.strokeRect(270,160,360,125);c.strokeRect(270,995,360,125);c.textAlign='center';
 const text=(t,x,y,size,max,color)=>{c.fillStyle=color;c.font=`bold ${size}px sans-serif`;while(c.measureText(t).width>max&&size>12)c.font=`bold ${--size}px sans-serif`;c.fillText(t,x,y,max);};
 text($('team').value.trim()||'나의 베스트11',450,65,40,810,'#fff');text($('formation').value+' · 위쪽으로 공격 ↑',450,115,24,810,'#d5e6ce');let i=0;
 rows.forEach((row,r)=>{const y=1040-r*760/(rows.length-1);row.forEach((pos,j)=>{const x=900*(j+1)/(row.length+1),name=$('player-'+i).value.trim()||`선수 ${i+1}`;c.fillStyle=r===0?'#f6f7ef':'#ffc534';c.beginPath();c.arc(x,y,29,0,Math.PI*2);c.fill();text(pos,x,y+7,17,55,'#183b2b');text(name,x,y+65,24,900/(row.length+1)-12,'#fff');i++;});});text('축구창고 · chukguchanggo.com',450,1170,20,810,'#c4d7c8');cv.hidden=false;rendered=true;$('download').hidden=false;$('download').href=cv.toDataURL('image/png');$('lineup-status').textContent='미리보기를 만들었습니다. 이름과 배치를 확인한 뒤 PNG로 저장하세요.';}
 fields();$('formation').addEventListener('change',()=>{fields();if(rendered)draw();});$('lineup').addEventListener('input',()=>{if(rendered)draw();});
 $('lineup').addEventListener('submit',e=>{e.preventDefault();start();draw();track('complete');});
 $('example').addEventListener('click',()=>{start();$('team').value='주말 축구 모임';for(let i=0;i<11;i++)$('player-'+i).value='팀원 '+(i+1);draw();track('complete');});
 $('random').addEventListener('click',()=>{start();const inputs=[...$('names').querySelectorAll('input')];if(inputs.some(x=>!x.value.trim())){$('lineup-status').textContent='11명의 이름을 모두 입력한 뒤 섞어주세요. 골키퍼를 포함한 전체 자리가 무작위로 바뀝니다.';return;}const vals=shuffle(inputs.map(x=>x.value));inputs.forEach((el,i)=>el.value=vals[i]);draw();track('complete');});
 $('download').addEventListener('click',()=>track('save'));
 const send=$('share-lineup');
 if(send&&navigator.share&&navigator.canShare){
   const canvas=$('pitch');
   const reveal=()=>{send.hidden=canvas.hidden};
   new MutationObserver(reveal).observe(canvas,{attributes:true,attributeFilter:['hidden']});
   reveal();
   send.onclick=async()=>{
     if(!rendered||canvas.hidden)return;
     try{
       const raw=atob($('download').href.split(',')[1]);
       const file=new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],'best11.png',{type:'image/png'});
       const data={files:[file]};
       if(!navigator.canShare(data))throw Error('files');
       await navigator.share(data);track('share_click');
       $('lineup-status').textContent='라인업 이미지를 공유했어요.';
     }catch(e){
       if(e.name!=='AbortError')$('lineup-status').textContent='이미지를 바로 공유할 수 없어요. 아래 PNG를 저장해 첨부하세요.';
     }
   };
 }
 // Each slot is local to this browser. Do not send player or team names to analytics.
 const tidy=n=>n.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()
 function validXI(v){
  return v&&Object.hasOwn(layouts,v.f)&&typeof v.f==='string'&&Array.isArray(v.n)&&v.n.length===11&&
   v.n.every(n=>typeof n==='string'&&tidy(n)&&n.length<=30&&!/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(n))&&new Set(v.n.map(tidy)).size===11
 }
 $('copy104').onclick=async()=>{
  const v={f:$('formation').value,n:current().names.map(n=>n.trim())},msg=$('copyNote104'),field=$('url104')
  field.hidden=true;field.value=''
  if(!validXI(v)){msg.textContent='서로 다른 선수 이름 11개를 입력해 주세요.';return}
  const payload=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v))))
  field.value=location.origin+location.pathname+'#xi='+payload
  try{await navigator.clipboard.writeText(field.value);msg.textContent='비교 링크를 복사했어요.'}
  catch{field.hidden=false;field.select();msg.textContent='선택된 링크를 복사해 주세요.'}
 }
 function compareXI(){
  if(!window.xi104)return
  const box=$('friend104')
  $('compare104').open=true
  try{
   const other=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(window.xi104),c=>c.charCodeAt(0))))
   if(!validXI(other))throw Error()
   const mine=current(),common=[],different=[],mapped=mine.names.map(tidy)
   other.n.forEach((n,i)=>{
    const j=mapped.indexOf(tidy(n)),pos=layouts[other.f].flat()[i]
    if(j<0)different.push(pos+' '+n)
    else common.push(n+' ('+pos+' / '+layouts[mine.formation].flat()[j]+')')
   })
   const only=mine.names.filter(n=>tidy(n)&&!other.n.map(tidy).includes(tidy(n)))
   box.replaceChildren()
   const summary=document.createElement('strong')
   summary.textContent='친구 '+other.f+' · 나 '+mine.formation;box.append(summary)
   for(const [title,items] of [['함께 뽑은 선수 '+common.length+'명 (친구 / 나)',common],['친구만 뽑은 선수',different],['나만 뽑은 선수',only]]){
    if(!items.length&&title!=='함께 뽑은 선수 0명 (친구 / 나)')continue
    const caption=document.createElement('p'),list=document.createElement('div')
    caption.textContent=title
    for(const item of items){
     const tag=document.createElement('span');tag.textContent=item;list.append(tag)
    }
    box.append(caption,list)
   }
  }catch{box.textContent='명단을 읽지 못했어요. 친구에게 링크를 다시 요청해 주세요.'}
 }
 $('lineup').addEventListener('input',compareXI)
 $('formation').addEventListener('change',compareXI)
 for(const id of ['example','random'])$(id).addEventListener('click',compareXI)
 const slot=$('slot'), status=$('roster-info');
 const key=()=> 'cc.lineup.v1.'+slot.value;
 const current=()=>({team:$('team').value,formation:$('formation').value,names:Array.from({length:11},(_,i)=>$('player-'+i).value)});
 function read(){
   const raw=localStorage.getItem(key());
   if(!raw)return null;
   const v=JSON.parse(raw);
   if(!v||typeof v.formation!=='string'||!Object.hasOwn(layouts,v.formation)||typeof v.team!=='string'||v.team.length>40||!Array.isArray(v.names)||v.names.length!==11||!v.names.every(n=>typeof n==='string'&&n.length<=30))throw Error();
   return v;
 }
 const unavailable=()=>{status.textContent='브라우저 저장소를 이용할 수 없어요. PNG 이미지로 보관해 주세요.'};
 function refresh(){
   try{
     const v=read();
     $('restore').disabled=$('remove-slot').disabled=!v;
     status.textContent=v?(v.team||'이름 없는 팀')+' · '+v.formation+' · '+v.names.filter(n=>n.trim()).length+'명':'아직 비어 있는 칸입니다.';
   }catch{unavailable()}
 }
 slot.addEventListener('change',refresh);
 $('store-slot').onclick=()=>{
   const v=current();
   if(!v.names.some(n=>n.trim())){status.textContent='선수 이름을 한 명 이상 입력해 주세요.';return}
   try{
     if(localStorage.getItem(key())&&!confirm('이 칸의 저장된 명단을 현재 입력한 명단으로 바꿀까요?'))return;
     localStorage.setItem(key(),JSON.stringify(v));refresh();status.textContent+=' · 저장 완료';track('roster_save');
   }catch{unavailable()}
 };
 $('restore').onclick=()=>{
   try{
     const v=read();if(!v){refresh();return}
     const now=current();
     if((now.team||now.names.some(Boolean))&&JSON.stringify(v)!==JSON.stringify(now)&&!confirm('지금 입력한 내용 대신 저장된 명단을 불러올까요?'))return;
     $('formation').value=v.formation;fields();$('team').value=v.team;
     v.names.forEach((n,i)=>$('player-'+i).value=n);
     $('lineup').dispatchEvent(new Event('input',{bubbles:true}));
     draw();refresh();status.textContent+=' · 불러오기 완료';track('roster_load');
   }catch{unavailable()}
 };
 $('remove-slot').onclick=()=>{
   if(!confirm('선택한 칸에서 저장된 명단을 지울까요? 입력창의 이름은 유지됩니다.'))return;
   try{localStorage.removeItem(key());refresh();status.textContent='저장된 명단을 삭제했습니다.'}catch{unavailable()}
 };
 window.addEventListener('hashchange',()=>{
  if(!location.hash.startsWith('#xi='))return
  window.xi104=location.hash.slice(4,4097)
  history.replaceState(null,'',location.pathname+location.search)
  compareXI()
 })
 refresh();compareXI();
}
if(kind==='balance-game'){
 const questions={
 '관전':[['평생 홈경기 직관','평생 원정경기 직관'],['골대 뒤 응원석','하프라인 근처 관람석'],['친구들과 집관','혼자 경기장 직관'],['비 오는 날의 극적인 승리','맑은 날의 편안한 승리'],['경기 전 선수 워밍업 보기','경기 후 선수 인사 보기'],['유니폼 모으기','직관 티켓 모으기']],
 '동호회':[['결승골을 넣기','결승골을 돕기'],['매주 짧게 한 경기','한 달에 한 번 긴 대회'],['익숙한 포지션으로 뛰기','새 포지션에 도전하기'],['친구와 같은 팀','친구와 상대 팀'],['정확한 짧은 패스','과감한 긴 패스'],['팀의 주장 맡기','팀의 전술 담당 맡기']],
 '응원팀':[['유스 출신 선수가 주장','새로 영입한 선수가 주장'],['극적인 역전승','처음부터 끝까지 앞선 승리'],['더비전 승리','컵대회 다음 라운드 진출'],['오래 함께한 감독','새로운 철학의 감독'],['이번 시즌 컵 우승','다음 시즌 리그 우승'],['홈에서 우승 확정','원정에서 우승 확정']],
 '전술':[['강한 전방 압박','단단한 낮은 수비'],['빠른 역습','차근차근 빌드업'],['측면 돌파','중앙 침투'],['공격적인 풀백','수비적인 풀백'],['창의적인 개인 돌파','유기적인 패스 연계'],['후반 승부수 교체','전반부터 공격적 운영']]};
 const daily='오늘의 3문제',dayKey='cc.balance.day.v1';
 const pool=[
 ['내 팀의 90분 극장골','라이벌의 90분 자책골'],['한 시즌 전 경기 출전','결승 한 경기에서 해트트릭'],['평생 프리킥 전담','평생 페널티킥 전담'],
 ['선수단 버스 같이 타기','경기 전 라커룸 방문하기'],['마지막 교체로 들어가 결승골','선발로 뛰고 동점골 두 번'],['승부차기 첫 번째 키커','승부차기 마지막 키커'],
 ['감독 시점으로 경기 보기','주심 시점으로 경기 보기'],['한 경기 도움 3개','세 경기 연속 도움 1개'],['비어 있는 골문까지 드리블','하프라인에서 바로 슈팅'],
 ['구단 레전드와 풋살 한 판','현역 주장과 전술 토론'],['10년간 한 팀의 주전','세 리그에서 각각 우승'],['공중볼을 모두 따내는 수비수','태클 없이 공을 뺏는 수비수'],
 ['매 경기 원정석 맨 앞줄','매 경기 홈 관중석 맨 뒷줄'],['친구의 첫 골을 도와주기','내 첫 골을 친구가 도와주기'],['벤치에 만능 선수 한 명','벤치에 전문 골잡이 한 명'],
 ['경기장 전광판에 내 응원 문구','중계 화면에 내 응원 깃발'],['코너킥을 헤더로 연결','낮은 크로스를 발리로 연결'],['전반에 세 골 넣고 지키기','후반에 세 골 넣고 뒤집기'],
 ['원하는 경기 다시 직관하기','미래의 결승전 미리 보기'],['첫 터치가 완벽한 공격수','약발이 없는 공격수'],['골키퍼의 장거리 도움','센터백의 드리블 결승골'],
 ['응원가를 직접 만들기','새 유니폼을 직접 디자인하기'],['전국 대회 결승에서 주장','동네 팀에서 10년간 주장'],['골대 맞고 극적인 득점','수비수 맞고 극적인 득점'],
 ['구단 역사관에서 하루 보내기','훈련장에서 하루 보내기'],['천연 잔디에서 이른 아침 경기','조명 아래 야간 풋살'],['90분 내내 점유율 우세','한 번의 역습으로 승리'],
 ['좋아하는 선수와 사진 한 장','좋아하는 선수의 손편지'],['팀의 첫 승을 이끄는 골','팀의 첫 무실점을 지키는 선방'],['중거리 슛이 강한 미드필더','공을 잃지 않는 미드필더']
 ];
 const today=()=>Math.floor((Date.now()+32400000)/86400000);
 let deck=[],answers=[],day,mode;
 function remember(){
   if(mode!==daily||day!==today())return;
   try{localStorage.setItem(dayKey,JSON.stringify({day,answers}))}
   catch{$('day-note').textContent='이 브라우저에서는 오늘의 선택을 저장할 수 없어요.'}
 }
 function show(){
   const i=answers.length,done=i===deck.length,isDay=mode===daily;
   $('play').hidden=done;$('summary').hidden=!done;$('next-game').hidden=!done;
   $('next-game').textContent=isDay?'전체 24문제 도전하기 →':'오늘의 3문제 보기 →';
   $('back-one').disabled=!i;
   $('restart').textContent=isDay?'오늘 기록 지우기':'새 게임 시작';
   $('restart').disabled=isDay&&!i;
   $('progress').textContent=done?deck.length+'문제 완료':'질문 '+(i+1)+' / '+deck.length;
   $('meter').max=deck.length;$('meter').value=done?i:i+1;
   $('round').textContent=isDay?new Date(day*86400000).toISOString().slice(5,10).replace('-','월 ')+'일 · 오늘의 경기':'자유 게임 · '+mode;
   $('history').replaceChildren();
   if(done){
     $('result-title').textContent=isDay?'오늘 내가 고른 세 가지':'이번 게임에서 고른 답';
     answers.forEach((a,j)=>{const li=document.createElement('li');li.textContent=deck[j].pair.join(' / ')+' → '+deck[j].pair[a];$('history').append(li)});
   }else{
     $('question').textContent=deck[i].cat+' · 하나만 고른다면?';
     ['a','b'].forEach((s,j)=>$('choice-'+s).textContent=deck[i].pair[j]);
   }
 }
 function reset(){
   started=false;mode=$('category').value;day=today();answers=[];
   const isDay=mode===daily;
   $('day-note').textContent=isDay?'한국시간 자정마다 새 조합이 열려요. 오늘의 선택은 이 브라우저에만 저장돼요.':'주제를 바꾸면 자유 게임의 답은 초기화돼요. 오늘의 3문제 기록은 남아요.';
   if(isDay){
     deck=['팬이라면','선수라면','승부의 순간'].map((cat,i)=>({cat,pair:pool[((day*(i===0?1:i===1?3:7)+Math.floor(day/10)*i)%10)*3+i]}));
     try{
       const v=JSON.parse(localStorage.getItem(dayKey));
       if(v?.day===day&&Array.isArray(v.answers)&&v.answers.length<=3&&v.answers.every(n=>n===0||n===1)){
         answers=v.answers;if(answers.length)track('daily_resume');
       }else if(v)localStorage.removeItem(dayKey);
     }catch{$('day-note').textContent='이 브라우저에서는 오늘의 선택을 저장할 수 없어요.'}
   }else deck=shuffle(Object.entries(questions).filter(([k])=>mode==='전체'||k===mode).flatMap(([cat,pairs])=>pairs.map(pair=>({cat,pair}))));
   show();
 }
 ['a','b'].forEach((s,n)=>$('choice-'+s).addEventListener('click',()=>{
   if(mode===daily&&day!==today()){reset();return}
   if(answers.length===deck.length)return;
   start();answers.push(n);remember();show();
   if(answers.length===deck.length){track('complete');if(mode===daily)track('daily_complete')}
 }));
 $('back-one').onclick=()=>{if(answers.length){answers.pop();remember();show()}};
 $('category').onchange=reset;
 $('next-game').onclick=()=>{$('category').value=mode===daily?'전체':daily;reset();$('category').focus()};
 $('restart').onclick=()=>{
   if(mode===daily){
     if(!confirm('이 브라우저에서 오늘의 선택을 지우고 같은 세 문제를 다시 풀까요?'))return;
     try{localStorage.removeItem(dayKey)}catch{}
   }
   reset();
 };
 const rollover=()=>{if(mode===daily&&day!==today())reset()};
 document.addEventListener('visibilitychange',rollover);
 window.addEventListener('pageshow',rollover);
 window.addEventListener('focus',rollover);
 setInterval(rollover,60000);
 reset();
}
})();
