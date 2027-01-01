// Read only the game files the library asks for. No scripts from the
// selected folder are evaluated. The browser never grants write access.
const folderError='Choose the Tactics Ogre Reborn folder or its Data folder. Studio needs FileTable.bin, battle and object.'
function gameIO(read,entries,report){
 return {mod:libraryModules(),read,entries,cast:stockCast,encode:b=>new Uint8Array(b),pack:value=>value,report}
}
async function readGameFolder(selection,motion,report){
 const required=['filetable.bin','battle/battle_data_release.dat']
 if(selection.kind==='directory'){
  let root=selection
  try{root=await selection.getDirectoryHandle('Data')}catch(e){if(e.name!=='NotFoundError')throw e}
  const folders=new Map([['',root]])
  async function folder(name){
   if(!folders.has(name)){
    const split=name.lastIndexOf('/'),base=await folder(split<0?'':name.slice(0,split))
    folders.set(name,await base.getDirectoryHandle(name.slice(split+1)))
   }
   return folders.get(name)
  }
  const file=async key=>{
   const n=key.lastIndexOf('/'),d=await folder(n<0?'':key.slice(0,n))
   return d.getFileHandle(key.slice(n+1))
  }
  try{await file('FileTable.bin');await file(required[1]);await folder('object')}
  catch(e){if(e.name==='NotFoundError')throw Error(folderError);throw e}
  return readGameLibrary(gameIO(async key=>new Uint8Array(await (await (await file(key)).getFile()).arrayBuffer()),async()=>{
   const names=[]
   for await(const n of (await folder('battle/entry')).keys())names.push(n)
   return names
  },report),motion)
 }
 // Browsers without the File System Access API provide a relative FileList.
 const map=new Map()
 for(const file of selection){
  const key=file.webkitRelativePath.split('/').slice(1).join('/').toLowerCase().replace(/^data\//,'')
  if(/^(?:filetable\.bin$|(?:battle|object|event\/scene|localize)\/)/.test(key))map.set(key,file)
 }
 if(!required.every(k=>map.has(k))||![...map.keys()].some(k=>k.startsWith('object/')))throw Error(folderError)
 return readGameLibrary(gameIO(async key=>{
  const file=map.get(key.toLowerCase())
  if(!file)throw Error('Missing '+key)
  return new Uint8Array(await file.arrayBuffer())
 },()=>[...map.keys()].filter(k=>k.startsWith('battle/entry/')).map(k=>k.slice(13)),report),motion)
}
async function useLibrary(setup){
 const stock={},selected={},choices=setup.choices||[]
 for(const [id,img]of Object.entries(setup.gear))stock[id]=indexed(img)
 const defaults={...stock}
 for(const w of D.weapons){
  const alt=choices.find(a=>a.group===w.group)
  if(!stock[w.id]&&alt?.data){stock[w.id]=indexed(await unpack(alt.data));selected[w.id]=alt}
 }
 const actors=(setup.actors||[]).map(a=>({...a,name:actorLabel(a.key)}))
 if(!actors.length)throw Error('No game sprites found. '+folderError)
 const bodies=setup.palettes.map(bytes),weapons=setup.weaponPalettes.map(bytes)
 weaponCache.clear();lastWeaponKey=''
 gear=stock;baseGear=defaults;gearChoices=choices;gearSelection=selected
 gamePalettes=bodies;weaponPalettes=weapons;gameActors=actors
 $('gameCount').textContent=actors.length
 $('game').title='Browse '+actors.length+' battle sprites or choose another installation.'
 gameSearch='';gameType='all'
}
function folderPrompt(message=''){
 show('folder','Locate game folder','<p>Select <b>Tactics Ogre Reborn</b> or its <b>Data</b> folder to load units, weapons and palettes. Studio reads the files locally and leaves the game unchanged.</p><p id="fileError" class="alert" hidden></p><button id="chooseData" class="primary">'+icon('folder')+'Choose folder</button><p>For automatic loading, open <b>Start Sprite Studio.cmd</b> in the game folder.</p>')
 if(message){$('fileError').hidden=false;$('fileError').textContent=message}
 click('chooseData',pickGameFolder)
}
async function pickGameFolder(){
 if(!window.showDirectoryPicker){$('dataFiles').click();return}
 let root
 try{root=await window.showDirectoryPicker({id:'reborn-data',mode:'read'})}
 catch(e){
  if(e.name==='AbortError')return
  folderPrompt('This browser needs the standard folder picker. Select Data in the next window.')
  click('chooseData',()=>$('dataFiles').click());return
 }
 await connectFolder(root)
}
async function connectFolder(root){
 show('scanning','Reading game folder','<p id="scanNote" role="status">Checking files…</p><progress id="scanProgress"></progress><p>You can close this window to cancel.</p>')
 const note=$('scanNote'),meter=$('scanProgress')
 const current=()=>modal.open&&mode==='scanning'&&note.isConnected
 try{
  const setup=await readGameFolder(root,D,(label,n,total)=>{
   if(!current())throw new DOMException('Cancelled','AbortError')
   note.textContent=label+(total?' · '+n+' / '+total:'…')
   if(total){meter.max=total;meter.value=n}else meter.removeAttribute('value')
  })
  if(!current())return
  await useLibrary(setup)
  closeBox()
  if(!unit||unit.key)await loadActor(gameActors.find(a=>a.key===(unit?.key||'Denim'))||gameActors[0])
  else{updateBodyPalette();listActions();choose(clip,true)}
  browseGame()
 }catch(e){if(current())folderPrompt(e.name==='NotAllowedError'?'Read access was declined. Choose the game folder to try again.':e.message)}
}
