#!/usr/bin/env node
import {createServer} from 'node:http'
import {readFileSync, realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {projectFolder} from './project.mjs'
import {catalog,origin,modelName,installed,request,chat} from './ollama.mjs'

const assets = new Map([['/',['index.html','text/html']],['/app.js',['app.js','text/javascript']],['/style.css',['style.css','text/css']]])

export function createDusk(directory) {
  let project = projectFolder(directory)
  let server = 'http://127.0.0.1:11434'
  let models = []
  async function api(action,body) {
    const target = server
    const workspace = project
    if (action === 'state') return {project:project.name,server,models,catalog}
    if (action === 'files') return {files:project.list()}
    if (action === 'connect') {
      const next = origin(body.server)
      const names = await installed(next)
      if (next !== server) project = projectFolder(directory)
      server = next
      models = names
      return {models,server}
    }
    if (body.server !== target) throw Error('Server changed. Reload Dusk.')
    if (action === 'pull') {
      const result = await request(target,'pull',{model:modelName(body.model),stream:false})
      if (result.status!=='success') throw Error('Pull incomplete. Refresh the model list.')
      const names = await installed(target)
      if (target !== server) throw Error('Server changed. Reload Dusk.')
      models = names
      return {models}
    }
    if (action === 'chat') {
      if (!models.includes(body.model)) throw Error('Choose an installed model.')
      const files = workspace.context(body.code ? body.files : [])
      const {reply,edits} = await chat(target,body.model,body.messages,files,body.code)
      if (workspace !== project) throw Error('Server changed. Reload Dusk.')
      return {reply,edits:workspace.propose(files,edits)}
    }
    if (action === 'apply') return project.apply(body.id)
    throw Error('Unknown action.')
  }
  return createServer(async (req,res)=>{
    const host = '127.0.0.1:'+req.socket.localPort
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'")
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://'+host)) return res.writeHead(403).end()
    try {
      if (req.method==='GET' && assets.has(req.url)) {
        const [file,type] = assets.get(req.url)
        const bytes = readFileSync(new URL('./ui/'+file,import.meta.url))
        return res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(bytes)
      }
      if (req.method!=='POST' || req.headers['x-dusk']!=='1' || !req.url.startsWith('/api/')) return res.writeHead(404).end()
      let size = 0
      const chunks = []
      for await (const chunk of req) {
        if ((size+=chunk.length)>2097152) throw Error('Conversation exceeds 2 MiB. Start a new chat.')
        chunks.push(chunk)
      }
      const result = await api(req.url.slice(5),JSON.parse(Buffer.concat(chunks).toString()))
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
    } catch (e) {
      res.writeHead(400,{'Content-Type':'application/json'}).end(JSON.stringify({error:e.message}))
    }
  })
}

if (process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  if (['-h','--help'].includes(process.argv[2])) {
    console.log('Usage: dusk [project-directory]\nWithout a directory, project files are disabled.')
  } else {
    try {
      createDusk(process.argv[2]).on('error',e=>{
        console.error(e.code==='EADDRINUSE' ? 'Port 4317 is in use. Stop the other instance first.' : e.message)
        process.exitCode = 1
      }).listen(4317,'127.0.0.1',()=>console.log('Dusk Community · Open http://127.0.0.1:4317 · Ctrl+C to stop'))
    } catch (e) {
      console.error(e.message)
      process.exitCode = 1
    }
  }
}
