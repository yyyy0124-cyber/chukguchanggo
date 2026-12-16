const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync('site-frame.js','utf8')
const at=source.indexOf('window.ccNewsTitle=')
const window={},document={readyState:'loading',addEventListener:(event,f)=>document[event]=f}
vm.runInNewContext(source.slice(source.lastIndexOf(';(()=>',at),source.indexOf('})()',at)+4),{window,document})
const display=window.ccNewsTitle

test('Only news display loses Han script, including supplementary characters',()=>{
 const title='[오피셜] 韓 김민재(韓) 2-1 승리… “英 EPL 복귀”'
 assert.equal(display(title),'[오피셜] 김민재 2-1 승리… “EPL 복귀”')
 assert.equal(display('中 축구 천재 왕위둥 𠀀️'),'축구 천재 왕위둥')
 assert.equal(display('韓 ‘손흥민’ 1골 · LAFC 3–0 ⚽'),'‘손흥민’ 1골 · LAFC 3–0 ⚽')
 assert.equal(display("日 '김민재' '이강인' 출전"),"'김민재' '이강인' 출전")
 assert.equal(display('韓國足球'),'기사 보기')
 const plain='[현장] LAFC  3-0 승리, 손흥민 득점!'
 assert.equal(display(plain),plain)
})
test('Existing archive entries keep their links and distinct original titles',()=>{
 const rows=['日 축구 소식','韓 축구 소식','EPL 소식'].map((textContent,i)=>({textContent,href:'/item/'+i}))
 document.querySelectorAll=selector=>{assert.match(selector,/\.art > h3/);return rows}
 document.DOMContentLoaded()
 assert.deepEqual(rows.map(x=>x.textContent),['축구 소식','축구 소식','EPL 소식'])
 assert.deepEqual(rows.map(x=>x.href),['/item/0','/item/1','/item/2'])
})
