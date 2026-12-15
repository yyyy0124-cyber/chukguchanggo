// Run with node scripts/check-adsense.cjs. Static checks only.
// A passing result does not imply AdSense approval or crawler access.
const fs = require('node:fs')
const path = require('node:path')
function check(read) {
  const issues = []
  const codePages = [], manualUnits = []
  const origin = 'https://chukguchanggo.com/'
  const seller = 'pub-2139001800218485'
  const direct = 'google.com,' + seller + ',DIRECT,f08c47fec0942fa0'
  const lines = read('ads.txt').split(/\r?\n/).map(x=>x.split('#')[0].replace(/\s/g,''))
  if (!lines.includes(direct)) issues.push('Check the AdSense DIRECT record in ads.txt')
  if (!read('robots.txt').includes(origin+'sitemap.xml')) issues.push('Missing sitemap directive')
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
  if (!urls.includes(origin) || urls.length!==new Set(urls).size) issues.push('Missing homepage or duplicated sitemap URL')
  for (const url of urls) {
    if (!url.startsWith(origin) || /[?#\\]|\.\./.test(url)) {issues.push('Invalid URL '+url);continue}
    const slug = url.slice(origin.length)
    const filename = slug + (url.endsWith('/')?'index.html':url.endsWith('.html')?'':'.html')
    const html = read(filename).replace(/<!--[\s\S]*?-->/g,'')
    if (!html.includes('rel="canonical" href="'+url+'"')) issues.push('Page missing or wrong canonical '+filename)
    if (!html.includes('/privacy.html')) issues.push('No privacy link '+filename)
    if (/<meta[^>]+noindex/i.test(html)) issues.push('Noindex in sitemap '+filename)
    if (/광고 슬롯|애드센스 코드 삽입/.test(html)) issues.push('Ad placeholder '+filename)
    const tags = [...html.matchAll(/<script\b[^>]*googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*>/gi)]
    if (tags.length) codePages.push(filename)
    if (tags.length>1 || tags.some(m=>!m[0].includes('client=ca-'+seller) || m.index>html.indexOf('</head>'))) issues.push('Check AdSense code '+filename)
    if (/<ins\b[^>]*(?:adsbygoogle|data-ad-slot)/i.test(html)) manualUnits.push(filename)
    if ((tags.length || manualUnits.includes(filename)) && (/^tools\//.test(filename)||filename==='links.html')) issues.push('Review interactive placement '+filename)
  }
  if (!codePages.includes('index.html')) issues.push('Homepage AdSense code not found')
  for(const file of codePages){
    const html=read(file)
    const body=html.split('<main').slice(1).join('<main').split('</main>')[0]||''
    if(file!=='index.html'){
      if(!/<h1[ >]/i.test(body)||!/<h2[ >]/i.test(body))issues.push('Check article headings '+file)
      if(!/href="https:\/\/(?!chukguchanggo\.com)/i.test(body))issues.push('Review external references '+file)
      if(!html.includes('/about.html#editing'))issues.push('Missing editorial information '+file)
      if(/AI 생성/.test(body)&&!/(?:AI 생성|AI로 생성)/.test(body.replace(/<[^>]*>/g,'')))issues.push('Review AI disclosure '+file)
    }
    if(!html.includes('/site-frame.css')) issues.push('Missing control spacing styles '+file)
    if(!html.includes('/contact.html')) issues.push('No contact link '+file)
    if(/<ins\b[^>]*adsbygoogle/i.test(html)&&/<(?:nav|button|form)\b[^>]*>(?:(?!<\/(?:nav|button|form)>)[\s\S])*?<ins\b[^>]*adsbygoogle/i.test(html)) issues.push('Ad within a control '+file)
    if(/^(?:live|match|players|teams|transfer)\//.test(file)) issues.push('Review interactive page '+file)
  }
  if(!/Google AdSense/.test(read('privacy.html')))issues.push('Check privacy disclosure')
  return {pages:urls.length,codePages,manualUnits,issues}
}
const report = check(file=>{
  const target = path.resolve(__dirname,'..',file)
  return fs.existsSync(target)?fs.readFileSync(target,'utf8'):''
})
console.log(JSON.stringify(report,null,2))
if (report.issues.length) process.exitCode=1
