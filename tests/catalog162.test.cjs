'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {catalog,topic}=require('../insights/videos103.js')
const {classify}=require('../_editorial/video140.cjs')
const channel='UCrnWcWwlBUSvYra46zPqK_w'
test('match reports use confirmed players and kickoff, never incidental clubs in a description',()=>{
 const {articles,related}=require('../insights/videos103.js')
 const when='2026-12-27T00:00'
 const m={players:{eom:'엄지성'},clubs:{chelsea:['첼시','첼시']},articles:[
  ['/news/example/','경기 리뷰',['chelsea'],'2026-12-27','5837029',[],when,'review']],
  analysis135:{5837029:[['eom','2026-12-27',when]]}}
 const v={id:'ABCDEFGHIJK',title:'엄지성의 도움'}
 const story={id:'LMNOPQRSTUV',title:'1919년 북런던'}
 const rows=catalog({channel,videos:[v,story],links140:{[story.id]:{description:['chelsea']}}},m)
 assert.equal(rows[1].articles.length,0)
 assert.deepEqual(related(rows,articles(m)[0]).map(v=>v.id),[v.id])
 m.analysis135['5837029'][0][2]='2026-12-27T01:00'
 assert.deepEqual(related(rows,articles(m)[0]),[])
})
const data={meta:{players:{},clubs:{}},archive:{},lookup:{},history:{players:[]},calendar:{}}
const film={id:'film1234567',title:'서울의 우승｜2026 K리그 총결산'}
const extra={id:'film7654321',title:'다른 시즌의 총결산'}
const clip={id:'clip1234567',title:'이랜드의 마지막 경기'}
const feed=()=>({channel,shorts:[clip],videos:[extra],archive140:{videos:[film]}})

test('reviewed shorts link both ways to retained films, without grouping unrelated club or holiday stories',()=>{
 const source=require('../news/youtube.json')
 const videos=catalog(source,require('../records/links103.json'))
 const rebuilt=classify({...source,links140:{}},{},data)
 const get=id=>videos.find(v=>v.id===id)
 for(const [id,count] of Object.entries({AoV9X7GQ8r0:3,'v-toU-2-_e0':3,h_2RsWfvwNU:3,k3GNjLLV8O4:3,oEol5MEG8s4:5,amxpTRqbWHc:1})){
  const full=get(id)
  assert.ok(full.shortIds.length>=count)
  assert.equal(full.fullId,'')
  for(const sid of full.shortIds){
   assert.equal(get(sid).type,'shorts')
   assert.equal(get(sid).fullId,id)
   assert.equal(get(sid).topic,full.topic)
   assert.equal(source.links140[sid].fullId,id)
  }
  assert.ok(full.shortIds.filter(sid=>rebuilt[sid].fullId===id).length>=count)
 }
 assert.equal(get('65WlPXFbqAY').fullId,'amxpTRqbWHc')
 for(const id of ['3T1zRXD4bR8','UGOZ7cLYrTk','O3H0ee6y9LE','NUpNGNz_grU'])assert.equal(get(id).fullId,'')
 assert.equal(get('MC3Gg_YI-qo').topic,'축구 역사')
 assert.equal(get('XXySdkOOl4g').topic,'축구 상식')
 assert.equal(get('Uh9NXUm5oUg').topic,'축구 인물')
 assert.equal(get('jepUjgfaPXM').topic,'전술 분석')
 assert.equal(topic('맨유 경기'),'맨유 이야기')
 assert.equal(topic('골키퍼 빼고 다 오토바이 타는 축구'),'축구 문화')
 assert.equal(topic('이강인 경기'),'그라운드 안팎')
})

test('explicit copy resolves across archives, retains IDs when RSS rotates and removes stale links',()=>{
 const f=feed()
 for(const description of [
  '본편 보기 https://youtu.be/'+film.id+'?si=123',
  '🎬 전체 영상\nhttps://www.youtube.com/watch?v='+film.id+'&t=18s',
  '롱폼 링크 : '+film.title,
  '아래 관련 동영상 ‘2026 K리그 총결산’ 11:11부터 돌아봅니다.'
 ]){
  f.links140=classify(f,{[clip.id]:{description}},data)
  assert.deepEqual(f.links140[clip.id],{fullId:film.id})
  assert.deepEqual(classify(f,{},data),f.links140)
  const list=catalog(f,data.meta)
  assert.equal(list.find(v=>v.id===clip.id).fullId,film.id)
  assert.deepEqual(list.find(v=>v.id===film.id).shortIds,[clip.id])
 }
 assert.equal(classify(f,{[clip.id]:{description:'연결 취소'}},data)[clip.id].fullId,undefined)
 delete f.archive140
 assert.equal(classify(f,{},data)[clip.id].fullId,undefined)
 assert.equal(catalog(f,data.meta).find(v=>v.id===clip.id).fullId,'')
})

test('ignore credits, ambiguous labels, partial titles and unavailable or wrong-format targets',()=>{
 const f=feed()
 f.videos.push({id:'other123456',title:'다시 보는 승강전｜2026 K리그 총결산'})
 for(const description of [
  'https://youtu.be/'+film.id,
  '📌 자료 출처\n본편 https://youtu.be/'+film.id,
  '본편 https://youtu.be/'+clip.id,
  '본편 https://youtu.be/outside1234',
  '본편 https://notyoutube.com/watch?v='+film.id,
  '본편 https://youtube.com/watch?v='+film.id+'&v='+extra.id,
  '출처: 본편 https://youtu.be/'+film.id,
  '본편 https://youtu.be/'+film.id+'\n본편 https://youtu.be/'+extra.id,
  '관련 동영상 ‘2026 K리그 총결산’',
  '본편 서울의 우승',
  '2026 K리그 총결산'
 ])assert.equal(classify(f,{[clip.id]:{description}},data)[clip.id].fullId,undefined,description)
 f.shorts=[{...clip,fullId:film.id,shortIds:[extra.id]}]
 f.links140={[clip.id]:{fullId:clip.id}}
 assert.ok(catalog(f,data.meta).every(v=>!v.fullId&&!v.shortIds.length))
})
