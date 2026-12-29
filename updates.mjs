import {createHash} from 'node:crypto'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs'

const repository = 'https://api.github.com/repos/Sez0x/Dusk/git/'
const cache = join(homedir(), '.dusk-community', 'updates')
const files = ['package.json','dusk.mjs','updates.mjs','project.mjs','ollama.mjs',
  'ui/index.html','ui/app.js','ui/style.css','LICENSE']
const release = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/
export const version = JSON.parse(readFileSync(new URL('./package.json',import.meta.url))).version
export const disabled = () => ({version, status:'disabled', available:null})

function compare(a,b) {
  const left = a.split('.').map(Number), right = b.split('.').map(Number)
  return left[0]-right[0] || left[1]-right[1] || left[2]-right[2]
}

function verifyPackage(bytes) {
  const pkg = JSON.parse(bytes)
  if (pkg.name!=='dusk-community' || pkg.repository!=='github:Sez0x/Dusk' ||
      typeof pkg.version!=='string' || !release.test(pkg.version)) throw Error('Invalid Dusk package')
  return pkg.version
}

// Identify each file exactly as Git does. Only the official HTTPS endpoint
// supplies the tree. A concurrent push cannot change any of its blob IDs.
function checkBlob(bytes, sha) {
  const id = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
  if (sha!==id) throw Error('Incomplete or mismatched update')
}

async function github(path,signal) {
  const res = await fetch(repository+path,{signal,redirect:'error',headers:{
    Accept:'application/vnd.github+json','User-Agent':'Dusk-Community-Updater'
  }})
  if (!res.ok) {
    await res.body?.cancel()
    throw Error('GitHub returned '+res.status)
  }
  let size = 0
  const chunks = []
  for await (const chunk of res.body) {
    if ((size+=chunk.length)>2*1024*1024) throw Error('Update response too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks))
}

async function download(read, installed, signal) {
  const tree = await read('trees/main?recursive=1',signal)
  if (tree.truncated || !Array.isArray(tree.tree)) throw Error('Incomplete file list')
  const entries = new Map(tree.tree.map(file=>[file.path,file]))
  const blobs = new Map()
  const ids = {}
  async function get(name) {
    const file = entries.get(name)
    if (file?.type!=='blob' || !['100644','100755'].includes(file.mode) ||
        !/^[0-9a-f]{40}$/.test(file.sha) || !(file.size>0 && file.size<=1048576)) {
      throw Error('Invalid update entry for '+name)
    }
    const data = await read('blobs/'+file.sha,signal)
    if (data.encoding!=='base64') throw Error('Invalid response encoding')
    const bytes = Buffer.from(data.content,'base64')
    if (bytes.length!==file.size) throw Error('Incomplete file')
    checkBlob(bytes,file.sha)
    ids[name]=file.sha
    blobs.set(name,bytes)
    return bytes
  }
  const next = verifyPackage(await get('package.json'))
  if (compare(next,installed)<=0) return null
  await Promise.all(files.slice(1).map(get))
  return {next,blobs,ids}
}

function valid(dir, expected) {
  try {
    if (!lstatSync(dir).isDirectory() || !lstatSync(join(dir,'ui')).isDirectory()) return false
    const ids = JSON.parse(readFileSync(join(dir,'blobs.json')))
    for (const name of files) {
      const path = join(dir,name)
      const stat=lstatSync(path)
      if (!stat.isFile() || stat.size>1048576) return false
      const bytes = readFileSync(path)
      checkBlob(bytes,ids[name])
      if (name==='package.json' && verifyPackage(bytes)!==expected) return false
    }
    return true
  } catch { return false }
}

function stage(root,{next,blobs,ids}) {
  mkdirSync(root,{recursive:true,mode:0o700})
  const dest = join(root,next)
  if (valid(dest,next)) return
  const tmp = mkdtempSync(join(root,'.incoming-'))
  try {
    mkdirSync(join(tmp,'ui'))
    for (const [name,data] of blobs) writeFileSync(join(tmp,name),data,{flag:'wx'})
    writeFileSync(join(tmp,'blobs.json'),JSON.stringify(ids),{flag:'wx'})
    if (!valid(tmp,next)) throw Error('Update failed validation')
    // Publish a complete copy atomically. Never replace source or project files.
    if (valid(dest,next)) {
      rmSync(tmp,{recursive:true,force:true})
      return
    }
    try {
      // Retain a damaged cache entry for inspection instead of overwriting it.
      renameSync(dest,tmp+'.damaged')
    } catch (e) {
      if (e.code!=='ENOENT') throw e
    }
    renameSync(tmp,dest)
  } catch (e) {
    rmSync(tmp,{recursive:true,force:true})
    if (!valid(dest,next)) throw e
  }
}

export function installedVersions(root=cache) {
  try {
    return readdirSync(root).filter(v=>release.test(v) && compare(v,version)>0)
      .sort((a,b)=>compare(b,a)).filter(v=>valid(join(root,v),v))
  } catch { return [] }
}

export function updater({root=cache,read=github,current=version,initial='checking'}={}) {
  let available = null, status = initial, task
  const state = () => ({version:current,status,available})
  function check() {
    if (task) return task
    const installed = available || current
    status='checking'
    task=(async()=>{
      try {
        const update=await download(read,installed,AbortSignal.timeout(10000))
        if (update) {
          stage(root,update)
          available=update.next
        }
        status=available?'ready':'current'
      } catch(e) {
        status=available?'ready':['TimeoutError','AbortError','TypeError'].includes(e.name)?'offline':'failed'
        console.warn('Dusk update check:',e.message)
      } finally { task=undefined }
      return state()
    })()
    return task
  }
  return {check,state}
}

async function loadRuntime(root,v) {
  try {
    const runtime=await import(pathToFileURL(join(root,v,'dusk.mjs')).href)
    if (typeof runtime.runDusk!=='function' || typeof runtime.updater!=='function') {
      throw Error('Incompatible Dusk release')
    }
    return runtime
  } catch (e) {
    console.warn('Cannot load Dusk '+v+':',e.message)
    return null
  }
}

export async function launch(directory, local, {root=cache,read,skip=false}={}) {
  if (skip) return local(directory,{state:disabled,check:disabled})
  let active = {runDusk:local,updater}, current=version
  for (const v of installedVersions(root)) {
    const cached=await loadRuntime(root,v)
    if (cached) {
      active=cached
      current=v
      break
    }
  }
  const updates=active.updater({root,read,current})
  // Keep startup responsive offline. A slower download can finish in the background.
  let timer
  await Promise.race([updates.check(),new Promise(resolve=>{timer=setTimeout(resolve,3000)})])
  clearTimeout(timer)
  const pending=updates.state().available
  if (pending) {
    const next=await loadRuntime(root,pending)
    if (next) return next.runDusk(directory,next.updater({root,read,current:pending,initial:'current'}))
    return active.runDusk(directory,active.updater({root,read,current,initial:'failed'}))
  }
  return active.runDusk(directory,updates)
}
