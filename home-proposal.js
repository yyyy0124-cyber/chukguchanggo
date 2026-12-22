(()=>{'use strict';const home=document.getElementById('sg-home'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));if(!home)return;
const tools=document.getElementById('sg-tools-sec');const purpose=document.createElement('section');purpose.id='purpose-start';purpose.innerHTML='<h2>어떤 축구를 즐기러 오셨나요?</h2><div class="purpose-tabs" role="group" aria-label="이용 목적"><button data-purpose="watch" aria-pressed="true">경기 보기</button><button data-purpose="play" aria-pressed="false">함께 뛰기</button><button data-purpose="learn" aria-pressed="false">기록·전술 읽기</button></div><div id="purpose-links"></div>';home.insertBefore(purpose,tools);
function showStories(stories){
  const [item, second, third] = stories
  const lead = home.querySelector('.feature')
  if(!lead || !item || item.kind!=='brief' || !second || !third) return false
  lead.href = item.url
  const date=document.createElement('time')
  date.dateTime=item.date
  date.textContent='　/　'+item.date.replaceAll('-','.')
  lead.querySelector('.label21').replaceChildren(item.category || '경기 해설',date)
  lead.querySelector('strong').textContent = item.short || item.title
  const deck = lead.querySelector('.sub21')
  deck.textContent = item.deck || item.desc || ''
  deck.hidden = !deck.textContent
  window.ccStories.paint(document.getElementById('press-daily'),third)
  window.ccStories.paint(document.getElementById('press-kl'),second)
  const live=home.querySelector('#storyStatus42')
  if(live)live.textContent=lead.querySelector('strong').textContent
  return true
}
const choices={watch:[['/tools/kickoff/','한국시간 확인','현지 날짜와 시각 변환'],['/mag/ucl/','챔스 진출 규칙','순위별 다음 상대 확인'],['/mag/kleague/','직관 준비','예매부터 입장·귀가까지']],play:[['/tools/futsal-split/','팀 나누기','명단 배정과 대관비 정산'],['/tools/boot-size/','축구화 사이즈','실측과 US·UK·EU 표 비교'],['/tools/dues-calc/','회비 정산','이번 달 수입과 지출 계산']],learn:[['/mag/xg/','xG 읽기','기회의 질과 결과 구분'],['/tools/formation/','포메이션 보기','선수의 기본 배치 확인'],['/mag/glossary/','축구 용어','장면으로 이해하는 전술 표현']]};
function purposeRender(key){document.getElementById('purpose-links').innerHTML=choices[key].map(([u,t,d])=>'<a href="'+u+'"><strong>'+t+' <span aria-hidden="true">↗</span></strong><small>'+d+'</small></a>').join('');purpose.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.purpose===key)));}purpose.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>purposeRender(b.dataset.purpose)));purposeRender('watch');
const saved=document.createElement('section');saved.hidden=true;saved.id='saved-tools';saved.innerHTML='<div class="saved-heading"><h2>저장한 도구</h2><button id="clear-saved" hidden>모두 지우기</button></div><p class="saved-hint">이 브라우저에만 저장됩니다. 아래 도구의 저장 버튼을 눌러 보세요.</p><div id="saved-list"></div><p id="save-status" role="status"></p>';tools.prepend(saved);
let data=[],chosen=[];const key='sg-saved-tools-v1';try{const raw=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(raw))chosen=raw.filter(x=>typeof x==='string').slice(0,63);}catch{}
function saveList(){const valid=chosen.map(id=>data.find(x=>x.kind==='tools'&&x.id===id)).filter(Boolean);document.getElementById('saved-list').innerHTML=valid.length?valid.map(x=>'<div><a href="'+x.url+'">'+esc(x.title)+'</a><button type="button" data-remove="'+esc(x.id)+'" aria-label="'+esc(x.title)+' 저장 해제">×</button></div>').join(''):'<p class="saved-empty">아직 저장한 도구가 없습니다.</p>';saved.hidden=!valid.length;document.getElementById('clear-saved').hidden=!valid.length;document.querySelectorAll('[data-save]').forEach(b=>{const yes=chosen.includes(b.dataset.save);b.setAttribute('aria-pressed',String(yes));b.textContent=yes?'저장됨':'저장';});document.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',()=>toggle(b.dataset.remove)));}
function persist(){try{localStorage.setItem(key,JSON.stringify(chosen));document.getElementById('save-status').textContent='저장 목록을 변경했습니다.';}catch{document.getElementById('save-status').textContent='이 브라우저에서는 저장할 수 없습니다. 현재 화면에서만 유지됩니다.';}saveList();}
function toggle(id){if(chosen.includes(id))chosen=chosen.filter(x=>x!==id);else chosen.push(id);persist();}
document.getElementById('clear-saved').addEventListener('click',()=>{chosen=[];persist();});
document.querySelectorAll('#sg-tools-grid>.edition-tool').forEach(a=>{let id=a.getAttribute('href').replace(/^#|^\/tools\//g,'').replace(/\/$/,'');let wrap=document.createElement('div');wrap.className='saved-tool-card';a.before(wrap);wrap.append(a);let button=document.createElement('button');button.type='button';button.className='save-tool';button.dataset.save=id;button.setAttribute('aria-label',a.querySelector('strong').textContent+' 저장');button.setAttribute('aria-pressed','false');button.textContent='저장';button.addEventListener('click',()=>toggle(id));wrap.append(button);});
const input=document.getElementById('gsearch')
window.ccSearchTools={has:id=>chosen.includes(id),toggle}
const press=home.querySelector('#lead42 .press')
const wait=press.querySelector('.pending100'),retry=wait.querySelector('button'),hint=wait.querySelector('span')
const initialPlaceholder=input.placeholder
// Keep only the current tab's three validated headlines for a short trip away from home.
const coverKey='cc-home-headlines-121'
const kstDay=ms=>Math.floor((ms+32400000)/86400000)
function restoreCover(){
  try{
    if(performance.getEntriesByType('navigation')[0]?.type==='reload')return false
    const {at,stories}=JSON.parse(sessionStorage.getItem(coverKey)||'{}')
    const now=Date.now()
    if(!Number.isFinite(at)||now<at||now-at>180000||kstDay(now)!==kstDay(at))return false
    if(!Array.isArray(stories)||stories.length!==3||stories.some(x=>!x||Object.values(x).some(v=>typeof v!=='string')))return false
    const {index}=window.ccStories.select(stories)
    return index.length===3&&showStories(index)
  }catch{return false}
}
function rememberCover(stories){
  try{
    const fields=['kind','id','type','matchId','title','date','short','category','desc','deck','url']
    const rows=stories.slice(0,3).map(x=>Object.fromEntries(fields.filter(k=>typeof x[k]==='string'||(k==='matchId'&&Number.isSafeInteger(x[k]))).map(k=>[k,String(x[k])])))
    sessionStorage.setItem(coverKey,JSON.stringify({at:Date.now(),stories:rows}))
  }catch{}
}
function loadCover(force=false){
  wait.hidden=!force&&restoreCover()
  press.dataset.cover=wait.hidden?'ready':'pending'
  press.setAttribute('aria-busy','true')
  retry.hidden=true
  hint.textContent='최신 해설을 불러오는 중…'
  window.ccSearchLoading=Promise.resolve().then(()=>window.ccIndex55(force)).then(items=>{
    const feed=window.ccStories.select(items)
    data=feed.index;window.ccSearchIndex=data
    window.ALLT=data.filter(x=>x.kind==='tools'&&/^[a-z0-9-]+$/.test(x.id)).map(x=>[x.id,'',esc(x.title)])
    if(items.saved100||!showStories(feed.stories))throw Error('cover')
    input.placeholder=initialPlaceholder
    press.dataset.cover='ready'
    rememberCover(feed.stories)
    wait.remove()
    document.dispatchEvent(new CustomEvent('cc-home-briefs',{detail:feed.briefs}))
    if(force&&press.contains(document.activeElement))press.querySelector('.feature').focus({preventScroll:true})
  }).catch(()=>{
    wait.hidden=false
    press.dataset.cover='error'
    hint.textContent='최신 해설을 확인하지 못했어요.'
    retry.hidden=false
    if(!window.ccSearchIndex)input.placeholder='검색 연결 실패 · 도구 목록을 이용하세요'
  }).finally(()=>{press.setAttribute('aria-busy','false');saveList()})
}
retry.onclick=()=>loadCover(true)
addEventListener('online',()=>{if(press.dataset.cover==='error')loadCover(true)})
loadCover()
document.getElementById('sg-sns-links')?.addEventListener('click',e=>{
  const channel=e.target.closest('a[data-channel]')?.dataset.channel
  if(channel && typeof window.gtag==='function')window.gtag('event','channel_click',{profile_channel:channel,placement:'home'})
})
})();
