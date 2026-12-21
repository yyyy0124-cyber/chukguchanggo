(()=>{
'use strict';
const bank=[
["월드컵","2026년 결승에서 연장 끝에 아르헨티나를 꺾은 팀은?","스페인","프랑스","브라질","스페인이 연장 후반 1분 페란 토레스의 골로 1–0 승리를 거뒀어요. 2010년에 이어 두 번째 우승이에요."],
["월드컵","2002 한일 월드컵 결승에서 독일을 꺾은 팀은?","브라질","이탈리아","프랑스","브라질이 독일에 2–0으로 이겼어요. 브라질의 다섯 번째 월드컵 우승이었죠."],
["월드컵","2022년 아르헨티나와 프랑스의 결승, 승부차기 직전 점수는?","3–3","2–2","4–2","연장까지 양 팀이 세 골씩 넣었고 아르헨티나가 승부차기에서 4–2로 이겼어요."],
["월드컵","1950년 월드컵에서 우승팀을 정한 방식은?","최종리그","단판 결승","홈앤드어웨이 결승","마지막 조에서 순위를 가렸어요. 우루과이가 브라질을 2–1로 이기고 1위가 됐습니다."],
["월드컵","1994년 결승에서 승부차기 끝에 브라질에 패한 팀은?","이탈리아","독일","네덜란드","연장까지 0–0이었어요. 브라질은 승부차기에서 3–2로 이겨 네 번째 우승을 차지했죠."],
["월드컵","초대 남자 월드컵을 개최하고 우승까지 한 나라는?","우루과이","아르헨티나","이탈리아","1930년 우루과이가 결승에서 아르헨티나를 4–2로 꺾었어요."],
["월드컵","2018년 결승에서 프랑스를 상대한 팀은?","크로아티아","독일","아르헨티나","프랑스가 크로아티아를 4–2로 꺾어 1998년 이후 20년 만에 우승했어요."],
["월드컵","1974년과 1978년 두 번 연속 준우승한 팀은?","네덜란드","서독","아르헨티나","네덜란드는 각각 개최국 서독과 아르헨티나에 졌어요. 1978년 결승은 연장까지 갔습니다."],
["월드컵","2010년과 2026년 스페인이 우승한 두 결승의 공통점은?","연장 1–0 승리","승부차기 승리","정규시간 2–0 승리","첫 상대는 네덜란드, 두 번째는 아르헨티나였어요. 두 경기 모두 90분 동안 득점이 없었어요."],
["월드컵","2006년 이탈리아와 프랑스의 결승에서 승부차기 결과는?","이탈리아 5–3 승","프랑스 4–2 승","이탈리아 3–2 승","연장까지 1–1이었고 승부차기에서 이탈리아가 다섯 골을 넣어 우승했어요."],
["아시안컵","한국이 남자 아시안컵에서 처음 우승한 해는?","1956년","1960년","1972년","홍콩에서 열린 초대 대회 우승에 이어 1960년 한국 대회에서도 정상에 올랐어요."],
["아시안컵","2023 아시안컵 결승에서 카타르와 맞붙은 나라는?","요르단","일본","호주","실제 결승은 2024년 2월에 열렸어요. 카타르가 3–1로 이겨 두 대회 연속 우승했죠."],
["아시안컵","2015년 결승에서 한국을 연장 끝에 꺾은 나라는?","호주","일본","사우디아라비아","개최국 호주가 2–1로 승리해 첫 아시안컵 우승을 차지했어요."],
["아시안컵","2023 대회까지 남자 아시안컵에서 가장 많이 우승한 나라는?","일본","이란","대한민국","일본은 1992·2000·2004·2011년 네 번 우승했어요. 이란과 사우디아라비아는 세 번씩입니다."],
["아시안컵","1968년부터 세 대회 연속으로 우승한 팀은?","이란","대한민국","사우디아라비아","1968년 리그전 우승에 이어 1972년 한국, 1976년 쿠웨이트와의 결승에서도 이겼습니다."],
["아시안컵","한국이 승부차기로 준우승한 1988년 결승의 상대는?","사우디아라비아","쿠웨이트","호주","연장까지 두 팀 모두 득점하지 못했고 사우디아라비아가 승부차기에서 4–3으로 이겼어요."],
["아시안컵","2007년 사우디아라비아를 1–0으로 꺾은 우승국은?","이라크","일본","이란","이라크가 동남아 네 나라에서 공동 개최한 대회의 결승에서 한 골 차로 승리했어요."],
["아시안컵","2019년과 2023년 카타르의 결승 승리 점수는 모두 몇 대 몇이었을까요?","3–1","2–1","1–0","2019년 상대는 일본, 2023년 상대는 요르단이었어요. 두 경기 모두 카타르가 두 골 차로 이겼어요."],
["아시안컵","1960년 한국의 우승이 확정된 방식은?","리그 순위","결승전 승리","승부차기","1956년부터 1968년까지는 별도 결승전 없이 참가국이 서로 맞붙어 순위를 정했어요."],
["아시안컵","한국이 아시안컵에서 1972·1980·1988·2015년에 거둔 성적은?","준우승","우승","4위","네 대회 모두 결승에 진출했어요. 순서대로 이란, 쿠웨이트, 사우디아라비아, 호주를 상대했죠."],
["유로","유로 2020 결승은 실제로 언제 열렸을까요?","2021년","2020년","2022년","대회가 1년 연기됐어요. 이탈리아가 런던에서 잉글랜드를 승부차기로 꺾었습니다."],
["유로","유로 2024 우승으로 역대 단독 최다 우승국이 된 팀은?","스페인","독일","이탈리아","스페인은 1964·2008·2012년에 이어 2024년 네 번째 우승을 차지했어요."],
["유로","유로 2004 결승에서 개최국 포르투갈을 꺾은 팀은?","그리스","프랑스","덴마크","리스본에서 열린 결승은 그리스의 1–0 승리로 끝났어요."],
["유로","포르투갈이 유로 2016 결승에서 이긴 상대는?","프랑스","스페인","이탈리아","정규시간은 0–0이었어요. 연장에 한 골을 넣은 포르투갈이 1–0으로 우승했죠."],
["유로","유로 2012 결승에서 스페인이 이탈리아를 이긴 점수는?","4–0","2–0","3–1","스페인은 네 골 차로 이겨 2008년에 이어 두 대회 연속 정상에 올랐어요."],
["유로","1968년 이탈리아와 유고슬라비아의 첫 결승은 무승부였습니다. 그다음엔?","재경기","승부차기","공동 우승","로마에서 열린 첫 경기는 1–1이었고 이틀 뒤 재경기에서 이탈리아가 2–0으로 이겼어요."],
["유로","유로 1992 결승에서 독일을 2–0으로 이긴 팀은?","덴마크","네덜란드","프랑스","덴마크가 스웨덴 예테보리에서 두 골을 넣고 독일의 득점을 막았어요."],
["유로","유로 2020과 2024에서 연속 준우승한 나라는?","잉글랜드","이탈리아","프랑스","잉글랜드는 런던에서 이탈리아에 승부차기로, 베를린에서 스페인에 1–2로 졌어요."],
["유로","1976년 체코슬로바키아가 서독을 꺾은 방식은?","승부차기","재경기","골든골","연장까지 2–2였고 체코슬로바키아가 승부차기에서 5–3으로 이겼어요."],
["유로","1996년과 2000년 결승을 끝낸 공통 규칙은?","골든골","승부차기","원정 다득점","두 결승 모두 연장 선제골과 함께 2–1로 끝났어요. 1996년에는 독일, 2000년에는 프랑스가 이겼습니다."],
["경기 규칙","동료의 스로인을 오프사이드 위치에서 직접 받으면?","그대로 진행","상대 간접 프리킥","스로인 다시 실시","11조에 따라 스로인을 동료에게서 바로 받으면 오프사이드 반칙이 아니에요. 다음 패스부터는 다시 판단합니다."],
["경기 규칙","스로인한 공이 아무에게도 닿지 않고 상대 골문으로 들어갔다면?","상대 골킥","득점 인정","스로인 다시 실시","15조에 따라 스로인으로 직접 득점할 수 없어요. 상대가 골킥으로 경기를 이어갑니다."],
["경기 규칙","규정대로 찬 코너킥이 그대로 상대 골문 안에 들어갔다면?","득점 인정","상대 골킥","코너킥 다시 실시","17조에 따라 상대 골문에는 코너킥으로 직접 득점할 수 있어요."],
["경기 규칙","우리 팀 골킥을 오프사이드 위치에서 직접 받았다면?","그대로 진행","상대 간접 프리킥","상대 스로인","11조에서 정한 예외입니다. 골키퍼가 경기 중 손으로 던진 공과 골킥을 구분하세요."],
["경기 규칙","동료의 프리킥 순간 오프사이드 위치에 있던 공격수가 그 공을 바로 받아 득점하면?","상대 간접 프리킥","득점 인정","프리킥 다시 실시","11조의 직접 수신 예외는 골킥·스로인·코너킥이에요. 프리킥에서 공을 직접 받아 플레이하면 오프사이드 반칙입니다."],
["경기 규칙","스로인한 공이 다른 선수에게 닿지 않고 자기 골문에 들어갔다면?","상대 코너킥","자책골","우리 팀 골킥","15조에 따라 공이 직접 자기 골문에 들어가면 상대에게 코너킥이 주어져요."],
["경기 규칙","골킥으로 찬 공이 아무에게도 닿지 않고 상대 골문으로 들어가면?","득점 인정","상대 골킥","상대 간접 프리킥","16조에 따라 골킥으로 상대에게 직접 골을 넣을 수 있어요."],
["경기 규칙","수비수가 마지막으로 건드린 공이 터치라인 밖으로 완전히 나갔다면?","공격팀 스로인","공격팀 코너킥","수비팀 스로인","15조에 따라 마지막으로 공을 건드린 선수의 상대 팀이 던집니다. 골라인이 아닌 터치라인을 넘은 상황이에요."],
["경기 규칙","코너킥을 직접 받은 동료가 오프사이드 위치에 있었다면?","그대로 진행","상대 간접 프리킥","상대 골킥","11조에 따라 코너킥을 직접 받는 순간에는 오프사이드가 없어요. 이후 동료가 다시 공을 건드리면 판단 시점이 바뀝니다."],
["경기 규칙","오프사이드 반칙으로 얻은 간접 프리킥이 곧바로 상대 골문에 들어가면?","상대 골킥","득점 인정","상대 코너킥","간접 프리킥은 다른 선수에게 한 번 더 닿아야 득점할 수 있어요. IFAB 11조 문답에도 이 예가 나와요."],
["기록 계산","승리 3점, 무승부 1점일 때 6승 3무 1패의 승점은?","21점","18점","24점","승리로 18점, 무승부로 3점을 얻어요. 10경기이니 경기당 승점은 2.10입니다."],
["기록 계산","무승부를 포함한 10경기에서 6승 3무 1패라면 승률은?","60%","90%","66.7%","승리한 6경기를 전체 10경기로 나누세요. 90%는 패하지 않은 경기의 비율입니다."],
["기록 계산","4팀이 서로 한 번씩 맞붙으면 총 몇 경기일까요?","6경기","12경기","8경기","팀마다 세 경기씩 치르지만 한 경기에 두 팀이 뛰어요. 4×3을 2로 나누면 6경기입니다."],
["기록 계산","득점 17골, 실점 12골인 팀의 골득실은?","+5","+29","−5","득점에서 실점을 빼면 됩니다. 두 수를 더한 29는 득점과 실점을 합한 골 수예요."],
["기록 계산","8경기에서 승점 18점을 얻은 팀의 경기당 승점은?","2.25점","2.00점","2.50점","승점 18을 경기 수 8로 나누면 2.25예요. 경기 수가 다른 팀을 비교할 때 유용합니다."],
["기록 계산","승리 3점, 무승부 1점일 때 2승 1무와 승점이 같은 기록은?","1승 4무","2승 2무","3승","두 기록 모두 7점이에요. 단, 소화한 경기는 각각 3경기와 5경기로 다릅니다."],
["기록 계산","4-2-3-1에서 골키퍼를 제외한 선발 선수는 몇 명일까요?","10명","9명","11명","네 줄의 인원을 더하면 4+2+3+1로 10명이에요. 골키퍼까지 포함하면 11명입니다."],
["기록 계산","20경기 중 14승을 거뒀다면 승률은?","70%","65%","75%","14를 20으로 나누고 100을 곱하면 70%입니다. 이때 무승부도 전체 경기 수에 포함해요."],
["기록 계산","승리 3점, 무승부 1점일 때 4승 2무와 3승 3무의 승점 차이는?","2점","1점","3점","먼저 12+2로 14점, 다음은 9+3으로 12점이에요. 무승부 한 번을 승리로 바꾸면 승점이 2점 늘어요."],
["기록 계산","6팀이 서로 홈과 원정에서 한 번씩 만나면 전체 경기 수는?","30경기","15경기","60경기","한 팀은 다섯 상대와 두 번씩 총 열 경기를 치릅니다. 6팀의 경기 수를 합친 뒤 2로 나누세요."]
];
const $=id=>document.getElementById(id), key='cc.fanquiz.v1';
const today=()=>Math.floor((Date.now()+32400000)/86400000);
const stamp=d=>new Date(d*86400000).toISOString().slice(0,10);
const track=action=>{if(typeof window.gtag==='function')window.gtag('event','fanquiz_'+action,{mode:practice?'practice':'daily'})};
function pack(day,practice){
 let seed=(day*673+3421)>>>0;
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
 const mix=a=>{for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[j],a[i]]=[a[i],a[j]]}return a};
 const ids=practice?mix(Array.from({length:bank.length},(_,i)=>i)).slice(0,5):
 mix([0,1,2,3,4].map(i=>i*10+(day*[1,3,7,9,1][i]+Math.floor(day/10)*i+i)%10));
 return ids.map(i=>{const [cat,q,a,b,c,note]=bank[i];return {cat,q,correct:a,options:mix([a,b,c]),note}});
}
let day,practice=false,deck,record,answers,index,overview=false,blocked=false;
function read(d){
 let v;try{v=JSON.parse(localStorage.getItem(key))}catch{blocked=true}
 const valid=v&&Number.isInteger(v.day)&&v.day<=d&&Array.isArray(v.answers)&&v.answers.length<=5&&v.answers.every(n=>Number.isInteger(n)&&n>=0&&n<3)&&Number.isInteger(v.before)&&v.before>=0&&v.before<=100000&&typeof v.finished==='boolean'&&(!v.finished||v.answers.length===5);
 if(valid&&v.day===d)return v;
 const history108={};
 if(valid)for(const [n,score] of Object.entries(v.history108||{})){
  if(+n>=d-13&&+n<d&&Number.isInteger(score)&&score>=0&&score<=5)history108[n]=score
 }
 return {day:d,history108,before:valid&&v.day===d-1&&v.finished?v.before+1:0,answers:[],finished:false};
}
function save(){
 if(practice)return;
 if(record.finished){
  record.history108={...record.history108,[day]:answers.filter((n,i)=>deck[i].options[n]===deck[i].correct).length}
 }
 try{localStorage.setItem(key,JSON.stringify(record));document.dispatchEvent(new Event('cc-activity108'))}catch{blocked=true}
}
function load(mode=false){
 day=today();practice=mode;
 if(!record||record.day!==day||!blocked)record=read(day);
 deck=pack(practice?Math.floor(Math.random()*10000000):day,practice);
 answers=practice?[]:record.answers;
 overview=!practice&&record.finished;
 index=Math.max(0,answers.length-1);
 render();
}
function render(){
 $('practice100').replaceChildren();
 $('review-list').hidden=false;
 const count=record.before+Number(record.finished),isAnswered=index<answers.length;
 $('date').textContent=practice?'연습 경기':stamp(day).replaceAll('-','.')+' · 한국시간';
 $('chain').textContent=count+'일 연속 완료';
 $('saved').textContent=blocked?'브라우저 저장이 차단되어 이 화면에서만 진행돼요.':practice?'연습 결과는 연속 기록에 포함되지 않아요.':record.finished?'오늘 기록이 저장됐어요. 내일 한국시간 0시에 다시 만나요.':record.before?'오늘 5문제를 마치면 '+(count+1)+'일 연속 성공!':'다섯 문제를 마치면 연속 기록이 시작돼요.';
 $('round').hidden=overview;$('result').hidden=!overview;$('review').hidden=!overview;
 $('switch').textContent=practice?'오늘의 퀴즈로 돌아가기':'연습 5문제 풀기';
 $('again').hidden=!practice||!overview;
 $('steps').replaceChildren();
 deck.forEach((q,i)=>{const bar=document.createElement('i');bar.className=i<answers.length?(q.options[answers[i]]===q.correct?'hit':'miss'):i===index?'at':'';$('steps').append(bar)});
 if(overview){
  const score=answers.filter((n,i)=>deck[i].options[n]===deck[i].correct).length;
  $('retry100').hidden=score===deck.length;
  $('result').textContent=(practice?'연습 경기':stamp(day))+' · 5문제 중 '+score+'개 정답'+(practice?'':' · '+count+'일 연속 완료')+'\n'+answers.map((n,i)=>deck[i].options[n]===deck[i].correct?'●':'○').join('  ');
  $('review-list').replaceChildren();
  deck.forEach((q,i)=>{let li=document.createElement('li'),a=document.createElement('strong'),p=document.createElement('p');a.textContent=q.q;p.textContent=(q.options[answers[i]]===q.correct?'정답 · ':'내 선택 '+q.options[answers[i]]+' / 정답 ')+q.correct+' — '+q.note;li.append(a,p);$('review-list').append(li)});
  return;
 }
 const item=deck[index],choice=answers[index];
 $('meta').textContent=(index+1)+' / 5　·　'+item.cat;
 $('question').textContent=item.q;$('options').replaceChildren();
 item.options.forEach((name,j)=>{
  const b=document.createElement('button');b.type='button';b.textContent=name;b.disabled=isAnswered;
  if(isAnswered){
   if(name===item.correct){b.className='right';b.textContent+='　✓ 정답'}
   else if(choice===j){b.className='wrong';b.textContent+='　내 선택'}
  }
  b.onclick=()=>{
   if(!practice&&today()!==day){load();return}
   if(index!==answers.length||deck[index]!==item)return;
   if(index===0)track('start');answers.push(j);
   if(answers.length===5){if(!practice)record.finished=true;track('complete')}
   save();render();$('next').focus({preventScroll:true});$('explain').scrollIntoView({block:'nearest'});
  };
  $('options').append(b);
 });
 $('explain').hidden=!isAnswered;
 $('verdict').textContent=isAnswered?(item.options[choice]===item.correct?'정답이에요!':'정답은 '+item.correct+'입니다.'):'';
 $('why').textContent=isAnswered?item.note:'';
 $('next').textContent=index===4?'결과 보기 →':'다음 문제 →';
}
$('retry100').onclick=()=>{
 const missed=deck.filter((q,i)=>q.options[answers[i]]!==q.correct);
 const area=$('practice100');
 $('review-list').hidden=true;
 $('retry100').hidden=true;
 let correct=0;
 function step(i){
  const q=missed[i],title=document.createElement('h3');
  title.tabIndex=-1;
  area.replaceChildren(title);
  if(!q){
   title.textContent='다시 푼 '+missed.length+'문제 중 '+correct+'개 정답 · 처음 기록은 그대로예요.';
   $('review-list').hidden=false;$('retry100').hidden=false;
  }else{
   title.textContent=(i+1)+' / '+missed.length+'　'+q.q;
   for(const name of q.options){
    const b=document.createElement('button');
    b.type='button';b.textContent=name;b.className='soft';
    b.onclick=()=>{
     area.querySelectorAll('button').forEach(btn=>btn.disabled=true);
     if(name===q.correct)correct++;
     const note=document.createElement('p'),next=document.createElement('button');
     note.textContent=(name===q.correct?'정답! ':'정답은 '+q.correct+'입니다. ')+q.note;
     next.textContent=i+1===missed.length?'복습 결과 보기':'다음 오답 풀기';
     next.onclick=()=>step(i+1);area.append(note,next);next.focus();
    };
    area.append(b);
   }
  }
  title.focus();
 }
 step(0);
};
$('next').onclick=()=>{
 if(!practice&&day!==today()){load();return}
 if(index>=answers.length)return;
 if(index===4)overview=true;else index++;
 render();$('card').scrollIntoView({block:'start'});$(overview?'result':'question').focus({preventScroll:true});
};
$('switch').onclick=()=>{load(!practice);$('card').scrollIntoView({block:'start'})};
$('again').onclick=()=>{load(true);$('card').scrollIntoView({block:'start'})};
$('clear').onclick=()=>{
 if(!confirm('이 브라우저에서 오늘의 답과 연속 기록을 모두 지울까요?'))return;
 try{localStorage.removeItem(key);record=null;load();document.dispatchEvent(new Event('cc-activity108'))}catch{$('saved').textContent='기록을 지우지 못했어요. 브라우저의 사이트 데이터 설정을 확인하세요.'}
};
const roll=()=>{if(!practice&&day!==today())load()};
document.addEventListener('visibilitychange',roll);window.addEventListener('pageshow',roll);setInterval(roll,30000);
window.addEventListener('storage',e=>{if(e.key===key&&!practice)load()});
document.addEventListener('click',e=>{if(e.target.closest('[data-copy],[data-image]'))track('share_click')});
load();
})();
