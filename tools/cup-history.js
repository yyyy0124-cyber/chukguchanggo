(()=>{
const $=s=>document.querySelector(s), input=$('#lookup'), body=$('tbody'), rows=[...body.rows], sort=$('#order'), rank=[...document.querySelectorAll('[data-wins]')];
let wins='', oldFirst=false;
const normalize=t=>t.toLowerCase().replace(/fifa|afc|world cup|월드컵|아시안컵|개최국|우승국|우승팀|결승전|결승|년|[()]/g,' ').trim();
const track=action=>{if(typeof window.gtag==='function')window.gtag('event','cup_history',{interaction:action,cup:document.body.dataset.cup})};
function render(){
  const terms=normalize(input.value).split(/\s+/);
  let n=0;
  for(const r of rows){
    const haystack=([...r.cells].map(c=>c.textContent).join(' ')+' '+r.dataset.extra).toLowerCase();
    r.hidden=wins?r.dataset.champ!==wins:!terms.every(q=>haystack.includes(q));
    if(!r.hidden)n++;
  }
  rank.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wins===wins)));
  $('#search-status').textContent=(wins?wins+' 우승 · ':'')+n+'개 대회 / 전체 '+rows.length+'개';
  $('#none').hidden=n!==0;
  $('#finals').hidden=!n;
  const pictures=$('.share-images');
  if(pictures){pictures.replaceChildren();$('.share-status').textContent='';}
}
input.addEventListener('input',()=>{wins='';render()});
input.addEventListener('change',()=>{if(input.value.trim())track('search')});
$('#reset').onclick=()=>{input.value='';wins='';render();input.focus()};
sort.onclick=()=>{
  oldFirst=!oldFirst;
  [...body.rows].reverse().forEach(r=>body.append(r));
  sort.textContent=oldFirst?'최신순으로 ↓':'과거순으로 ↑';
  render();
};
for(const b of rank)b.onclick=()=>{
  input.value='';
  wins=wins===b.dataset.wins?'':b.dataset.wins;
  render();track('wins_filter');
  $('#results').focus({preventScroll:true});$('#results').scrollIntoView({block:'start'});
};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-image]'))track('image_click');
  if(e.target.closest('[data-copy]'))track('copy_click');
  if(e.target.closest('.more a'))track('related_click');
});
render();
})();