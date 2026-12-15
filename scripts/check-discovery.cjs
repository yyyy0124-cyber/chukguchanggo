// Static checks for canonical and discovery data. These cannot establish indexation.
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const domain='https://chukguchanggo.com'
const pages=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
const seen=new Map(),problems=[]
for(const page of pages){
 const route=new URL(page).pathname,file=route.slice(1)+(route.endsWith('/')?'index.html':route.endsWith('.html')?'':'.html')
 const html=read(file),head=html.split('</head>')[0]
 if(!head.includes('rel="canonical" href="'+page+'"')||/noindex/i.test(head))problems.push('Check canonical and robots '+page)
 for(const [label,value] of [['title',head.match(/<title>(.*?)<\/title>/i)?.[1]],['description',head.match(/<meta name="description" content="([^"]+)"/i)?.[1]]]){
  const k=label+':'+value
  if(!value?.trim()||seen.has(k))problems.push('Missing or repeated '+label+' '+page+' '+(seen.get(k)||''))
  seen.set(k,page)
 }
 for(const item of head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
  try{
   const data=JSON.parse(item[1])
   if(data['@type']==='BreadcrumbList'&&data.itemListElement.some((row,i)=>row.position!==i+1||!row.name))problems.push('Breadcrumb order '+page)
  }catch{problems.push('JSON-LD '+page)}
 }
}
const index=JSON.parse(read('discovery-index.json'))
for(const route of ['/live/','/players/today/','/players/compare/','/transfer/']){
 if(!pages.includes(domain+route)||!index.some(p=>p.url===route))problems.push('Missing page '+route)
}
console.log({pages:pages.length,problems})
if(problems.length)process.exitCode=1
