'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const alerts=require('../pulse/alerts93.js'),tv=require('../pulse/broadcast.js')
const t='2030-03-15T20:00',pair='서울 vs 수원',check='2030-03-15T18:30',now=tv.kick(check)
const player='test-name',other='other-player'
const game={t,names:pair.split(' vs ')}
const match=[t,'1','2','league','',pair,'/match/?game=123']
const calendar={teams:{1:['서울','seoul'],2:['수원','suwon']},players:{[player]:'1',[other]:'2'},
 events:{123:match,456:[t,'3','4','league','','경주 vs 여수','/match/?game=456']}}
const prefs={kinds:[],lead:30,quiet:false,broadcast:true}
const sub=()=>({prefs:{...prefs},games:{123:{...game}}})
const official=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule',check,pair,'paid']
const guide=[t,'guide','spotv','https://my-team-calendar.com/fixture','2030-03-15T17:00',pair]
function read(o= sub()){
 const history={}
 const poll=(matches,book=calendar,watched={},time=now,init=false)=>{
  const map=tv.compile(book,{matches},[])
  return alerts.broadcastAlerts(o,book,map,tv,history,watched,time,init)
 }
 return {history,poll}
}
test('local viewing alerts require a separate opt-in and never imply a score or device notification',()=>{
 const o=sub(),{poll,history}=read(o)
 delete o.prefs.broadcast
 assert.equal(alerts.validate(o.prefs),false)
 o.prefs.kinds=['start']
 assert.equal(alerts.validate(o.prefs),true)
 assert.deepEqual(poll({123:guide}),[])
 assert.deepEqual(poll({123:official}),[])
 assert.deepEqual(history,{})
 o.prefs={...prefs}
 assert.equal(alerts.validate(o.prefs),false)
 assert.equal(alerts.validate(o.prefs,true),true)
 assert.deepEqual(alerts.step(o.games[123],null,o.prefs,tv.kick(t)-60000),[])
 assert.deepEqual(poll({123:official}),[])
 assert.deepEqual(poll({123:official}),[])
})
test('confirmation, replacement, fee, removal and return are single transitions, including a changed kickoff',()=>{
 const {poll}=read()
 assert.deepEqual(poll({123:guide}),[])
 assert.deepEqual(poll({123:official},{...calendar,saved:true}),[])
 const spoofed=official.slice();spoofed[3]='https://www.spotvnow.co.kr.example/football'
 assert.deepEqual(poll({123:spoofed}),[])
 assert.equal(poll({123:official})[0].info.name,'SPOTV NOW')
 assert.deepEqual(poll({123:official}),[])
 const free=[...official.slice(0,6),'free']
 const stale=free.slice();stale[4]='2030-03-15T17:58'
 assert.deepEqual(poll({123:stale}),[])
 assert.deepEqual(poll({}),[])
 assert.deepEqual(poll({123:official}),[])
 assert.equal(poll({123:free})[0].info.access,'free')
 const switched=[t,'official','coupang','https://www.coupangplay.com/',check,pair,'free']
 assert.equal(poll({123:switched})[0].info.id,'coupang')
 const withdrawn=switched.slice(0,6);withdrawn[1]='withdrawn'
 assert.equal(poll({123:withdrawn})[0].info.withdrawn,true)
 assert.deepEqual(poll({123:withdrawn}),[])
 assert.equal(poll({123:switched}).length,1)
 const at='2030-03-15T20:30',moved={...calendar,events:{123:[at,...match.slice(1)]}}
 assert.equal(poll({123:[at,...switched.slice(1)]},moved)[0].t,at)
 assert.equal(poll({123:[at,...official.slice(1)]},moved)[0].info.id,'spotv')
})
test('explicit broadcast watches, match selection and two players produce at most one notification',()=>{
 const o={...sub(),players:[player,other],playerSince:now-86400000}
 const {poll}=read(o)
 const otherGame=[...official.slice(0,5),'경주 vs 여수']
 poll({123:guide})
 assert.deepEqual(poll({123:official,456:otherGame},calendar,{123:{t,pair}}),[])
 assert.deepEqual(poll({123:official}),[])
 delete o.games[123]
 const free=[...official.slice(0,6),'free']
 assert.equal(poll({123:free}).length,1)
 o.prefs.quiet=true
 assert.deepEqual(poll({123:official},calendar,{},tv.kick('2030-03-15T07:00')-1),[])
 o.prefs.quiet=false
 assert.deepEqual(poll({123:official}),[])
 o.playerSince=now-30*86400000
 assert.deepEqual(poll({123:free}),[])
})
test('the player calendar maps both club aliases to one event and rejects mismatched or suspended fixtures',()=>{
 const subgame=who=>'/match/?player='+who+'&date='+t.slice(0,10)
 const events={pa:[t,'1','','league','',pair,subgame(player)],pb:[t,'2','','league','',pair,subgame(other)]}
 const book={...calendar,events},o=sub(),{poll}=read(o)
 poll({pa:guide},book)
 assert.equal(poll({pb:official},book).length,1)
 assert.deepEqual(poll({pa:official},book),[])
 const off=read()
 off.poll({123:guide})
 const blocked={...calendar,events:{123:[...match.slice(0,4),'postponed',...match.slice(5)]}}
 assert.deepEqual(off.poll({123:official},blocked),[])
 const wrong={...calendar,events:{123:[...match.slice(0,5),'수원 vs 서울',match[6]]}}
 assert.deepEqual(off.poll({123:[...official.slice(0,5),'수원 vs 서울']},wrong),[])
})
