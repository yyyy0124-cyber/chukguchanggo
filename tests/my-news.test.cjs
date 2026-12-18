const {test}=require('node:test')
const assert=require('node:assert/strict')
const f=require('../news-filters.js'),r=require('../news/reader.js')
test('MY selections match canonical Korean names, alternate club spellings and roster IDs',()=>{
 const roster={arsenal:{name:'아스날'},'man-utd':{name:'맨체스터 유나이티드'},rennes:{name:'렌'}}
 const [son,lee,arsenal,man,rennes]=r.interests(['son-heung-min','1232390','son-heung-min','bad'],['arsenal','man-utd','rennes','__proto__'],roster)
 assert.ok(r.follows(son,'Heung-min Son, MLS 선발 출전'))
 assert.ok(!r.follows(son,'제2의 손흥민, 축구 유망주에 관심'))
 assert.ok(!r.follows(son,'손흥민 옛 동료, 토트넘 복귀'))
 assert.ok(r.follows(lee,'Ho-Jae Lee, 결승골'))
 for(const t of ['아스날 경기','아스널 경기','Arsenal 경기'])assert.ok(r.follows(arsenal,t))
 for(const t of ['맨유전 승리','Manchester United의 골','맨체스터 유나이티드 승리'])assert.ok(r.follows(man,t))
 assert.ok(!r.follows(rennes,'브렌트퍼드 경기'))
 assert.ok(r.follows(rennes,'렌과 경기'))
 assert.equal(r.interests([],['__proto__'],roster).length,0)
})
test('Kwon Hyeok-Kyu is recognized in both roster name orders',()=>{
 const [kwon]=r.interests(['1085809'],[],{})
 for(const name of ['Hyeok-Kyu Kwon','Kwon Hyeok-Kyu'])assert.ok(r.follows(kwon,name+' 선발'))
})
test('Every currently selectable player can be used with the news filter',()=>{
 const players=[...require('../players/overseas.json').players,...require('../players/atlas/pool.json').players.filter(p=>p.kr)]
 const stars=r.interests(players.map(p=>p.id),[],{})
 assert.equal(stars.length,players.length)
 for(const p of players){
  const star=stars.find(s=>s.id==='player/'+p.id)
  assert.equal(star.label,p.name)
  assert.ok(r.follows(star,(p.alias||p.id.replace('-',' '))+' 선발'),p.name)
 }
})
test('Korean presentation preserves meaningful punctuation, scores, original data and English mode',()=>{
 assert.equal(f.publisher('懂球帝'),'둥추디')
 assert.equal(f.publisher('https://www.xportsnews.com/'),'엑스포츠뉴스')
 assert.equal(f.publisher('연합뉴스'),'연합뉴스')
 assert.equal(f.tidy('▶ [공식] 2–1 승리!!!  1.5억 유로... ★'),'[공식] 2–1 승리! 1.5억 유로…')
 assert.equal(f.koreanTitle('Jorge Mendes, Balde·Ruben Dias 영입'),'조르제 멘데스, 발데·후벵 디아스 영입')
 assert.equal(f.koreanTitle('공격수 Fabian Keller 선발',()=> '파비안 켈러'),'공격수 파비안 켈러 선발')
 assert.equal(f.koreanTitle('Premier League 개막',()=> '오류'),'Premier League 개막')
 const ctx={document:{documentElement:{lang:'en'}},ccNewsTitle:t=>t}
 require('node:vm').runInNewContext(require('node:fs').readFileSync('news-filters.js','utf8'),ctx)
 assert.equal(ctx.ccNewsSource('AllFootball'),'AllFootball')
 assert.equal(ctx.ccNewsTitle('★ Arsenal!!!'),'★ Arsenal!!!')
})
test('Wire audit flags stale labels, missing names and unknown publishers without rewriting articles',()=>{
 const rows=[['transfer','','말레이시아 축구 FIFA 추가 제재','https://example.org/article','연합뉴스'],
  ['intl','','레알 마드리드 공격수 Fabian Keller 선발','https://example.org/2','新媒體']]
 const before=JSON.stringify(rows)
 const q=f.audit(rows)
 assert.equal(q.checked,2)
 assert.deepEqual(q.review,[[0,'category'],[1,'names','outlets']])
 assert.equal(JSON.stringify(rows),before)
})
test('Error report includes the selected article and category but no local favorites',()=>{
 const text=r.reportText({title:'기사 제목',from:'신문사',url:'https://example.com/a?x=1&y=2',saved:'private'},'이적시장','분류 오류')
 for(const value of ['분류 오류','이적시장','신문사','기사 제목','https://example.com/a?x=1&y=2'])assert.ok(text.includes(value))
 assert.ok(!text.includes('private'))
})
