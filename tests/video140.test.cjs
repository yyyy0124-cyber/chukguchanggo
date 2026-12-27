const test=require('node:test')
const assert=require('node:assert/strict')
const {classify,data}=require('../_editorial/video140.cjs')
const {catalog,related}=require('../insights/videos103.js')
const channel='UCrnWcWwlBUSvYra46zPqK_w'
const id='abcde123456'
const feed=title=>({channel,shorts:[{id,title}]})
const when='2026-12-13T22:00'
const published='2026-12-14T13:00:00Z'
function sample(){
 return {
  meta:{players:{'lee-kang-in':'이강인'},clubs:{atletico:['아틀레티코 마드리드','아틀레티코'],valencia:['발렌시아','발렌시아'],rangers:['레인저스','레인저스']},
   teams:{9906:'atletico',10267:'valencia'}},
  archive:{},lookup:{matches:{}},history:{players:[{id:'lee-kang-in',games:[
   {id:'5868161',kickoff:when+':00+09:00',date:'2026-12-13',team:'9906',opponent:'발렌시아',opponentId:'10267'}
  ]}]},calendar:{}
 }
}
test('the video collector classifies by published KST, opponent and player and keeps its proof when RSS rotates',()=>{
 const clip=feed('이강인은 왜 0도움일까?'),d=sample()
 const result=classify(clip,{[id]:{published,description:'발렌시아전 전반 10분. 퀸스 파크 레인저스전과 달랐다.'}},d)
 const fields=result[id]
 assert.equal(fields.published,'2026-12-14T22:00')
 assert.deepEqual(fields.title,['lee-kang-in'])
 assert.deepEqual(fields.description,['valencia'])
 assert.deepEqual(fields.clubs,['atletico'])
 assert.equal(fields.game.via,'published-player-opponent')
 assert.equal(fields.game.id,'5868161')
 assert.equal(fields.game.time,when)
 assert.equal(fields.game.route,'player')
 assert.equal(fields.game.player,'lee-kang-in')
 clip.links140=result
 assert.deepEqual(classify(clip,{},d),result)
 assert.ok(!JSON.stringify(result).includes('전반 10분'))
 const [v]=catalog(clip,d.meta)
 assert.equal(v.tags.length,3)
 assert.equal(related([v],{ids:new Set(),match:'5868161',time:when}).length,1)
 assert.equal(related([v],{ids:new Set(),match:'5868161',time:'2026-12-14T22:00'}).length,0)
 d.history.players[0].games[0].kickoff='2026-12-13T20:00:00+09:00'
 clip.links140=classify(clip,{},d)
 assert.equal(clip.links140[id].game,undefined)
 assert.equal(classify(clip,{},d)[id].game,undefined)
})
test('no guessed match from a name alone, old story, publishing time alone, competing fixtures or partial links',()=>{
 const d=sample()
 const resolve=(title,text,stamp=published)=>classify(feed(title),{[id]:{published:stamp,description:text}},d)[id].game
 assert.equal(resolve('이강인 선제골',''),undefined)
 assert.equal(resolve('이강인과 발렌시아',''),undefined)
 assert.equal(resolve('이강인과 발렌시아','지난 시즌 선제골'),undefined)
 assert.equal(resolve('이강인과 발렌시아','2024년 선제골'),undefined)
 const older=feed('이강인과 발렌시아 후반전')
 older.links140=classify(older,{[id]:{published,description:'지난 시즌 경기 회고'}},d)
 assert.equal(classify(older,{},d)[id].game,undefined)
 assert.equal(resolve('이강인과 발렌시아','선제골','2026-12-22T22:00:00Z'),undefined)
 assert.equal(resolve('이강인','https://chukguchanggo.com/players/analysis/?player=lee-kang-in&game=5868161').via,'fixture-link')
 assert.equal(resolve('이강인','https://example.com/match/?fixture=5868161'),undefined)
 assert.equal(resolve('이강인','https://chukguchanggo.com/match/?fixture=5868161 https://chukguchanggo.com/match/?game=111'),undefined)
 assert.equal(resolve('이강인과 발렌시아','2026년 12월 13일','').via,'date-player-opponent')
 d.history.players[0].games.push({...d.history.players[0].games[0],id:'130001'})
 assert.equal(resolve('이강인과 발렌시아','선제골'),undefined)
 assert.throws(()=>classify({channel:'foreign'},{},d),/channel/)
})
test('only confirmed calendar rows link to the exact date; archived clips retain type and are deduplicated',()=>{
 const d=sample(),clip=feed('아틀레티코와 발렌시아의 전반전')
 d.history.players=[]
 const league={games:[[when,9906,10267,'2-2','5868161']]}
 d.calendar['87']=league
 function game(){return classify(clip,{[id]:{published}},d)[id].game}
 assert.equal(game().route,'calendar')
 league.tentative=['5868161'];assert.equal(game(),undefined)
 league.tentative=[];league.interruptions={5868161:'postponed'};assert.equal(game(),undefined)
 league.interruptions={};league.games[0][3]='';assert.equal(game(),undefined)
 clip.archive140={videos:[{id:'abcdefghijk',title:'이강인'}],shorts:clip.shorts}
 const list=catalog(clip,d.meta)
 assert.deepEqual(list.map(r=>r.type),['shorts','long'])
})
test('every retained clip has a single entry, verified fixture identity and known player/club links',()=>{
 const live=require('../news/youtube.json'),d=data()
 const all=[live.videos,live.shorts,live.archive140?.videos,live.archive140?.shorts].filter(Boolean).flat()
 assert.equal(new Set(all.map(v=>v.id)).size,all.length)
 assert.deepEqual(new Set(Object.keys(live.links140)),new Set(all.map(v=>v.id)))
 const items=catalog(live,d.meta)
 for(const [vid,mid] of Object.entries({'FH-ERCHjXGw':'5881267','l7blpe9XsHU':'5795569','Fd_Dn1Mk70w':'5881262','w9iC4xkQZuI':'1000025096'})){
  assert.equal(live.links140[vid].game.id,mid)
  assert.equal(items.find(v=>v.id===vid).match,mid)
 }
 for(const item of items){
  assert.ok(item.tags.every(t=>d.meta.players[t.id]||d.meta.clubs[t.id]))
  if(item.match)assert.match(item.time,/^\d{4}-\d\d-\d\dT\d\d:\d\d$/)
 }
 assert.equal(items.find(v=>v.id==='AoV9X7GQ8r0')?.match,undefined)
})

