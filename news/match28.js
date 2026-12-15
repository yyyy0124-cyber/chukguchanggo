(()=>{
 const article=document.querySelector('article')
 if(!article)return
 const score=article.querySelector('.final')
 for(const club of article.querySelectorAll('.final>b,.score>div>span')){
  if(window.ccMark)club.insertAdjacentHTML('afterbegin',(ccMark.match||ccMark)(club.textContent.trim()))
 }
 if(score){
  const panel=score.parentElement
  let prev=0
  for(const goal of panel.querySelectorAll('.goal')){
   const home=Number.parseInt(goal.querySelector('b').textContent,10)
   goal.classList.add(home>prev?'left28':'right28')
   prev=home
  }
  article.querySelector('header figure')?.after(panel)
 }
 const heading=article.querySelector('h1').textContent
 const nav=article.querySelector('.match-links')
 if(!nav)return
 const show=(path,label)=>{
   if([...document.querySelectorAll('main a')].some(a=>a.getAttribute('href')===path))return
   const a=document.createElement('a')
   a.href=path;a.textContent=label+' →';nav.append(a)
 }
 const load=url=>fetch(url,{signal:AbortSignal.timeout(7000)}).then(r=>r.ok?r.json():null)
 load('/players/overseas.json').then(data=>{
  for(const p of data?.players||[]){
   if(/^[a-z-]+$/.test(p.id)&&heading.includes(p.name))show('/players/'+p.id+'/',p.name+' 기록·일정')
  }
 }).catch(()=>{})
 load('/discovery-index.json').then(data=>{
  const items=data.filter(x=>x.kind==='brief'&&/^\/news\/\d{4}-\d\d-\d\d\/$/.test(x.url)&&x.url!==location.pathname.replace(/index\.html$/,''))
  const related=items.find(x=>x.category&&x.category===data.find(d=>d.url===location.pathname)?.category)||items[0]
  if(related)show(related.url,related.short||related.title)
 }).catch(()=>{})
})()
