'use strict'
// The SBS programme grid reads daily public JSON. ESPN is its channel key for
// SBS Sports. The website uses S01/S02 for the simulcast, never for a match.
const tv=require('../pulse/broadcast.js')
const {league,parseTitle}=require('./platform136.cjs')
const sources={sbs:'https://www.sbs.co.kr/schedule/index.html'}
const channels={SBS:'S01',ESPN:'S02'}
const hour=3600000

function fixture(row){
 if(typeof row.title!=='string'||typeof row.description!=='string'||row.title.length>260)return
 const title=row.title.trim(),description=row.description.trim()
 const text=title+' '+description
 if(/취소|연기|다시보기|재방|녹화|하이라이트|프리뷰|리뷰|명승부|편집|재편성|지연중계|여자|청소년|유소년|[UW]-?\d\d|풋살|야구|배구|농구|골프|e스포츠|\bV-리그/i.test(text))return
 const code=league(title)
 if(!code)return
 const pair=s=>parseTitle(s.replace(/\s*[:：]\s*|\s+대\s+/g,' vs '))
 // Example: 2023-24 프랑스 리그1 1R 파리 생제르맹: 로리앙
 // Stop at the first complete competition name so a multiword home club
 // cannot be mistaken for another club with a matching suffix.
 const names=title.split(/\s+/)
 let split=1
 while(split<names.length&&league(names.slice(0,split).join(' '))!==code)split++
 const rest=names.slice(split).join(' ').replace(/^(?:(?:제?\d{1,2}(?:R|라운드|강|차전)|준?결승전?|생중계|LIVE)(?:\s+|$))+/i,'')
 const game=pair(rest||description)
 if(!game||description&&rest&&/(?:[:：]|\s(?:vs\.?|대)\s)/i.test(description))return
 return {code,teams:game.teams}
}

function schedule(json,day,channel){
 if(!tv.valid(day)||!Object.hasOwn(channels,channel))throw Error('Invalid SBS date or channel')
 const items=JSON.parse(json)
 if(!Array.isArray(items)||!items.some(r=>typeof r?.title==='string'&&typeof r.start_time==='string'))
  throw Error('SBS schedule unavailable')
 const rows=[]
 for(const item of items){
  // 1 is live, 2 is a first transmission. The first bit separately marks reruns.
  if(item?.live_flag!=='1'||typeof item.broad_code2!=='string'||!/^0[01]{9}$/.test(item.broad_code2)||
     !['','0'].includes(item.substitution_flag)||typeof item.start_time!=='string')continue
  const time=/^([012]\d):([0-5]\d)$/.exec(item.start_time)
  if(!time)continue
  const match=fixture(item)
  if(!match)continue
  // Airtimes can be 24:00–29:59. SBS Sports moves those rows into the next
  // day's schedule. The terrestrial channel keeps the broadcast day.
  const ms=tv.kick(day+'T00:00')+Number(time[1])*hour+Number(time[2])*60000
  const start=new Date(ms+9*hour).toISOString().slice(0,16)
  const date=channel==='ESPN'?start.slice(0,10):day
  const source=sources.sbs+'?type=tv&channel='+channel+'&pmDate='+date.replaceAll('-','')
  const record={key:'sbs',provider:'sbs',source,start,...match}
  // Online and TV rights are separate. An on-air flag never proves free access.
  if(item.onair_flag==='1')record.stream='https://www.sbs.co.kr/live?id='+channels[channel]
  if(item.onair_flag==='0')record.noStream=true
  rows.push(record)
 }
 return rows
}

async function collect(data,now,load,partial=()=>{}){
 const jobs=new Map(),players=Object.entries(data?.players||{})
 for(const [t,a,b,,state] of Object.values(data?.events||{})){
  if(state||!tv.stamp(t)||t.length!==16)continue
  const ms=tv.kick(t)
  if(ms<=now||ms>now+72*hour||!players.some(([id,team])=>team&&(team===a||team===b)&&tv.eligible(data,id,t)))continue
  const midnight=tv.kick(t.slice(0,10)+'T00:00')
  for(const channel of Object.keys(channels)){
   const days=[t.slice(0,10)]
   // Include the previous file for extended airtimes and up to 30 min of build-up.
   if(ms-midnight<6.5*hour)days.push(tv.date(midnight-1))
   for(const day of days){
    const path=day.split('-').map(Number).join('/')
    const url='https://static.cloud.sbs.co.kr/schedule/'+path+'/'+channel+'.json'
    jobs.set(url,{day,channel})
   }
  }
 }
 const pages=await Promise.all([...jobs].map(async ([url,{day,channel}])=>{
  try{return schedule(await load(url),day,channel)}
  catch{partial()}
 }))
 if(pages.length&&!pages.some(Boolean))throw Error('SBS schedules unavailable')
 return pages.filter(Boolean).flat()
}
module.exports={sources,schedule,collect}
