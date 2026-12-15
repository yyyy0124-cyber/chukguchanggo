const test = require('node:test');
const assert = require('node:assert/strict');
const {football,select,blocked} = require('../news-filters.js');
const transfers = require('../transfer-news.js');

test('a competing sport vetoes positive keywords, labels, and cached flags',()=>{
  for(const sport of ['족구','족 구','족·구','족\u200b구','족&#44396;','Jokgu','Jok-gu','Footvolley','세팍타크로',
    '배구','V-리그','KOVO','MLB','NBA','농구','야구','아이스하키','하키','테니스','골프','당구','탁구','배드민턴',
    '럭비','미식축구','NFL','American football','e스포츠','풋살','리그 오브 레전드','크리켓','컬링','복싱','UFC','쇼트트랙']){
    const row={title:sport+' K리그 대표팀, 손흥민 닮은 선수 영입',archive:true,world:true,category:'국내축구'};
    assert.equal(blocked(row),true,sport);
    assert.equal(football(row),false,sport);
    for(const tab of ['all','domestic','intl','transfer','national','korean'])assert.deepEqual(select([row],tab),[]);
  }
});
test('check all available evidence, including RSS metadata, even for real team names',()=>{
  for(const data of [{summary:'전국 족구대회'},{categories:['해외축구','야구']},{tag:'배구'},{source:'대한민국족구협회'},
    {description:'<b>족</b> 구 경기'},{cat:'농구'},{url:'https://sports.example/jokgu/123'},
    {href:'https://sports.example/volley/123'},{l:'https://sports.example/'+encodeURIComponent('족구')+'/1'}]){
    assert.equal(football({t:'토트넘, 선수 영입',...data}),false,JSON.stringify(data));
  }
});
test('ambiguous or unrelated headlines cannot qualify via a feed label or publisher',()=>{
  for(const title of ['월드컵 결승 진출','한국 대표팀 우승','프로리그 1위 확정','영입 확정 - 해외축구','챔피언스리그 우승','허리케인 경보','구단이 전한 메시지','이적 시장 개막','[축구] 오늘의 경기 결과','김민재 10득점']){
    assert.equal(football({title,category:'K리그',source:'축구신문',archive:true,world:true}),false,title);
  }
});
test('football handball calls and ordinary league headlines survive',()=>{
  assert.equal(football({title:'아탈란타, 제노아 꺾고 무패',source:'스카이 스포츠 이탈리아'}),true);
  for(const title of ['이한범, 챔피언스리그에서 핸드볼로 페널티킥 허용','맨유 핸드볼 반칙 논란','Liverpool handball decision after Premier League match',
    'K리그 구단 우선지명 발표','대한민국 축구 국가대표팀 발표','토트넘 이적설','김민재 뮌헨 선발','이강인 재계약','손흥민의 프리킥','서울 이랜드 승강전','모레노호 명단 발표']){
    assert.equal(football({title}),true,title);
  }
});
test('transfer list filters before sorting and duplicate removal',()=>{
  const d=Date.now(),l='https://example.org/item';
  const good={d,l,t:'토트넘 선수 영입 확정'};
  const result=transfers.select([{...good,t:'족구 K리그 선수 영입 확정'}, {...good,t:'이적 소식'},good],d);
  assert.deepEqual(result,[good]);
});
