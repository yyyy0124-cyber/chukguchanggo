(()=>{
 'use strict'
 const endpoint='https://chukguchanggo-f1e56-default-rtdb.asia-southeast1.firebasedatabase.app/pcmt/'
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
 const set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
 const clean=t=>typeof t==='string'&&t.trim().length&&t.length<=160&&!/(https?:|www\.|[\u0000-\u001F]|텔레그램|카톡문의|무료픽|카지노|토토사이트)/i.test(t)
 window.ccRoom=(fans,id,labels,kick)=>{
  if(!/^(?:\d+|po[12])$/.test(id))return
  const key='cc.vote34.'+id,base=endpoint+'g34_'+id+'.json'
  const votes=fans.querySelector('#vote34'),chat=fans.querySelector('#chat34'),details=fans.querySelector('details')
  const request=async data=>{
   const r=await fetch(base+(data?'':'?orderBy=%22%24key%22&limitToLast=1000'),{method:data?'POST':'GET',body:data?JSON.stringify({n:'ㅇㅇ',t:data,ip:'',d:{'.sv':'timestamp'}}):undefined,cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(8500)})
   if(!r.ok)throw Error()
   return r.json()
  }
  const time=d=>new Date(d).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
  const prefix='승부예측 · '
  let busy=false,loading=false,choice=get(key),counts=[0,0,0],messages=[],connected=false,capped=false
  votes.innerHTML='<div class="filters34"></div><small role="status">투표를 불러오는 중입니다.</small>'
  const status=votes.querySelector('small')
  const buttons=labels.map((label,i)=>{
   const b=document.createElement('button');b.type='button'
   b.onclick=async()=>{
    if(busy||choice!==null||Date.now()>=kick)return
    busy=true;render()
    try{
     const result=await request(prefix+i)
     if(!result?.name)throw Error()
     choice=String(i);set(key,choice);counts[i]++;connected=true
    }catch{status.textContent='투표를 전송하지 못했습니다. 잠시 후 다시 시도하세요.';busy=false;render(true);return}
    busy=false;render();load()
   }
   votes.firstChild.append(b);return b
  })
  chat.innerHTML='<ul></ul><form><input required maxlength="160" aria-label="응원 댓글" placeholder="응원 한마디 남기기"><button class="action34">등록</button></form><small role="status">공개 댓글입니다. 개인정보와 링크는 남기지 마세요.</small>'
  const form=chat.querySelector('form'),field=form.querySelector('input'),notice=chat.querySelector('small'),ul=chat.querySelector('ul')
  function render(keep=false){
   const lock=Date.now()>=kick,total=counts.reduce((s,x)=>s+x,0)
   buttons.forEach((b,i)=>{
    b.disabled=busy||lock||choice!==null||!connected
    b.setAttribute('aria-pressed',choice===String(i))
    b.textContent=labels[i]+(connected?' · '+counts[i]+'표':'')
   })
   if(!keep)status.textContent=connected?(lock?'투표 마감':choice!==null?'내 선택 · '+labels[Number(choice)]:'승부예측 · 킥오프 전 기기당 한 번')+'　'+total+'표'+(capped?' · 최근 활동 1,000건 기준':''):'응원방 연결을 확인하고 있습니다.'
   if(!details.open)return
   ul.replaceChildren()
   for(const m of messages.slice(-40).reverse()){
    const li=document.createElement('li'),when=document.createElement('small')
    when.textContent='익명 · '+time(m.d)
    li.append(when,document.createTextNode(m.t));ul.append(li)
   }
   if(!ul.children.length)ul.textContent=connected?'첫 응원 댓글을 남겨보세요.':'댓글을 불러오는 중입니다.'
  }
  async function load(){
   if(loading||busy||document.hidden)return
   loading=true
   try{
    const rows=Object.values(await request()||{}).filter(m=>m&&Number.isFinite(m.d)&&clean(m.t)).sort((x,y)=>x.d-y.d)
    if(busy)return
    capped=rows.length>=1000;counts=[0,0,0];messages=[]
    for(const m of rows){
     if(m.t.startsWith(prefix)){
      const i=m.t.slice(prefix.length)
      if(/^[012]$/.test(i)&&(!kick||m.d<kick))counts[Number(i)]++
     }else messages.push(m)
    }
    connected=true;render()
   }catch{
    status.textContent='응원방에 연결하지 못했습니다. 잠시 후 다시 시도하세요.'
    if(!connected)ul.textContent='댓글을 불러오지 못했습니다.'
   }finally{loading=false}
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   const text=field.value.trim()
   if(busy)return
   if(!clean(text)||text.startsWith(prefix)){notice.textContent='링크 없이 응원 문구를 입력하세요.';return}
   if(Date.now()-Number(get('cc.lastCheer34'))<12000){notice.textContent='댓글은 12초 간격으로 등록할 수 있어요.';return}
   busy=true;field.disabled=true;form.querySelector('button').disabled=true
   try{
    const result=await request(text)
    if(!result?.name)throw Error()
    set('cc.lastCheer34',Date.now());field.value='';notice.textContent='댓글을 등록했습니다.'
   }catch{notice.textContent='댓글을 전송하지 못했습니다. 잠시 후 다시 시도하세요.'}
   finally{busy=false;field.disabled=false;form.querySelector('button').disabled=false;load()}
  }
  details.ontoggle=()=>{if(details.open){render();load()}}
  document.addEventListener('visibilitychange',load)
  setInterval(()=>{if(details.open||!connected)load();if(connected&&Date.now()>=kick&&!buttons[0].disabled)render()},20000)
  render();load()
 }
})()
