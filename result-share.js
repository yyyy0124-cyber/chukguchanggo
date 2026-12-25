(()=>{'use strict';
const result=document.querySelector('#tool-result,#result,#pitch,#summary'),lookup=document.querySelector('#lookup');
if(!result&&!lookup)return;
const title=document.querySelector('h1').textContent,form=document.querySelector('main form, .tool-panel form')||document.querySelector('form'),canonical=document.querySelector('link[rel=canonical]')?.href||location.href;
document.getElementById('copy-result')?.remove();
const box=document.createElement('section');box.className='result-share';box.hidden=true;
box.innerHTML='<div class="share-buttons"><button type="button" data-copy>결과 복사</button><button type="button" data-image>이미지 만들기</button></div><p class="share-status" role="status"></p><div class="share-images"></div>';
(result||document.querySelector('table')).after(box);
const status=box.querySelector('.share-status'),images=box.querySelector('.share-images');let urls=[];
function clear(){revision++;urls.forEach(URL.revokeObjectURL);urls=[];images.replaceChildren();status.textContent='';}
function available(){return lookup?true:!result.hidden&&result.dataset.export!=='error'&&!!(result.textContent.trim()||result.tagName==='CANVAS');}
function update(){
 const show=available()
 box.hidden=!show
 if(!show||images.childElementCount)clear()
}
if(result)new MutationObserver(update).observe(result,{attributes:true,childList:true,subtree:true,characterData:true});
lookup?.addEventListener('input',update);form?.addEventListener('input',()=>{box.hidden=true;clear();});
function inputs(){return [...(form?.querySelectorAll('input,select,textarea')||[])].filter(e=>!['submit','button','hidden','checkbox','radio'].includes(e.type)).map(e=>{const label=e.labels?.[0];return (label?.childNodes[0]?.textContent.trim()||e.name||e.id)+': '+(e.tagName==='SELECT'?e.selectedOptions[0]?.textContent:e.value);}).join('\n');}
function output(){if(result?.id==='summary')return [...result.querySelectorAll('#history li')].map(x=>x.textContent).join('\n');if(lookup)return [...document.querySelectorAll('table tr')].filter(r=>!r.hidden).map(r=>[...r.cells].map(c=>c.textContent.trim()).join(' · ')).join('\n');if(result.tagName==='CANVAS')return '선수 배치는 함께 저장한 라인업 이미지를 확인하세요.';if(result.querySelector('.pitch'))return '포메이션 '+(form.elements.namedItem('shape')?.value||'')+' · 골키퍼 별도 · 위쪽으로 공격';return result.innerText.trim();}
function snapshot(){return title+'\n\n'+(inputs()?'입력 조건\n'+inputs()+'\n\n':'')+output()+'\n\n축구창고\n'+canonical;}
box.querySelector('[data-copy]').addEventListener('click',async()=>{const text=snapshot();try{await navigator.clipboard.writeText(text);status.textContent='입력 조건과 결과를 복사했습니다.';}catch{const area=document.createElement('textarea');area.value=text;area.setAttribute('aria-label','복사할 결과');area.readOnly=true;images.replaceChildren(area);area.focus();area.select();status.textContent='자동 복사가 차단됐습니다. 선택된 내용을 직접 복사하세요.';}});
// 4:5 cards keep a stable header, readable result and the canonical tool address.
let revision=0
function wrap(ctx,text,width){
 const lines=[]
 for(const para of text.split(/\n+/)){
  let line=''
  for(const word of para.trim().split(/\s+/)){
   if(line&&ctx.measureText(line+' '+word).width>width){lines.push(line);line=''}
   if(line)line+=' '
   for(const ch of word){
    if(line&&ctx.measureText(line+ch).width>width){lines.push(line);line=''}
    line+=ch
   }
  }
  if(line)lines.push(line)
 }
 return lines
}
function card(text,conditions,art){
 const canvas=document.createElement('canvas')
 canvas.width=1080;canvas.height=1350
 const c=canvas.getContext('2d')
 const font=(weight,size)=>{c.font=weight+' '+size+'px "Pretendard Variable", "Malgun Gothic", sans-serif'}
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const print=(s,x,y,col,max=926)=>{c.fillStyle=col;c.fillText(s,x,y,max)}
 const green='#082a24', gold='#ffc534', paper='#f6f7ef'
 const rows=[]
 function block(str,kind,size,weight,gap){
  for(const paragraph of str.split(/\n+/)){
   font(weight,size)
   const width=c.measureText(paragraph.trim()).width
   // Keep a trailing unit or size together with its value when the row just misses.
   const fit=width>876&&width<=1070?Math.floor(size*876/width):size
   font(weight,fit)
   for(const line of wrap(c,paragraph,876))rows.push({line,kind,size:fit,weight,gap})
  }
 }
 if(!art){
  const [headline,...rest]=text.trim().split(/\n+/)
  const time=location.pathname==='/tools/kickoff/'&&rest.length
  const short=text.length<=65
  block(headline,'main',time?40:short?64:49,800,time?62:short?85:69)
  if(time)block(rest.shift(),'main',56,800,85)
  block(rest.join('\n'),'body',short?40:35,570,short?65:51)
  if(conditions.trim()){
   block('입력 조건','label',31,760,102)
   block(conditions,'input',short?38:33,540,short?62:51)
  }
 }
 const pages=[[]]
 let y=0
 for(let i=0;i<rows.length;i++){
  const row=rows[i]
  const space=row.gap+(row.kind==='label'?(rows[i+1]?.gap||0):0)
  if(y+space>850){pages.push([]);y=0}
  y+=row.gap
  pages.at(-1).push({...row,y})
 }
 return pages.map((page,i)=>{
  rect(green,0,0,1080,1350)
  c.strokeStyle='#1b5043';c.lineWidth=4
  c.beginPath();c.arc(1005,5,245,0,Math.PI*2);c.stroke()
  c.strokeRect(812,-100,370,345)
  font(900,44)
  print('축구',68,103,'white')
  print('창고',68+c.measureText('축구').width,103,gold)
  c.textAlign='right';font(650,30)
  print(art?'이미지':pages.length>1?(i+1)+' / '+pages.length:'결과',1009,99,'#e5f2ea')
  c.textAlign='left';font(820,59)
  print(title,68,215,'white')
  rect(gold,66,270,948,10)
  rect(paper,66,280,948,912)
  if(art){
   const scale=Math.min(948/art.width,912/art.height)
   const w=art.width*scale,h=art.height*scale
   rect(green,66,280,948,912)
   c.drawImage(art,(1080-w)/2,280+(912-h)/2,w,h)
  }else{
   const total=page.at(-1)?.y||0
   const divider=page.findIndex(r=>r.kind==='label')
   const breathing=Math.max(0,850-total)
   const inputGap=divider>0?Math.round(breathing*.56):0
   let offset=Math.round((breathing-inputGap)*.46)
   for(const r of page){
    if(r.kind==='label'){
     offset+=inputGap
     if(divider>0)rect('#c4d6cb',102,300+r.y+offset-64,876,2)
    }
    font(r.weight,r.size)
    print(r.line,102,300+r.y+offset,r.kind==='main'?green:r.kind==='label'?'#00694a':r.kind==='input'?'#45635a':'#193f32',876)
   }
  }
  font(600,32)
  print(new URL(canonical).host+new URL(canonical).pathname,68,1287,'#e4eee6')
  const copy=document.createElement('canvas')
  copy.width=canvas.width;copy.height=canvas.height
  copy.getContext('2d').drawImage(canvas,0,0)
  return copy
 })
}
async function addImage(canvas,label,token){
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG')
 if(token!==revision)return
 const url=URL.createObjectURL(blob)
 urls.push(url)
 const a=document.createElement('a'),img=document.createElement('img'),actions=document.createElement('div')
 a.href=url;a.download=title+'-'+label+'.png';a.textContent=label+' PNG 저장'
 img.src=url;img.alt=title+' '+label+' 저장 미리보기'
 actions.className='card-actions'
 actions.append(a)
 if(navigator.share&&navigator.canShare&&typeof File==='function'){
  const files=[new File([blob],a.download,{type:blob.type})]
  try{
   if(navigator.canShare({files})){
    const share=document.createElement('button')
    share.type='button';share.textContent='이미지 공유'
    share.setAttribute('aria-label',label+' 이미지 공유')
    share.onclick=async()=>{
     try{await navigator.share({files})}
     catch(e){if(e.name!=='AbortError')status.textContent='PNG를 저장한 뒤 직접 첨부해 주세요.'}
    }
    actions.append(share)
   }
  }catch{}
 }
 images.append(img,actions)
}
function visual(){const pitch=result?.querySelector('.pitch'),shirt=result?.querySelector('.shirt');if(!pitch&&!shirt)return null;const c=document.createElement('canvas');c.width=900;c.height=1100;const g=c.getContext('2d');g.fillStyle=pitch?'#174d35':'#f3f4ef';g.fillRect(0,0,900,1100);g.textAlign='center';g.font='bold 32px sans-serif';g.fillStyle=pitch?'#fff':'#202420';g.fillText(title,450,65);if(pitch){g.strokeStyle='#d5e6ce';g.lineWidth=3;g.strokeRect(40,140,820,830);g.beginPath();g.moveTo(40,555);g.lineTo(860,555);g.stroke();g.beginPath();g.arc(450,555,80,0,Math.PI*2);g.stroke();const rows=[...pitch.children];rows.forEach((r,i)=>{[...r.children].forEach((n,j)=>{let x=900*(j+1)/(r.children.length+1),y=215+i*650/(rows.length-1);g.fillStyle='#ead04b';g.beginPath();g.arc(x,y,30,0,Math.PI*2);g.fill();g.fillStyle='#202420';g.font='22px sans-serif';g.fillText(n.textContent==='GK'?'GK':String(i+1),x,y+8);})});g.fillStyle='#fff';g.font='24px sans-serif';g.fillText('↑ 공격 방향 · '+form.elements.namedItem('shape').value,450,115);}else{g.fillStyle=getComputedStyle(shirt).backgroundColor;g.fillRect(220,220,460,600);g.fillRect(110,220,680,180);g.fillStyle=getComputedStyle(shirt).color;g.font='bold 44px sans-serif';g.fillText(shirt.querySelector('p').textContent,450,350,430);g.font='bold 160px sans-serif';g.fillText(shirt.querySelector('strong').textContent,450,580,420);}g.fillStyle=pitch?'#fff':'#202420';g.font='23px sans-serif';g.fillText('축구창고 · chukguchanggo.com',450,1045);return c;}
box.querySelector('[data-image]').addEventListener('click',async e=>{
 clear()
 const token=revision,button=e.currentTarget
 button.disabled=true
 try{
  await document.fonts.ready
  if(token!==revision||!available())return
  const lineup=result?.tagName==='CANVAS'
  const art=lineup?result:visual()
  if(art)await addImage(card('','',art)[0],lineup?'라인업':'그림',token)
  if(!lineup){
   const pages=card(output(),inputs())
   for(const [i,page] of pages.entries()){
    if(token!==revision)return
    await addImage(page,'결과 '+(i+1),token)
   }
  }
  if(token===revision)status.textContent='미리보기를 확인하고 PNG를 저장하세요. 휴대폰에서는 이미지를 길게 눌러도 돼요.'
 }catch{
  if(token===revision)status.textContent='이미지를 만들지 못했어요. 결과 복사를 이용해 주세요.'
 }finally{button.disabled=false}
})
window.addEventListener('pagehide',e=>{if(!e.persisted)clear()})
update()
})();
