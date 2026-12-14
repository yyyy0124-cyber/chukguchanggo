(()=>{
const $=s=>document.querySelector(s), input=$('#lookup'), body=$('tbody'), rows=[...body.rows], sort=$('#order'), rank=[...document.querySelectorAll('[data-wins]')];
let wins='', oldFirst=false;
const normalize=t=>t.toLowerCase()
  .replace(/대한민국|한국대표팀|남한|korea/g,'한국')
  .replace(/아랍에미리트/g,'uae').replace(/오스트레일리아/g,'호주')
  .replace(/사우디아라비아/g,'사우디').replace(/남아프리카공화국/g,'남아공')
  .replace(/fifa|afc|world cup|월드컵|아시안컵|개최국|결승전|결승|년|[()]/g,' ').trim();
const matches=(team,q)=>normalize(team+' '+(team==='서독'?'독일':'')).includes(q);
const track=action=>{if(typeof window.gtag==='function')window.gtag('event','cup_history',{interaction:action,cup:document.body.dataset.cup})};
function render(){
  const query=normalize(input.value);
  const place=query.includes('준우승')?3:query.includes('우승')?1:0;
  const terms=query.replace(/(?:준)?우승(?:국|팀|횟수)?/g,' ').trim().split(/\s+/);
  let n=0;
  for(const r of rows){
    const haystack=normalize([...r.cells].map(c=>c.textContent).join(' ')+' '+r.dataset.extra);
    r.hidden=wins?r.dataset.champ!==wins:!terms.every(q=>place&&!/^\d+$/.test(q)?matches(r.cells[place].textContent,q):haystack.includes(q));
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