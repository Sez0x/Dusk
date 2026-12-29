import {launch} from './updates.mjs'
import {runDusk} from './dusk.mjs'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'

// Close the local server even if the desktop window terminates unexpectedly.
process.stdin.on('end',()=>process.exit(0))
process.stdin.resume()
const portable=existsSync(new URL('../portable.txt',import.meta.url))
const server=await launch(process.argv[2],runDusk,{
  skip:process.env.DUSK_NO_UPDATE==='1',
  root:portable?fileURLToPath(new URL('../Data/updates/',import.meta.url)):undefined
})
server.once('listening',()=>console.log('DUSK_READY'))
server.once('error',()=>process.exit(1))
