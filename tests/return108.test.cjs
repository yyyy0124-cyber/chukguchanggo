'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {week}=require('../insights/activity108.js')
const {summary}=require('../insights/daily108.js')
const {recommend}=require('../insights/videos103.js')
const now=Date.parse('2026-12-21T00:00:00+09:00')
const today=Math.floor((now+32400000)/86400000)
test('KST Mondays start a new week. Edits to one prediction cannot add more games.',()=>{
 const q={day:today,answers:[0,2,0,1,2],finished:true,history108:{[today-1]:3,[today]:4}}
 const bet={pick:0,pickedAt:now,start:now+60000,days108:[today-1,today,today]}
 const games={bets:{one:bet,late:{...bet,start:now-1000},invalid:{...bet,pick:6}}}
 const current=week(q,games,now)
 assert.equal(current.days[0].date,'2026-12-21')
 assert.equal(current.double,1);assert.equal(current.today.picks,1);assert.equal(current.today.score,4)
 const last=week(q,games,now,true)
 assert.equal(last.quizzes,1);assert.equal(last.double,1)
 assert.equal(week({},games,now).double,0)
 assert.equal(week(q,{bets:{one:{...bet,outcome:0}}},now+61000).hits,1)
})
test('Merge verified finishes by match and player without inventing missing minutes or counting a substitute twice',()=>{
 const t='2026-12-20T22:00'
 const row=[t,'2026/2027','1','2','상대 팀','대회',true,2,0,'선발',80,1,0,7.1]
 const ledger={a:{id:'123',team:'1',games:{100:row,101:[...row.slice(0,2),'3',...row.slice(3)]}}}
 const data={a:{name:'김선수',club:'홈'}}
 const line={source:'FotMob',u:'/matches/x#100',t,names:['홈','원정'],state:'post',complete:true,score:[2,0],
  kr:[[0,'123','김선수','홈','a','선발']],stats:[[0,'123','Kim',8.4,90,0,0,0,2,0]]}
 const get=g=>summary(ledger,data,{100:g},now)
 assert.equal(get(line).length,1);assert.equal(get(line)[0].goals,2)
 for(const changed of [{fastSource:true},{complete:false},{state:'in'},{u:'/matches/x#999'},{score:[]},{t:'2026-12-23T22:00'}]){
  assert.equal(get({...line,...changed})[0].goals,1)
 }
 assert.equal(summary({},data,{100:line},now).length,0)
 assert.equal(summary(ledger,data,{},now+7*86400000).length,0)
})
test('Contextual cards mix formats, deduplicate blogs and ignore unpublished or foreign URLs',()=>{
 const meta={clubs:{'man-utd':['맨체스터 유나이티드','맨유']},players:{p:'김선수'}}
 const items=['long','long','long','shorts'].map((type,i)=>({type,title:'맨유 '+i,tags:[]}))
 const p={title:'맨유 일정',published:'2026-12-19',url:'https://blog.naver.com/48975_/1234'}
 const all=recommend(items,[p,p,{...p,url:'https://example.org'},{...p,url:p.url+'5',published:'2099-01-01'}],meta,'man-utd',now)
 assert.equal(all.videos.length,3);assert.equal(all.videos[1].type,'shorts')
 assert.deepEqual(all.posts,[p])
 assert.equal(recommend(items,[p],meta,'p',now).videos.length,0)
})
