'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const {collect,sources,importListings,schedule}=require('../_editorial/broadcast107.cjs')
const platform=require('../_editorial/platform136.cjs')
const now=tv.kick('2026-12-27T15:00'),t='2026-12-30T04:45',league='EFL 챔피언십'
const title='스완지 시티 vs 퀸즈 파크 레인저스'
const data={events:{11:[t,'22','33',league,'',title]},players:{p:'22'}}
const rules={checked:'2026-12-27',competitions:[],matches:{}}
const id='Ug'+'a'.repeat(34)
const record={key:'coupang',provider:'coupang',code:league,start:t,teams:['스완지','QPR'],bulletin:id}
const take=rows=>importListings(data,rules,rows,now)
test('Only a matching official post can supply the notice, never a channel or a game URL',()=>{
 const fixture=take([record])
 assert.equal(tv.compile(data,fixture,[]).get('11').bulletin,'https://www.youtube.com/post/'+id)
 assert.equal(tv.bulletinFor(fixture,'11',[t,'official','coupang',sources.coupang,'2026-12-27',title]),undefined)
 assert.equal(tv.streamTarget('coupang','https://www.youtube.com/post/'+id),undefined)
 const video={...record,bulletin:'V'.repeat(11)}
 assert.equal(take([video,record]).bulletins['11'][3],video.bulletin)
 for(const more of [{start:'2026-12-30T04:30'},{stream:'https://www.coupangplay.com/play/other'}]){
  const a={...video,stream:'https://www.coupangplay.com/play/fixture'}
  assert.equal(take([a,{...record,...more}]),rules)
 }
 assert.equal(take([{...record,code:'47'}]),rules)
 assert.equal(take([{...record,teams:['스완지','카디프']}]),rules)
})
test('Recheck a posts-only fixture without treating the post ID as a video',async()=>{
 const item=take([record]),calls=[]
 const read=async url=>{calls.push(url);throw Error('offline')}
 const {records,coverage}=await collect(item,now,read,data)
 assert(calls.includes(platform.communityURL))
 assert(!calls.some(url=>url.includes(id)))
 assert.deepEqual(importListings(data,item,records,now+60000,coverage).matches,item.matches)
})
test('Korean TV listings require a unique league and kickoff, and exclude replays',()=>{
 const parse=(name,teams,flag='생',minutes=15)=>{
  const row={pgmNm:name,pgmEpinoNm:teams,chnNm:'tvN SPORTS',bdFgNm:flag,bdStrDtm:tv.kick(t)/1000-minutes*60}
  const props={pageProps:{fallback:{weekly:{data:{schePgmList:[row]}}}}}
  return schedule('tvn','<script id="__NEXT_DATA__" type="application/json">'+JSON.stringify({props})+'</script>')
 }
 const source=parse(league,'스완지 vs QPR')
 assert.equal(take(source).matches['11'][2],'tvn')
 assert.equal(take(source).airtimes['11'][3],'2026-12-30T04:30')
 for(const args of [['프리미어리그','스완지 vs QPR'],[league,'스완지 vs QPR','재'],[league,'스완지 vs QPR','생',35],
  [league,'스완지 U21 vs QPR'],[league,'QPR vs 스완지']])assert.equal(take(parse(...args)),rules)
 const pt={events:{2:[t,'1','2','프리메이라리가','','질 비센트 vs 아로카']}}
 const matches=parse('리가 포르투갈','질 비센테 대 아로우카')
 assert.equal(importListings(pt,rules,matches,now).matches[2][1],'official')
})
test('EFL partnership does not confirm a particular match or imply a subscription price',()=>{
 const competitions=[[[league],'coupang','2026-08-01','2027-06-30','https://www.efl.com/how-to-watch/broadcast-partners/']]
 const info=tv.compile(data,{...rules,competitions},[]).get('11')
 assert.equal(info.type,'league')
 assert.equal(info.direct,undefined)
 assert.equal(info.access,undefined)
 for(const q of ['?id=S03','?id=S02&x=y','?id=S02#player'])assert.equal(tv.streamTarget('sbs','https://www.sbs.co.kr/live'+q),undefined)
})
