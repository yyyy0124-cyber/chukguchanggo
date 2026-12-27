'use strict'
// The weekly SPOTV notice can precede the reservation feed. A preview,
// TV-only listing or generic link to the app does not establish NOW coverage.
const tv=require('../pulse/broadcast.js')
const {fixtureDate,league,parseTitle}=require('./platform136.cjs')
const index='https://www.spotv.net/news/news.asp'
const detail=id=>'https://www.spotv.net/news/news_detail.asp?idx='+id
function notices(html,now){
 const items=[...html.matchAll(/href="\/news\/news_detail\.asp\?idx=(\d{1,9})">(?:<b>)?([^<]+)(?:<\/b>)?<\/a><\/td><td>(\d{4}-\d\d-\d\d)<\/td>/gi)]
 if(!items.length)throw Error('No official programme notices')
 return items.filter(([,id,title,date])=>tv.stamp(date)&&date<=tv.date(now)&&now-tv.kick(date+'T00:00')<11*86400000&&
  /해외축구|챔피언스리그|유로파리그|프리메이라리가/.test(title)&&/중계\s*일정/.test(title))
  .slice(0,3).map(([,id,,date])=>({source:detail(id),date}))
}
function programme(html,{source,date}){
 const published=html.match(/<span class="date">(\d{4}-\d\d-\d\d)<\/span>/)?.[1]
 const body=html.match(/<div class="editor-content">([\s\S]*?)<\/div>/)?.[1]
 if(!body||!tv.stamp(date)||published!==date||!/^https:\/\/www\.spotv\.net\/news\/news_detail\.asp\?idx=\d{1,9}$/.test(source))
  throw Error('Invalid SPOTV announcement')
 let day,code
 const rows=[]
 for(const [,block] of body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)){
  const line=block.replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&#(?:x27|39);/g,"'").trim()
  const header=line.match(/^(\d{1,2})\/(\d{1,2})\s*\(([일월화수목금토])\)\s+(.+)$/)
  if(header){
   day=fixtureDate(date,...header.slice(1,4))
   code=league(header[4])
   continue
  }
  if(!line||!day||!code)continue
  const m=line.match(/^((?:[01]\d|2[0-3]):[0-5]\d)\s+'([^']+)'[｜|]\s*SPOTV\s+(?:Prime(?:\s*\d+)?,\s*)?NOW(?:\s+\([^()]*\))?$/)
  if(!m){if(!/^\d\d:\d\d/.test(line))day=null;continue}
  const match=parseTitle(m[2])
  if(!match||/연기|다시보기|재방송|녹화|하이라이트/.test(line))continue
  if(/취소/.test(line)&&!match.withdrawn)continue
  const t=day+'T'+m[1]
  rows.push({key:'spotnews',provider:'spotv',source,code,t,start:t,...match})
 }
 return rows
}
module.exports={index,notices,programme}
