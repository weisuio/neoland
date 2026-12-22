import {writeFile} from 'node:fs/promises'
import {parse} from '../src/catalog.mjs'
const response=await fetch('https://raw.githubusercontent.com/rockerBOO/awesome-neovim/main/README.md',{signal:AbortSignal.timeout(30000)})
if(!response.ok) throw Error(response.statusText)
const source=await response.text()
console.log(parse(source).length,'entries')
await writeFile('upstream.md',source)
