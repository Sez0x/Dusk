import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'

const limit = 65536
const hidden = /^(?:\.|node_modules$|vendor$|dist$|build$|target$|coverage$|__pycache__$|venv$|secrets?\b|credentials?\b)/i
const source = /^(?:Makefile|Dockerfile|.+\.(?:[cm]?[jt]sx?|py|rb|java|cs|cpp|c|h|hpp|rs|go|php|swift|kt|lua|css|scss|html?|vue|svelte|xml|md|txt|json|toml|ya?ml|sql|sh|ps1|dart|scala|r|ex|exs))$/i

export function projectFolder(directory) {
  const root = directory && fs.realpathSync(directory)
  if (root && !fs.statSync(root).isDirectory()) throw Error('Expected a project directory.')
  const pending = new Map()
  function list() {
    const files = []
    function scan(prefix, depth) {
      if (depth > 16 || files.length >= 3000) return
      for (const item of fs.readdirSync(path.join(root, prefix), {withFileTypes:true})) {
        if (files.length >= 3000) break
        if (hidden.test(item.name) || /[\\:\x00-\x1f]/.test(item.name) || item.isSymbolicLink()) continue
        const key = prefix + item.name
        if (item.isDirectory()) scan(key + '/', depth+1)
        else if (item.isFile() && source.test(item.name)) {
          const stat = fs.lstatSync(path.join(root,key))
          if (stat.size <= limit && stat.nlink === 1) files.push(key)
        }
      }
    }
    if (root) scan('',0)
    return files.sort()
  }
  function read(key) {
    if (!root || typeof key !== 'string' || !key || /[\\:\x00-\x1f]/.test(key) || !source.test(key.split('/').at(-1))) throw Error('Invalid file.')
    let file = root
    for (const part of key.split('/')) {
      if (!part || hidden.test(part) || /[. ]$/.test(part)) throw Error('Excluded path.')
      file = path.join(file,part)
      if (fs.lstatSync(file).isSymbolicLink()) throw Error('Links are excluded.')
    }
    const stat = fs.lstatSync(file)
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > limit || fs.realpathSync(file) !== file) throw Error('Select a regular file up to 64 KiB.')
    const raw = fs.readFileSync(file)
    if (raw.includes(0) || !raw.equals(Buffer.from(raw.toString()))) throw Error('Only UTF-8 text files are supported.')
    return {file,stat,content:raw.toString()}
  }
  function context(keys) {
    if (!Array.isArray(keys) || keys.length > 8) throw Error('Choose up to eight files.')
    const result = new Map()
    let bytes = 0
    for (const key of keys) {
      const {content} = read(key)
      bytes += Buffer.byteLength(content)
      if (bytes > limit) throw Error('Selection exceeds 64 KiB.')
      result.set(key,content)
    }
    return result
  }
  function propose(inputs, edits) {
    const result = []
    for (const edit of edits) {
      const key = edit?.path
      if (!inputs.has(key) || typeof edit.after !== 'string' || edit.after.includes('\0') || Buffer.byteLength(edit.after) > limit) continue
      const before = inputs.get(key)
      inputs.delete(key)
      if (before === edit.after) continue
      const item = {id:randomUUID(),path:key,before,after:edit.after}
      pending.set(item.id,item)
      if (pending.size > 64) pending.delete(pending.keys().next().value)
      result.push(item)
    }
    return result
  }
  function apply(id) {
    const edit = pending.get(id)
    if (!edit) throw Error('Proposal expired. Ask again.')
    const {file,stat,content} = read(edit.path)
    if (content !== edit.before) throw Error('File changed since review. Ask again.')
    const temp = path.join(path.dirname(file),'.dusk-'+randomUUID())
    fs.writeFileSync(temp,edit.after,{flag:'wx',mode:stat.mode & 0o777})
    try {
      if (read(edit.path).content !== edit.before) throw Error('File changed. Ask again.')
      fs.renameSync(temp,file)
      pending.delete(id)
      return {ok:true}
    } finally { fs.rmSync(temp,{force:true}) }
  }
  return {name:root ? path.basename(root) || root : null,list,context,propose,apply}
}
