function focus(){document.body.classList.toggle('focus');if(unit)screen()}
function toggle(id){$(id).checked=!$(id).checked;$(id).dispatchEvent(new Event('change'))}
function zoomStage(step){
 if(!track)return
 let old=parseFloat($('fit').textContent)||1
 zoom=clamp(old+(old<=1&&step<0||old<1&&step>0?.25:1)*step,.25,12);screen()
}
function background(i){
 bg=i;for(let [j,b]of [...$('swatches').children].entries())b.classList.toggle('active',j===i)
 screen()
}
function grip(){
 if(!unit||!equipped())return
 const a=clip.weapon?clip:items.find(a=>a.weapon?.id===53)
 if(!a)return
 choose(a,true)
 const candidates=track.frames.filter(f=>[17,20,24,25].includes(f.pose)&&(!gearOn||f.w))
 // Skip the spear's two-tick transition before the extended thrust.
 const ix=track.frames.indexOf((a.weapon.id===140&&candidates.find(f=>f.start>=22))||candidates[0])
 const first=ix>=0?ix:track.frames.findIndex(f=>!!f.w)
 setTick(track.frames[Math.max(0,first)].start)
}
function controls(){
 click('connect',pickGameFolder)
 changed('dataFiles',e=>{const list=[...e.target.files];e.target.value='';if(list.length)connectFolder(list)})
 changed('bodyPalette',previewBodyPalette)
 click('convertBody',convertBody)
 changed('gearPick',selectEquipment)
 click('helpers',helperDialog)
 click('armory',()=>openWeapons())
 click('editWeapon',()=>openWeapons(true))
 click('fastAdvanced',()=>advancedEditor(unit));click('edit',()=>openEditor());click('newBlank',newSprite);click('game',browseGame)
 click('help',help);click('switch',openFiles);click('open',openFiles);click('start',()=>$('files').click())
 changed('files',()=>{openInput([...$('files').files]);$('files').value=''})
 click('locate',()=>{locate=!locate;$('locate').setAttribute('aria-pressed',locate);atlas()})
 click('poses',poseGrid);click('map',poseGrid)
 click('compare',()=>changeOffset(offset?0:unit.lastOffset));click('reset',()=>{changeOffset(0);unit.lastOffset=0;updateGrip()});click('less',()=>changeOffset(offset-1));click('more',()=>changeOffset(offset+1))
 $('raise').oninput=e=>changeOffset(+e.target.value);changed('height',e=>changeOffset(+e.target.value));click('checkGrip',()=>{if(!clip.weapon&&$('find').value){$('find').value='';listActions()}grip()})
 changed('equipment',()=>{gearOn=$('equipment').checked;choose(clip,true)})
 click('custom',()=>{
  if(!clip.weapon)grip()
  const id=clip.weapon.id
  if(custom[id]){delete custom[id];listActions();choose(clip,true);return}
  $('gearfile').click()
 })
 changed('gearfile',async e=>{
  const id=clip.weapon.id,file=e.target.files[0];e.target.value=''
  if(!file)return
  try{let c=await bitmap(file),h=id===273?192:64;if(c.width!==256||c.height!==h)throw Error('Choose a 256 × '+h+' PNG.')
   custom[id]=c;gearOn=$('equipment').checked=true;listActions();choose(clip,true);toast('Weapon loaded for '+clip.weapon.label)
  }catch(e){toast(e.message)}
 })
 for(let b of $('directions').children)b.onclick=()=>{direction=+b.dataset.dir;listActions();choose(clip,true)}
 click('prev',()=>step(-1));click('next',()=>step(1));click('play',()=>{if(!playing&&tick>=track.length-1)tick=0;run(!playing)})
 click('restart',()=>{setTick(0,false);run(true)});click('loop',()=>{looping=!looping;$('loop').setAttribute('aria-pressed',looping)})
 $('seek').oninput=e=>setTick(+e.target.value);changed('rate',e=>speed=+e.target.value)
 click('snapshot',savePose);click('save',()=>exportDialog([track]))
 click('overview',overview);click('full',focus);click('minus',()=>zoomStage(-1));click('plus',()=>zoomStage(1));click('fit',()=>{zoom=panX=panY=0;screen()})
 click('bg',()=>background((bg+1)%themes.length))
 themes.forEach(([name,col],i)=>{let b=el('button');b.style.background=i===4?'repeating-conic-gradient(#43515a 0 25%,#7e8e99 0 50%) 0 0 / 12px 12px':col;b.title=name;b.setAttribute('aria-label',name);b.onclick=()=>background(i);$('swatches').append(b)})
 background(0)
 for(let [k,v]of [['pivot','guides'],['onion','skin']]){
  click(v,()=>toggle(k));changed(k,()=>{$(v).setAttribute('aria-pressed',$(k).checked);screen()})
 }
 changed('tile',screen)
 let pan=null
 $('screen').onpointerdown=e=>{if(e.button!==0)return;pan=[e.clientX-panX,e.clientY-panY];e.target.setPointerCapture(e.pointerId)}
 $('screen').onpointermove=e=>{if(pan){panX=e.clientX-pan[0];panY=e.clientY-pan[1];screen()}}
 $('screen').onlostpointercapture=()=>pan=null
 $('screen').onwheel=e=>{if(e.ctrlKey)return;e.preventDefault();zoomStage(-Math.sign(e.deltaY))}
 $('screen').ondblclick=()=>$('fit').click()
 $('find').oninput=listActions
 $('find').onkeydown=e=>{if(e.key==='Enter'){$('list').querySelector('button')?.click();e.target.blur()}else if(e.key==='Escape'){e.target.value='';e.target.blur();listActions()}}
 click('expand',()=>{
  const all=[...$('list').querySelectorAll('details')];openAll=all.some(d=>!d.open)
  all.forEach(d=>d.open=openAll);$('expand').title=openAll?'Collapse groups':'Expand all groups'
 })
 document.onkeydown=e=>{
  if($('workbench').open||$('weapons').open||$('aux').open||$('editor').open||modal.open||e.ctrlKey||e.altKey||e.metaKey||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='range')return
  const k=e.key.toLowerCase()
  if(k==='/'){e.preventDefault();$('find').focus();return}
  if(!track)return
  const cmd={' ':'play','home':'restart',o:'skin',l:'loop',g:'guides',f:'full','+':'plus','-':'minus','0':'fit'}[k]
  if(cmd){e.preventDefault();$(cmd).click()}
  if(k==='escape'&&document.body.classList.contains('focus'))focus()
  if(['arrowleft','arrowright'].includes(k)){
   if(e.target.id==='raise')return
   e.preventDefault();const dir=k==='arrowleft'?-1:1;e.shiftKey?setTick(Math.floor(tick)+dir):step(dir)
  }
 }
 window.ondragover=e=>{e.preventDefault();if(!$('workbench').open&&!$('weapons').open&&!modal.open&&!$('editor').open&&!$('aux').open)$('drop').hidden=false}
 window.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true}
 window.ondrop=e=>{e.preventDefault();$('drop').hidden=true;if(!$('workbench').open&&!$('weapons').open&&!$('aux').open&&!$('editor').open&&mode!=='exporting')openInput([...e.dataTransfer.files])}
 new ResizeObserver(screen).observe($('stage'))
}
async function start(){
 D=await unpack(JSON.parse($('motion').textContent))
 for(const [id,img] of Object.entries(await unpack(JSON.parse($('light').textContent))))fallbackGear[id]=indexed(img)
 let libraryError
 try{
  const data=JSON.parse($('samples').textContent)
  if(data)await useLibrary(await unpack(data))
 }catch(e){libraryError=e.message}
 controls()
 if(gameActors.length)await loadActor(gameActors.find(a=>a.key==='Denim')||gameActors[0]);else{
  $('welcome').hidden=false;run(false)
  for(let a of document.querySelectorAll('#space button:not(#start):not(#newBlank):not(#connect), #space input,#space select,#inspector input,#inspector button,#overview,#save'))a.disabled=true
  $('gear').hidden=true
  if(libraryError)folderPrompt('The automatic scan could not load the game. '+libraryError)
 }
 requestAnimationFrame(animate)
}
start().catch(e=>{console.error(e);toast('Could not load TO:R Sprite Studio. Open this HTML in an up-to-date desktop browser. '+e.message)})

