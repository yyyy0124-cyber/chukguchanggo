(()=>{
 const panel=document.getElementById('install34'),btn=panel.querySelector('button'),hint=panel.querySelector('p')
 const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
 panel.hidden=installed()
 let prompt
 window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();prompt=e;btn.hidden=false;hint.hidden=true
 })
 window.addEventListener('appinstalled',()=>panel.hidden=true)
 btn.onclick=async()=>{
  if(!prompt)return
  try{await prompt.prompt();await prompt.userChoice}finally{prompt=null;btn.hidden=true;hint.hidden=false}
 }
})()
