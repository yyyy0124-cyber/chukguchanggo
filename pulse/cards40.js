(()=>{
 function render(v){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1350
  const ctx=canvas.getContext('2d'),green='#d6ff65',mint='#88ead0',white='#f3faf8'
  const bg=ctx.createLinearGradient(0,0,1050,1350)
  bg.addColorStop(0,'#115844');bg.addColorStop(.62,'#092723');bg.addColorStop(1,'#071612')
  ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1350)
  ctx.save();ctx.strokeStyle='#a1ffda18';ctx.lineWidth=3
  for(let i=0;i<15;i++){ctx.beginPath();ctx.arc(960,245,160+18*i,0,Math.PI*2);ctx.stroke()}
  ctx.restore()
  function text(value,y,size,color=white,x=540,align='center',w=910){
   ctx.textAlign=align;ctx.fillStyle=color
   ctx.font='800 '+size+'px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif'
   ctx.fillText(String(value??'–'),x,y,w)
  }
  text('축구창고',127,49,green,75,'left')
  text(v.kind,125,36,white,1005,'right',480)
  ctx.fillStyle='#b1ffde60';ctx.fillRect(75,174,930,2);ctx.fillRect(75,1174,930,2)
  text(v.sub,300,39,mint)
  text(v.title,490,v.other?86:119)
  text(v.big,725,v.other?165:86,green)
  text(v.other||v.club,894,v.other?86:65)
  text(v.line,1050,45)
  text('CHUKGUCHANGGO.COM',1260,35,mint,75,'left')
  text(v.day,1260,35,white,1005,'right',345)
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'))
 }
 window.ccExport40=async(button,v)=>{
  const blob=await render(v)
  const url=URL.createObjectURL(blob)
  const dialog=document.createElement('dialog')
  dialog.style.cssText='border:0;padding:12px;border-radius:18px;background:#102620;color:white;max-width:min(92vw,480px);max-height:94dvh;margin:auto'
  const img=new Image();img.src=url;img.alt=v.title+' '+v.big+' '+(v.other||v.club)
  img.style.cssText='display:block;width:100%;height:auto;max-height:72dvh;object-fit:contain;margin:auto;border-radius:10px'
  const row=document.createElement('div');row.style.cssText='margin-top:10px;display:flex;gap:6px;justify-content:center'
  dialog.append(img,row)
  function action(label,tag='button'){
   const a=document.createElement(tag);a.textContent=label
   a.style.cssText='cursor:pointer;background:#d6ff65;color:#112a24;min-height:42px;border:0;display:grid;place-items:center;padding:0 12px;border-radius:10px;font:700 14px system-ui;text-decoration:none'
   row.append(a);return a
  }
  const save=action('PNG 저장','a')
  save.href=url;save.download='축구창고_'+v.title+'_'+v.day+'.png'
  const send={files:[new File([blob],save.download,{type:blob.type})]}
  if(navigator.canShare?.(send))action('공유').onclick=()=>navigator.share(send).catch(()=>{})
  action('닫기').onclick=()=>dialog.close()
  dialog.onclose=()=>{setTimeout(()=>URL.revokeObjectURL(url),30000);dialog.remove();button.focus({preventScroll:true})}
  document.body.append(dialog);dialog.showModal()
 }
})()
