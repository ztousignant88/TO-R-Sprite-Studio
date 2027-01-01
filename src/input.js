const modal=$('dialog'),content=$('content')
function show(kind,title,html,wide=false){
 mode=kind;modal.classList.toggle('wide',wide);$('dTitle').textContent=title;content.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function closeBox(){if(mode==='exporting')return;modal.close();mode='';board=[]}
modal.oncancel=e=>{e.preventDefault();closeBox()}
modal.onclick=e=>{if(e.target===modal){let b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeBox()}}
click('close',closeBox)
function options(list,value){return list.map(([v,s])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(s)+'</option>').join('')}
function bankOptions(i){return options(D.banks.map((v,j)=>[j,v.name]),i)}
function card(parent,title,note,f,cb,on=false){
 let b=el('button','card'+(on?' active':''),'<b>'+esc(title)+'</b><span>'+esc(note)+'</span>'),c=cv(196,152);b.prepend(c)
 if(f)mini(c,f)
 b.onclick=cb;parent.append(b);return c
}
function openFiles(){
 show('files','Open sprite sheets','<button id="choose">'+icon('folder')+'Open PNGs or Studio project</button><p>Choose your .torstudio project, both Reborn body pages, or a uniform grid in pose order. Loading stays on your device.</p><div id="saved" class="cards"></div><div class="actions"><button id="old">Load Battle Sheets weapons</button></div><p>Use a previous Battle-Sheets.html to read the weapon layers locally. No scripts from the file are run.</p>')
 {let b=el('button','',icon('grid')+'Game sprites'+(gameActors.length?' · '+gameActors.length:''));b.onclick=browseGame;content.prepend(b)}
 const blank=el('button','',icon('layers')+'New blank sprite');blank.onclick=newSprite;content.prepend(blank)
 click('choose',()=>$('files').click());click('old',()=>$('files').click())
 for(let u of library){
  let c=card($('saved'),u.name,D.banks[u.bank].name,null,()=>{closeBox();activate(u)},unit===u)
  if(!u.poses)u.poses=slice(u)
  const p=u.poses.find(Boolean)
  if(p){let s=Math.min(175/p.c.width,140/p.c.height);ctx(c).drawImage(p.c,(196-p.c.width*s)/2,(152-p.c.height*s)/2,p.c.width*s,p.c.height*s)}
 }
}
async function bitmap(file){
 if(!file||!(/\.png$/i.test(file.name))||file.size>25000000)throw Error('Choose PNG sprite sheets under 25 MB.')
 const h=new DataView(await file.slice(0,24).arrayBuffer())
 if(h.byteLength<24||h.getUint32(0)!==0x89504e47||h.getUint32(16)*h.getUint32(20)>16777216)throw Error('Invalid or oversized PNG.')
 let im=await createImageBitmap(file),c=cv(im.width,im.height);ctx(c).drawImage(im,0,0);im.close();await readSlots(file,c);return c
}
const sampleError=s=>{if(modal.open){$('fileError')?.remove();let e=el('p','alert',esc(s));e.id='fileError';content.prepend(e);modal.scrollTop=0}else toast(s)}
async function openInput(files){
 try{
  if(!files.length)return
  if(files.length===1&&/\.torstudio$/i.test(files[0].name))return await advancedProject(files[0])
  if(files.length===1&&/\.html?$/i.test(files[0].name))return await oldEquip(files[0])
  if(files.length>2)throw Error('Load one grid or a matching pair of Body 1 and Body 2 PNGs.')
  let input=await Promise.all(files.map(bitmap)),pages=[null,null]
  for(let c of input){
   let p=(c.width===512&&c.height===384||c.width===2048&&c.height===1760)?0:c.width===1024&&c.height===256?1:-1
   if(p<0||pages[p]){if(input.length>1)throw Error('A native pair uses a 512 × 384 page and a 1024 × 256 page. Open a uniform grid by itself.');break}
   pages[p]=c
  }
  let W=input[0].width,H=input[0].height,native=pages.some(Boolean),base=files[0].name.replace(/\.png$/i,'').replace(/[- _]*body[- _]*[12]$/i,'')||'Custom sprite'
  let hint=base.toLowerCase(),guess=[/^(denim|denam)/,/dragon|dra_/,/ark|holy/,/dark/,/frost|ice/,/thunder/,/octopus/,/gryphon|griffin|cockatrice/,/cyclops|golem|gol_/,/hydra/].reduce((k,re,i)=>re.test(hint)?i:k,0)
  if(/rodrick|dorgalua/.test(hint))guess=10
  if(pages[0]?.width===2048)guess=11
  if(!guess&&W===512&&H===512)guess=1
  let cols=W%7===0?7:4,rows=H%128===0?H/128:4
  const number=(key,val,min=0)=>'<input type="number" id="'+key+'" value="'+val+'" min="'+min+'" max="2048" style="width:76px">'
  show('layout','Sheet layout','<p>'+files.map((f,i)=>esc(f.name)+' · '+input[i].width+' × '+input[i].height).join('<br>')+'</p><label>Unit name<input type="text" maxlength="64" id="newName" value="'+esc(base)+'"></label><label>Animation layout<select id="family">'+bankOptions(guess)+'</select></label><label>Sheet type<select id="sheetType">'+(native?'<option value="pages">Reborn body pages</option>':'')+(input.length===1?'<option value="grid">Uniform grid</option>':'')+'</select></label><div id="gridOptions"><div class="row"><label>Columns '+number('cols',cols,1)+'</label><div class="spacer"></div><label>Rows '+number('rows',rows,1)+'</label></div><div class="row"><label>Pivot X '+number('ox',Math.round(W/cols/2))+'</label><div class="spacer"></div><label>Pivot Y '+number('oy',108)+'</label></div><p id="tileInfo"></p></div><div id="comment"></div><label id="revisionBox">Replace current sprite and keep playhead<input type="checkbox" id="revise"></label><div class="actions"><button id="back">Back</button><button class="primary" id="ok">Preview sprite</button></div>')
  $('revisionBox').hidden=!unit
  $('revise').checked=!!unit&&unit.name===base
  changed('revise',()=>{if($('revise').checked){$('family').value=unit.bank;$('newName').value=unit.name}detail()})
  function detail(){
   const i=+$('family').value,grid=$('sheetType').value==='grid',x=+$('cols').value,y=+$('rows').value
   $('gridOptions').hidden=!grid
   $('tileInfo').textContent=Number.isInteger(W/x)&&Number.isInteger(H/y)?W/x+' × '+H/y+' pixels per cell. Pose 00 starts at the top left.':'Use a grid that divides the image evenly.'
   $('comment').innerHTML=(i===3?'<p class="alert">Dark Dragon action 95 references missing poses 27 and 28. It is excluded.</p>':'')+(!grid&&!pages.every(Boolean)?'<p class="alert">Only one body page selected. Missing frames will be marked.</p>':'')+(grid&&i&&x*y< D.banks[i].frames.length?'<p class="alert">This grid does not cover every pose. Use the native page pair to preview the complete set.</p>':'')
  }
  for(let k of ['cols','rows'])$(k).oninput=()=>{$('ox').value=Math.round(W/+$('cols').value/2)||0;$('oy').value=Math.round(H/+$('rows').value*108/128)||0;detail()}
  changed('family',detail);changed('sheetType',detail);detail()
  click('back',openFiles)
  click('ok',()=>{
   const u={bank:+$('family').value,name:$('newName').value.trim()||base,pages}
   if($('sheetType').value==='pages'&&pages[0]&&(pages[0].width===2048)!==(u.bank===11))return sampleError('Dorgalua XL needs its 2048 × 1760 first body page. Select the matching layout.')
   if($('sheetType').value==='grid'){
    let [cols,rows,ox,oy]=['cols','rows','ox','oy'].map(k=>$(k).valueAsNumber)
    if(![cols,rows,ox,oy].every(Number.isInteger)||cols<1||rows<1||W%cols||H%rows||ox<0||oy<0||ox>W/cols||oy>H/rows||W/cols>1024||H/rows>1024)return sampleError('Check the grid and pivot. Use whole cells up to 1024 × 1024 with the pivot inside each cell.')
    u.pages=input;u.grid={cols,rows,ox,oy}
   }
   const replace=unit&&$('revise').checked&&u.bank===unit.bank
   if(replace&&!u.grid&&!unit.grid)u.pages=u.pages.map((p,i)=>p||copyPage(unit.pages[i]))
   if(unit?.pal>=0)u.suggestedPal=unit.pal
   connectSlots(u);u.importedIndexed=!!u.indices;u.poses=slice(u)
   if(!u.poses.some(Boolean))return sampleError('These cells are empty. Check the layout and PNG transparency.')
   if(replace){
    const frame=tick,view=direction,was=playing,action=clip,z=zoom,x=panX,y=panY,loc=library.indexOf(unit)
    u.offset=offset;u.lastOffset=unit.lastOffset;if(loc<0||unit.draft)library.push(u);else library[loc]=u;closeBox();activate(u);direction=view
    const next=action.pose!=null?action:items.find(v=>v.id===action.id&&v.weapon?.id===action.weapon?.id&&v.name===action.name)
    choose(next||items[0]);listActions();zoom=z;panX=x;panY=y;setTick(frame,false);run(was);refresh(true)
    toast('Sprite updated at tick '+Math.floor(tick))
   }else{library.push(u);closeBox();activate(u)}
  })
 }catch(e){sampleError(e.message)}
}
async function oldEquip(file){
 if(file.size>100000000)throw Error('Battle Sheets file is too large.')
 let match=(await file.text()).match(/<script type="application\/json" id="data">([\s\S]+?)<\/script>/)
 if(!match)throw Error('Open an earlier humanoid Battle-Sheets.html to read its embedded weapon layers.')
 const data=JSON.parse(match[1])
 if(!Array.isArray(data.layers)||data.layers.length>500||!Array.isArray(data.actions))throw Error('This viewer has no supported weapon layers.')
 let images=await Promise.all(data.layers.map(async b=>{
  let buf=bytes(b),dv=new DataView(buf.buffer)
  if(dv.getUint32(0)!==0x89504e47||dv.getUint32(16)>512||dv.getUint32(20)>512)throw Error('Bad weapon layer')
  return await createImageBitmap(new Blob([buf],{type:'image/png'}))
 }))
 let next={}
 for(let a of data.actions){
  let w=D.weapons.find(w=>w.id===a.id)
  if(!w?.tracks[a.index])continue
  if(!a.views?.length||a.views.length!==2||a.views.some(t=>!Array.isArray(t.frames)||!t.frames.length||t.frames.some(r=>r.length!==8||!r.every(Number.isFinite))))throw Error('Unsupported layer format')
  next[a.id+'-'+a.index]={images,views:a.views}
 }
 if(!Object.keys(next).length)throw Error('No compatible weapon animations found.')
 legacy=next;closeBox();if(unit)choose(clip,true)
 toast(Object.keys(legacy).length+' weapon tracks loaded')
}
function poseGrid(){
 show('poses','Pose index','<p>'+esc(unit.name)+' · '+esc(bank.name)+' · Choose a cell to inspect it on the stage. Blank cells are missing from this sheet.</p><div class="cards" id="poseCards"></div>',true)
 viewedBody().poses.forEach((p,n)=>{
  let f={b:[0,n,0,0,0,0]}
  card($('poseCards'),'F'+pad(n)+' · '+poseLabel(n),p?p.c.width+' × '+p.c.height+' px':'No artwork',f,()=>{closeBox();run(false);choose({pose:n,name:poseLabel(n)})},track.frames[seqIndex].pose===n)
 })
}
function presets(){
 let result={'Essentials':items.filter(a=>a.group<4&&(a.group!==2||!equipped()||[53,140,313].includes(a.weapon?.id))&&!['Walk II','Brisk walk','Dash','Spring','Step hold','Crouch hold','Special motion','Step pose','Long walk','Reach','Slow movement','Arms raised','Item motion II','Special attack'].includes(a.name))}
 if(equipped())result['Weapons + cast']=[...items.filter(a=>a.group===2),items.find(a=>a.id===23)].filter(Boolean)
 for(let [n,name]of groups.entries()){let set=items.filter(a=>a.group===n);if(set.length)result[name]=set}
 result['All animations']=items;return result
}
function overview(){
 const sets=presets();if(!sets[currentPreset])currentPreset='Essentials'
 show('sheet','Animation sheet','<div class="row"><select id="preset" aria-label="Animation group">'+options(Object.keys(sets).map(k=>[k,k+' ('+sets[k].length+')']),currentPreset)+'</select><select id="view" aria-label="Direction">'+options(facing.map((f,i)=>[i,f]),direction)+'</select><div class="spacer"></div><button id="toggleBoard">Clear selection</button><button id="boardplay">'+(playing?'Pause':'Play')+'</button><button class="primary" id="sheetgif">'+icon('export')+'Export GIF</button></div><p>Click any animation to inspect it. Select up to 24 clips for a sheet export.</p><div class="cards" id="cards"></div>',true)
 changed('preset',()=>{currentPreset=$('preset').value;overview()});changed('view',()=>{direction=+$('view').value;choose(clip,true);listActions();overview()})
 click('boardplay',()=>{run(!playing);$('boardplay').textContent=playing?'Pause':'Play'})
 board=sets[currentPreset].map(a=>{
  const t=take(a),box=bounds(t.frames),c=card($('cards'),a.name,t.missing.length?'Missing '+t.missing.map(n=>'F'+n).join(', '):'#'+pad(a.id)+' · '+(a.weapon?weaponName(a):t.length+' ticks'),null,()=>{closeBox();choose(a)},a===clip)
  if(t.missing.length)c.parentNode.classList.add('bad')
  const check=el('input');check.type='checkbox';check.checked=!t.missing.length&&sets[currentPreset].length<=24;check.disabled=!!t.missing.length
  check.style.cssText='position:absolute;right:6px;top:6px;transform:scale(.8)';check.title='Include in GIF';check.setAttribute('aria-label','Include '+a.name)
  check.onclick=e=>e.stopPropagation();c.parentNode.append(check)
  mini(c,t.frames[0],box);return {track:t,box,c,tick:0,idx:0,check}
 })
 function toggleBoardLabel(){$('toggleBoard').textContent=board.some(b=>b.check.checked)?'Clear selection':'Select up to 24'}
 toggleBoardLabel()
 for(let b of board)b.check.onchange=toggleBoardLabel
 click('toggleBoard',()=>{
  let count=board.some(b=>b.check.checked)?0:24
  for(let b of board)b.check.checked=!b.check.disabled&&count-- > 0
  toggleBoardLabel()
 })
 click('sheetgif',()=>{let clips=board.filter(b=>b.check.checked).map(b=>b.track);if(!clips.length||clips.length>24)return sampleError('Choose 1–24 complete clips using their switches.');exportDialog(clips,true)})
}
function help(){
 show('help','Using TO:R Sprite Studio','<h3>Game sprites</h3><p>Choose Game sprites to browse your installation. Locate game folder reads the Tactics Ogre Reborn directory or its Data folder. Choose it again to change installations or refresh after applying a mod. Your files stay on this computer.</p><h3>Advanced workspace</h3><p>Open a sprite and choose Advanced. Compare two poses or a read-only Reference. Use + Scratch to store pieces, M for a rectangle, Q for a lasso, W for a wand and V to move. Paste floats until you click outside the outline or press Enter. Esc cancels the paste. Shift-click the pose strip for batch changes. Position previews shifts and Finish previews shading. Save project keeps layers, scratch and reference art in a .torstudio file. Export flattens visible layers.</p><h3>Paint a sprite</h3><p>Choose Edit pixels for the current pose or Open sheets → New blank sprite. Paint on a copy, switch poses and watch the live action. Use the palette selector to try other colours on indexed sprites. Save sheets downloads the body pages together. Save before closing the tab.</p><h3>Hand and foot guides</h3><p>In the humanoid editor, press H or select Guides. Gold rings mark reference hands and mint lines mark boot tips. Blue crosses estimate where the weapon meets a hand. Use Find strike on the stage and set Weapon offset before opening Edit pixels. Hover over any guide or its button for details. The guides stay out of exports.</p><h3>Game colours</h3><p>In game mode, the Sprite sheet palette lists the starting colour and recorded variants first. For an imported indexed sheet, switch palettes here to preview the same colour slots during playback. Choose Sheet palette to return to the original colours. GIFs follow the preview. Edit pixels opens the original. Use Convert to game palette separately to map colours onto new slots in a copy. Check faction swaps before sharing.</p><h3>Load artwork</h3><p>Drop the two transparent body PNGs from the editor (512 × 384 and 1024 × 256) together. Choose the unit’s animation layout. Grids use numbered frames in reading order, usually 7 × 4 for grounded humanoids or 4 × 4 for the first 16 monster poses. Set a consistent foot pivot. No images are uploaded.</p><p>For a revision, drop the new PNGs and tick Replace current sprite. The pose, tick, facing, zoom and weapon height stay in place. A single replacement body page keeps the other loaded page.</p><h3>Water and aura</h3><p>Water &amp; aura generates helpers from the current body artwork. Select a pose, drag its waterline and check Play walk. The aura tab has softness, strength, positioning and a touch-up brush. Save set writes the body, water mask and aura files together. Done keeps the settings in your working copy for this tab.</p><h3>Check the movement</h3><p>Select an action, turn the unit with the diagonal arrows and use Frames to step through the pose changes. A single-pose hit holds its native timing. Sequences combine several native actions for review. The six extra humanoid flight cells are optional on ground units. The Flood Dragon has no flight track.</p><h3>Inspect the art</h3><p>Click the sprite sheet to check each pose. The crosshair beside Sprite sheet switches to the source PNG, highlighting every cell used by the current pose. Hover for coordinates. Turn on pivot guides for the ground origin and orange cell boundaries. Onion skin overlays the previous frame. Drag the preview to pan and click its zoom value to fit.</p><p>Action numbers are from Reborn. Unconfirmed names are descriptive. Only unit motion and held equipment are shown. Projectiles, spell effects, targets and sound are separate in the game.</p><h3>Paint weapons</h3><p>Open Weapons with or without a unit loaded. Pick a game item or a blue placeholder, import a PNG or draw a new sheet. Select any cell to paint it. Find use checks attack variants and directions. Template shows the reference underneath. Hands locates the reference palms in weapon coordinates. Keep draft saves to this tab. Use on stage previews your copy on the current unit. Save PNG downloads the whole sheet.</p><h3>Check weapon height</h3><p>Positive offsets raise the weapon 4 texture pixels per unit. Use Check grip to see the sword strike. Adjustments affect previews and exports here only. Load a 256 × 64 weapon PNG for the selected type, or 256 × 192 for a whip. Run the local launcher or open an existing Battle-Sheets.html for game weapons.</p><h3>Save</h3><p>Export the current action or open Animation sheet and select clips to export together. PNG captures the current body and weapon. Guides, tile and onion skin stay out of exports.</p><p><kbd>Space</kbd> Play / pause　 <kbd>←</kbd> <kbd>→</kbd> Step　 <kbd>Shift</kbd> + arrows Step one tick　 <kbd>Home</kbd> Restart　 <kbd>/</kbd> Find　 <kbd>G</kbd> Guides　 <kbd>O</kbd> Onion　 <kbd>F</kbd> Focus　 <kbd>L</kbd> Loop</p>')
}

