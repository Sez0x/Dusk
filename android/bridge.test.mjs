import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createBridge} from './Dusk-Bridge.mjs'

async function fixture(t) {
  const calls = []
  const server = createBridge(async (url,options) => {
    calls.push({url,options})
    if (url.endsWith('/tags')) return Response.json({models:[
      {name:'local:1',details:{size:22}},{name:'remote',remote_host:'elsewhere'},
      {name:'x:cloud'},{name:'alias',remote_model:'other'},{name:'y-cloud'}
    ]})
    return Response.json({message:{content:'Here you go.',thinking:'private'},done:true})
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  const post = (path,body,headers={}) => fetch(base+path,{method:'POST',
    headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)})
  return {base,post,calls}
}
const turn = {model:'local:1',messages:[{role:'user',content:'hello'}],stream:false}

test('phone and desktop clients can read a local-only list and ask a text question',async t => {
  const {base,calls,post} = await fixture(t)
  assert.deepEqual(await (await fetch(base+'tags')).json(),{models:[{name:'local:1'}]})
  const result = await post('chat',{...turn,tools:['ignored'],options:{num_ctx:1}},{Cookie:'unused'})
  assert.deepEqual(await result.json(),{message:{role:'assistant',content:'Here you go.'},done:true})
  assert.equal(calls.length,3)
  assert.equal(calls[2].url,'http://127.0.0.1:11434/api/chat')
  assert.equal(calls[2].options.redirect,'error')
  assert.deepEqual(calls[2].options.headers,{'content-type':'application/json'})
  assert.deepEqual(JSON.parse(calls[2].options.body),turn)
})

test('bridge limits the request shape and exposes no admin or file operations',async t => {
  const {calls,post} = await fixture(t)
  for (const path of ['pull','delete','files','apply','chat?other'])
    assert.equal((await post(path,{})).status,404)
  assert.equal((await post('chat',turn,{Origin:'https://example.com'})).status,403)
  assert.equal((await post('chat',turn,{'Content-Type':'text/plain'})).status,415)
  for (const bad of [{stream:true},{messages:[]},{messages:[{role:'user',content:'a'.repeat(131073)}]}])
    assert.equal((await post('chat',{...turn,...bad})).status,400)
  assert.equal(calls.length,0)
  assert.equal((await post('chat',{...turn,model:'x:cloud'})).status,400)
  assert.equal(calls.length,1)
})
