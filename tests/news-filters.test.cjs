const {test} = require('node:test');
const assert = require('node:assert/strict');
const {classify,select} = require('../news-filters.js');

test('mixed domestic collection cannot turn Kane or Son MLS news into domestic news',()=>{
  for(const title of ['73골 몰아친 케인, 월드컵 우승 트로피 없이 발롱도르 가능할까','손흥민 1골 1도움, LAFC 무승부','이강인 韓 축구 역대 최고 이적료 2위, 라리가 이적생 위엄 재조명']){
    const topics=classify({title,category:'domestic',source:'연합뉴스'});
    assert.equal(topics.domestic,false,title);
    assert.equal(topics.intl,true,title);
  }
});
test('K League and Korean national team are domestic even in an overseas feed',()=>{
  for(const title of ['용인FC K리그2 프렌들리 구단상 도전','홍명보 한국 대표팀 명단 발표','수원 삼성, 주말 경기 승리']){
    const topics=classify({title,tag:'해외축구'});
    assert.equal(topics.domestic,true,title);
    assert.equal(topics.intl,false,title);
  }
});
test('publisher or an unknown title alone cannot assign an overseas category',()=>{
  assert.equal(classify({title:'새 소식이 도착했습니다',source:'연합뉴스'}).intl,false);
  assert.equal(classify({title:'새 소식이 도착했습니다',source:'연합뉴스'}).domestic,false);
});
test('Korean player names include returnees and English spellings, not their foreign friends',()=>{
  for(const title of ['지동원 현역 은퇴 선언','Heung-min Son scores for LAFC','Kim Min-jae returns to training','Lee Kang-in makes his debut']) assert.equal(classify({title}).korean,true,title);
  assert.equal(classify({title:'이강인 절친, 프리미어리그 이적설…맨시티가 관심'}).korean,false);
});
test('transfer filter excludes retrospectives, sponsor contracts and coach appointments',()=>{
  for(const title of ['손흥민도 충격받았다! LAFC 이적 당시 회상','이강인 역대 최고 이적료 2위 위엄 재조명','현대차, UEFA 챔피언스리그 공식 파트너 계약','[오피셜] 한국 대표팀 감독 선임','토트넘 새 감독 영입 확정']) assert.equal(classify({title}).transfer,false,title);
});
test('transfer filter includes active deals, rumours, loans and renewals',()=>{
  for(const title of ['상가레, 맨체스터 시티 → 알 카디시야 완전 이적','이강인 절친, 프리미어리그 이적설','손흥민 LAFC 재계약 합의','역대 최고 이적료로 선수 영입 확정','김지수 임대 이적','Arsenal signs new striker','Kane contract extension confirmed']) assert.equal(classify({title}).transfer,true,title);
});
test('topic selection precedes the four-row limit and only All prioritises Korean players',()=>{
  const rows=[{title:'손흥민 LAFC 경기',d:1},...Array.from({length:9},(_,i)=>({title:'아스널 새 경기 소식 '+i,d:i+2})),{title:'K리그2 용인FC 승리',d:20}];
  assert.equal(select(rows,'all')[0].title,'손흥민 LAFC 경기');
  assert.equal(select(rows,'intl')[0].d,10);
  assert.equal(select(rows,'intl').length,4);
  assert.deepEqual(select(rows,'domestic').map(n=>n.title),['K리그2 용인FC 승리']);
  assert.equal(select(rows,'transfer').length,0);
});
test('refreshing the data preserves the requested filter rather than reverting to All',()=>{
  const rows=[{title:'K리그1 이번 주 일정',d:2},{title:'손흥민 LAFC 골',d:3}];
  assert.equal(select(rows,'domestic')[0].title,'K리그1 이번 주 일정');
  const refreshed=select([...rows,{title:'이강인 이적 확정',d:4}],'domestic');
  assert.equal(refreshed.length,1);
  assert.equal(refreshed[0].title,'K리그1 이번 주 일정');
});

test('exclude other sports before assigning a section, even in the all tab',()=>{
  const {football}=require('../news-filters.js');
  for (const title of ['프로배구 국가대표팀 영입','V‐리그 챔피언스리그','김민재, 대한항공 블로킹 5개','흥국생명 3-0 승리','V 리그 새 스타','손흥민 닮은 야구 선수','KOVO 이적 소식']) {
    const row={title,category:'intl'};
    assert.equal(football(row),false);
    for(const key of ['all','intl','korean','transfer','national'])assert.deepEqual(select([row],key),[]);
  }
  assert.equal(football({title:'김민재 10득점'}),false);
  assert.equal(football({title:'김민재, 분데스리가 선발'}),true);
  assert.equal(football({title:'축구 대표팀',summary:'V-리그 배구'}),false);
});

