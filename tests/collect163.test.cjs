'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const {importListings,collect,schedule,sources}=require('../_editorial/broadcast107.cjs')
const platform=require('../_editorial/platform136.cjs')
const news=require('../_editorial/broadcast163.cjs')
const t='2026-12-29T05:45',title='FC 포르투 vs CD 나시오날',league='프리메이라리가'
const event=[t,'1','2',league,'',title],before=min=>tv.kick(t)-min*60000
const data={players:{a:'1',b:'2'},leagues:{},events:{game:event}}
const rules={competitions:[],matches:{},checked:'2026-12-26'}
const get=r=>tv.compile(data,r,[]).get('game')
const row={key:'spottable',provider:'spotv',t,start:t,teams:['포르투','나시오날']}
test('Player fixtures are reviewed three days out and all games get a final check during the last 15 minutes',()=>{
 const plain={...data,players:{}}
 assert.equal(importListings(plain,rules,[],before(72*60),{}),rules)
 assert.equal(importListings({...data,playerUntil:{a:'2026-12-28',b:'2026-12-28'}},rules,[],before(72*60),{}),rules)
 assert.equal(importListings(data,rules,[],before(72*60+1),{}),rules)
 let current=rules
 for(const h of [72,24,6,1,0.25]){
  const at=before(h*60)
  current=importListings(data,current,[row],at,{})
  assert.equal(current.reviews.game.window,h)
  assert.equal(tv.kick(current.matches.game[4]),at)
  assert.equal(importListings(data,current,[row],at+60000,{}),current)
 }
 assert.equal(importListings(plain,rules,[],before(13),{}).reviews.game.window,0.25)
 assert.equal(importListings(data,current,[],before(0),{}).reviews,undefined)
})
test('A weekly SPOTV notice needs an exact competition, weekday, kickoff and explicit NOW carriage',async()=>{
 const now=before(36*60)
 const list='<a href="/news/news_detail.asp?idx=12345"><b>해외축구 생중계 일정 안내</b></a></td><td>2026-12-26</td>'
 const [item]=news.notices(list,now)
 const article='<span class="date">2026-12-26</span><div class="editor-content"><p>12/29(화) 리가 포르투갈 16R</p>'+
  "<p>05:45 '포르투 vs 나시오날'｜SPOTV Prime, NOW</p></div>"
 const {records}=await collect(rules,now,async url=>{
  if(url===sources.spotnews)return list
  if(url===item.source)return article
  throw Error('offline')
 },data)
 const updated=importListings(data,rules,records,now,{})
 assert.equal(get(updated).source,item.source)
 assert.equal(get(updated).access,undefined)
 assert.equal(get(updated).direct,undefined)
 assert.deepEqual(updated.reviews.game.providers,['spotv'])
 for(const html of [article.replace(', NOW',''),article.replace('화','수'),article.replace('NOW','NOW (재방송)'),
  article.replace('리가 포르투갈','리가 포르투갈 2'),article.replace('05:45','05:44'),article.replace('리가 포르투갈','세리에A')]){
  assert.equal(importListings(data,rules,news.programme(html,item),now),rules)
 }
 assert.throws(()=>news.programme(article,{...item,date:'2026-12-27'}))
 assert.throws(()=>news.notices(list.replace('/news/','https://invalid.example/news/'),now))
})
test('Korean programme titles and 24-hour clocks match the two Portuguese fixtures without inventing a subscription',()=>{
 assert.equal(platform.league('라리가 18R'), '87')
 assert.equal(platform.league('프리메이라리가 16R'),league)
 assert.equal(platform.league('리가 포르투갈 21R'),league)
 assert.equal(platform.league('수페르코파 이탈리아나 결승'),undefined)
 const owner='UCnBht7BrOx-A328KFXgysqQ'
 const desc='프리메이라리가 중계 일정\n12/29 (화) 03:45 - 질 비센테 vs 아로우카 [무료생중계]\n'+
  '12/29 (화) 05:45 - FC 포르투 vs 나시오나우 [유료 중계] https://www.coupangplay.com/play/test-event'
 const xml='<feed><uri>https://www.youtube.com/channel/'+owner+'</uri><entry><yt:channelId>'+owner+
  '</yt:channelId><yt:videoId>example1234</yt:videoId><published>2026-12-26T10:00:00Z</published><media:description>'+
  desc+'</media:description></entry></feed>'
 const now=before(2400),rows=platform.feed(xml,now)
 const calendar={...data,events:{game:event,other:['2026-12-29T03:45','3','4',league,'','질 비센트 vs 아로카']}}
 const next=importListings(calendar,rules,rows,now)
 assert.equal(next.matches.other[6],'free')
 assert.equal(get(next).access,'paid')
 assert.equal(get(next).direct,true)
 assert.equal(platform.feed(xml.replace('프리메이라리가','포르투갈 리그컵'),now).length,0)
 assert.equal(platform.feed(xml.replace('05:45','25:45'),now).length,1)
 assert.equal(platform.feed(xml.replace('무료생중계','무료 체험'),now).length,1)
})
test('Supplement a timetable with a matching direct link, but do not combine conflicting prices or links',()=>{
 const now=before(90),url='https://www.spotvnow.co.kr/live/test-event'
 const table={...row,start:'2026-12-29T05:35'}
 const landing={...row,key:'spotv',stream:url,paid:true}
 const next=importListings(data,rules,[table,landing],now)
 assert.equal(get(next).target,url)
 assert.equal(get(next).airtime,table.start)
 assert.equal(get(next).access,'paid')
 for(const patch of [{free:true},{stream:url+'-2'}]){
  assert.equal(importListings(data,rules,[{...table,...patch},landing],now),rules)
 }
 const canceled=importListings(data,next,[{...row,withdrawn:true}],now+60000)
 assert.equal(get(canceled).withdrawn,true)
 assert.equal(canceled.streams,undefined)
 assert.equal(canceled.airtimes,undefined)
 assert.equal(importListings(data,canceled,[landing],now+120000),canceled)
})
test('An explicit provider cancellation can retire an estimate for that provider alone',()=>{
 const previous={...rules,matches:{game:[t,'guide','spotv','https://www.chukppa.com/game/','2026-12-26T03:00',title]}}
 const canceled={...row,withdrawn:true}
 assert.equal(get(importListings(data,previous,[canceled],before(45))).withdrawn,true)
 assert.equal(importListings(data,previous,[{...canceled,provider:'tvn',key:'tvn'}],before(45)),previous)
 assert.equal(importListings(data,previous,[],before(45)),previous)
})
test('SPOTV prices require direct evidence, and a separate cup or cancelled fixture cannot be used for a league match',()=>{
 const parse=patch=>{
  const raw=[]
  function pack(o){
   const i=raw.push(o)-1
   if(o&&typeof o==='object')raw[i]=Array.isArray(o)?o.map(pack):Object.fromEntries(Object.entries(o).map(([k,v])=>[k,pack(v)]))
   return i
  }
  pack({simpleSchedules:[{beginDate:t,leagueName:'리가 포르투갈',liveStatus:0,isFreeLive:false,
   homeEntryName:'포르투',awayEntryName:'나시오날',action:{type:'reserve',id:12},...patch}]})
  return schedule('spottable','<script data-nuxt-data="nuxt-app" type="application/json">'+JSON.stringify(raw)+'</script>')
 }
 const load=patch=>importListings(data,rules,parse(patch),before(20))
 const neutral=get(load({}))
 assert.equal(neutral.type,'official')
 assert.equal(neutral.direct,undefined)
 assert.equal(neutral.access,undefined)
 assert.equal(get(load({isPaidLive:true})).access,'paid')
 assert.equal(load({isPaidLive:true,isFreeLive:true}),rules)
 for(const leagueName of ['포르투갈 리그컵','라리가','세리에A','여자 프리메이라리가']){
  assert.equal(load({leagueName}),rules)
 }
 const confirmed=load({isPaidLive:true})
 const cancel=patch=>importListings(data,confirmed,parse(patch),before(14))
 assert.equal(cancel({cancelReason:'우천 연기'}),confirmed)
 assert.equal(get(cancel({cancelReasonMsg:'중계 편성 취소'})).withdrawn,true)
})
