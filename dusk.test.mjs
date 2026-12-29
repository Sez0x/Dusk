import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {projectFolder} from './project.mjs'
import {modelName,origin} from './ollama.mjs'
import {createDusk} from './dusk.mjs'

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'dusk-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const file = path.join(root,'test.js')
  fs.writeFileSync(file,'original')
  return {root,file,project:projectFolder(root)}
}
async function listen(t,server) {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  return 'http://127.0.0.1:'+server.address().port
}

test('accepts supported references without visiting user URLs',()=>{
  assert.equal(modelName('https://ollama.com/library/qwen2.5-coder:1.5b'),'qwen2.5-coder:1.5b')
  assert.equal(modelName('https://huggingface.co/example/test-GGUF/'),'hf.co/example/test-GGUF')
  assert.equal(modelName('llama3.2:3b'),'llama3.2:3b')
  for (const name of ['https://example.org/x','../other','a:cloud','file:///a','x?y']) assert.throws(()=>modelName(name))
  for (const url of ['ftp://localhost','https://user:pass@example.org','http://localhost/api']) assert.throws(()=>origin(url))
})

test('no project means no file access',()=>{
  const project = projectFolder()
  assert.deepEqual(project.list(),[])
  assert.throws(()=>project.context(['dusk.mjs']))
})

test('project boundaries, hard links and size limits',t=>{
  const {root,file,project} = fixture(t)
  fs.writeFileSync(path.join(root,'.env.js'),'hidden')
  fs.writeFileSync(path.join(root,'large.txt'),'a'.repeat(65536))
  fs.writeFileSync(path.join(root,'binary.txt'),Buffer.from([255]))
  assert.throws(()=>project.context(['large.txt','test.js']))
  assert.throws(()=>project.context(Array(9).fill('test.js')))
  for (const key of ['binary.txt','.env.js','../test.js','C:/test.js','/test.js','test.js:extra.js']) assert.throws(()=>project.context([key]))
  fs.linkSync(file,path.join(root,'link.js'))
  assert.throws(()=>project.context(['test.js']))
  assert.deepEqual(project.list(),['binary.txt','large.txt'])
})

test('rejects stale edits and unselected paths',t=>{
  const {file,project} = fixture(t)
  const edits = project.propose(project.context(['test.js']),[{path:'other.js',after:'no'},{path:'test.js',after:'new'}])
  assert.equal(edits.length,1)
  fs.writeFileSync(file,'changed')
  assert.throws(()=>project.apply(edits[0].id),/changed/)
  assert.equal(fs.readFileSync(file,'utf8'),'changed')
})

test('loopback API, model pull, chat, review and explicit apply',async t=>{
  const {root,file} = fixture(t)
  let last, pulled
  const server = await listen(t,createServer(async(req,res)=>{
    let body = ''
    for await (const chunk of req) body+=chunk
    last = body && JSON.parse(body)
    const json = value=>res.end(JSON.stringify(value))
    if (req.url==='/api/tags') return json({models:[{name:'x:cloud'},{name:'remote',remote_host:'example.org'},...pulled?[{name:pulled}]:[]]})
    if (req.url==='/api/pull') { pulled=last.model; return json({status:'success'}) }
    if (req.url==='/api/chat') return json({message:{content:last.format ? JSON.stringify({reply:'Review',edits:[{path:'test.js',after:'replacement'}]}) : 'Hello'}})
    res.writeHead(404).end()
  }))
  const local = await listen(t,createDusk(root))
  const post = async(action,args={})=>(await fetch(local+'/api/'+action,{method:'POST',headers:{'X-Dusk':'1'},body:JSON.stringify({server,...args})})).json()
  assert.equal((await fetch(local+'/',{headers:{Origin:'https://example.org'}})).status,403)
  assert.equal((await fetch(local+'/api/state',{method:'POST'})).status,404)
  assert.equal((await post('state')).project,path.basename(root))
  assert.deepEqual((await post('connect')).models,[])
  const model = 'test:1'
  assert.deepEqual((await post('pull',{model:'https://ollama.com/library/'+model})).models,[model])
  assert.deepEqual((await post('files')).files,['test.js'])
  const request = {model,messages:[{role:'user',content:'question'}],files:['test.js']}
  assert.match((await post('chat',{...request,server:'http://other'})).error,/changed/)
  assert.equal((await post('chat',request)).reply,'Hello')
  assert.deepEqual(last.messages,request.messages)
  const {edits} = await post('chat',{...request,code:true})
  assert.match(last.messages.at(-1).content,/original/)
  assert.equal(fs.readFileSync(file,'utf8'),'original')
  const {id} = edits[0]
  assert.ok((await post('apply',{id})).ok)
  assert.equal(fs.readFileSync(file,'utf8'),'replacement')
  assert.ok((await post('apply',{id})).error)
})
