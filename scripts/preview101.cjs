// Generate responsive web assets for the current story rail. Original covers and article pages stay intact.
// Run with sharp available, then build the homepage with scripts/home101.py.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const root=path.resolve(__dirname,'..')
const rows=JSON.parse(fs.readFileSync(path.join(root,'discovery-index.json'),'utf8'))
const stories=rows.filter(r=>r.kind==='brief'&&/^\/news\/\d{4}-\d\d-\d\d[-a-z0-9]*\/cover\.webp$/.test(r.image))
  .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5)
async function build(){
 for(const {image} of stories){
  const input=path.join(root,image)
  for(const [size,width,quality] of [['card',460,73],['hero',960,78]]){
   const target=path.join(root,'assets/home101',size,image)
   fs.mkdirSync(path.dirname(target),{recursive:true})
   const data=await sharp(input).resize({width,withoutEnlargement:true}).webp({quality,effort:5}).toBuffer()
   if(data.length<fs.statSync(input).size)fs.writeFileSync(target,data)
  }
 }
}
build().catch(e=>{console.error(e.message);process.exitCode=1})
