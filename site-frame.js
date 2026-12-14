(() => {
  'use strict'
  const root=document.documentElement
  const theme=()=>{
    try {
      const value=localStorage.getItem('theme')
      if(value==='light'||value==='dark')return value
    }catch{}
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'
  }
  root.dataset.theme=theme()
  document.addEventListener('DOMContentLoaded',()=>{
    const $=id=>document.getElementById(id)
    const menu=$('main-navigation')
    if(!menu)return
    const scroller=menu.querySelector('.cc-scroll')
    const reveal=()=>{
      const current=menu.querySelector('a[aria-current="page"]')
      if(!current)return
      const rect=current.getBoundingClientRect(),area=scroller.getBoundingClientRect()
      if(rect.left<area.left || rect.right>area.right)scroller.scrollLeft+=rect.left-area.left-(area.width-rect.width)/2
    }
    reveal()
    new MutationObserver(reveal).observe(menu,{attributes:true,subtree:true,attributeFilter:['aria-current']})
    window.addEventListener('resize',reveal)
    const home=document.body.classList.contains('cc-home')
    const sync=()=>{
      const mode=theme()
      if(home)window.applyTheme?.(mode)
      else root.dataset.theme=mode
      document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===mode)))
    }
    window.addEventListener('pageshow',e=>{if(e.persisted){sync();reveal()}})
    window.addEventListener('storage',e=>{if(e.key==='theme')sync()})
    if(home)return
    // Directory pages retain their native catalog filter and settings controls.
    if(!$('catalog-search')){
      const toggle=$('settings-toggle'),panel=$('settings-panel')
      const show=visible=>{panel.hidden=!visible;toggle.setAttribute('aria-expanded',String(visible))}
      toggle.onclick=()=>show(panel.hidden)
      panel.querySelectorAll('button').forEach(b=>{
        b.onclick=()=>{
          const mode=b.dataset.themeChoice
          root.dataset.theme=mode
          try{localStorage.setItem('theme',mode)}catch{}
          for(const el of panel.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b))
          show(false)
          toggle.focus()
        }
      })
      sync()
      document.addEventListener('click',e=>{if(!e.target.closest('.settings'))show(false)})
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){show(false);toggle.focus()}})
    }
    const input=$('gsearch'),out=$('gs-out'),wrap=$('gs-wrap')
    let index=null, pending=false
    const open=flag=>{out.hidden=!flag;input.setAttribute('aria-expanded',String(flag))}
    const draw=()=>{
      const q=input.value.trim()
      if(!q){open(false);return}
      const found=index?window.ccStories.search(q,index):[]
      out.replaceChildren()
      if(!found.length){
        const msg=document.createElement('p')
        msg.setAttribute('role','status')
        msg.textContent=pending?'검색 목록을 불러오고 있습니다.':index?'검색 결과가 없습니다. 다른 검색어를 입력하세요.':'검색 목록을 불러오지 못했어요. 다시 입력해 주세요.'
        out.append(msg)
      }
      found.forEach((item,i)=>{
        const row=document.createElement('div'),a=document.createElement('a')
        row.className='discovery-result'
        a.href=item.url
        const label=document.createElement('small'),title=document.createElement('strong')
        label.textContent=item.category||'축구창고'
        title.textContent=item.title
        a.append(label,title)
        a.addEventListener('click',()=>{
          if(typeof window.gtag==='function')window.gtag('event','search_result_click',{result_path:a.pathname,result_position:i+1})
        })
        row.append(a)
        out.append(row)
      })
      open(true)
    }
    async function load(){
      if(index||pending||!window.ccStories)return
      pending=true
      try{
        const response=await fetch('/discovery-index.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)})
        if(response.ok)index=window.ccStories.select(await response.json()).index
      }catch{}finally{
        pending=false
        if(input===document.activeElement)draw()
      }
    }
    input.addEventListener('focus',()=>{load();draw()})
    input.addEventListener('input',()=>{load();draw()})
    document.addEventListener('click',e=>{if(!wrap.contains(e.target))open(false)})
    wrap.addEventListener('focusout',e=>{if(!wrap.contains(e.relatedTarget))open(false)})
    wrap.addEventListener('keydown',e=>{
      if(e.isComposing || out.hidden)return
      const links=[...out.querySelectorAll('a')],i=links.indexOf(e.target)
      if(e.key==='Escape'){e.preventDefault();input.focus();open(false);return}
      if(!links.length)return
      if(e.key==='Enter'&&e.target===input){e.preventDefault();links[0].click()}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        const next=i+(e.key==='ArrowDown'?1:-1)
        if(next===-1||next===links.length)input.focus()
        else links[next<0?links.length-1:next].focus()
      }
    })
  })
})()
