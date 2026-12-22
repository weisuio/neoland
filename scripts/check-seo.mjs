import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse} from '../src/catalog.mjs'

const read = file => readFileSync('dist/'+file,'utf8')
const origin = 'https://neoland.dev'
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
const sitemap = new Set(urls)
assert.equal(sitemap.size,urls.length,'Duplicate sitemap entry')
assert.ok(read('robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'))
const seen = new Set(['/'])
const plugins = new Set()
for (const path of seen) {
  const url = origin+path
  assert.ok(sitemap.has(url),url)
  const html = read(decodeURIComponent(path.slice(1))+'index.html')
  const head = html.split('</head>')[0]
  assert.ok(head.includes('rel="canonical" href="'+url+'"'),url)
  assert.ok(head.includes('property="og:url" content="'+url+'"'),url)
  assert.ok(head.includes('property="og:site_name" content="NeoLand"'),url)
  const data = JSON.parse(head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.equal(data.url,url)
  if (path.startsWith('/plugin/')) {
    assert.equal(data.mainEntity['@type'],'SoftwareSourceCode')
    plugins.add(path)
    continue
  }
  const links = [...html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)].map(m => m[1])
  assert.deepEqual(data.mainEntity.itemListElement.map(item => item.url),
    links.filter(link => link.startsWith('/plugin/')).map(link => origin+link),path)
  for (const link of links) seen.add(link)
}
assert.equal(seen.size,sitemap.size,'Unreachable sitemap entries')
const items = parse(readFileSync('upstream.md','utf8'))
assert.deepEqual(plugins,new Set(items.map(item => '/plugin/'+item.slug+'/')))
console.log('Verified',seen.size,'pages including',plugins.size,'plugins via static links')
