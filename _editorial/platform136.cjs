// Public programme announcements only. No video playback, sign-in, private API or script execution.
'use strict'
const tv=require('../pulse/broadcast.js')
const sources={
 coupang:'https://www.youtube.com/@CoupangPlaySports/videos',
 tving:'https://www.tving.com/sports'
}
const channel='UCnBht7BrOx-A328KFXgysqQ'
const communityURL='https://www.youtube.com/@CoupangPlaySports/posts'
const feedUrl='https://www.youtube.com/feeds/videos.xml?channel_id='+channel
const videoId=id=>typeof id==='string'&&/^[\w-]{11}$/.test(id)
const announcement=id=>{
 if(!videoId(id))throw Error('Invalid announcement ID')
 return 'https://www.youtube.com/watch?v='+id
}
const day=86400000
const competitions=[
 ['프리메이라리가',/프리메이라\s*리가|리가\s*포르투갈|포르투갈\s*1부(?:\s*리그)?/],
 ['스코틀랜드 프리미어십',/스코(?:틀랜드|티시)\s*프리미어십|\bSPFL\b/i],
 ['141',/(?<![가-힣])코파\s*이탈리아(?!나)/],
 ['UEFA 콘퍼런스리그',/UEFA\s*[콘컨]퍼런스리그/i],
 ['EFL 챔피언십',/(?:\bEFL|잉글랜드)\s*(?:챔피언[십쉽]|Championship\b)/i],
 ['47',/프리미어리그|\bEPL\b/i],['87',/(?<!프리메이)라리가/],['54',/분데스리가/],
 ['53',/(?<![A-Za-z가-힣])리그\s*1(?!\d)|리그앙/],['133',/카라바오\s*컵|잉글랜드\s*리그컵/],
 ['209',/DFB\s*포칼/i],['9080',/K리그\s*1(?!\d)/i],['9116',/K리그\s*2(?!\d)/i],
 ['130',/\bMLS\b/i],['132',/잉글랜드\s*FA컵/],['42',/UEFA\s*챔피언스리그/i],
 ['73',/UEFA\s*유로파리그/i],['55',/세리에\s*A/i],['9551',/코리아컵/]
]
function league(text){
 if(/하이라이트|다시보기|풋살|야구|농구|여자|청소년|유소년|U-?\d\d|\b2\.?\s*분데스리가|포르투갈\s*(?:리그)?컵|(?:리가\s*포르투갈|프리미어리그|라리가)\s*2(?!\d|R|라운드)|오스트리아\s*분데스리가/i.test(text))return
 const codes=competitions.filter(([,pattern])=>pattern.test(text)).map(([code])=>code)
 if(codes.length===1)return codes[0]
}
function initial(html){
 const payload=html.match(/<script\b[^>]*>\s*var ytInitialData\s*=\s*([^<]+?);\s*<\/script>/i)
 if(!payload)throw Error('No public channel data')
 return JSON.parse(payload[1])
}
function posts(html){
 const data=initial(html)
 if(data.metadata?.channelMetadataRenderer?.externalId!==channel)throw Error('Channel identity unavailable')
 const grid=data.contents?.twoColumnBrowseResultsRenderer?.tabs?.find(x=>x.tabRenderer?.selected)?.tabRenderer.content?.richGridRenderer
 if(!Array.isArray(grid?.contents))throw Error('Announcements unavailable')
 const ids=new Set()
 for(const row of grid.contents){
  const item=row.richItemRenderer?.content,card=item?.lockupViewModel,old=item?.videoRenderer
  const title=(card?.metadata?.lockupMetadataViewModel?.title?.content||old?.title?.runs?.[0]?.text||'').normalize('NFC')
  const id=card?.contentId||old?.videoId
  if(videoId(id)&&league(title)&&/예고|편성|중계|프리뷰|방송\s*일정/.test(title))ids.add(id)
 }
 return [...ids]
}
const two=n=>String(n).padStart(2,'0')
function publication(date){
 const m=String(date).match(/^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?$/)
 if(m)return m[1]+'-'+two(m[2])+'-'+two(m[3])
 if(/^[A-Za-z]{3} \d{1,2}, \d{4}$/.test(date)){
  const at=Date.parse(date+' UTC')
  if(Number.isFinite(at))return new Date(at).toISOString().slice(0,10)
 }
}
function fixtureDate(published,m,d,weekday){
 // Infer the missing year only inside a ten-day bulletin, with the weekday as a second check.
 const year=Number(published.slice(0,4))
 return [year,year+1].map(y=>y+'-'+two(m)+'-'+two(d)).find(date=>{
  const age=Date.parse(date)-Date.parse(published)
  return age>=0&&age<=10*day&&tv.stamp(date)&&'일월화수목금토'[new Date(date).getUTCDay()]===weekday
 })
}
function pair(text){
 const teams=text.trim().split(/\s+vs\.?\s+/i)
 if(teams.length===2&&teams[0]!==teams[1]&&teams.every(s=>/^[\p{L}\d .'-]{1,54}$/u.test(s)))return teams
}
function parseTitle(text){
 // Only literal per-game terms qualify. Trials, preview clips and membership banners do not.
 const value=text.trim().replace(/(?:\s*\((?:4K|HD|한국어 해설)\))+$/i,'')
 const label=value.match(/\s+[\[(]((?:무료|유료)\s*(?:생)?중계|(?:생)?중계\s*(?:편성\s*)?취소)[\])]$/)
 const teams=pair(label?value.slice(0,label.index):value)
 if(!teams||/무료|유료|체험|취소|연기|재방송|다시보기|하이라이트|예정 변경/.test(teams.join(' ')))return
 const hint=label?.[1]
 return {teams,free:hint?.startsWith('무료')===true,paid:hint?.startsWith('유료')===true,withdrawn:hint?.endsWith('취소')===true}
}
// Public descriptions can truncate visible links. Read only the literal target
// attached to those characters. Never request a redirect or a short link.
function displayLink(text,endpoint){
 if(!endpoint?.url||!/^https:\/\/www\.coupangplay\.com\//.test(text))return text
 try{
  const url=new URL(endpoint.url,'https://www.youtube.com')
  const redirect=url.origin==='https://www.youtube.com'&&url.pathname==='/redirect'
  if(redirect&&(url.username||url.password||url.searchParams.getAll('q').length!==1))return ''
  const target=redirect?url.searchParams.get('q'):endpoint.url
  const direct=tv.streamTarget('coupang',target)
  if(direct?.direct&&direct.target===target&&
     (target===text||/(?:\.{3}|…)$/.test(text)&&target.startsWith(text.replace(/(?:\.{3}|…)$/,''))))return target
 }catch{}
 return ''
}
function descriptionText(description){
 let text=description?.content
 if(typeof text!=='string')return ''
 const runs=[...(description.commandRuns||[])].sort((a,b)=>b.startIndex-a.startIndex)
 for(const {startIndex:i,length:n,onTap} of runs){
  const endpoint=onTap?.innertubeCommand?.urlEndpoint
  if(!endpoint||!Number.isInteger(i)||!Number.isInteger(n)||i<0||n<1||i+n>text.length)continue
  text=text.slice(0,i)+displayLink(text.slice(i,i+n),endpoint)+text.slice(i+n)
 }
 return text.normalize('NFC')
}
function runsText(label){
 return label?.runs?.map(r=>displayLink(r.text||'',r.navigationEndpoint?.urlEndpoint)).join('').normalize('NFC')||''
}
// Relative post ages bound year inference only. Every match still needs its
// own month, day, weekday and clock, plus the calendar's league and both teams.
function postDay(text,now){
 const age=text.trim().match(/^(\d{1,3})\s*(초|분|시간|일|주|seconds?|minutes?|hours?|days?|weeks?)\s*(?:전|ago)(?:\s*\((?:수정됨|edited)\))?$/i)
 if(!age)return
 const unit=age[2].toLowerCase()
 const step=/^(주|week)/.test(unit)?7*day:/^(일|day)/.test(unit)?day:/^(시간|hour)/.test(unit)?3600000:/^(분|min)/.test(unit)?60000:1000
 const elapsed=Number(age[1])*step
 if(elapsed<=10*day)return tv.date(now-elapsed)
}
function community(html,now){
 const data=initial(html)
 if(data.metadata?.channelMetadataRenderer?.externalId!==channel)throw Error('Channel identity unavailable')
 const tab=data.contents?.twoColumnBrowseResultsRenderer?.tabs?.find(x=>x.tabRenderer?.selected)?.tabRenderer
 const sections=tab?.content?.sectionListRenderer?.contents
 if(tab?.endpoint?.browseEndpoint?.browseId!==channel||!Array.isArray(sections))throw Error('Posts unavailable')
 const rows=[]
 for(const section of sections){
  for(const item of section.itemSectionRenderer?.contents||[]){
   const post=item.backstagePostThreadRenderer?.post?.backstagePostRenderer
   if(post?.authorEndpoint?.browseEndpoint?.browseId!==channel||!/^Ug[\w-]{34}$/.test(post.postId))continue
   const published=postDay(runsText(post.publishedTimeText),now)
   if(published)rows.push(...announcementRows(runsText(post.contentText),published,post.postId))
  }
 }
 return rows
}
function bulletin(html,id,now){
 const data=initial(html)
 if(!videoId(id)||data.currentVideoEndpoint?.watchEndpoint?.videoId!==id)throw Error('Announcement identity mismatch')
 const sections=data.contents?.twoColumnWatchNextResults?.results?.results?.contents||[]
 const primary=sections.find(x=>x.videoPrimaryInfoRenderer)?.videoPrimaryInfoRenderer
 const secondary=sections.find(x=>x.videoSecondaryInfoRenderer)?.videoSecondaryInfoRenderer
 if(secondary?.owner?.videoOwnerRenderer?.navigationEndpoint?.browseEndpoint?.browseId!==channel)throw Error('Not the provider channel')
 const published=publication(primary?.dateText?.simpleText)
 const description=descriptionText(secondary.attributedDescription)
 if(!tv.stamp(published)||published>tv.date(now)||now-tv.kick(published+'T00:00')>12*day||!description)throw Error('Missing or expired announcement')
 return announcementRows(description,published,id,runsText(primary?.title))
}
// An official Atom entry can also supply the complete programme text when the
// public channel page is unavailable. Only match entries by the immutable owner ID.
function feed(xml,now){
 const entries=[...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
 if(!entries.length||!xml.includes('<uri>https://www.youtube.com/channel/'+channel+'</uri>'))throw Error('Invalid channel feed')
 const rows=[]
 for(const [,entry] of entries){
  if(!entry.includes('<yt:channelId>'+channel+'</yt:channelId>'))continue
  const id=entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1]
  const ms=Date.parse(entry.match(/<published>([^<]+)<\/published>/)?.[1])
  if(!id||!Number.isFinite(ms)||ms>now||now-ms>12*day)continue
  const description=entry.match(/<media:description>([^<]+)<\/media:description>/)?.[1]
  const title=entry.match(/<title>([^<]+)<\/title>/)?.[1]?.normalize('NFC')
  if(description)rows.push(...announcementRows(description.normalize('NFC'),tv.date(ms),id,title))
 }
 return rows
}
function announcementRows(description,published,id,title=''){
 const rows=[]
 // Some EFL previews name the league only in the verified video's title.
 const fallback=/프리뷰|예고|편성|중계/.test(title)?league(title):undefined
 let code
 for(const raw of description.split('\n')){
  const line=raw.trim()
  if(/(?:중계|방송)\s*일정/.test(line)){
   code=/^(?:📌\s*)?(?:생?중계|방송)\s*일정\s*[:：]?$/.test(line)?fallback:league(line)
   continue
  }
  if(!code||!line)continue
  const parts=line.match(/^(\d{1,2})\/(\d{1,2})\s*\(([일월화수목금토])\)\s*(?:(오전|오후)\s*)?(\d{1,2}):([0-5]\d)\s*[-–]\s*(.+)$/)
  if(!parts){code=null;continue}
  const [,month,date,weekday,period,hour,minute,title]=parts
  const kst=fixtureDate(published,month,date,weekday)
  if(!kst||(period?Number(hour)>12||Number(hour)===0&&period!=='오전':Number(hour)>23||hour.length!==2))continue
  const start=kst+'T'+(period?two(Number(hour)%12+(period==='오후'?12:0)):hour)+':'+minute
  const link=title.match(/\s+(?:(?:→|시청하기|경기\s*시청)\s*[:：]?\s*)?(https:\/\/www\.coupangplay\.com\/(?:play|content)\/[\w-]+\/?)$/)
  const match=parseTitle(link?title.slice(0,link.index):title)
  const stream=link?tv.streamTarget('coupang',link[1])?.target:undefined
  if(match)rows.push({key:'coupang',provider:'coupang',code,start,bulletin:id,published,stream,...match})
 }
 return rows
}
function tving(html){
 // Next serializes the public broadcast bands in JSON chunks. Reassemble strings only.
 const pieces=[]
 for(const [,raw] of html.matchAll(/<script\b[^>]*>self\.__next_f\.push\(([^<]+?)\);?<\/script>/gi)){
  const [index,text]=JSON.parse(raw)
  if(index===1&&typeof text==='string')pieces.push(text)
 }
 const rows=[]
 let loaded=false
 for(const line of pieces.join('').split('\n')){
  if(!line.includes('"bandType":"LIVE_ONAIR"')||!/^[a-f0-9]+:\[/.test(line))continue
  const queries=JSON.parse(line.slice(line.indexOf(':')+1))?.[3]?.state?.queries
  if(!Array.isArray(queries))continue
  for(const q of queries){
   const bands=q?.state?.data?.data?.bands
   if(!Array.isArray(bands))continue
   for(const band of bands){
    if(band?.bandType!=='LIVE_ONAIR'||!Array.isArray(band.items))continue
    loaded=true
    const code=league(band.bandName||'')
    if(!code)continue
    for(const entry of band.items){
     if(entry?.type!=='SPOT'||!/^C\d{3,10}$/.test(entry.code)||typeof entry.title!=='string')continue
     const m=String(entry.broadcastStartTime).match(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)00$/)
     if(!m)continue
     const start=m[1]+'-'+m[2]+'-'+m[3]+'T'+m[4]+':'+m[5]
     const match=parseTitle(entry.title)
     if(!tv.stamp(start)||!match)continue
     rows.push({key:'tving',provider:'tving',code,start,stream:'https://www.tving.com/live/'+entry.code,...match})
    }
   }
  }
 }
 if(!loaded)throw Error('No public on-air bands')
 return rows
}
module.exports={sources,announcement,posts,bulletin,tving,feedUrl,feed,fixtureDate,league,parseTitle,communityURL,community}
