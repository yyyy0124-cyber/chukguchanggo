(()=>{'use strict';const home=document.getElementById('sg-home'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));if(!home)return;
const tools=document.getElementById('sg-tools-sec');const purpose=document.createElement('section');purpose.id='purpose-start';purpose.innerHTML='<h2>어떤 축구를 즐기러 오셨나요?</h2><div class="purpose-tabs" role="group" aria-label="이용 목적"><button data-purpose="watch" aria-pressed="true">경기 보기</button><button data-purpose="play" aria-pressed="false">함께 뛰기</button><button data-purpose="learn" aria-pressed="false">기록·전술 읽기</button></div><div id="purpose-links"></div>';home.insertBefore(purpose,tools);
function showStories(stories){
  const [item, second, third] = stories
  const lead = home.querySelector('.feature')
  if(!lead || !item || item.kind!=='brief' || !second || !third) return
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
const input=document.getElementById('gsearch'),box=document.getElementById('gs-out');input.placeholder='선수·경기·도구 검색';input.setAttribute('aria-label','선수, 경기 해설, 도구와 매거진 검색');input.setAttribute('aria-controls','gs-out');input.setAttribute('aria-expanded','false');let ready=false;
box.addEventListener('click',e=>{
  const a=e.target.closest('.discovery-result a')
  if(!a || typeof window.gtag!=='function')return
  const results=[...box.querySelectorAll('.discovery-result a')]
  window.gtag('event','search_result_click',{result_path:a.pathname,result_position:results.indexOf(a)+1})
})
function close(){box.hidden=true;input.setAttribute('aria-expanded','false');}window.gSearch=function(){const q=input.value.trim().toLocaleLowerCase();if(!q){close();return;}const found=window.ccStories.search(q,data);
box.innerHTML=found.map(x=>'<div class="discovery-result"><a href="'+x.url+'"><small>'+(x.kind==='tools'?'도구':x.kind==='brief'?'해설':x.kind==='player'?'선수':x.kind==='club'?'구단':'매거진')+' · '+esc(x.category)+'</small><strong>'+esc(x.title)+'</strong></a>'+(x.kind==='tools'?'<button data-search-save="'+esc(x.id)+'" aria-label="'+esc(x.title)+' 저장">'+(chosen.includes(x.id)?'저장됨':'저장')+'</button>':'')+'</div>').join('')||'<p>'+(ready?'검색 결과가 없습니다. 다른 검색어를 입력하세요.':'검색 목록을 불러오고 있습니다.')+'</p>';box.querySelectorAll('[data-search-save]').forEach(b=>b.addEventListener('click',()=>{toggle(b.dataset.searchSave);window.gSearch();}));box.hidden=false;input.setAttribute('aria-expanded','true');};window.gsKey=e=>{if(e.key==='Escape')close();if(e.key==='ArrowDown'&&!box.hidden){e.preventDefault();box.querySelector('a')?.focus();}if(e.key==='Enter'&&!e.isComposing&&!box.hidden){e.preventDefault();box.querySelector('a')?.click();}};box.addEventListener('keydown',e=>{const links=[...box.querySelectorAll('a,button')],i=links.indexOf(document.activeElement);if(e.key==='Escape'){close();input.focus();}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();links[(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length]?.focus();}});document.addEventListener('click',e=>{if(!e.target.closest('#gs-wrap'))close();});
fetch('/discovery-index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(items=>{const feed=window.ccStories.select(items);data=feed.index;ready=true;showStories(feed.stories);document.dispatchEvent(new CustomEvent("cc-home-briefs",{detail:feed.briefs}));saveList();if(input.value)window.gSearch();}).catch(()=>{ready=true;saveList();input.placeholder='검색 연결 실패 · 도구 목록을 이용하세요';});
document.getElementById('sg-sns-links')?.addEventListener('click',e=>{
  const channel=e.target.closest('a[data-channel]')?.dataset.channel
  if(channel && typeof window.gtag==='function')window.gtag('event','channel_click',{profile_channel:channel,placement:'home'})
})
})();