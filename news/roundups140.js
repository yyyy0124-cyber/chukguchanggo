// The record book owns the canonical articles. Leave the directory link
// usable if the feed is missing, offline or results are hidden.
;(()=>{
 const box=document.querySelector('#roundups140')
 if(!box)return
 const home=box.firstElementChild
 let rows=[]
 function draw(){
  box.replaceChildren(home)
  try{if(JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on)return}catch{return}
  for(const kind of ['week','month']){
   const row=rows.find(x=>x.kind===kind&&/^\/records\/roundups\/(?:week\/\d{4}-\d\d-\d\d|month\/\d{4}-\d\d)\/$/.test(x.url))
   if(!row)continue
   const link=document.createElement('a'),period=document.createElement('small')
   link.href=row.url
   period.textContent=row.period+' · '+(kind==='week'?'주간':'월간')
   link.append(period,row.title)
   box.append(link)
  }
 }
 document.addEventListener('cc-spoiler',draw)
 addEventListener('pageshow',draw)
 addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')draw()})
 fetch('/records/roundups/articles140.json',{cache:'no-cache',signal:AbortSignal.timeout(6000)})
  .then(r=>r.ok?r.json():[]).then(data=>{if(Array.isArray(data)){rows=data;draw()}}).catch(()=>{})
})()
