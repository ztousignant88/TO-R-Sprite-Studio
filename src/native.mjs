// Read-only adapter for the installed game.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {deflateSync,inflateSync} from 'node:zlib'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
const home=path.dirname(fileURLToPath(import.meta.url))
const supplied=process.argv.slice(2).find(a=>a&&!a.startsWith('--'))
const apps=[supplied,process.env.TOR_DATA,process.env.TOR_GAME,home,path.resolve(home,'..'),path.resolve(home,'../..'),...Array.from('CDEFGHIJKLMNOPQRSTUVWXYZ',l=>l+':/SteamLibrary/steamapps/common/Tactics Ogre Reborn'),'C:/Program Files (x86)/Steam/steamapps/common/Tactics Ogre Reborn'].filter(Boolean)
const data=(supplied?[supplied]:apps).flatMap(s=>[path.resolve(s,'Data'),path.resolve(s)]).find(s=>fs.existsSync(path.join(s,'battle/battle_data_release.dat'))&&fs.existsSync(path.join(s,'FileTable.bin')))
if(!data)throw new Error('Drag the game folder or Data onto Start Sprite Studio.cmd, or open Sprite Studio.html and choose Locate game folder.')
// @@GAME_READERS@@
const mod=libraryModules()
let doc=fs.readFileSync(path.join(home,'Sprite Studio.html'),'utf8')
const motion=JSON.parse(inflateSync(Buffer.from(JSON.parse(doc.split('id="motion">')[1].split('</script>')[0]),'base64')))
const pack=a=>deflateSync(JSON.stringify(a),{level:3}).toString('base64')
// BEGIN shared reader
async function readGameLibrary({mod,read,entries,cast,pack,encode,report=()=>{}},motion){
const {source}=await mod('game/source')
source.read=async key=>({bytes:await read(key)})
const {loadBattleWeaponAction}=await mod('game/battleactions')
const {poseGroup}=await mod('game/actorposes')
const {readIndexSheet,actorNames,readImagePalette}=await mod('game/unitsprites'),{readArtArchive}=await mod('game/artassets')
const {battleData}=await mod('game/battledata'),{GameTables}=await mod('game/tables')
const {loadTexts}=await mod('game/texts'),{parsePakd}=await mod('lib/pakd')
report('Reading battle data')
const dat=(await battleData()).dat
const tables=new GameTables(dat,await loadTexts('en-us').catch(()=>new Map()))
// An actor file has no single colour number. Resolve its appearances against
// this installation, keeping alternatives for reused class and story sheets.
const u16=(r,i)=>r[i]+256*r[i+1]
async function actorPalettes(){
 const {unitTemplate:templates,class:jobs}=tables.tables
 const valid=p=>!!tables.palettes[p]
 const actors=new Map()
 function record(id){
  if(!actors.has(id))actors.set(id,{templates:[],jobs:[],roles:[],scenes:[]})
  return actors.get(id)
 }
 for(let id=1;id<templates.count;id++){
  const row=templates.row(id),actor=u16(row,58),pal=row[61]
  if(actor&&valid(pal))record(actor).templates.push({id,pal})
 }
 for(let id=1;id<jobs.count;id++){
  const row=jobs.row(id)
  for(const actor of new Set([u16(row,144),u16(row,146)]))if(actor)record(actor).jobs.push({id,pal:row[148]})
 }
 let skipped=0,units=0
 const {loadDat}=await mod('game/datfile')
 try{
  const {parseEntryPack}=await mod('game/entryunit')
  let index=0
  const packs=(await entries()).filter(n=>/^entry_unit_\d+\.dat$/i.test(n)).sort()
  for(const f of packs){
   if(index++%40===0)report('Checking unit colours',index,packs.length)
   try{
    for(const {row,sprite:[actor,portrait]} of parseEntryPack((await loadDat('battle/entry/'+f)).pakd)){
     if(!actor)continue
     const tid=u16(row,2),t=tid<templates.count?templates.row(tid):null
     // A matched named appearance can explicitly use P00 even in an enemy union.
     const fixed=t&&u16(t,58)===actor&&u16(t,64)===portrait&&portrait&&valid(t[61])
     const inherited=t&&u16(t,58)===actor&&t[61]===255
     const pal=tables.unitPalette(row)
     if(valid(pal)){
      record(actor).roles.push({job:row[6],pal,tid,fixed:!!fixed,inherited})
      units++
     }
    }
   }catch{skipped++}
  }
 }catch(e){console.warn('Battle appearances unavailable',e.message)}
 if(skipped)console.warn('Skipped battle packs',skipped)
 // Some bodies appear only in story scenes. Look up the actual cast byte in
 // one donor per recorded look. The cast index itself may lack the colour.
 try{
  const {isXlce,parseXlce}=await mod('lib/pakd')
  const looks=await cast()
  const cache=new Map()
  // Cast with no character ID or portrait is absent from the named index.
  // Read the real rows in their stock scenes, without assuming actor IDs or colours.
  for(const file of ['C2a_ST_225.dat','C2b_ST_195.dat','DLC_ST_061.dat','DLC_ST_095.dat','DLC_ST_100.dat'])
   looks.push({donors:[file],extras:true})
  for(const look of looks){
   const a=look.extras?null:record(look.sprite)
   if(a&&(a.roles.length||a.templates.length||a.jobs.some(j=>valid(j.pal))))continue
   for(const file of look.donors||[]){
    if(!/^[\w-]+\.dat$/i.test(file))continue
    if(!cache.has(file)){
     const rows=[]
     cache.set(file,rows)
     try{
      const {pakd}=await loadDat('event/scene/'+file)
      const cast=pakd.entries.find(e=>isXlce(e.data)&&parseXlce(e.data).rowSize===12)
      if(cast){const x=parseXlce(cast.data);for(let n=0;n<x.count;n++)rows.push(x.row(n))}
     }catch{continue}
    }
    if(look.extras){
     for(const row of cache.get(file)){
      const s=u16(row,6)
      if(s&&(!u16(row,0)||!u16(row,2))&&valid(row[8]))record(s).scenes.push(row[8])
     }
     continue
    }
    const r=cache.get(file).find(r=>u16(r,6)===look.sprite&&u16(r,2)===look.portrait&&u16(r,0)===look.character&&valid(r[8]))
    if(r){a.scenes.push(r[8]);break}
   }
  }
 }catch(e){console.warn('Story-only palette lookup unavailable',e.message)}
 console.log('Read',units,'battle appearances')
 function common(list){
  const tally=new Map()
  for(const p of list)tally.set(p,(tally.get(p)||0)+1)
  return [...tally].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0]
 }
 return id=>{
  const {roles,templates:tpl,jobs:classes,scenes}=record(id)
  const shared=roles.filter(r=>!r.fixed||r.inherited)
  // Prefer the ordinary job over later special/enemy versions of that job.
  const base=classes[0]
  const normal=base?shared.filter(r=>r.job===base.id):[]
  const fixed=roles.filter(r=>r.fixed).map(r=>tpl.find(t=>t.id===r.tid)).filter(Boolean)
  const named=fixed.length&&!shared.length
  const inherited=shared.filter(r=>r.inherited)
  const job=base&&valid(base.pal)&&!inherited.length&&(!shared.length||normal.length)
  let pal,origin
  if(named){
   pal=common(fixed.map(t=>t.pal));origin='Character'
   // A tie between a recurring character and a later variant uses the first template.
   const hits=p=>fixed.filter(t=>t.pal===p).length
   pal=tpl.find(t=>hits(t.pal)===hits(pal)).pal
  }else if(job){pal=base.pal;origin='Class'}
  else if(roles.length){
   const pool=inherited.length?inherited:normal.length?normal:shared.length?shared:roles
   pal=common(pool.map(r=>r.pal));origin='Battle'
  }else if(tpl.length){pal=tpl[0].pal;origin='Template'}
  else if(scenes.length){pal=common(scenes);origin='Story'}
  else{pal=0;origin='Fallback'}
  const observed=new Set([...roles.filter(r=>!named||!r.fixed).map(r=>r.pal),...fixed.map(t=>t.pal),...(!roles.length?scenes:[])])
  const variants=[pal,...[...observed].filter(p=>p!==pal).sort((a,b)=>a-b)]
  return {pal,origin,variants}
 }
}
console.log('Reading installed units and palettes…')
const resolvePalette=await actorPalettes()
function pixels(sheet,palette){
 return [sheet.width,sheet.height,encode(sheet.indices),encode(sheet.palette??palette)]
}
const bundle={actors:[],gear:{},palettes:tables.palettes.map(p=>encode(p))}
function measureWater(archive,bank){
 const masks=archive.assets.filter(t=>/_mask$/i.test(t.name)),dims=archive.assets.filter(t=>/_aura$/i.test(t.name)).map(t=>[t.width,t.height])
 const shapes=bank.frames.map(([p,...cells])=>cells.map(([u,v,w,h])=>{
  const mask=masks[p];if(!mask||mask.texture.format!==0||u+w>mask.width||v+h>mask.height)return null
  const d=mask.texture.data,pts=[],rows=Array(h).fill(0)
  for(let x=0;x<w;x+=2){
   let sum=0,n=0
   for(let y=0;y<h;y+=2){
    const j=((v+y)*mask.width+u+x)*4,r=d[j]
    if(r>=170){sum+=r*y;n+=r}
    if(d[j+1]>=245)rows[y]++
   }
   if(n)pts.push([x,sum/n])
  }
  if(!pts.length)return null
  const cut=Array.from({length:21},(_,i)=>{
   const x=pts[0][0]+i*(pts.at(-1)[0]-pts[0][0])/20,j=pts.findIndex(a=>a[0]>=x)
   if(j<=0)return Math.round(pts[0][1])
   const [a,b]=pts[j-1],[c,d]=pts[j];return Math.round(b+(d-b)*(x-a)/(c-a))
  })
  let bottom=rows.findIndex(n=>n>=w*.45)
  return {cut,bottom:bottom>0?bottom:h-2}
 }))
 return {dims,shapes}
}
function thumbnail(pages,bank,palette){
 for(const [page,...parts] of bank.frames){
  const s=pages[page]; if(!s||!parts.length)continue
  const x=Math.min(...parts.map(a=>a[4])),y=Math.min(...parts.map(a=>a[5]))
  const width=Math.max(...parts.map(a=>a[4]+a[2]))-x,height=Math.max(...parts.map(a=>a[5]+a[3]))-y
  const indices=new Uint8Array(width*height)
  for(let [u,v,w,h,dx,dy] of parts)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const n=s.indices[(j+v)*s.width+i+u]
   if(n)indices[(j+dy-y)*width+i+dx-x]=n
  }
  if(indices.some(Boolean))return pixels({indices,width,height},s.palette??palette)
 }
}
const names=await actorNames()
for(const [i,key] of names.entries()){
 if(i%5===0)report('Reading sprites',i,names.length)
 if(!key)continue
 try{
  const bank=motion.banks.findIndex(b=>b.num===poseGroup(key))
  if(bank<0)throw Error('Unknown animation layout')
  const a=await readArtArchive('object/'+key+'.dat')
  const pages=a.assets.filter(f=>f.kind==='indexed').slice(0,2).map(f=>f.sheet)
  const preference=resolvePalette(i+1),pal=preference.pal
  const thumb=thumbnail(pages,motion.banks[bank],tables.palettes[pal])
  if(!thumb)throw Error('No visible poses')
  bundle.actors.push({key,id:i+1,bank,...preference,thumb,model:measureWater(a,motion.banks[bank]),data:pack(pages.map(p=>pixels(p,tables.palettes[pal])))})
 }catch(e){console.warn(key,e.message)}
}
bundle.weaponPalettes=[];bundle.choices=[]
try{
 const raw=parsePakd(dat.pakd.entries[1].data).entries[0].data
 for(let i=0;i<256;i++){let p=readImagePalette(raw,i);if(!p)break;bundle.weaponPalettes.push(encode(p))}
}catch(e){console.warn('Weapon palette list unavailable',e.message)}
report('Reading weapons')
const equipment=tables.tables.armament
const defaults=new Set(motion.weapons.map(w=>w.id))
const images=new Set()
for(let id=1;id<equipment.count;id++)try{
 const row=equipment.row(id),image=row[108]+row[109]*256,group=row[102]
 if(!image||!motion.weapons.some(w=>w.group===group))continue
 const w=await loadBattleWeaponAction(id,0)
 if(!w)throw Error('Missing artwork')
 const s=readIndexSheet(w.image)
 if(!s||s.width!==256||s.height!==(group===15?192:64)||!s.indices.some(Boolean))throw Error('Unsupported artwork')
 const art=pixels(s,w.palette)
 if(defaults.has(id))bundle.gear[id]=art
 bundle.choices.push({id,group,image,name:tables.armsName(id)||'Sprite '+image,atk:row[25],data:defaults.has(id)?null:pack(art)})
 images.add(image)
}catch(e){console.warn('Skipped item',id,e.message)}
console.log(bundle.actors.length,'units,',bundle.palettes.length,'body palettes,',bundle.weaponPalettes.length,'weapon palettes,',images.size,'weapon sheets,',bundle.choices.length,'equipment entries')

