'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const platform=require('../_editorial/platform136.cjs')
const {importListings}=require('../_editorial/broadcast107.cjs')
const tv=require('../pulse/broadcast.js')

const owner='UCnBht7BrOx-A328KFXgysqQ',postId='Ug'+'k'.repeat(34),video='abcde-12345'
const initial=data=>'<script>var ytInitialData = '+JSON.stringify(data)+';</script>'
const now=tv.kick('2026-12-27T15:30')
const league='EFL 챔피언십',pair='브리스틀 시티 vs 스토크 시티'
const start='2026-12-30T04:45',row='12/30 (수) 오전 4:45 - '+pair
const heading='📌 '+league+' 중계 일정\n'
const preview=league+' 프리뷰'
const direct='https://www.coupangplay.com/play/sample-fixture'
const data={events:{123:[start,'1','2',league,'',pair,'/match/?fixture=123']}}
const rules={checked:'2026-12-27',matches:{},competitions:[]}
const take=rows=>importListings(data,rules,rows,now)
const endpoint=browseId=>({browseEndpoint:{browseId}})
const shell=(content,channel=owner)=>initial({
 metadata:{channelMetadataRenderer:{externalId:channel}},
 contents:{twoColumnBrowseResultsRenderer:{tabs:[{tabRenderer:{selected:true,endpoint:endpoint(channel),content}}]}}
})
function post({age='1일 전',author=owner,id=postId,text=heading+row,extra=[],channel=owner}={}){
 // Community timestamps are text runs separate from the teams.
 const contentText={runs:[...text.split(/(\d+:\d+)/).map(text=>({text})),...extra]}
 const backstagePostRenderer={postId:id,authorEndpoint:endpoint(author),contentText,publishedTimeText:{runs:[{text:age}]}}
 const contents=[{backstagePostThreadRenderer:{post:{backstagePostRenderer}}}]
 return shell({sectionListRenderer:{contents:[{itemSectionRenderer:{contents}}]}},channel)
}
function bulletin(title=preview,text='📌 중계 일정\n'+row,commandRuns=[]){
 const contents=[
  {videoPrimaryInfoRenderer:{title:{runs:[{text:title}]},dateText:{simpleText:'2026. 12. 26.'}}},
  {videoSecondaryInfoRenderer:{owner:{videoOwnerRenderer:{navigationEndpoint:endpoint(owner)}},
   attributedDescription:{content:text,commandRuns}}}
 ]
 return platform.bulletin(initial({currentVideoEndpoint:{watchEndpoint:{videoId:video}},
  contents:{twoColumnWatchNextResults:{results:{results:{contents}}}}}),video,now)
}
test('Official community posts match the local EFL calendar without assuming price or player URL',()=>{
 assert.equal(platform.communityURL,'https://www.youtube.com/@CoupangPlaySports/posts')
 for(const age of ['19시간 전','1일 전','2 days ago','1 day ago (edited)']){
  const rows=platform.community(post({age}),now)
  assert.equal(rows.length,1)
  const [g]=rows
  assert.equal(g.key,'coupang')
  assert.equal(g.provider,'coupang')
  assert.equal(g.bulletin,postId)
  assert.equal(g.stream,undefined)
  assert.equal(g.start,start)
  const result=take(rows)
  assert.equal(result.matches['123'][1],'official')
  assert.equal(result.matches['123'][6],undefined)
  assert.equal(result.bulletins['123'][3],postId)
  const info=tv.compile(data,result,[]).get('123')
  assert.equal(info.bulletin,'https://www.youtube.com/post/'+postId)
  assert.equal(info.target,'https://www.coupangplay.com/')
  assert.equal(info.direct,undefined)
 }
})
test('Ignore reposts, expired posts, invalid weekdays, wrong divisions and mismatched clubs',()=>{
 assert.throws(()=>platform.community(post({channel:'another'}),now))
 for(const bad of [{author:'another'},{id:'Ug'+'.'.repeat(34)},{age:'2 weeks ago'},{age:'last week'},
  {text:heading+row.replace('수','화')},{text:heading+row.replace('스토크','버밍엄')},
  {text:heading+row.replace('오전 4:45','오후 4:45')},{text:heading.replace(league,'프리미어리그 2')+row},
  {text:heading.replace(league,'여자 EFL 챔피언십')+row},{text:heading+row+' 다시보기'}]){
  assert.equal(take(platform.community(post(bad),now)),rules)
 }
})
test('Only an explicit, single league in a preview title can fill in a bare schedule heading',()=>{
 const lockupViewModel={contentId:video,metadata:{lockupMetadataViewModel:{title:{content:preview}}}}
 const channel=shell({richGridRenderer:{contents:[{richItemRenderer:{content:{lockupViewModel}}}]}})
 assert.deepEqual(platform.posts(channel),[video])
 assert.equal(take(bulletin()).matches['123'][1],'official')
 assert.equal(bulletin('EFL Championship 프리뷰')[0].code,league)
 assert.deepEqual(bulletin(league+' 하이라이트'),[])
 assert.deepEqual(bulletin('프리미어리그 및 '+preview),[])
 assert.deepEqual(bulletin(preview,'📌 여자 챔피언십 중계 일정\n'+row),[])
 assert.deepEqual(bulletin(preview,'경기 결과\n'+row),[])
 assert.equal(bulletin(preview,'중계 일정\n'+row.replace('오전 4:45','오전 0:15'))[0].start,'2026-12-30T00:15')
 const xml='<feed><uri>https://www.youtube.com/channel/'+owner+'</uri><entry><yt:channelId>'+owner+
  '</yt:channelId><yt:videoId>'+video+'</yt:videoId><title>'+preview+'</title><published>2026-12-26T11:00:00Z</published>'+
  '<media:description>📌 중계 일정\n'+row+'</media:description></entry></feed>'
 assert.equal(take(platform.feed(xml,now)).matches['123'][1],'official')
})
test('A truncated YouTube link needs matching text and the exact public Coupang player in the same fixture row',()=>{
 const urlEndpoint=target=>({url:'/redirect?event=video_description&q='+encodeURIComponent(target)})
 const text=direct.slice(0,-4)+'...'
 const content=heading+row+' → '+text
 const fromVideo=target=>bulletin(preview,content,[{startIndex:content.length-text.length,length:text.length,
  onTap:{innertubeCommand:{urlEndpoint:urlEndpoint(target)}}}])
 const fromPost=target=>platform.community(post({extra:[{text:' '},{text,navigationEndpoint:{urlEndpoint:urlEndpoint(target)}}]}),now)
 for(const parse of [fromVideo,fromPost]){
  assert.equal(take(parse(direct)).streams['123'][3],direct)
  for(const other of [direct+'?token=foo',direct.replace('play/','play/another-'),direct.replace('.com/','.com.example/'),
   direct.replace('sample-fixture','schedule'),'https://coupangplay.app.link/example'])assert.equal(take(parse(other)).streams,undefined)
 }
 assert.equal(bulletin(preview,heading+row+'\n'+direct)[0].stream,undefined)
 assert.equal(bulletin(preview,heading+row+' https://www.coupangplay.com/play/schedule')[0].stream,undefined)
})
