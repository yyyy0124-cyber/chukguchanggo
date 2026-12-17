const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const {publish,candidates}=vm.runInNewContext(read('_editorial/publish.js')+'\n({publish,candidates})')
const window={}
vm.runInNewContext(read('front-stories.js'),{window})
const last=JSON.parse(read('discovery-index.json')).filter(x=>x.kind==='brief').map(x=>x.date).sort().at(-1)
const next=new Date(Date.parse(last)+86400000)
next.setUTCDate(next.getUTCDate()+(8-next.getUTCDay())%7)
const date=next.toISOString().slice(0,10),yesterday=new Date(+next-86400000).toISOString().slice(0,10)
function fixture(type,id='811100',pre=type==='preview'){
 const d=JSON.parse(read('_editorial/example.json')),now=date+'T08:00+09:00'
 const files=Object.fromEntries(['news/index.html','sitemap.xml','discovery-index.json'].map(k=>[k,read(k)]))
 const xi=['4-3-3',Array.from({length:11},(_,i)=>[String(i+1),'Player '+i])]
 const r={t:date+(pre?'T15:00':'T03:00'),source:'FotMob',u:'/matches/first-against-second/game#'+id,
  names:['첫팀','둘팀'],a:'11',b:'22',c:'eng.1',league:'검사용 리그',checked:now,form:['WWD','LLD'],
  score:pre?[]:[1,0],state:pre?'pre':'post',complete:!pre,l:[xi,xi],
  events:pre?[]:[[45,2,0,'득점','Player 2',''],[60,0,1,'교체','Player 4','Player 1']],
  shots:pre?[]:Array(6).fill([0,100,32,45]),stats:pre?[]:[[0,'123','Player 2',8,90,90,1,25,1,0]],kr:[[0,'123','선수명','첫팀','lee-kang-in','선발']]}
 const feed={[id]:r}
 if(type==='weekly'){
  for(const k of ['981','982','983'])feed[k]={...r,t:yesterday+'T10:00',u:'/matches/fixture#'+k}
  d.matchIds=['981','982','983']
 }
 files['pulse/lineups.json']=JSON.stringify(feed)
 files['teams/data41/domestic.json']='{}'
 Object.assign(d,{type,date,checkedAt:now,matchId:id,kickoff:r.t,teamIds:[r.a,r.b],home:r.names[0],away:r.names[1],
  title:'검사용 제목 '+type,short:'테스트 '+type,summary:'내용 '+type,match:'첫팀과 둘팀',scorers:['Player 2'],
  goals:pre||type==='weekly'?[]:[['45+2′','선수명',1,0]],playerIds:['player','overseas'].includes(type)?['123']:[]})
 d.sections[0][0]='첫 장면 '+type
 return {d,files,r,feed}
}
for(const type of ['preview','review','tactics','player','overseas','weekly']){
 test('Publish and discover '+type,()=>{
  const {d,files}=fixture(type),result=publish(d,files),index=JSON.parse(result['discovery-index.json'])
  const b=window.ccStories.select(index,Date.parse(d.checkedAt)).briefs[0]
  assert.equal(b.type,type)
  const html=result[b.url.slice(1)+'index.html']
  assert.equal(Object.keys(result).length,5)
  assert.ok(html.includes('경기 상세 보기')&&!html.includes('undefined'))
  assert.equal(html.includes('class="final"'),!['preview','weekly'].includes(type))
  for(const p of ['news/index.html','sitemap.xml','news/feed.xml'])assert.ok(result[p].includes(b.url))
  assert.throws(()=>publish(d,{...files,...result}))
  assert.equal(window.ccStories.select([{...b,url:b.url+'../'}],Date.parse(d.checkedAt)).briefs.length,0)
 })
}
test('Same day preview and review share a fixture, no second post-match article',()=>{
 const {d,files,r}=fixture('preview'),preview=publish(d,files)
 const done=fixture('review')
 done.d.kickoff=r.t
 done.r.t=r.t
 done.d.checkedAt=date+'T18:00+09:00'
 done.r.checked=done.d.checkedAt
 const updated={...done.files,...preview,'pulse/lineups.json':JSON.stringify(done.feed)}
 const review=publish(done.d,updated)
 const [b,p]=JSON.parse(review['discovery-index.json'])
 assert.ok(review[b.url.slice(1)+'index.html'].includes(p.url))
 assert.equal(candidates({...updated,...review},done.d.checkedAt).games.length,0)
 assert.ok(review['news/feed.xml'].includes(p.url))
})
test('Hold mismatched events, teams, insufficient sources, unverified players and stale previews',()=>{
 const {d,files,r,feed}=fixture('overseas')
 for(const changes of [{teamIds:['22','11']},{goals:[]},{scorers:['Wrong']},{playerIds:['999']},{sources:[d.sources[0]]},
    {goals:[['44′','선수명',1,0]]},{checkedAt:date+'T01:30+09:00'}])assert.throws(()=>publish({...d,...changes},files))
 r.score=[1,1]
 assert.equal(candidates({...files,'pulse/lineups.json':JSON.stringify(feed)},d.checkedAt).games.length,0)
 const pre=fixture('preview')
 assert.throws(()=>publish({...pre.d,checkedAt:date+'T15:00+09:00'},pre.files))
 const cap=JSON.parse(files['discovery-index.json'])
 cap.unshift(...Array(6).fill({kind:'brief',date}))
 assert.equal(candidates({...files,'discovery-index.json':JSON.stringify(cap)},d.checkedAt).slots,0)
})
test('A legacy Korean headline blocks the same fixture in English',()=>{
 const {d,files,r,feed}=fixture('review')
 r.names=['Arosa SC','아틀레티코 마드리드']
 const prior=[{kind:'brief',date,home:'아로사 SC',away:'아틀레티코'}]
 assert.equal(candidates({...files,'discovery-index.json':JSON.stringify(prior),'pulse/lineups.json':JSON.stringify(feed)},d.checkedAt).games.length,0)
})
