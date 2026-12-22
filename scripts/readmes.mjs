import { readFile } from 'node:fs/promises'
import { parse } from '../src/catalog.mjs'
import { refresh } from '../src/readmes.mjs'

const entries = parse(await readFile('upstream.md','utf8'))
const stats = {cached:0,downloaded:0,unchanged:0,stale:0,missing:0}
let next = 0, done = 0
async function worker() {
  while(next < entries.length) {
    const result = await refresh(entries[next++],process.argv.includes('--refresh'))
    stats[result]++
    if (++done % 200 === 0) console.log(done,stats)
  }
}
await Promise.all(Array.from({length:10},worker))
console.log('READMEs:',stats)
if (stats.missing === entries.length) throw Error('No README data available')
