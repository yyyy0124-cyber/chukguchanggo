"""Verify cold mobile/desktop font loads with slow local assets, never the network."""
import asyncio
import base64
import os
import shutil
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from verify55 import path_for,root


async def serve(route):
    url=urlsplit(route.request.url)
    if url.netloc!='cc.test':
        return await route.abort()
    path=path_for(url.path)
    if path.is_dir():path=path/'index.html'
    if not path.is_relative_to(root) or not path.is_file():
        return await route.fulfill(status=404,body='')
    if path.suffix=='.woff2':
        await asyncio.sleep(.35)
    await route.fulfill(path=path)


async def check(browser,width,path,selector):
    # Each visit gets a new context to rule out a warmed browser cache.
    page=await browser.new_page(viewport={'width':width,'height':850},timezone_id='Asia/Seoul',
                                service_workers='block',reduced_motion='reduce')
    try:
        page.set_default_timeout(10000)
        await page.route('**/*',serve)
        await page.goto('https://cc.test'+path,wait_until='domcontentloaded')
        await page.locator(selector).first.wait_for()
        await page.evaluate('document.fonts.ready')
        if path=='/':
            # Real buttons inherit text and font from the match strip. A
            # button mounted on body gets native platform-specific styling.
            # Isolate the sample from first-visit overlays without losing CSS.
            await page.locator('#kr121').wait_for()
            await page.evaluate("""async () => {
              const dialog=document.createElement('dialog')
              dialog.style.cssText='margin:auto;padding:0;border:0;color:inherit;background:white'
              const box=document.createElement('div')
              box.className='krCard'
              box.style.width='300px'
              box.innerHTML='<button class="krMain"><span class="krInfo" id="sample132"><span class="krFirst"><strong>이한범</strong></span><span class="krMatch">클럽 브뤼헤</span></span></button>'
              dialog.append(box)
              document.querySelector('#kr121').append(dialog)
              dialog.showModal()
              box.getBoundingClientRect()
              await document.fonts.ready
            }""")
            sample=page.locator('#sample132')
            png=await sample.screenshot(animations='disabled')
            fringe,ink,example=await page.evaluate("""async raw=>{
              const im=new Image()
              im.src='data:image/png;base64,'+raw
              await im.decode()
              const canvas=document.createElement('canvas')
              canvas.width=im.width;canvas.height=im.height
              const ctx=canvas.getContext('2d')
              ctx.drawImage(im,0,0)
              const data=ctx.getImageData(0,0,im.width,im.height).data
              let n=0, ink=0, example=[]
              for(let i=0;i<data.length;i+=4){
                const [r,g,b]=data.subarray(i,i+3)
                if(Math.max(r,g,b)-Math.min(r,g,b)>55){
                  n++
                  if(example.length<6)example.push([r,g,b])
                }
                if(Math.max(r,g,b)<160)ink++
              }
              return [n,ink,example]
            }""",base64.b64encode(png).decode('ascii'))
            style=await sample.locator('strong,.krMatch').evaluate_all("""nodes=>nodes.map(n=>{
              const css=getComputedStyle(n)
              return [css.fontFamily,css.color,css.opacity]
            })""")
            assert ink>60 and fringe==0,(width,fringe,ink,style,example)
            await sample.evaluate("s=>{const d=s.closest('dialog');d.close();d.remove()}")
        if path=='/players/schedule/':
            assert 'Changgo' in await page.locator('.fx').first.evaluate('el=>getComputedStyle(el).fontFamily')
        if path=='/players/today/':
            assert 'Changgo' in await page.locator('#hub39').evaluate('el=>getComputedStyle(el).fontFamily')
        # A computed font stack alone cannot tell us if the glyphs were drawn
        # with a fallback. Chromium exposes the face actually used for each node.
        cdp=await page.context.new_cdp_session(page)
        await cdp.send('DOM.enable')
        await cdp.send('CSS.enable')
        doc=await cdp.send('DOM.getDocument')
        node=await cdp.send('DOM.querySelector',{'nodeId':doc['root']['nodeId'],'selector':selector})
        rendered=await cdp.send('CSS.getPlatformFontsForNode',node)
        fonts=rendered['fonts']
        assert fonts and all(f['isCustomFont'] for f in fonts),(path,width,selector,fonts)
        if path=='/players/lee-han-beom/':
            assert '이한범' in await page.locator(selector).first.inner_text()
        assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(path,width)
    finally:
        await page.close()


async def run():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        for path,selector in [('/', '#focus24 .person42 .name42 strong'),
                              ('/players/lee-han-beom/', '.pf-info h1'),
                              ('/players/today/', '#hub39 .nav39 a'),
                              ('/players/schedule/', '.fx-help summary')]:
            await asyncio.gather(*(check(browser,width,path,selector) for width in [390,1366]))
        await browser.close()
    print('Cold font loads passed on 4 pages at mobile and desktop widths.')


if __name__=='__main__':asyncio.run(run())
