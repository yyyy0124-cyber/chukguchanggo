const {test}=require('node:test')
const assert=require('node:assert/strict')
const reader=require('../news/reader.js')
const filters=require('../news-filters.js')
const start=Date.parse('2026-12-26T00:00+09:00')
const row=(title,id=1,hours=11)=>({title,ms:start+hours*3600000,url:'https://example.org/'+id,from:'매체'+id})
const deal={name:'서재민',to:'전북현대',toId:'jeonbuk',type:'완전 이적',day:'2026-12-26',url:'https://example.org/news/123'}
const compact=d=>[d.day,d.name,d.to,d.type,d.toId,d.url]
const home=reader.catalog({transfers162:[compact(deal)]})

test('백그라운드 이적 자료와 홈의 축약 자료에서 같은 영입 보도를 묶고 원문을 모두 남긴다',()=>{
 const articles=[
  row('전북현대, 미드필더 서재민 영입'),
  row('[오피셜] 전북 현대, 인천 유나이티드서 활동량 1위 서재민 영입',2),
  row('K리그1 전북, 미드필더 서재민 영입…중원 경쟁력 강화',3)
 ]
 for(const groups of [reader.group(articles,[deal]),reader.group(articles,[],home)]){
  assert.equal(groups.length,1)
  assert.equal(groups[0].lead,articles[0])
  assert.deepEqual(groups[0].related,articles.slice(1))
  assert.equal(groups[0].deal.url,deal.url)
 }
 assert.equal(filters.transferStage(articles[0].title),'이적 소식')
 assert.equal(filters.transferStage(articles[1].title),'확정 보도')
 assert.equal(reader.group(articles).length,3)
})