if(!bundle.actors.length)throw Error('No battle sprites could be read. Check the object folder inside Data.')
return bundle
}
// END shared reader
const bundle=await readGameLibrary({
 mod,pack,encode:b=>Buffer.from(b).toString('base64'),
 read:key=>{
  const file=path.resolve(data,key)
  if(!file.startsWith(path.resolve(data)+path.sep))throw Error('Unexpected editor path')
  return new Uint8Array(fs.readFileSync(file))
 },
 entries:()=>fs.readdirSync(path.join(data,'battle/entry')),
 cast:stockCast
},motion)
const html=doc.replace('<script type="application/json" id="samples">null</script>',()=>'<script type="application/json" id="samples">"'+pack(bundle)+'"</script>')
if(html===doc)throw Error('Wrong template')
const ticket=randomUUID(),server=createServer((req,res)=>{
 if(req.headers.host!==addr||!['GET','HEAD'].includes(req.method)||req.url!=='/'+ticket){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'})
 res.end(html)
 clearTimeout(expiry)
 expiry=setTimeout(()=>server.close(),90*60*1000)
})
let addr,expiry
server.listen(0,'127.0.0.1',()=>{
 addr='127.0.0.1:'+server.address().port
 let url='http://'+addr+'/'+ticket
 console.log('TO:R Sprite Studio   '+url)
 console.log('Runs locally. You can close this window after the page opens. To reload later, launch again.')
 if(!process.argv.includes('--test'))spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'}).unref()
 expiry=setTimeout(()=>server.close(),90*60*1000)
})

