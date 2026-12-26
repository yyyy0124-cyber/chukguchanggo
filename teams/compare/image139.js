// A portrait comparison graphic. Draw only same-origin assets so the exported
// canvas remains readable if an external image or an offline crest fails.
;(()=>{
 'use strict'
 const dark='#081f1b',light='#f8f8f3',muted='#52675e',green='#007457',gold='#ffbf2d'
 function local(selector){
  const img=document.querySelector(selector)
  return img?.complete&&img.naturalWidth&&new URL(img.src).origin===location.origin?img:null
 }
 window.ccClubImage139=async model=>{
  await document.fonts?.ready
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1350
  const ctx=canvas.getContext('2d')
  function rect(x,y,w,h,fill){
   ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)
  }
  function text(value,x,y,size,fill=dark,align='center',width=410,weight=700){
   ctx.font=weight+' '+size+'px Changgo,ChanggoHangul,"Malgun Gothic",sans-serif'
   ctx.fillStyle=fill;ctx.textAlign=align;ctx.textBaseline='middle'
   ctx.fillText(String(value),x,y,width)
  }
  const {rows,duel}=model
  rect(0,0,1080,1350,light)
  rect(0,0,1080,418,dark)
  rect(0,0,1080,10,gold)
  const logo=local('#cc-head .logo img')
  if(logo){
   // Match the clipped wordmark used by the site masthead.
   ctx.save()
   ctx.beginPath();ctx.rect(52,45,215,48);ctx.rect(52,45,67,58);ctx.clip()
   ctx.drawImage(logo,52,45,215,58)
   ctx.restore()
  }
  else text('축구창고',54,77,36,gold,'left')
  text('구단 비교   /   '+window.ccClub139.modes[model.mode],1026,78,31,light,'right')
  rect(54,135,972,2,'#35514b')
  text('VS',540,271,48,gold)
  rows.forEach((r,i)=>{
   const x=i?801:279
   const mark=local(i?'#badge-right img':'#badge-left img')
   if(mark){
    ctx.fillStyle='#fff'
    ctx.beginPath();ctx.arc(x,213,49,0,Math.PI*2);ctx.fill()
    ctx.drawImage(mark,x-36,177,72,72)
   }
   text(r.name,x,mark?307:274,46,light)
   text([r.league,r.season.replace(/\/20/,'/'),r.venue].filter(Boolean).join(' · '),x,365,26,'#c9e3d6',undefined,432,550)
  })
  text('리그 성적',55,474,33,dark,'left')
  const partial=rows.some(r=>r.partial||!r.stats.n)
  const cutoff=rows.map(r=>r.updated).filter(Boolean).sort()
  text(partial?'확인된 리그 경기만 집계':cutoff[0]===cutoff[1]?cutoff[0]+' 기준':'구단별 집계일 상이',1026,474,25,muted,'right',600,560)
  const metrics=[
   ['경기 수',s=>s.n+'경기'],['승무패',s=>s.w+'승 '+s.d+'무 '+s.l+'패'],
   ['승률',s=>s.rate.toFixed(1)+'%'],['경기당 득점',s=>s.forAvg.toFixed(2)],
   ['경기당 실점',s=>s.againstAvg.toFixed(2)],['득점 / 실점',s=>s.gf+' / '+s.ga],['무실점',s=>s.clean+'경기']
  ]
  for(const [index,[label,value]] of metrics.entries()){
   const y=547+index*72
   rect(54,y-36,972,2,'#d1ddd4')
   text(label,540,y,27,muted)
   for(const [i,{stats}] of rows.entries()){
    text(stats.n?value(stats):'–',i?1025:55,y,36,i?dark:green,i?'right':'left',338)
   }
  }
  rect(54,1044,972,176,dark)
  text(duel.n?'맞대결   ·   확인된 '+duel.n+'경기':'맞대결 기록 없음',540,duel.n?1088:1132,26,'#c4e2d2')
  if(duel.n){
   text(rows[0].short+'  '+duel.w+'승',276,1155,33,light,'center',367)
   text(duel.d+'무',540,1155,36,gold)
   text(rows[1].short+'  '+duel.l+'승',804,1155,33,light,'center',367)
  }
  text('chukguchanggo.com',55,1284,29,green,'left')
  text('저장일  '+model.day,1026,1284,25,muted,'right',430,520)
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'))
 }
})()
