import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const dir = '.readmes'
const day = 86400000

function source(plugin) {
  const repo = plugin.owner + '/' + plugin.repo
  const file = new URL(plugin.url).pathname.split('/blob/')[1]
  const path = file?.match(/\.md$/i) ? file : 'HEAD/README.md'
  const base = 'https://raw.githubusercontent.com/' + repo + '/' + path
  return {repo,base,key:dir+'/'+createHash('sha256').update(base).digest('hex')+'.json'}
}

export async function cached(plugin) {
  try {
    const item = JSON.parse(await readFile(source(plugin).key,'utf8'))
    if (item.text && item.base) return item
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
  }
}

async function request(url,headers) {
  return fetch(url,{headers,signal:AbortSignal.timeout(15000)})
}

async function download({repo,base},old) {
  const headers = old?.etag && old.base === base ? {'If-None-Match':old.etag} : {}
  let response = await request(base,headers)
  if (response.status === 304 && old) return old
  if (response.status === 404) {
    await response.body?.cancel()
    const api = await request('https://api.github.com/repos/'+repo+'/readme',{
      'User-Agent':'NeoLand-static-build',
      ...(process.env.GITHUB_TOKEN ? {Authorization:'Bearer '+process.env.GITHUB_TOKEN} : {})
    })
    if (!api.ok) throw Error('GitHub API '+api.status)
    const info = await api.json()
    if (!info.download_url || new URL(info.download_url).origin !== 'https://raw.githubusercontent.com') throw Error('No README URL')
    base = info.download_url
    response = await request(base)
  }
  if (!response.ok) throw Error('GitHub '+response.status)
  const text = await response.text()
  if (!text.trim() || text.includes('\0') || text.length > 2000000) throw Error('Invalid README')
  return {base,text,etag:response.headers.get('etag')}
}

export async function refresh(plugin,force=false) {
  const old = await cached(plugin)
  if (old && !force && Date.now()-old.checked < day) return 'cached'
  const src = source(plugin)
  let doc
  try {
    doc = await download(src,old)
  } catch (error) {
    console.warn(plugin.id,error.message,error.cause?.code || '')
    return old ? 'stale' : 'missing'
  }
  await mkdir(dir,{recursive:true})
  const tmp = src.key+'.'+crypto.randomUUID()
  await writeFile(tmp,JSON.stringify({...doc,checked:Date.now()}))
  await rename(tmp,src.key)
  return doc === old ? 'unchanged' : 'downloaded'
}
