import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {launch,updater,installedVersions,version} from './updates.mjs'

const future=(Number(version.split('.')[0])+1)+'.0.0'
const local=(directory,updates)=>({directory,local:true,...updates.state()})
function fixture(t,next=future,entry) {
  const root=fs.mkdtempSync(join(tmpdir(),'dusk-update-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const tree=[], blobs=new Map(), calls=[]
  for (const path of ['package.json','dusk.mjs','ui/index.html','ui/app.js','ui/style.css','project.mjs','updates.mjs','ollama.mjs','LICENSE']) {
    let data=fs.readFileSync(new URL(path,import.meta.url))
    if (path==='package.json') data=Buffer.from(JSON.stringify({...JSON.parse(data),version:next}))
    if (path==='dusk.mjs') data=Buffer.from(entry??"export {updater} from './updates.mjs'; export const runDusk=(directory,updates)=>({directory,...updates.state()})")
    const sha=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
    tree.push({path,type:'blob',mode:'100644',sha,size:data.length})
    blobs.set('blobs/'+sha,{encoding:'base64',content:data.toString('base64')})
  }
  const read=async path=>{
    calls.push(path)
    if (path==='trees/main?recursive=1') return {tree}
    assert.ok(blobs.has(path))
    return blobs.get(path)
  }
  return {root,read,tree,blobs,calls}
}

test('a newer main version starts immediately and runs from cache offline',async t=>{
  const f=fixture(t)
  const started=await launch('sample',local,f)
  assert.deepEqual(started,{directory:'sample',version:future,status:'current',available:null})
  const offline=await launch('other',local,{...f,read:async()=>{throw new TypeError('offline')}})
  assert.deepEqual(offline,{directory:'other',version:future,status:'offline',available:null})
  assert.deepEqual(fs.readdirSync(f.root),[future])
})

test('a background check stages one copy without changing the current session',async t=>{
  const f=fixture(t)
  const updates=updater(f)
  const result=updates.check()
  assert.equal(updates.check(),result)
  assert.deepEqual(await result,{version,status:'ready',available:future})
  assert.equal(f.calls.filter(x=>x.startsWith('trees/')).length,1)
  assert.deepEqual(installedVersions(f.root),[future])
  assert.equal((await launch(null,local,{...f,skip:true})).status,'disabled')
  assert.equal((await launch(null,local,f)).version,future)
})

test('no update traffic with opt-out, including when a release is cached',async t=>{
  const f=fixture(t)
  await updater(f).check()
  f.calls.length=0
  assert.deepEqual(await launch('project',local,{...f,skip:true}),
    {directory:'project',local:true,version,status:'disabled',available:null})
  assert.equal(f.calls.length,0)
})

test('version comparison is numeric and refuses downgrades and malformed versions',async t=>{
  for (const [v,status] of [['0.9.1','current'],['0.10.0','current'],['0.11.0','ready'],['../9.0.0','failed'],['1.0.0-rc','failed']]) {
    const f=fixture(t,v)
    assert.equal((await updater({...f,current:'0.10.0'}).check()).status,status)
    if (status!=='ready') assert.equal(f.calls.length,2)
  }
})

test('ignore unexpected paths and reject mismatched, missing and symlink entries',async t=>{
  for (const problem of ['content','missing','link','extra']) {
    const f=fixture(t)
    const ui=f.tree.find(x=>x.path==='ui/index.html')
    if (problem==='content') f.blobs.get('blobs/'+ui.sha).content=Buffer.alloc(ui.size).toString('base64')
    if (problem==='missing') f.tree.splice(f.tree.indexOf(ui),1)
    if (problem==='link') ui.mode='120000'
    if (problem==='extra') f.tree.push({...ui,path:'../unrelated'})
    const ok=problem==='extra'
    assert.equal((await updater(f).check()).status,ok?'ready':'failed')
    assert.deepEqual(fs.readdirSync(f.root),ok?[future]:[])
  }
})

test('an invalid cache entry is skipped and can be repaired',async t=>{
  const f=fixture(t)
  await updater(f).check()
  fs.writeFileSync(join(f.root,future,'ui/app.js'),'damaged')
  assert.deepEqual(installedVersions(f.root),[])
  assert.equal((await launch(null,local,f)).version,future)
  assert.deepEqual(installedVersions(f.root),[future])
})

test('an unloadable update falls back to the local app with an accurate status',async t=>{
  const f=fixture(t,future,'export const incompatible=true')
  assert.deepEqual(await launch('demo',local,f),
    {directory:'demo',local:true,version,status:'failed',available:null})
})
