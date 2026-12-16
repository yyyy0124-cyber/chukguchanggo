const {test}=require('node:test')
const assert=require('node:assert/strict')
const filters=require('../news-filters.js')
const reader=require('../news/reader.js')
const transfer=require('../transfer-news.js')
const {classify,section,localize,transferStage,football}=filters

test('A search result, previous section or club teammate cannot supply topic evidence',()=>{
 for(const [category,title,want] of [
  ['transfer','말레이시아 축구가 FIFA로부터 추가 제재를 받았습니다.','intl'],
  ['korean','손흥민 옛 스승, 토트넘 복귀','intl'],
  ['korean','이강인 절친, 맨유행 관심','intl'],
  ['domestic','베트남 축구 국가대표팀 명단 공개','intl'],
  ['intl','FC서울 K리그 경기 승리','domestic'],
  ['korean','K리그 이승우 수원FC전 선발','domestic'],
  ['intl','오현규 베식타시 멀티골','korean'],
  ['transfer','손흥민, A매치 59호골','national'],
  ['transfer','FIFA 축구 연차보고서 공개','general']
 ]){
  const tags=classify({title,category,source:'한국 대표팀',summary:'K리그 영입'})
  assert.equal(section(category,tags),want,title)
  if(want==='korean')assert.ok(tags.korean&&tags.intl,title)
  else assert.ok(!tags[category],title)
 }
 for(const p of require('../players/overseas.json').players)assert.ok(classify({title:p.name+' 해외파 경기 소식'}).korean,p.name)
})
test('Classify a report conservatively, keep market and homepage in sync',()=>{
 for(const [title,want] of [
  ['[공식발표] 대구FC, 수비수 완전 영입','확정 보도'],
  ['토트넘 선수 영입 확정','확정 보도'],
  ['손흥민 재계약 협상 진행 중','협상 보도'],
  ['레알 마드리드, 이적 합의','협상 보도'],
  ['이강인 영입 확정? 맨유 관심','이적설'],
  ['첼시 이적 발표 임박','이적설'],
  ['아스널 이적 협상 결렬','보류·무산 보도'],
  ['이강인 이적 확정설 부인','보류·무산 보도'],
  ['레알 마드리드, 새 유니폼 후원 계약 체결',''],
  ['[오피셜] 김민수 이적 4개월 만에 우승',''],
  ['손흥민 계약 체결해야! BBC 재계약 촉구',''],
  ['토트넘 임대생 마이키 무어, 2골 폭발',''],
  ['이강인 최고의 영입 후보 선정',''],
  ['토트넘 감독 선임 발표','']
 ]){
  assert.equal(transferStage(title),want,title)
  assert.equal(classify({title}).transfer,!!want,title)
  assert.equal(transfer.topic(title),!!want,title)
 }
})
test('Localized and original versions stay searchable and share one group with both links',()=>{
 const titles=['라포르타, PSG의 2억 5000만 유로 야말 제안 거절 공개',
   'Laporta, PSG의 Lamine Yamal 2억5000만 유로 제안 거절 공개',
   '라포르타, PSG의 2억 6000만 유로 야말 제안 거절 공개',
   '라포르타, PSG의 2억 5000만 유로 야말 제안 협상 진행 중']
 const rows=titles.map((title,i)=>({title,ms:123456,url:'https://example.org/'+i}))
 const groups=reader.group(rows)
 assert.equal(groups.length,3)
 assert.equal(groups[0].related[0].url,rows[1].url)
 assert.equal(localize('Liverpool과 Chelsea, Senny Mayulu에 관심'),'리버풀과 첼시, 세니 마율루에 관심')
 assert.equal(localize('Kylian Mbappe, Real Madrid 2-1 International'),'킬리안 음바페, 레알 마드리드 2-1 International')
 assert.equal(localize('Heung-min Son · Lee Kang-in · Kim Min-jae'),'손흥민 · 이강인 · 김민재')
 assert.notEqual(filters.headline('Chelsea 2-1 Arsenal'),filters.headline('첼시 1-2 아스널'))
 assert.equal(transfer.select(rows.map(r=>({t:r.title,d:r.ms,l:r.url})),123456).length,3)
})
test('No disguised ads or basketball in football sections, ordinary reporting stays',()=>{
 for(const title of ['[광고] 손흥민 축구교실','EPL 무·료 생중계 링크','토트넘 할인 코드','충격! 이강인 이적 이유는?',
   '레알 마드리드, Andrés Feliz와 재계약 협상 시작','레알 마드리드, Max Shulga 임대 이적 임박'])
  assert.equal(football({title}),false,title)
 for(const title of ['토트넘 중계 일정 안내','손흥민 선제골, LAFC 1-0 승리','아스널 충격패, 3경기 무승'])
  assert.equal(football({title}),true,title)
})

test('Only Korean presentation changes, the original headline stays available in English',()=>{
 const fs=require('node:fs'),vm=require('node:vm')
 const ctx={document:{documentElement:{lang:'ko'}},ccNewsTitle:value=>value}
 vm.runInNewContext(fs.readFileSync('news-filters.js','utf8'),ctx)
 const title='Haaland, Manchester City와 재계약 협상'
 assert.equal(ctx.ccNewsTitle(title),'홀란드, 맨체스터 시티와 재계약 협상')
 ctx.document.documentElement.lang='en'
 assert.equal(ctx.ccNewsTitle(title),title)
})