test('the archived overseas headlines contain no volleyball or sports promotion',()=>{
  const file=require('node:path').join(__dirname,'../news/2026-10-09/index.html');
  const html=require('node:fs').readFileSync(file,'utf8');
  assert.doesNotMatch(html,/김연경|토토티비/);
  assert.match(html,/Haaland/);
});

test('news filtering keeps changed scores and removes duplicate headlines and deceptive promotions',()=>{
 const {blocked,headline}=require('../news-filters.js')
 assert.equal(headline('[속보] 손흥민, 2-1 승리 - 뉴스'),headline('손흥민 2–1 승리'))
 assert.notEqual(headline('토트넘 1-0'),headline('토트넘 1-1'))
 assert.equal(blocked({title:'충격! 손흥민 영입, 알고 보니…'}),true)
 assert.equal(blocked({title:'맨유 무료 실시간 축구 중계'}),true)
 assert.equal(blocked({title:'손흥민, 후반 42분 페널티킥으로 결승골'}),false)
 assert.equal(blocked({title:'맨유, 충격의 0-3 패배'}),false)
 assert.equal(blocked({title:'김민재 홈런 3개'}),true)
})

test('The Korea desk requires Korea team evidence, not a query hit, club or nationality',()=>{
  const {section}=require('../news-filters.js')
  const rejected=[
   '손흥민 절친 케인, A매치 100경기 돌파','브라질 축구대표팀, A매치 명단 발표…손흥민과 비교',
   '베트남 축구 국가대표팀, 새 주기·새 열망으로 출발',
   '한국인 김상식 감독, 베트남 축구대표팀과 재계약',
   '일본 축구대표팀 감독 선임, 한국 언론도 주목',
   '중국 축구대표팀 명단 발표','북한 여자 축구대표팀, 월드컵 우승',
   '미국 여자 축구 국가대표팀 소집 명단 발표','뉴질랜드 남자 축구 국가대표팀 훈련',
   '한국계 선수의 호주 대표팀 합류','축구 국가대표팀 명단 발표',
   '홍명보 장학 사업 25년','한국 축구 미래 김민수, 레인저스 리그컵 우승',
   'KFA, K리그 구단 라이선스 발표','국가대표 출신 김민재 뮌헨 선발',
   '손흥민, LAFC에서 시즌 10호골','한국 국가대표 공격수 오현규, 베식타시 이적',
   '이게 대한민국 국가대표다…김민수 레인저스 리그컵 우승',
   'BWF 월드투어 파이널스 마치고…셔틀콕 태극전사들의 귀환',
   '태극전사들 세계선수권 출국','태극낭자 올림픽 대표팀 명단 발표','한국 대표팀, 셔틀콕 월드컵 우승',
   '한국 배구 국가대표팀 발탁','한국 축구 대표팀 닮은 족구 국가대표 소집',
   '일본 여자축구 월드컵 본선 진출…한국은?','한국 축구 팬들 관심, 브라질 축구대표팀 명단 발표',
   '한국인 감독이 이끄는 베트남 축구대표팀, 태국과 친선전'
  ]
  const rows=rejected.map(title=>({title,category:'national',tag:'한국 대표팀',source:'한국 축구대표팀 소식',summary:'한국 국가대표팀'}))
  for(const x of rows){
    const tags=classify(x)
    assert.equal(tags.national,false,x.title)
    assert.notEqual(section('national',tags),'national',x.title)
  }
  assert.equal(select(rows,'national',100).length,0)
})
test('Korean senior, women and youth sides, opponents and call-ups remain available',()=>{
  const {section}=require('../news-filters.js')
  const titles=['대한민국 남자 축구 국가대표팀, 베트남과 평가전','한국 여자 축구대표팀 명단 발표',
    '한국 U-20 축구대표팀, 일본에 2-1 승리','대한민국 U-17 대표팀 소집 명단 발표',
    '대한민국 축구대표팀, 미국전 전술 훈련','한국 축구, 브라질과 친선전',
    '손흥민, A매치 59호골…전설 차범근 넘어선 신기록','이강인, 대표팀 발탁','황인범 대표팀에 합류',
    '韓 축구대표팀, 새 사령탑 발표','모레노호, 3월 A매치 명단 공개',
    '태극전사, 아시안컵 최종예선 출국','태극낭자, 여자축구 월드컵 본선 진출','KFA, 여자 대표팀 소집 명단 발표',
    'South Korea national football team squad announced']
  for(const title of titles){
    const row={title},tags=classify(row)
    assert.equal(tags.national,true,title)
    assert.equal(section('intl',tags),'national',title)
    assert.equal(select([row],'national').length,1,title)
  }
})
