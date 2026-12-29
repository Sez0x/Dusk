// Optional private HTTPS backend for Dusk Community. Run on the Ollama host.
// This loopback service relies on your private reverse proxy for access control.
import {createServer} from 'node:http'
import {realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const ollama = 'http://127.0.0.1:11434/api/'
const limit = 2 * 1024 * 1024

async function readJSON(stream) {
  const chunks = []
  let bytes = 0
  for await (const chunk of stream) {
    if ((bytes += chunk.length) > limit) throw Error('Size limit')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString())
}

export function createBridge(send = fetch) {
  return createServer(async (req,res) => {
    const reply = (status,data) => {
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"})
      res.end(JSON.stringify(data))
    }
    const chat = req.method === 'POST' && req.url === '/api/chat'
    if (req.headers.origin) return reply(403,{error:'Browser requests are disabled.'})
    if (!chat && !(req.method === 'GET' && req.url === '/api/tags'))
      return reply(404,{error:'Use GET /api/tags or POST /api/chat.'})
    let turn
    if (chat) {
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
        return reply(415,{error:'Expected JSON.'})
      try {
        const {model,messages,stream} = await readJSON(req)
        if (typeof model !== 'string' || !Array.isArray(messages) ||
            messages.at(-1)?.role !== 'user' || stream !== false) throw Error()
        let size = 0
        turn = {model,stream:false,messages:messages.map(({role,content}) => {
          if (!['system','user','assistant'].includes(role) || typeof content !== 'string'
              || (size += content.length) > 131072) throw Error()
          return {role,content}
        })}
      } catch {
        return reply(400,{error:'Expected a text conversation and stream set to false.'})
      }
    }
    const controller = new AbortController()
    res.once('close',() => controller.abort())
    async function local(path,body) {
      const response = await send(ollama + path,{
        method:body ? 'POST' : 'GET',redirect:'error',
        headers:{'content-type':'application/json'},body:body && JSON.stringify(body),
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(body ? 180000 : 12000)])
      })
      if (!response.ok) {
        await response.body?.cancel()
        throw Error()
      }
      return readJSON(response.body)
    }
    try {
      const list = await local('tags')
      const models = list.models.filter(m => typeof m?.name === 'string' && m.name &&
        !m.remote_model && !m.remote_host && !/[:\-]cloud$/i.test(m.name)).map(({name}) => ({name}))
      if (!chat) return reply(200,{models})
      if (!models.some(m => m.name === turn.model))
        return reply(400,{error:'Choose an installed local model. Refresh models and try again.'})
      const result = await local('chat',turn)
      if (typeof result.message?.content !== 'string') throw Error()
      reply(200,{message:{role:'assistant',content:result.message.content},done:true,done_reason:result.done_reason})
    } catch {
      if (!res.destroyed) reply(502,{error:'Check the Ollama service and model on the host.'})
    }
  })
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createBridge()
  server.on('error',e => {
    console.error(e.code === 'EADDRINUSE' ? 'Port 11436 is busy. Check for another bridge.' : e.message)
    process.exitCode = 1
  })
  server.listen(11436,'127.0.0.1',() => {
    console.log('Dusk Community bridge · http://127.0.0.1:11436/api/tags · Ctrl+C to stop')
    console.log('Use a private HTTPS proxy with access controls. This bridge has no login.')
  })
}
