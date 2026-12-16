const test=require('node:test'),assert=require('node:assert/strict')
const {label,group,matches,norm,safe}=require('../news/reader.js')
const ms=Date.parse('2026-12-15T15:05:00Z')
test('Approximate headlines keep separate URLs, scores, rounds and later events',()=>{
 const rows=[
  '손흥민 LAFC 결승골, 2-1 승리','[속보] 손흥민 LAFC 결승골… 2–1 승리',
  'LAFC 손흥민 결승골 2-1 승리','손흥민 LAFC 결승골, 3-1 승리',
  '이강인 라리가 7라운드 선발 출전','이강인 라리가 8라운드 선발 출전',
  '손흥민 LAFC 결승골, 2-1 승리'
 ].map((title,i)=>({title,ms:i===6?ms-48*3600000:ms,url:'https://example.org/'+i}))
 const groups=group(rows)
 assert.equal(groups.length,5)
 assert.deepEqual(groups[0].related,rows.slice(1,3))
 assert.deepEqual(groups.flatMap(g=>[g.lead,...g.related]),rows)
})
test('Time is relative only for precise recent dates and switches to Korean calendar dates',()=>{
 for(const [m,text] of [[0,'방금 전'],[5,'5분 전'],[120,'2시간 전'],[1440,'2026.12.16']])
  assert.equal(label(ms,false,ms+m*60000),text)
 assert.equal(label(ms,true,ms+60000),'2026.12.16')
})
test('Multiple words filter the displayed title and saved links allow only safe article URLs',()=>{
 const text=norm('손흥민, LAFC 결승골')
 assert.ok(matches(text,'lafc 손흥민'))
 assert.ok(!matches(text,'손흥민 토트넘'))
 assert.ok(!matches(text,'!!!'))
 for(const s of ['javascript:alert(1)','//other.site','https://x@bad.example/','/test','/news/\\evil'])assert.ok(!safe(s))
 for(const s of ['https://example.org/football/123','/news/2026-12-16/','/mag/football/'])assert.ok(safe(s))
})
