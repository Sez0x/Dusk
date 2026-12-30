// Optional private HTTPS backend for Dusk Community. Run on the Ollama host.
// This loopback service relies on your private reverse proxy for access control.
import {createServer} from 'node:http'
import {realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const ollama = 'http://127.0.0.1:11434/api/'
const limit = 2 * 1024 * 1024
const validLevel = value => typeof value === 'boolean' ||
  (typeof value === 'string' && /^[a-z][a-z0-9_-]{0,31}$/i.test(value))

// Never relay the Modelfile, template, system prompt or host paths from /show.
function thinkingInfo(info) {
  const supported = Array.isArray(info.capabilities) && info.capabilities.includes('thinking')
  const result = {capabilities:supported ? ['thinking'] : []}
  const family = info.details?.family
  if (typeof family === 'string' && /^gpt-?oss$/i.test(family)) result.details = {family}
  const values = info.thinking?.values
  if (Array.isArray(values) && values.length) {
    const valid = values.length <= 32 && values.every(v => validLevel(v) && typeof v === typeof values[0])
    result.thinking = {values:valid ? [...new Set(values)] : [false]}
  }
  return result
}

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
    const show = req.method === 'POST' && req.url === '/api/show'
    if (req.headers.origin) return reply(403,{error:'Browser requests are disabled.'})
    if (!chat && !show && !(req.method === 'GET' && req.url === '/api/tags'))
      return reply(404,{error:'Use GET /api/tags, POST /api/show or POST /api/chat.'})
    let turn
    if (chat || show) {
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
        return reply(415,{error:'Expected JSON.'})
      try {
        const {model,messages,stream,think} = await readJSON(req)
        if (typeof model !== 'string') throw Error()
        turn = {model}
        if (chat) {
          if (!Array.isArray(messages) || messages.at(-1)?.role !== 'user' || stream !== false) throw Error()
          let size = 0
          turn.stream = false
          turn.messages = messages.map(({role,content}) => {
            if (!['system','user','assistant'].includes(role) || typeof content !== 'string'
                || (size += content.length) > 131072) throw Error()
            return {role,content}
          })
          if (think !== undefined) {
            if (!validLevel(think)) throw Error()
            turn.think = think
          }
        }
      } catch {
        return reply(400,{error:show ? 'Expected a model name.' : 'Expected a text conversation and stream set to false.'})
      }
    }
    const controller = new AbortController()
    res.once('close',() => controller.abort())
    async function local(path,body) {
      const response = await send(ollama + path,{
        method:body ? 'POST' : 'GET',redirect:'error',
        headers:{'content-type':'application/json'},body:body && JSON.stringify(body),
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(path === 'chat' ? 180000 : 12000)])
      })
      if (!response.ok) {
        if (response.status === 400 && body?.think !== undefined) {
          const {error} = await readJSON(response.body)
          if (typeof error === 'string' && /\bthink(?:ing)?\b/i.test(error) &&
              /not support|unsupported|invalid|not allowed|not available|unknown|must be|not valid/i.test(error)) {
            const {think,...guided} = body
            return local(path,guided)
          }
          throw Error()
        }
        await response.body?.cancel()
        throw Error()
      }
      return readJSON(response.body)
    }
    try {
      const list = await local('tags')
      const models = list.models.filter(m => typeof m?.name === 'string' && m.name &&
        !m.remote_model && !m.remote_host && !/[:\-]cloud$/i.test(m.name)).map(({name}) => ({name}))
      if (!chat && !show) return reply(200,{models})
      if (!models.some(m => m.name === turn.model))
        return reply(400,{error:'Choose an installed local model. Refresh models and try again.'})
      if (show) return reply(200,thinkingInfo(await local('show',turn)))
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
