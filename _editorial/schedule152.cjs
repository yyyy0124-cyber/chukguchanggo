'use strict'
// Only use public schedule metadata. Do not execute embedded code or build
// playback URLs from a programme ID.
const tv=require('../pulse/broadcast.js')
const sources={
 apple:'https://tv.apple.com/kr/channel/mls/tvs.sbd.7000',
 kbs:'https://schedule.kbs.co.kr/'
}
const kst=ms=>new Date(ms+9*3600000).toISOString().slice(0,16)
function appleData(html){
 const script=[...html.matchAll(/<script\b([^>]*)>([^<]*)<\/script>/gi)]
  .find(([,attrs])=>/\bid="serialized-server-data"/.test(attrs)&&/\btype="application\/json"/.test(attrs))
 if(!script)throw Error('Missing Apple TV schedule')
 return JSON.parse(script[2]).data.map(x=>x?.data).filter(x=>Array.isArray(x?.shelves))
}
function eventURL(item){
 const dest=item.segue?.destination
 if(dest?.storefront!=='kr'||dest.$kind!=='SportingEventPageIntent'||dest.id!==item.id||
    !/^umc\.cse\.[a-z0-9]{10,45}$/.test(item.id)||item.contextAction?.url!==item.segue?.url)return
 let link
 try{link=new URL(item.segue.url)}catch{return}
 // Only the optional Apple channel context may be stripped. Never follow
 // arbitrary query parameters or a different event ID.
 if(link.search&&!/^\?ctx_brand=tvs\.sbd\.7000(?:%2Ctvs\.sbd\.4000)?$/i.test(link.search))return
 if(!link.pathname.endsWith('/'+item.id)||/%(?:25|2f|5c)/i.test(link.pathname))return
 link.search=''
 return tv.streamTarget('apple',link.href)?.target
}
function apple(html){
 const page=appleData(html).find(p=>p.canonicalURL===sources.apple&&p.channel?.id==='tvs.sbd.7000')
 const sections=page?.shelves.filter(s=>s.$type==='gameScheduleLockup'&&Array.isArray(s.items))
 if(!sections?.length)throw Error('Missing MLS schedule')
 const rows=[]
 for(const shelf of sections)for(const item of shelf.items){
  if(item?.type!=='SportingEvent'||item.$kind!=='SportingEventLockup'||item.broadcastState!=='upcoming'||
     item.badge?.$kind!=='FormattedDatetime'||typeof item.ariaLabel!=='string'||item.contextAction?.title!==item.ariaLabel)continue
  const pair=item.ariaLabel.normalize('NFC').trim().split(/\s+대\s+/)
  if(pair.length!==2||!pair.every(t=>/^[\p{L}\d .'-]{1,54}$/u.test(t))||pair[0]===pair[1])continue
  const iso=item.badge.isoDatetime,time=Date.parse(iso),stream=eventURL(item)
  if(!stream||!Number.isFinite(time)||new Date(time).toISOString()!==iso||time%60000||
     item.badge.formatDatetimeIntent?.timestamp!==time)continue
  // A channel-level trial or subscription offer says nothing about the price
  // of this specific match. Require exact kickoff and full club names.
  const t=kst(time)
  rows.push({key:'apple',provider:'apple',code:'MLS',t,start:t,teams:pair,stream})
 }
 return rows
}
function appleDetail(html,row){
 const page=appleData(html).find(p=>p.canonicalURL===row.stream)
 const label=page?.seoData?.pageTitle
 if(typeof label!=='string'||label.normalize('NFC')!==row.teams.join(' 대 ')+' - MLS 라이브 시청')return false
 return page.shelves.some(s=>s.$type==='CanonicalHeader'&&Array.isArray(s.items)&&s.items.some(item=>
  item?.type==='SportingEvent'&&item.primaryMetadata?.[0]==='MLS'&&
  item.badge?.$kind==='FormattedDatetime'&&Date.parse(item.badge.isoDatetime)===tv.kick(row.t)))
}
function planned(row){
 // Korean broadcast days can run beyond 24:00. Use the planned date plus
 // the extended hour, not the separately rounded service date.
 const date=String(row.program_planned_date).match(/^(\d{4})(\d\d)(\d\d)$/)
 const clock=String(row.program_planned_start_time).match(/^([012]\d)([0-5]\d)0000$/)
 if(!date||!clock)return
 const d=date.slice(1).join('-')
 if(!tv.stamp(d))return
 return kst(tv.kick(d+'T00:00')+(Number(clock[1])*60+Number(clock[2]))*60000)
}
function kbs(html){
 const raw=html.match(/\bvar\s+channelinfoListJson\s*=\s*JSON\.parse\('((?:\\.|[^'\\])*)'\)\s*;/)?.[1]
 if(!raw)throw Error('Missing KBS schedule')
 const channels=JSON.parse(JSON.parse('"'+raw.replace(/\\'/g,"'")+'"'))
 if(!Array.isArray(channels))throw Error('Invalid KBS schedule')
 const rows=[]
 for(const station of channels){
  if(station?.local_station_code!=='00'||!['11','12'].includes(station.channel_code)||!Array.isArray(station.schedules))continue
  for(const row of station.schedules){
   if(row?.channel_code!==station.channel_code||row.local_station_code!=='00'||row.media_code!=='01'||
      row.media_code_name!=='TV'||row.rerun_classification!=='본방')continue
   const show=(row.program_title||'')+' '+(row.programming_table_title||'')
   const subtitle=String(row.program_subtitle||'').trim()
   if(!/생중계|생방송|\bLIVE\b/i.test(show)||/재방|하이라이트|다시보기|프리뷰|여자|유소년|U-?\d\d|취소|연기/i.test(show+' '+subtitle))continue
   const leagues=[['9080',/K리그\s*1(?!\d)/],['9116',/K리그\s*2(?!\d)/],['9551',/코리아컵/]]
   const codes=leagues.filter(([,rx])=>rx.test(show))
   const teams=subtitle.split(/\s+(?:대|vs\.?)\s+/i)
   const start=planned(row)
   if(!start||codes.length!==1||teams.length!==2||teams[0]===teams[1]||!teams.every(v=>/^[\p{L}\d .'-]{1,54}$/u.test(v)))continue
   // A network listing is neither a free viewing guarantee nor a stream.
   const stream=tv.streamTarget('kbs',row.homepage_url)?.target
   rows.push({key:'kbs',provider:'kbs',code:codes[0][0],start,teams,
    ...(stream&&stream.includes('&ch_code='+station.channel_code+'&')?{stream}:{})})
  }
 }
 return rows
}
module.exports={sources,apple,appleDetail,kbs}
