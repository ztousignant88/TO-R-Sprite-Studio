// Standalone build. Only Node.js built-ins and files in this repository are needed.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {inflateSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const read = file => fs.readFileSync(new URL('src/'+file,import.meta.url),'utf8')
const out = new URL('dist/Sprite Studio/',import.meta.url)
const native = read('native.mjs')
const shared = native.split('// BEGIN shared reader')[1].split('// END shared reader')[0]
assert(shared.includes('async function readGameLibrary('))
const library = read('editor-readers.js') + shared
const order = [
  'icons', 'engine', 'stage', 'input', 'export', 'game', 'folders',
  'pixels', 'palette', 'guides', 'weapons', 'editor', 'effects', 'helpers', 'advanced-data', 'advanced', 'main'
]
const marks = JSON.parse(read('landmarks.json'))
assert.equal(marks.length,34)
const ui = order.map(name=>read(name+'.js')).join('\n')
  .replace('@@WRITER@@',()=>read('gif-writer.js'))
  .replace('@@LANDMARKS@@',()=>JSON.stringify(marks))
const model = ['conv48','local-52'].map(n=>fs.readFileSync(new URL('src/'+n+'.bin',import.meta.url)).toString('base64'))
const script = library+'\n'+ui.replace('@@MODEL@@',()=>JSON.stringify(model)).replace('@@WORKER@@',()=>JSON.stringify(read('forward.js')))
new vm.Script("'use strict';\n"+script)
const css = ['studio','editor','weapons','advanced'].map(name=>read(name+'.css')).join('\n')
const decode = key => JSON.parse(inflateSync(Buffer.from(read(key+'.b64'),'base64')))
const motion = decode('tracks'), lights = decode('light')
assert.equal(motion.banks.length,12)
assert.equal(Object.keys(lights).length,24)
for(const bank of motion.banks){
  assert(bank.frames.length && Object.keys(bank.tracks).length)
  for(const dir of Object.values(bank.tracks).flat().filter(Boolean)){
    for(const [tick,pose] of dir.rows){
      assert(tick>=0 && tick<dir.length && (pose===-1 || bank.frames[pose]), bank.name)
    }
  }
}
const html = read('studio.html')
  .replace('@@CSS@@',()=>css)
  .replace('@@JS@@',()=>script)
  .replace('@@MOTION@@',()=>read('tracks.b64').trim())
  .replace('@@LIGHT@@',()=>read('light.b64').trim())
  .replace('@@SAMPLES@@','null')
assert(!/@@[A-Z_]+@@/.test(html))
assert(html.includes('id="samples">null</script>'))
const launcher = native.replace('// @@GAME_READERS@@',()=>library.split('async function readGameLibrary(')[0])
fs.mkdirSync(out,{recursive:true})
const save = (name,data) => fs.writeFileSync(new URL(name,out),data)
save('Sprite Studio.html',html)
save('native.mjs',launcher)
save('Start Sprite Studio.cmd',read('start.cmd').replace(/\r?\n/g,'\r\n'))
save('Readme.txt',read('Readme.txt'))
for(const file of ['LICENSE','NOTICE.txt']) save(file,fs.readFileSync(new URL(file,import.meta.url)))
const check = spawnSync(process.execPath,['--check',fileURLToPath(new URL('native.mjs',out))],{stdio:'inherit'})
assert.equal(check.status,0)
console.log('Built dist/Sprite Studio and checked the animation data, embedded script and launcher.')
