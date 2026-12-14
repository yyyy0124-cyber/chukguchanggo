(() => {
  'use strict'
  function setupShare(box, info) {
    const make = (tag,text) => {
      const node = document.createElement(tag)
      node.textContent = text
      return node
    }
    box.className = 'cc-sharebar'
    const copy = make('button','링크 복사')
    const share = make('button','SNS 공유')
    const note = make('small','')
    note.setAttribute('role','status')
    copy.type = share.type = 'button'
    box.append(share,copy,note)
    let manual
    const report = (action,type) => {
      if (typeof window.gtag==='function') window.gtag('event','social_action',{interaction:action,content_type:type})
    }
    async function run(native) {
      manual?.remove()
      note.textContent = ''
      const {url,title,type} = info()
      const target = new URL(url,location.origin)
      if (target.origin !== location.origin) return
      const via = native && typeof navigator.share==='function' ? 'device' : 'copy'
      target.searchParams.set('utm_source',via)
      target.searchParams.set('utm_medium','social')
      target.searchParams.set('utm_campaign','content_share')
      if (via==='device') {
        try {
          report('share_request',type)
          await navigator.share({title,url:target.href})
          return
        } catch(e) { if(e.name==='AbortError')return }
      }
      target.searchParams.set('utm_source','copy')
      try {
        await navigator.clipboard.writeText(target.href)
        note.textContent = native?'링크를 복사했어요. 카카오톡이나 SNS에 붙여넣으세요.':'링크를 복사했어요.'
        report('copy',type)
      } catch {
        note.textContent = '아래 주소를 선택해서 복사하세요.'
        manual = make('input','')
        manual.readOnly = true
        manual.setAttribute('aria-label','공유할 링크')
        manual.value = target.href
        box.append(manual)
        manual.select()
      }
    }
    share.onclick = () => run(true)
    copy.onclick = () => run(false)
  }
  const style = document.createElement('style')
  style.textContent = '.cc-sharebar{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0;align-items:center;justify-content:center}.cc-sharebar button{display:block;flex:1 1 110px;border:1px solid #a6c8bc;border-radius:12px;font:700 14px/1.4 system-ui,sans-serif;min-height:44px;padding:9px 12px;margin:0;background:#f0f7f3;color:#124f3b;cursor:pointer}.cc-sharebar button:first-child{background:#114936;color:white;border-color:#114936}.cc-sharebar small:not(:empty),.cc-sharebar input{flex:1 1 100%;font-size:13px;text-align:center;color:inherit;overflow-wrap:anywhere}.cc-sharebar small:empty{display:none}.cc-sharebar input{min-width:0;padding:10px;background:#fff;color:#112422}.cc-sharebar button:focus-visible{outline:3px solid #d19b12;outline-offset:2px}'
  document.head.append(style)
  if (document.getElementById('profile-share')) {
    window.ccSetupShare = setupShare
    return
  }
  const url = document.querySelector('link[rel=canonical]')?.href
  const main = document.querySelector('main')
  if (!url || !main || document.querySelector('.cc-sharebar')) return
  const box = document.createElement('div')
  const old = document.querySelector('article #copy')
  if (old) {
    old.after(box)
    old.hidden = true
  } else {
    const before = main.querySelector('nav.pick,.related-next,footer')
    if (before) before.before(box)
    else main.append(box)
  }
  setupShare(box,()=>({url,title:document.title,type:location.pathname.split('/')[1]}))
})()
