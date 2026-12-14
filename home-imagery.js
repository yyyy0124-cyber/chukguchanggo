(()=>{'use strict';
const dir='/assets/editorial-v1/';
for(const [id,alt] of [['kickoff','두 시계로 표현한 현지 시간과 한국시간'],['boot-size','축구화와 눈금으로 표현한 사이즈 확인'],['winrate','승리와 무승부, 패배를 비교하는 기록 그래픽'],['points-sim','승점 조합을 표현한 점수판 그래픽']]){const card=document.querySelector('#sg-tools-grid a[href="/tools/'+id+'/"]')||document.querySelector('#sg-tools-grid a[href="#'+id+'"]');if(!card)continue;const img=document.createElement('img');img.loading="lazy";img.src=dir+id+'.svg';img.alt=alt;img.width=640;img.height=360;img.decoding='async';card.querySelector('.edition-diagram').replaceChildren(img);}
})();