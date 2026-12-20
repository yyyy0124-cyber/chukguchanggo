const test=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const root=path.resolve(__dirname,'..')

test('Private dashboards stay outside the public checkout and navigation',()=>{
 for(const name of ['ops','status','local-console']){
  for(const suffix of ['','.html']) assert.equal(fs.existsSync(path.join(root,name+suffix)),false,name+suffix)
 }
 const retired=/(?:["'\x60])(?:https:\/\/chukguchanggo\.com)?\/(?:ops|status)(?:\/|["'?#\x60])/i
 function check(dir){
  for(const file of fs.readdirSync(dir,{withFileTypes:true})){
   if(file.name.startsWith('.')||['node_modules','tests'].includes(file.name))continue
   const full=path.join(dir,file.name)
   if(file.isDirectory())check(full)
   else if(/\.(?:html|js|xml|css)$/.test(file.name)||file.name==='discovery-index.json'){
    assert.equal(retired.test(fs.readFileSync(full,'utf8')),false,full)
   }
  }
 }
 check(root)
})
