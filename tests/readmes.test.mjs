import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {refresh,cached} from '../src/readmes.mjs'

test('daily README cache, validation and failure fallback', async t => {
  const cwd = process.cwd()
  const dir = await mkdtemp(join(tmpdir(),'neoland-test-'))
  process.chdir(dir)
  t.after(async () => {
    process.chdir(cwd)
    await rm(dir,{recursive:true,force:true})
  })
  const plugin = {owner:'sample',repo:'plugin',url:'https://github.com/sample/plugin',id:'sample/plugin'}
  let now = 1700000000000
  t.mock.method(Date,'now',()=>now)
  const request = t.mock.method(globalThis,'fetch',async () =>
    new Response('# Test',{headers:{etag:'"v1"'}}))
  assert.equal(await refresh(plugin),'downloaded')
  now += 86400000 - 1
  assert.equal(await refresh(plugin),'cached')
  assert.equal(request.mock.callCount(),1)
  now++
  request.mock.mockImplementation(async () => new Response(null,{status:304}))
  assert.equal(await refresh(plugin),'unchanged')
  assert.equal(request.mock.calls[1].arguments[1].headers['If-None-Match'],'"v1"')
  assert.equal(await refresh(plugin),'cached')
  request.mock.mockImplementation(async () => new Response('Gateway error',{status:502}))
  assert.equal(await refresh(plugin,true),'stale')
  assert.equal((await cached(plugin)).text,'# Test')
  assert.equal(await refresh({...plugin,repo:'unavailable'}),'missing')
})
