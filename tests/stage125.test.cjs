const {test}=require('node:test')
const assert=require('node:assert/strict')
const a=require('../pulse/alerts93.js'),server=require('../_push/server.cjs')
const market=require('../transfer/market33.js')
const fx={KRW:1400,GBP:0.8,date:'2026-12-24'}
test('reported prices keep bonuses out of the conversion',()=>{
 assert.equal(market.won('1억 2,500만 파운드',fx),218750000000)
 assert.equal(market.won('1억 10,000만 파운드',fx),null)
 const fee='기본 6,500만 파운드 · 추가 최대 500만 파운드'
 assert.equal(market.reportedFee(fee,fx),fee+' · 기본액 약 1,137.5억 원 (2026-12-24 환율)')
 for(const s of ['최대 50만 유로','1억 달러','비공개'])assert.equal(market.reportedFee(s,fx),s)
 assert.equal(market.reportedFee(fee,null),fee)
})
test('one brief per story, relevant links only, with expiry and official precedence',()=>{
 const x={name:'테스트',src:'A',day:'2026-12-25',to:'B',site:'아스',url:'https://as.com/one'}
 const d={reports:[x,{...x,to:'C'},{...x,url:'https://as.com/two'},{...x,src:'D',url:'https://example.com/other'}],deals:[]}
 const now=Date.parse('2026-12-25T10:00Z')
 const [story]=market.foreignBriefs(d,now)
 assert.equal(story.group.length,2)
 assert.deepEqual(story.related.map(i=>i.url),['https://as.com/two'])
 assert.equal(market.foreignBriefs(d,now,['아스']).length,0)
 assert.equal(market.foreignBriefs(d,now+7*86400000).length,0)
 d.deals.push({...x,type:'완전 이적'})
 assert.equal(market.foreignBriefs(d,now)[0].group[0].to,'C')
})
const time=Date.parse('2026-12-25T01:00:00+09:00')
const make=()=>({games:{},prefs:{lead:30,kinds:a.kinds,quiet:false},players:['949673'],playerSince:time-3600000})
const row=(at=time)=>({names:['서울','부산'],t:'2026-12-25T01:00',checked:new Date(at).toISOString(),state:'in',
 source:'FotMob',u:'/matches/a#23',score:[1,0],kr:[[0,'949673','정우영','','atlas/949673','선발'],[1,'2','다른선수','','other-name','선발']],
 stats:[[0,'949673','A',8,5,0,0,0,1,0],[1,'2','B',6,5,0,0,0,2,1]]})
test('followed players are matched by ID on page and server, including new fixtures',()=>{
 const o=make(),r=row(),feed={23:r}
 assert.deepEqual(a.playerAlerts(o,Object.entries(feed),time)[0].lines,['정우영 선발','정우영 득점'])
 assert.deepEqual(server.step(o,feed,time),[])
 r.stats[0][9]=1
 assert.match(server.step(o,feed,time)[0].body,/정우영 도움/)
 r.stats[0][9]=0
 assert.match(server.step(o,feed,time)[0].body,/기록 정정/)
 r.state='post'
 assert.match(server.step(o,feed,time)[0].body,/평점 8.0/)
 const next=time+86400000
 const second={99:{...row(next),t:'2026-12-26T01:00',u:'/matches/b#99',state:'pre',stats:[],kr:[r.kr[0].slice(0,5)]}}
 assert.match(server.step(o,second,next-60000)[0].body,/1분 전/)
 assert.deepEqual(server.step(o,second,next-30000),[])
})
test('quiet hours, opt-in baseline, stale data, opt-out, overlap and source checks',()=>{
 const o=make(),r=row()
 o.prefs.quiet=true
 assert.deepEqual(server.step(o,{23:r},time),[])
 o.prefs.quiet=false
 assert.deepEqual(server.step(o,{23:r},time),[])
 const fresh=make()
 a.selectPlayers(fresh,['949673'],time)
 assert.deepEqual(server.step(fresh,{23:r},time),[])
 a.selectPlayers(fresh,[],time)
 assert.equal(fresh.playerGames,undefined)
 assert.deepEqual(server.step(make(),{23:row(time-1000000)},time),[])
 assert.deepEqual(server.step(make(),{24:r},time),[])
 const both=make();both.games[23]={names:r.names,t:r.t,seen:[]}
 assert.equal(server.step(both,{23:r},time).length,1)
 assert.equal(a.validPlayers(['../x']),false)
 assert.equal(a.validPlayers(['949673','949673']),false)
})
test('player-only subscription survives idle dispatch and expires after 30 days',async()=>{
 let erased=false,device=make()
 const store={list:()=>[{data:JSON.stringify(device)}],erase:()=>erased=true,update:(_,o)=>device=o}
 const sent=[]
 const send=async(_,msg)=>sent.push(JSON.parse(msg))
 await server.dispatch(store,send,{},time)
 assert.equal(erased,false)
 device.mask=true
 await server.dispatch(store,send,{23:row()},time)
 assert.deepEqual(sent.map(x=>x.body),['새 경기 소식이 있어요.'])
 await server.dispatch(store,send,{},time+30*86400000)
 assert.equal(erased,true)
})

test('opt-in API saves only selected IDs and keeps prior progress across settings edits',async()=>{
 const {Readable}=require('node:stream')
 let device
 const store={read:()=>device,put:(_,s)=>device=s,erase:()=>device=null}
 const api=server.service(store,'unused')
 function post(body){
  const req=Readable.from([JSON.stringify(body)])
  Object.assign(req,{method:'POST',url:'/subscriptions',headers:{origin:'https://chukguchanggo.com',authorization:'Bearer '+'a'.repeat(36)}})
  return new Promise(resolve=>{
   let status
   api.emit('request',req,{setHeader(){},writeHead(code){status=code},end(){resolve(status)}})
  })
 }
 const payload={...make(),mask:false,subscription:{endpoint:'https://fcm.googleapis.com/fcm/send/sample',keys:{auth:'x'.repeat(22),p256dh:'x'.repeat(87)}}}
 payload.playerSince=1
 payload.playerGames={untrusted:{}}
 assert.equal(await post(payload),200)
 assert.deepEqual(device.players,['949673'])
 assert.equal(device.playerGames,undefined)
 assert.ok(device.playerSince>1)
 device.playerGames={23:{t:row().t,seen:['xi']}}
 const saved=device.playerSince
 assert.equal(await post({...payload,mask:true}),200)
 assert.equal(device.playerSince,saved)
 assert.deepEqual(device.playerGames[23].seen,['xi'])
 assert.equal(await post({...payload,players:['invalid/id']}),400)
 assert.equal(await post({remove:true}),200)
 assert.equal(device,null)
})