test('동일 선수의 협상·무산·임대·이적료·분석 기사에는 영입 근거를 붙이지 않는다',()=>{
 const lead=row('전북 현대, 서재민 영입')
 for(const other of [
   row('전북 현대, 서재민 재계약 확정'), row('전북 현대, 서재민 임대 영입'),
   row('전북 현대, 서재민 영입 무산'),row('전북 현대, 서재민 영입 협상 중'),
   row('전북 현대, 서재민 영입 검토'),row('전북 현대, 서재민 영입 예정'),
   row('전북 현대, 서재민 영입?'), row('전북 현대, 서재민 영입 이유'),
   row('전북 현대, 서재민 영입…이적료 3억원'),row('전북 현대, 김민수 영입'),
   row('전북 현대 떠난 서재민, 인천 이적'),row('성남, 서재민 영입'),row('전북 출신 서재민 영입한 성남'),
   row('전북 현대, 서재민 영입',2,-1),row('전북 현대, 서재민 영입',2,169)
 ]){
  const both=reader.group([lead,other],[],home)
  assert.equal(both.length,2,other.title)
  assert.equal(both[1].deal,undefined,other.title)
 }
 for(const deals of [[deal,deal],[{...deal,url:'javascript:bad()'}],[{...deal,toId:'other',to:'성남'}]]){
  assert.equal(reader.group([lead],deals,home)[0].deal,undefined)
 }
})
test('재계약 근거가 같아도 다른 선수와 계약한 기사와는 구분한다',()=>{
 const extension={...deal,type:'재계약',toId:'pohang',name:'황서웅',to:'포항'}
 const articles=[
  row('포항스틸러스, 성골 유스 황서웅과 재계약…올 시즌 32경기 1골 1도움'),
  row('K리그1 포항, 2005년생 미드필더 황서웅과 재계약',2),
  row('황서웅, 포항과 재계약…인정받을 수 있도록 노력하겠다',3),
  row('포항 스틸러스, 완델손과 재계약',4)
 ]
 const groups=reader.group(articles,[extension])
 assert.equal(groups.length,2)
 assert.deepEqual(groups[0].related,articles.slice(1,3))
 assert.equal(groups[1].lead,articles[3])
})
test('리그 통산 골 기록은 두 선수와 리그, 골 수와 추월 방향이 같을 때만 연결한다',()=>{
 const first=row('홀란드, 손흥민 넘었다…EPL 통산 128호 골로 맨시티 2-1 승리 견인')
 const same=[row('손흥민 넘어선 맨시티 홀란, EPL 통산 149경기서 128골',2),
  row('홀란, 손흥민 제치고 프리미어리그 통산 득점 16위…128골',3)]
 assert.deepEqual(reader.group([first,...same])[0].related,same)
 for(const title of ['홀란, 손흥민 넘었다…EPL 통산 129골','홀란, 손흥민 넘었다…분데스리가 통산 128골',
  '홀란, 손흥민 넘었다…EPL 통산 128골…맨시티 3-1 승리','손흥민, 홀란 넘었다…EPL 통산 128골',
  '케인, 손흥민 넘었다…EPL 통산 128골','홀란, 손흥민 넘었다…EPL 통산 128골?',
  '홀란, 손흥민 넘었다…EPL 통산 128골 인터뷰','홀란 통산 128골…손흥민은 훈련 복귀'])
  assert.equal(reader.group([first,row(title,2)]).length,2,title)
 assert.equal(reader.group([first,row(same[0].title,2,48)]).length,2)
})
test('경기 결과는 연승 숫자가 달라도 연결하고 승패, 전반전, 다른 경기 보도는 분리한다',()=>{
 const lead=row('맨시티, 뉴캐슬 2-1 제압…홀란드 골·도움')
 assert.equal(reader.group([lead,row('맨시티, 뉴캐슬 원정 2-1 승리로 4경기 무승 탈출',2)]).length,1)
 for(const title of ['뉴캐슬, 맨시티 2-1 승리','맨시티, 뉴캐슬 3-1 제압','맨시티, 리버풀 2-1 제압',
  '맨시티, 뉴캐슬 2-1 승리 예상','맨시티, 뉴캐슬 2-1 제압…홀란드 부상'])
  assert.equal(reader.group([lead,row(title,2)]).length,2,title)
 const title='아스톤 빌라 2-0 리즈 유나이티드, 그루에프 자책골·잭슨 득점'
 assert.equal(reader.group([row(title),row('전반전 '+title,2)]).length,2)
 const final=row('[EPL] 맨시티, 뉴캐슬 12라운드 2-1 승리')
 for(const other of ['[FA컵] 맨시티, 뉴캐슬 12라운드 2-1 승리','맨시티, 뉴캐슬 13라운드 2-1 승리'])
  assert.equal(reader.group([final,row(other,2)]).length,2)
 assert.equal(reader.group([row('맨시티, 뉴캐슬 2-1 승리…손흥민 골'),row('맨시티, 뉴캐슬 2-1 승리…이강인 골',2)]).length,2)
})
test('선수 경기 기록에 없는 멀티골이나 다른 상대와의 경기에는 기록을 붙이지 않는다',()=>{
 const context=reader.catalog({
  clubs:{rangers:['레인저스'],liverpool:['리버풀']},
  news157:[['kim-min-su','123','2026-12-26T02:45','레인저스','킬마녹','4–1','rangers',true,1,0]]
 })
 assert.ok(context(row('레인저스 김민수, 킬마녹전 쐐기포')).event)
 for(const title of ['레인저스 김민수, 리버풀전 쐐기포','레인저스 김민수, 선제골 취소','레인저스 김민수, 킬마녹전 멀티골'])
  assert.equal(context(row(title)).event,'',title)
})
test('마더웰 구단 표기는 검색과 제목에만 반영하고 매체의 원문 정보는 유지한다',()=>{
 const original=row('셀틱, 머더웰과 1-1 무승부')
 const groups=reader.group([original,row('셀틱, Motherwell과 1-1 무승부',2)])
 assert.equal(groups.length,1)
 assert.equal(groups[0].lead.title,'셀틱, 머더웰과 1-1 무승부')
 assert.equal(filters.localize('머더웰 · Motherwell · Kilmarnock · OH Leuven'),'마더웰 · 마더웰 · 킬마녹 · OH 뢰번')
})
