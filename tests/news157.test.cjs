const {test}=require('node:test')
const assert=require('node:assert/strict')
const reader=require('../news/reader.js')
const meta={
 clubs:{rangers:['레인저스','레인저스'], 'swansea-city':['스완지 시티','스완지 시티']},
 news157:[['kim-min-su','123','2025-01-01T02:45','레인저스','킬마녹','4–1','rangers',true,1,0],
  ['eom-ji-sung','456','2025-01-01T00:00','스완지 시티','울버햄프턴','2–2','swansea-city',true,0,1]],
 articles:[['/news/test-review/','리뷰',[],'2025-01-01','456',[],'2025-01-01T00:00','review']]
}
const context=reader.catalog(meta)
const row=(title,from='A',hour=7)=>({title,from,url:'https://example.org/'+from,ms:Date.parse('2025-01-01T00:00+09:00')+hour*3600000})
test('same goal can use different words and numbers, while distinct matches and subjects stay separate',()=>{
 const a=row('킬마녹 흔든 김민수, 중거리 쐐기포…레인저스 4-1 대승')
 const b=row('김민수 3경기 연속골…선두 레인저스, 킬마녹 4-1 완파','B')
 const groups=reader.group([a,b],[],context)
 assert.equal(groups.length,1)
 assert.equal(groups[0].related[0].url,b.url)
 assert.deepEqual(groups[0].links.map(l=>l[1]),['/players/kim-min-su/','/teams/rangers/',
  '/players/analysis/?player=kim-min-su&game=123','/records/matches/123/'])
 for(const other of [row('김민수, 레인저스 킬마녹전 부상'),row('김민수 골, 레인저스 3-1 대승'),
    row('김민수 골, 레인저스 1-4 완패'),row('레인저스 김민수 선발 명단 발표'),row('김민수 레인저스 1도움'),
    row('김민수 레인저스 골','B',1),row('김민수 레인저스 골','B',44)]){
  assert.equal(context(other).event,'')
  assert.equal(reader.group([a,other],[],context).length,2)
 }
})
test('report shortcuts require the same fixture, kickoff and a unique identity',()=>{
 const x=row('엄지성 시즌 5호 도움…스완지 무승부')
 assert.ok(context(x).links.some(l=>l[1]==='/news/test-review/'))
 const noMatch=reader.catalog({...meta,articles:[['/news/wrong/','',[],'2025-01-01','456',[],'2025-01-01T01:00','review']]})
 assert.ok(!noMatch(x).links.some(l=>l[1].startsWith('/news/')))
 const ambiguous=reader.catalog({...meta,news157:[...meta.news157,meta.news157[1]]})
 assert.equal(ambiguous(x).event,'')
 assert.equal(context(row('손흥민 옛 동료 이적')).links.length,0)
})
