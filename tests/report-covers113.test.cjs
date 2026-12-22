const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')

const root = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(root,file))
const stories = JSON.parse(read('discovery-index.json')).filter(a =>
  a.kind === 'brief' && a.image?.endsWith('/cover.webp'))

test('Each illustrated report uses its own WebP and describes it on the page and on share cards', () => {
  const pictures = new Map(), descriptions = new Map()
  assert.ok(stories.length > 0)
  for (const {url,image} of stories) {
    assert.match(url, /^\/news\/[\w-]+\/$/)
    assert.equal(image, url+'cover.webp')
    const data = read(image)
    assert.equal(data.toString('ascii',0,4), 'RIFF', image)
    assert.equal(data.toString('ascii',8,12), 'WEBP', image)
    assert.equal(data.readUInt32LE(4)+8, data.length, image)
    const digest = createHash('sha256').update(data).digest('hex')
    assert.ok(!pictures.has(digest), 'Duplicate cover: '+image+' / '+pictures.get(digest))
    pictures.set(digest,image)

    const html = read(url+'index.html').toString()
    const figure = html.match(/<figure\b[^>]*data-art="daily"[^>]*>[\s\S]*?<\/figure>/)?.[0]
    assert.ok(figure?.includes('src="'+image+'"'),url)
    const alt = figure.match(/\balt="([^"]+)"/)?.[1]
    assert.match(alt, /[가-힣].* · AI 생성 이미지$/,url)
    assert.ok(figure.includes('<figcaption>AI 생성 이미지</figcaption>'),url)
    assert.ok(html.includes('property="og:image:alt" content="'+alt+'"'),url)
    assert.ok(html.includes('property="og:image" content="https://chukguchanggo.com'+image+'"'),url)
    const label = alt.replace(/\s+/g,'')
    assert.ok(!descriptions.has(label),'Repeated image description: '+url+' / '+descriptions.get(label))
    descriptions.set(label,url)
  }
})
