const {test}=require('node:test')
const assert=require('node:assert/strict')
const {catalog}=require('../insights/videos103.js')
const k='kim-min-su',e='eom-ji-sung',l='lee-kang-in'
const meta={players:{[k]:'김민수',[e]:'엄지성',[l]:'이강인'},clubs:{atletico:['아틀레티코 마드리드','아틀레티코'],
 valencia:['발렌시아','발렌시아'],'man-utd':['맨체스터 유나이티드','맨유'],rangers:['레인저스','레인저스']},
 news157:[[l,'5868161','2026-12-13T22:00','아틀레티코 마드리드','발렌시아','2–2','atletico',true,0,0]]}
const pair='VRwJH7BlCk0',cup='09SvmJvt2fw',away='8jnh6-3Xe7M',talk='talk0123456',club='club0123456'
const feed={channel:'UCrnWcWwlBUSvYra46zPqK_w',videos:[{id:talk,title:'이강인의 어시스트와 슈팅'},{id:club,title:'맨유가 강등되던 날'}],
 shorts:[{id:pair,title:'엄지성 경기만 보고 자려 했는데 김민수가 또 넣었다!'},
  {id:away,title:'골대 때리고 선제골까지 만든 이강인, 왜 0골 0도움일까?'}],
 archive140:{shorts:[{id:cup,title:'첫 골까지 16경기 걸린 김민수, 두 번째 골로 우승컵 들었다 🏆'},
  {id:'more0123456',title:'골키퍼의 이야기'},{id:pair,title:'다시 올라온 영상'}]},
 links140:{[away]:{description:['atletico','valencia'],game:{id:'5868161',time:'2026-12-13T22:00'}},
 [cup]:{title:[k],review:['rangers']}}}
const rows=catalog(feed,meta)
const find=(q,list=rows)=>catalog.search(list,q).map(v=>v.id)
test('gallery and finder intersect names and actions in any order without attributing the goal to a co-star',()=>{
 for(const q of ['김민수 골 영상','김민수의 득점','영상 골 김민수','득점김민수','김민수골쇼츠','골영상 김민수'])assert.deepEqual(find(q),[pair,cup],q)
 for(const q of ['엄지성 김민수','김민수엄지성','엄지성과 김민수','김민수 · 엄지성 영상','엄지성, 김민수 숏츠'])assert.deepEqual(find(q),[pair],q)
 assert.deepEqual(find('엄지성 골 영상'),[])
 assert.deepEqual(find('김민수 도움'),[])
 assert.deepEqual(find('엄지성 김민수 롱폼'),[])
 assert.deepEqual(find('김민수 골키퍼'),[])
 assert.deepEqual(find('김민수 이강인'),[])
 assert.deepEqual(find('골'),[pair,away,cup])
})
test('verified opponent, alternate spelling and stat names work without broadening the channel or fixture',()=>{
 for(const q of ['이강인 발렌시아 영상','발렌시아전이강인','AT 마드리드 발랜시아','Valencia Lee Kang-in',
                  '발렌시아 이강인 하이라이트','이강인 발렌시아 0골','아틀레티코 이강인'])assert.deepEqual(find(q),[away],q)
 assert.deepEqual(find('이강인 발렌시아 골'),[])
 assert.deepEqual(find('발렌시아 도움 이강인'),[])
 assert.deepEqual(find('아틀레티코 이강인',catalog({...feed,links140:{}},meta)),[])
 assert.deepEqual(find('강등 맨체스터 유나이티드'),[club])
 assert.deepEqual(find('이강인 도움 슛'),[talk])
 assert.deepEqual(find('맨유 강등',rows.filter(v=>v.type==='shorts')),[])
 assert.deepEqual(find('엄지성',catalog({...feed,channel:'invalid'},meta)),[])
 assert.deepEqual(find(''),rows.map(v=>v.id))
 assert.deepEqual(find('.*'),[])
})