function roundup(){
 const d=sample()
 d.meta.players['kim-min-su']='김민수'
 d.meta.teams['8548']='rangers'
 d.history.players.push({id:'kim-min-su',games:[{
  id:'7777777',kickoff:'2026-12-14T02:45:00+09:00',date:'2026-12-14',team:'8548',opponentId:'8597',opponent:'킬마녹'
 }]})
 return d
}
test('each featured player needs a distinct opponent and game, never a cross-pairing or a credit',()=>{
 const clip=feed('이강인과 김민수의 골 장면'),d=roundup()
 const resolve=description=>classify(clip,{[id]:{published,description}},d)[id]
 const text='이강인은 발렌시아전에서 선제골을 만들었다.\n김민수는 킬마녹전에서 후반 추가골을 넣었다.'
 const entry=resolve(text)
 assert.deepEqual(entry.games.map(g=>[g.id,g.player]),[['5868161','lee-kang-in'],['7777777','kim-min-su']])
 assert.equal(entry.game,undefined)
 assert.ok(!JSON.stringify(entry).includes('선제골을'))
 for(const description of [
  '이강인이 킬마녹전에서 선제골. 김민수는 발렌시아전에서 후반 교체.',
  '이강인이 킬마녹전에서 선제골을 넣고 김민수는 발렌시아전에서 후반 교체.',
  '후반 득점 장면\n#발렌시아 #킬마녹',
  '출처: '+text,
  '지난 시즌 '+text,
  '12월 1일 '+text
 ]){
  const result=resolve(description)
  assert.ok(!result.game&&!result.games,description)
 }
 clip.links140={[id]:entry}
 assert.deepEqual(classify(clip,{},d)[id],entry)
 const games=d.history.players[1].games
 games[0].kickoff='2026-12-14T04:45:00+09:00'
 clip.links140=classify(clip,{},d)
 assert.equal(clip.links140[id].game.id,'5868161')
 assert.equal(clip.links140[id].conflict.id,'7777777')
 d.history.players.pop()
 assert.deepEqual(classify(clip,{},d)[id],clip.links140[id])
})
test('own-domain links must each be verified, repeated IDs dedupe and later RSS may fill a missing match',()=>{
 const clip=feed('이강인과 김민수'),d=roundup()
 const resolve=description=>classify(clip,{[id]:{published,description}},d)[id]
 const one='https://chukguchanggo.com/match/?day=5868161'
 const two='https://chukguchanggo.com/records/matches/7777777/'
 assert.equal(resolve(one+' '+one).game.id,'5868161')
 assert.equal(resolve(one+'&game=7777777').game,undefined)
 assert.equal(resolve('https://chukguchanggo.com/players/analysis/?player=kim-min-su&game=5868161').game,undefined)
 assert.equal(resolve(one+' '+two.replace('7777777','9999999')).game,undefined)
 assert.equal(resolve('https://unrelated.test/?url='+one).game,undefined)
 clip.links140={[id]:resolve(one)}
 assert.deepEqual(resolve(one+'\n'+two).games.map(g=>g.id),['5868161','7777777'])
 assert.equal(resolve(two).game.id,'5868161')
})
test('retained uploads and legacy reports resolve to the archived players, scores and exact kickoffs',()=>{
 const d=data(),source=require('../news/youtube.json')
 const links=classify(source,{},d)
 const edition=links.VRwJH7BlCk0
 assert.deepEqual(edition,source.links140.VRwJH7BlCk0)
 assert.deepEqual(edition.games.map(g=>[g.id,g.time,g.route]),[
  ['5837029','2026-12-27T00:00','archive'],['5794016','2026-12-27T02:45','archive']
 ])
 // Simulate an unknown upload without a reviewed video ID or retained metadata.
 const unreviewed=feed('엄지성과 김민수의 두 경기')
 const description='엄지성은 울버햄튼전에서 동점골을 도왔다.\n김민수는 킬마녹전에서 후반 추가골을 넣었다.\n12월 27일'
 const fresh=classify(unreviewed,{[id]:{description,published:'2026-12-27T04:30:00Z'}},d)[id]
 assert.deepEqual(fresh.games.map(g=>g.id),edition.games.map(g=>g.id))
 const stories=require('../discovery-index.json')
 for(const [day,vid,pid] of [['14','8jnh6-3Xe7M','lee-kang-in'],['15','-_AsUhlpxQU','oh-hyeon-gyu']]){
  const story=stories.find(s=>s.url==='/news/2026-12-'+day+'/')
  const match=links[vid].game
  assert.equal(story.matchId,match.id)
  assert.equal(story.kickoff,match.time)
  const row=d.meta.articles.find(a=>a[0]===story.url)
  assert.deepEqual([row[4],row[6]],[match.id,match.time])
  const record=require('../pulse/history/'+match.id+'.json')
  assert.deepEqual(story.teamIds,[record.a,record.b])
  assert.equal(story.kickoff,record.t)
  assert.deepEqual(story.score.match(/\d+/g).map(Number),record.score)
  assert.ok(d.meta.analysis135[match.id].some(([id,,t])=>id===pid&&t===record.t))
 }
})
