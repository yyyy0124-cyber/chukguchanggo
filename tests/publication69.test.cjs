const test=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const publish=vm.runInNewContext(read('_editorial/publish.js')+'\npublish')
function fixture(){
 const d=JSON.parse(read('_editorial/example.json'))
 const files=Object.fromEntries(['news/index.html','sitemap.xml','discovery-index.json'].map(k=>[k,read(k)]))
 const last=JSON.parse(files['discovery-index.json']).filter(x=>x.kind==='brief').map(x=>x.date).sort().at(-1)
 d.date=new Date(Date.parse(last)+86400000).toISOString().slice(0,10)
 d.title='검사용 경기 '+d.date
 d.match='검사용 대회 '+d.date
 return {d,files}
}
test('Daily article inherits the current news layout, feed, cover and navigation',()=>{
 const {d,files}=fixture(),before=JSON.stringify(files)
 const prefix='news/'+d.date+'/',page=prefix+'index.html',result=publish(d,files)
 assert.deepEqual(Object.keys(result).sort(),[page,'news/feed.xml',...Object.keys(files)].sort())
 assert.equal(JSON.stringify(files),before)
 const html=result[page],version=files['news/index.html'].match(/site-frame\.css\?v=([\w-]+)/)[1]
 for(const asset of ['site-frame.css','site-frame.js','front-stories.js','detail-frame.css'])assert.ok(html.includes('/'+asset+'?v='+version+'"'))
 assert.equal((html.match(/adsbygoogle\.js/g)||[]).length,1)
 assert.equal((html.match(/id="cc-fallback"/g)||[]).length,1)
 const docs=[...html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)].map(m=>JSON.parse(m[1]))
 const url='https://chukguchanggo.com/'+prefix
 assert.equal(docs.find(x=>x['@type']==='BreadcrumbList').itemListElement.at(-1).item,url)
 assert.equal(docs.find(x=>x['@type']==='NewsArticle').image,url+'cover.webp')
 for(const data of [files,result]){
  const list=data['news/index.html']
  const page=JSON.parse(list.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]).find(x=>x['@type']==='CollectionPage')
  const items=page.mainEntity.itemListElement
  const paths=[...list.split('<!-- brief-list -->')[1].split('</ul>')[0].matchAll(/<li[^>]*><a href="(\/news\/[^"]+)"/g)].slice(0,10).map(m=>'https://chukguchanggo.com'+m[1])
  assert.deepEqual(items.map(x=>x.url),paths)
  assert.ok(items.length>0&&items.length<=10)
  if(data===result)assert.deepEqual(items[0],{'@type':'ListItem',position:1,name:d.title,url})
 }
 for(const k of ['news/feed.xml','news/index.html','sitemap.xml','discovery-index.json'])assert.ok(result[k].includes('/'+prefix))
 assert.ok(html.includes('viewport-fit=cover')&&html.includes('AI 생성 이미지'))
 assert.throws(()=>publish(d,result),/duplicate/)
 files['news/index.html']=files['news/index.html'].replace('/site-frame.css?v='+version,'/site-frame.css?v=stale')
 assert.throws(()=>publish(d,files),/inconsistent/)
})
