(()=>{
const list=[],get=id=>document.getElementById(id);
function draw(){
 const n=list.length,hits=list.filter(Boolean).length;
 get('counts').textContent=n?'관찰 '+n+'회 중 해당 '+hits+'회 ('+Math.round(hits*100/n)+'%)':'기록한 장면이 없습니다.';
 get('ratio').value=n?hits/n:0;
 get('undo').disabled=!n;
}
get('yes').onclick=()=>{list.push(true);draw()};
get('no').onclick=()=>{list.push(false);draw()};
get('undo').onclick=()=>{list.pop();draw()};
draw();
})();