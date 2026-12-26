// The comparison image contains only the selected metrics and their sample sizes.
;(()=>{
'use strict'
const {href,cell}=window.ccCompare139
const colors=['#087052','#a3471d','#275f9d','#7650a1']
const light=['#7ae2b6','#ffae75','#96c7ff','#d4b3ff']
function draw({side,data,heading,view,rows}){
 const canvas=document.createElement('canvas')
 const width=1200,height=460+rows.length*82
 canvas.width=width;canvas.height=height
 const c=canvas.getContext('2d')
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function text(value,x,y,size,weight,color,max,align='left'){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
  c.font=weight+' '+size+'px '+getComputedStyle(document.body).fontFamily
  c.fillText(value,x,y,max)
 }
 const dark='#0a2420',fg='#132e29',muted='#50665f',paper='#fafaf6',yellow='#ffcb29'
 const column=(width-320)/side.length
 const at=i=>280+(i+.5)*column
 rect(0,0,width,height,paper)
 rect(0,0,width,319,dark)
 rect(0,0,width,10,yellow)
 const logo=document.querySelector('#cc-head .logo img')
 if(logo?.complete&&logo.naturalWidth&&new URL(logo.src).origin===location.origin){
  // Match the shared masthead: keep the crest and crop the small old tagline.
  c.save()
  c.beginPath()
  c.rect(46,37,230,51)
  c.rect(46,37,71,62)
  c.clip()
  c.drawImage(logo,46,37,230,62)
  c.restore()
 }else text('축구창고',46,70,40,850,'#fff',245)
 text('선수 비교',width-48,70,32,740,yellow,255,'right')
 text(heading+'  ·  '+(view.rate?'90분당':'누적'),46,145,43,820,'#fff',1100)
 side.forEach((p,i)=>{
  const max=column-18
  const scope=view.count?(p.appearancesOnly?'출전 ':'팀 ')+data[i].games.length+'경기':p.season.replace('/20','/')
  text(p.name,at(i),223,34,800,light[i],max,'center')
  text(scope,at(i),273,24,600,'#d6e5de',max,'center')
  rect(at(i)-column/2+6,311,column-12,8,light[i])
 })
 rows.forEach(([key,title],j)=>{
  const top=319+j*82
  rect(0,top,width,82,key==='points'?'#deede3':j%2?'#f1f4ee':paper)
  text(title,48,top+43,29,700,fg,214)
  data.forEach((s,i)=>{
   const sample=key==='rating'&&s.rated?' ('+s.rated+'경기)':''
   text(cell(s,key,view.rate)+sample,at(i),top+43,sample?26:33,780,colors[i],column-16,'center')
  })
 })
 const note=(view.rate?'골·도움·공격P는 90분 기준   ·   ':'')+'공격P = 골 + 도움   ·   — 기록 없음'
 text(note,48,height-97,24,620,muted,width-96)
 const dates=(view.count?data.flatMap(s=>s.games.map(g=>g.date)):side.map(p=>p.checked)).filter(Boolean).sort()
 const caption=dates.length?(view.count?'최근 경기 ':'기록 기준 ')+dates[0]+(dates[0]!==dates.at(-1)?' ~ '+dates.at(-1):''):''
 text(caption,48,height-47,24,550,muted,690)
 text('chukguchanggo.com',width-48,height-47,26,750,colors[0],364,'right')
 return canvas
}
function bind({state,track}){
 const el=id=>document.getElementById(id)
 const message=el('message'),manual=el('manual')
 const link=s=>new URL(href(s.side,s.view),location.origin).href
 async function copy(s){
  const url=link(s)
  try{
   await navigator.clipboard.writeText(url)
   if(s!==state())return
   message.textContent='비교 링크를 복사했어요.'
   manual.hidden=true
   track('copy')
  }catch{
   if(s!==state())return
   manual.value=url;manual.hidden=false;manual.focus();manual.select()
   message.textContent='이 주소를 복사해서 공유하세요.'
  }
 }
 async function output(share){
  const s=state()
  if(!s)return
  const text=s.side.map(p=>p.name).join(' · ')+' '+s.heading+' 비교'
  const title=text+' | 축구창고'
  const url=link(s)
  try{
   if(share&&!navigator.share)return copy(s)
   if(share&&!navigator.canShare){await navigator.share({title,url});return}
   await document.fonts?.ready
   if(state()!==s)return
   const blob=await new Promise(resolve=>draw(s).toBlob(resolve,'image/png'))
   if(state()!==s)return
   if(!blob)throw Error()
   const name='축구창고 '+text+'.png'
   if(share){
    const files=[new File([blob],name,{type:'image/png'})]
    await navigator.share(navigator.canShare({files})?{files,title,text,url}:{title,url})
    track('share')
   }else{
    const a=document.createElement('a')
    a.download=name
    a.href=URL.createObjectURL(blob)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    track('save')
   }
  }catch(e){
   if(e.name==='AbortError'||s!==state())return
   if(share)return copy(s)
   message.textContent='이미지를 저장하지 못했어요. 링크로 공유할 수 있어요.'
  }
 }
 el('copy').onclick=()=>{const s=state();if(s)copy(s)}
 el('save139').onclick=()=>output(false)
 el('share139').onclick=()=>output(true)
 el('share139').hidden=!navigator.share
}
window.ccExport139={bind}
})()
