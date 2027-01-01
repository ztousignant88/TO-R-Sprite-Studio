let dirtyStudio=false
window.addEventListener('beforeunload',e=>{if(dirtyStudio){e.preventDefault();e.returnValue=''}})
function openEditor(first=null,session=null){
 const dlg=$('editor')
 if(dlg.open||!session&&!unit)return
 const w=session?.row.w,sheet=session?.sheet
 const spinning=playing,original=unit,originalAction=clip,initialTick=w?session.tick:tick,originalGear=gearOn
 const wasDirty=dirtyStudio
 const paletteBank=w?weaponPalettes:gamePalettes
 const name=w?session.row.name:original.name
 run(false)
 const work=w?{pages:[copyPage(sheet)],name}:{...unit,pages:unit.pages.map(copyPage),indices:unit.indices?.map(p=>p?.slice())}
 if(w)connectSlots(work,paletteBank)
 else{
  unit=work;work.poses=slice(work)
  if(work.indices)for(const [j,p] of work.pages.entries())if(p){p.slots=work.indices[j];p.colors=work.ownPalette||gamePalettes[work.pal]}
 }
 const cells=w?Array.from({length:sheet.height/16},(_,i)=>[0,[i%4*64,(i>>2)*64,64,64,-32,-32]]):bank.frames.map((f,n)=>work.grid?[0,...regions(n).map(p=>[...p,-work.grid.ox,-work.grid.oy])]:f)
 const valid=i=>{
  if(!cells[i]||cells[i].length<2)return false
  const page=work.pages[cells[i][0]]
  return !!page&&cells[i].slice(1).every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=page.width&&y+h<=page.height)
 }
 const preview=a=>w?session.take(a,session.dir,work.pages[0]):take(a)
 const raw=w?preview(session.action):track
 const key=f=>w?f.w?.idx:f.pose
 let pos=first??key(raw.frames[at(raw,initialTick)]);if(!valid(pos))pos=raw.frames.map(key).find(valid)??cells.findIndex((_,i)=>valid(i))
 if(pos==null||pos<0){unit=original;gearOn=originalGear;run(spinning);return toast('No editable cells in these pages. Check the selected layout.')}
 const hasGuides=!w&&unit.bank===0
 let marks,markedFrame
 const tools=[['pencil','Pencil','B'],['eraser','Eraser','E'],['fill','Fill','F'],['dropper','Pick colour','I'],['line','Line','L']]
 let tile,part=0,pg,x,y,width,height,offX,offY,buf,tool='pencil',stroke,drag,zoomPx=0,scale=1,changedArt=false,swatch,slot=1,ink='#ffffff',palette,chosen=work.pal??0
 let history=[],future=[],clipPixels=null,activeAction=w?session.action:clip.pose==null?clip:items[0],live,box,liveTick=0,liveIdx=0,liveOn=!w&&spinning&&first==null&&clip.pose==null,last=0,raf,hover=null,ro,lastPose=null
 const actionChoices=w?session.actions:items
 const own=work.ownPalette
 let indexedMode=!!work.indices
 const colors=()=>chosen===-1?own:paletteBank[chosen]
 const firstColor=p=>{for(let i=1;i<p.length/4;i++)if(p[4*i+3])return i;return 0}
 const rows=paletteBank.map((_,i)=>[i,w?'W'+pad(i)+(i===work.pal?' · Original':''):bodyPaletteLabel(i,work.nativePalette)])
 if(own)rows.unshift([-1,w?'Weapon palette':'Sheet palette'])
 if(!indexedMode){rows.unshift([-2,'Sheet colours']);chosen=-2}
 const buttons=tools.map(([k,label,hot])=>'<button data-tool="'+k+'" aria-label="'+label+'" title="'+label+' ('+hot+')">'+icon(k,19)+'</button>').join('')
 const ctr=(id,label,tip)=>'<button id="'+id+'" title="'+tip+'" aria-label="'+tip+'">'+label+'</button>'
 dlg.innerHTML='<div class="edhead row">'+icon(w?'sword':'pencil',21)+'<strong>'+(w?'Weapon editor':'Pixel editor')+'</strong><span id="edName">'+esc(name)+'</span><div class="spacer"></div><button class="plain" id="edCancel">Cancel</button><button id="edSave">'+icon('export')+(w?'Save weapon':'Save sheets')+'</button><button class="primary" id="edDone">Done</button></div>'+
 '<div class="edbody"><div id="drawing"><div id="edbar" class="row"><div class="seg">'+ctr('edUndo','↶','Undo (Ctrl Z)')+ctr('edRedo','↷','Redo (Ctrl Y)')+'</div><select id="brush" aria-label="Brush size">'+options([1,2,3,4,8].map(i=>[i,i+' px']),1)+'</select><button id="edGrid" title="Toggle pixel boundaries (G). Darker lines mark 8-pixel steps. Zoom to 3× or more to see the grid." aria-pressed="true">'+icon('grid')+'Grid</button><button id="edOrigin" title="Show the pose pivot. The game places this point at the unit’s position. The artwork can extend below it." aria-label="Pivot" aria-pressed="false">'+icon('cross')+'</button><button id="edGhost" title="Show the last pose behind this one to check movement and alignment. The overlay stays out of exports." aria-label="Onion skin" aria-pressed="false">'+icon('onion')+'</button><button id="edGuides" aria-pressed="false" title="Toggle drawing guides (H). Gold rings show reference hands, mint lines show boot tips and blue crosses estimate where the weapon meets a hand. Guides stay out of exports.">Guides</button><div class="spacer"></div><div class="seg">'+ctr('edLess','−','Zoom out')+ctr('edFit','Fit','Fit to panel')+ctr('edMore','+','Zoom in')+'</div></div>'+guideBar(!w&&work.grid&&work.pages[0].height/work.grid.rows<=64)+
 '<div class="edworkspace"><div id="pencils">'+buttons+'<b></b>'+ctr('edCopy','Copy','Copy cell (Ctrl C)')+ctr('edPaste','Paste','Paste aligned at the pivot (Ctrl V)')+ctr('edFlip','Flip','Flip cell horizontally')+'<b></b>'+ctr('edClear','Clear','Clear cell')+'</div><div id="edScroll"><div id="edMat"><canvas id="pixelGrid" aria-label="Pixel painting canvas"></canvas></div></div></div>'+
 '<div id="edstatus" class="row"><strong id="edFrame"></strong><select id="piece" aria-label="Pose part"></select><span id="edDimensions"></span><div class="spacer"></div><span id="pixelXY"></span></div><div id="film"></div></div>'+
 '<div id="edaside"><div class="row"><h3>Preview</h3><div class="spacer"></div><button class="plain" id="edLink" title="Find an animation using this pose in the current direction and pause it for inspection.">Find in motion</button></div><div id="liveBox"><canvas id="livePreview" width="448" height="300"></canvas><button id="edPlay" title="Play or pause preview"></button><span id="edNow"></span></div><select id="edAction" aria-label="Preview animation">'+options(actionChoices.map((a,i)=>[i,a.name]),Math.max(0,actionChoices.indexOf(activeAction)))+'</select>'+
 '<div class="row paletteTitle"><h3>Palette</h3><div class="spacer"></div><select id="edPal" aria-label="Palette">'+options(rows,chosen)+'</select></div><div id="usedRow" hidden><small>Used in this cell</small><div id="usedInCell"></div></div><div id="paletteGrid"></div><div class="row" id="inkBox"><input type="color" id="ink" aria-label="Paint colour"><b id="inkText"></b><div class="spacer"></div><span id="slot"></span></div><div id="edHint"></div><p class="keyNotes">Right-click to erase · Alt to sample<br>Arrows nudge · [ ] change pose<br>Middle-drag to pan · Scroll to zoom</p></div></div>'
 dlg.classList.toggle('weaponDrawing',!!w)
 if(w){
  $('edOrigin').title='Mark the centre of the 64 × 64 cell used by the animation.'
  $('edGhost').title='Compare against the previously selected weapon cell.'
  $('edLink').textContent='Find use'
  $('edLink').title='Find this cell in the current attack, then check other attacks and directions.'
  $('edDone').textContent='Keep draft'
  $('edDone').title='Keep edits in Weapons for this tab. Choose Use on stage to preview them with your current unit.'
  $('edSave').textContent='Save PNG'
  $('edSave').title='Download all weapon cells at native resolution without guides or preview offsets.'
  $('edbar').insertAdjacentHTML('beforeend','<button id="wpTrace" aria-pressed="false" title="Show the reference weapon behind the pixels. It stays out of the exported PNG.">Template</button><button id="wpGrip" aria-pressed="true" title="Gold rings show the visible reference hands inside this weapon cell. The hands stay on the body, so changing Offset moves their location on this grid. An empty cell may have no visible hand.">Hands</button>')
  $('pencils').insertAdjacentHTML('beforeend','<button id="wpRotate" title="Rotate the current cell 90 degrees clockwise">Turn</button><button id="wpVertical" title="Flip this cell vertically">Flip Y</button><button id="wpReset" title="Restore this cell to how it looked when you opened the editor">Reset</button>')
  $('edAction').insertAdjacentHTML('afterend','<div class="row wpNavigation"><button id="wpPrev" title="Previous attack frame">'+icon('prev',14)+'</button><input type="range" id="wpSeek" aria-label="Preview tick" min="0"><button id="wpNext" title="Next attack frame">'+icon('next',14)+'</button></div><div class="row wpNavigation"><select id="wpDir" aria-label="Preview facing">'+options(facing.map((s,i)=>[i,s]),session.dir)+'</select><label title="Preview height. Each +1 raises the weapon by four native pixels.">Offset <input type="number" id="wpOffset" min="-128" max="127" value="'+session.offset+'"></label></div><div id="wpUsage"></div>')
 }
 if(!w){
  const b=el('button','',icon('layers')+'Advanced')
  b.id='edAdvanced';b.title='Compare frames, draw in layers, keep scratch sheets and save a Studio project.'
  $('edName').after(b)
  b.onclick=()=>{
   const start=pos
   finish(true)
   advancedEditor(unit,start)
  }
 }
 dlg.showModal()
 const c=$('pixelGrid'),scroll=$('edScroll'),status=$('edHint')
 const say=s=>status.textContent=s
 const flag=id=>$(id).getAttribute('aria-pressed')==='true'
 function toolPick(k){tool=k;for(let b of $('pencils').querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===k);c.style.cursor=k==='dropper'?'copy':'crosshair'}
 function pick(i,hex){
  slot=i;ink=hex||hexColor(palette.subarray(i*4,i*4+4))
  $('ink').value=ink;$('inkText').textContent=ink.toUpperCase();$('slot').textContent=i>=0?'Index '+i:'RGB'
  swatch?.classList.remove('selected');swatch=$('paletteGrid').querySelector('[data-ink="'+(i>=0?i:ink)+'"]');swatch?.classList.add('selected')
 }
 function usedSwatches(){
  $('usedRow').hidden=!indexedMode||!buf
  if($('usedRow').hidden)return
  const used=[...new Set(buf)].filter(n=>n>0).sort((a,b)=>a-b)
  $('usedRow').hidden=!used.length
  const area=$('usedInCell');area.replaceChildren()
  for(const n of used){
   const b=el('button'),hex=hexColor(palette.subarray(n*4,n*4+4))
   b.title='Index '+n+' · '+hex;b.setAttribute('aria-label',b.title);b.style.backgroundColor=hex
   b.onclick=()=>{pick(n);if(['dropper','eraser'].includes(tool))toolPick('pencil')}
   area.append(b)
  }
 }
 function swatches(){
  const area=$('paletteGrid');area.replaceChildren();palette=colors()
  function chip(i,hex,title,enabled){
   const b=el('button');b.title=title;b.setAttribute('aria-label',title);b.disabled=!enabled;b.dataset.ink=i>=0?i:hex
   if(enabled)b.style.backgroundColor=hex
   b.onclick=()=>{pick(i,hex);if(['dropper','eraser'].includes(tool))toolPick('pencil')}
   area.append(b)
  }
  if(palette){
   for(let i=0;i<palette.length/4;i++){
    const hex=hexColor(palette.subarray(i*4,i*4+4)),enabled=i>0&&!!palette[i*4+3]
    chip(i,hex,enabled?i+' · '+hex:'Transparent',enabled)
   }
   if(!slot||slot<0||!palette[slot*4+3])slot=firstColor(palette)
   pick(slot)
  }else{
   const freq=new Map()
   for(const p of work.pages)if(p){
    const data=ctx(p).getImageData(0,0,p.width,p.height).data,a=new Uint32Array(data.buffer)
    for(let n of a)if(n>>>24)freq.set(n,(freq.get(n)||0)+1)
   }
   const list=Array.from(freq).sort((a,b)=>b[1]-a[1]).slice(0,256).map(([v])=>hexColor(new Uint8Array(new Uint32Array([v]).buffer)))
   if(!list.length)list.push('#141222','#332437','#603246','#9c4c43','#ce6c43','#ee9a51','#ffd589','#fff2c3','#172338','#2e4861','#4d7896','#7ca8c4','#b5e1ef','#36493d','#659066','#b2ce78','#ffffff')
   for(let hex of new Set(list))chip(-1,hex,hex,true)
   pick(-1,list[0])
  }
  $('ink').disabled=indexedMode
  $('edPal').disabled=rows.length===1
  say(indexedMode?(own?'Indexed sheet · Paint with its original colours.':'Changing palettes recolours the entire sheet. Index 0 stays transparent.'):'RGB sheet · Picking a palette changes the brush colours only.')
  if(w&&own&&paletteBank.length)say('W palettes keep the same indices. For colour matching, choose Import PNG and select the target palette.')
  if(!w&&own&&!paletteBank.length)say('Select Game sprites and locate your game folder to preview more palettes.')
 }
 function rgbaInk(){return new Uint32Array(Uint8Array.of(parseInt(ink.slice(1,3),16),parseInt(ink.slice(3,5),16),parseInt(ink.slice(5,7),16),255).buffer)[0]}
 function readCell(){
  if(!indexedMode)return new Uint32Array(ctx(tile).getImageData(x,y,width,height).data.buffer)
  const a=new Uint8Array(width*height),all=work.indices[pg]
  for(let j=0;j<height;j++){let p=(j+y)*tile.width+x;a.set(all.subarray(p,p+width),j*width)}
  return a
 }
 function writeCell(){
  const g=ctx(tile),p=g.createImageData(width,height),out=new Uint32Array(p.data.buffer)
  if(indexedMode){
   const all=work.indices[pg],rgba=new Uint32Array(palette.buffer,palette.byteOffset,palette.length/4)
   for(let j=0;j<height;j++)all.set(buf.subarray(j*width,(j+1)*width),(j+y)*tile.width+x)
   for(let i=0;i<buf.length;i++)out[i]=buf[i]?rgba[buf[i]]:0
  }else out.set(buf)
  g.putImageData(p,x,y)
 }
 function refreshArt(){
  if(!w)unit.poses=slice(unit)
  usedSwatches();updateFilm();motion(false)
 }
 function saveUndo(before){
  if(before.every((c,i)=>c===buf[i]))return
  history.push({pos,part,before,after:buf.slice()});future=[]
  if(history.length>80)history.shift()
  markEdited();refreshArt()
 }
 function markEdited(){
  changedArt=true;dirtyStudio=true
  $('edName').textContent=name+' •'
  $('edUndo').disabled=!history.length;$('edRedo').disabled=!future.length
 }
 function undo(redo){
  const a=(redo?future:history).pop();if(!a)return
  ;(redo?history:future).push(a)
  setCell(a.pos,a.part);buf=(redo?a.after:a.before).slice();writeCell();markEdited();refreshArt();draw()
 }
 function change(fn){
  const original=buf.slice();fn();writeCell();saveUndo(original);draw()
 }
 function updateContact(){
  if(!hasGuides||!guideSettings.on||!live||!marks)return
  // While the preview visits other poses, hold the last matching tick so
  // the marker always belongs to the cell being painted.
  const current=live.frames[liveIdx]
  const same=markedFrame?.pose===pos&&live.frames.includes(markedFrame)
  const f=current?.pose===pos?current:same?markedFrame:live.frames.find(t=>t.pose===pos&&t.w)
  if(marks[2]&&markedFrame===f&&markedFrame)return
  markedFrame=f
  const s=+$('refScale').value
  marks[2]=f?.w?gripMarks(f,offX,offY,s,offset):[]
  const here=marks[2].filter(([a,b])=>a>=0&&b>=0&&a<width&&b<height)
  const label='F'+pad(pos),tip=$('refGrip')
  const note=!activeAction.weapon?'Choose a weapon attack in Preview to check a grip.':
   !gearOn?'Enable Show weapon on the stage to see grip estimates.':
   !f?'No weapon frame for '+label+' in this action and direction.':
   !f.w?'The weapon is hidden on this frame.':
   !marks[2].length?'No weapon pixels within 8 native pixels of a visible hand at offset 0.':
   !here.length?'The offset places the estimated grip outside this cell.':
   'Estimated grip in cell pixels '+here.map(p=>'('+p.join(', ')+')').join('  ')+'.'
  tip.title=guideTip(2,pos)+'\n'+activeAction.name+' · '+label+(f?' · tick '+f.start:'')+' · offset '+(offset>0?'+':'')+offset+'\n'+note
  tip.classList.toggle('noContact',!here.length)
  return true
 }
 function draw(){
  const z=scale,g=ctx(c);g.clearRect(0,0,c.width,c.height)
  if(flag('edGhost')){
   const n=lastPose??(pos>0?pos-1:1);g.globalAlpha=.28
   if(w){const [a,b]=cells[n][1];g.drawImage(tile,a,b,64,64,0,0,c.width,c.height)}
   else{const ghost=unit.poses[n];if(ghost)g.drawImage(ghost.c,(ghost.x-offX)*z,(ghost.y-offY)*z,ghost.c.width*z,ghost.c.height*z)}
   g.globalAlpha=1
  }
  if(w&&flag('wpTrace')&&session.reference){g.globalAlpha=.33;g.drawImage(session.reference,x,y,width,height,0,0,width*z,height*z);g.globalAlpha=1}
  g.drawImage(tile,x,y,width,height,0,0,width*z,height*z)
  if(flag('edGrid')&&z>=3){
   g.lineWidth=1
   for(let major=0;major<2;major++){
    g.beginPath()
    for(let i=1;i<width;i++)if((i%8===0)===!!major){g.moveTo(i*z+.5,0);g.lineTo(i*z+.5,height*z)}
    for(let i=1;i<height;i++)if((i%8===0)===!!major){g.moveTo(0,i*z+.5);g.lineTo(width*z,i*z+.5)}
    g.strokeStyle=major?'#0c111762':'#0c11172d';g.stroke()
   }
  }
  if(flag('edOrigin')){
   const ax=-offX*z+.5,ay=-offY*z+.5
   g.strokeStyle='#6bfad5';g.setLineDash([5,3]);g.beginPath();g.moveTo(ax,0);g.lineTo(ax,c.height);g.moveTo(0,ay);g.lineTo(c.width,ay);g.stroke();g.setLineDash([])
  }
  if(hasGuides&&guideSettings.on&&marks){
   updateContact()
   drawLandmarks(g,marks,z,guideSettings)
  }
  if(w&&live&&flag('wpGrip')){
   const f=live.frames[liveIdx]
   const hands=weaponHands(key(f)===pos?f:live.frames.find(q=>key(q)===pos&&weaponHands(q).length))
   if(hands.length)drawLandmarks(g,[hands,[],[]],z,{hands:true,opacity:90})
  }
  const help=hasGuides&&guideSettings.on&&marks&&hover&&!stroke?guideHover(...hover,marks,z,pos):''
  if(c.title!==help)c.title=help
  if(hover){
   const sz=['pencil','line','eraser'].includes(tool)?+$('brush').value:1
   const a=(hover[0]-Math.floor(sz/2))*z+.5,b=(hover[1]-Math.floor(sz/2))*z+.5
   g.strokeStyle='#fff';g.strokeRect(a,b,sz*z,sz*z);g.strokeStyle='#171321';g.strokeRect(a-1,b-1,sz*z+2,sz*z+2)
  }
 }
 function resizeGrid(){
  const fit=Math.max(1,Math.floor(Math.min((scroll.clientWidth-20)/width,(scroll.clientHeight-20)/height)))
  scale=clamp(zoomPx||fit,1,Math.min(32,Math.floor(8192/Math.max(width,height))))
  c.width=width*scale;c.height=height*scale;$('edFit').textContent=scale+'×';draw()
 }
 function zoomGrid(d,px,py){
  const r=scroll.getBoundingClientRect(),dest=c.getBoundingClientRect()
  px=px??r.left+r.width/2;py=py??r.top+r.height/2
  const u=(px-dest.left)/scale,v=(py-dest.top)/scale
  zoomPx=d?clamp(scale+d,1,32):0;resizeGrid()
  if(d){const a=c.getBoundingClientRect();scroll.scrollLeft+=a.left+u*scale-px;scroll.scrollTop+=a.top+v*scale-py}
 }
 function updateFilm(){
  for(const [i,b] of [...$('film').children].entries()){
   if(b.disabled)continue
   const cc=b.firstChild,g=ctx(cc);g.clearRect(0,0,cc.width,cc.height)
   if(w){const [u,v]=cells[i][1];g.drawImage(tile,u,v,64,64,4,4,64,64)}
   else if(unit.poses[i])mini(cc,{b:[0,i,0,0,0,0]})
  }
 }
 function setCell(i,j=0){
  if(!valid(i))return
  if(i!==pos)lastPose=pos
  pos=i;part=j;hover=null
  pg=cells[pos][0];tile=work.pages[pg]
  ;[x,y,width,height,offX,offY]=cells[pos][part+1]
  if(hasGuides)marks=updateGuides(pos,offX,offY,width,height)
  buf=readCell();usedSwatches()
  $('piece').hidden=cells[pos].length<=2
  $('piece').innerHTML=options(cells[pos].slice(1).map((r,k)=>[k,'Part '+(k+1)+' / '+(cells[pos].length-1)]),part)
  $('edFrame').textContent=w?'Cell '+pad(pos):'F'+pad(pos)+'  ·  '+poseLabel(pos)
  $('edDimensions').textContent=width+' × '+height+' px'+(w||work.grid?'':'  /  Body '+(pg+1))
  $('pixelXY').textContent=x+', '+y
  $('film').querySelector('.active')?.classList.remove('active')
  const b=$('film').children[pos];b.classList.add('active')
  b.scrollIntoView({block:'nearest',inline:'nearest'})
  resizeGrid();if(live&&!liveOn)motion(false)
 }
 function changeCell(delta){
  for(let i=1;i<=cells.length;i++){const n=(pos+cells.length+delta*i)%cells.length;if(valid(n)){setCell(n);return}}
 }
 function redrawLive(){
  if(!live)return
  const f=live.frames[liveIdx],canvas=$('livePreview')
  if(liveOn||key(f)===pos||w&&!f.w)mini(canvas,f,box)
  else if(!w)mini(canvas,{b:[0,pos,0,0,0,0]})
  else{const g=ctx(canvas);g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(tile,x,y,64,64,96,22,256,256)}
  if(w){
   $('wpSeek').max=live.length-1;$('wpSeek').value=Math.floor(liveTick)
   const uses=live.frames.filter(q=>key(q)===pos)
   const seen=uses.includes(f)
   const grip=weaponHands(seen?f:uses.find(q=>weaponHands(q).length))
   $('wpUsage').textContent='Tick '+Math.floor(liveTick)+' · '+(f.pose>=0?'F'+pad(f.pose):'Hidden')+(seen?(f.w.under?' · Behind unit':' · In front')+(grip.length?' · '+grip.length+' hand'+(grip.length>1?'s':''):''):!f.w?' · Weapon hidden':liveOn?'':' · Cell '+pad(pos)+' unused here')
   for(const [i,b]of [...$('film').children].entries()){
    b.classList.toggle('inMotion',key(f)===i)
    const use=live.frames.filter(fr=>key(fr)===i)
    b.title='Cell '+pad(i)+(use.length?' · Ticks '+use.map(v=>v.start+'–'+(v.end-1)).join(', '):' · Unused in this attack and direction')
    b.classList.toggle('notUsed',!use.length)
   }
   draw()
  }
  let n=liveOn||w&&!f.w?key(f):pos
  $('edNow').textContent=n==null||n<0?'—':(w?'Cell ':'F')+pad(n)
  if(updateContact())draw()
 }
 function motion(reset=true){
  live=preview(activeAction);box=bounds(live.frames)
  if(reset)liveTick=0
  liveIdx=at(live,liveTick)
  if(!liveOn&&key(live.frames[liveIdx])!==pos){let i=w?findWeaponFrame(live,pos):live.frames.findIndex(f=>key(f)===pos);if(i>=0){liveIdx=i;liveTick=live.frames[i].start}}
  redrawLive()
 }
 function playLive(on){
  liveOn=on;$('edPlay').innerHTML=icon(on?'pause':'play',15)
  $('edPlay').setAttribute('aria-label',on?'Pause preview':'Play preview')
  if(!on&&valid(key(live.frames[liveIdx])))setCell(key(live.frames[liveIdx]))
  redrawLive()
 }
 function animateLive(t){
  if(liveOn&&live){
   liveTick=(liveTick+Math.min(100,t-(last||t))*.06*speed)%live.length
   const i=at(live,liveTick);if(i!==liveIdx){liveIdx=i;redrawLive()}
  }
  last=t;raf=requestAnimationFrame(animateLive)
 }
 function findCell(){
  if(w){
   for(const dir of new Set([session.dir,0,1,2,3]))for(const a of new Set([activeAction,...actionChoices])){
    const t=session.take(a,dir,work.pages[0]),idx=findWeaponFrame(session.reference?session.take(a,dir,session.reference):t,pos)
    if(idx<0)continue
    session.dir=dir;$('wpDir').value=dir
    activeAction=a;$('edAction').value=actionChoices.indexOf(a)
    liveOn=false;liveTick=t.frames[idx].start;motion(false);playLive(false);return
   }
   say('No recorded attack for this type uses cell '+pad(pos)+'. The cell is preserved in Save PNG.');return
  }
  const matches=a=>take(a).frames.some(f=>key(f)===pos)
  let a=matches(activeAction)?activeAction:actionChoices.find(matches)
  if(!a){liveOn=false;motion();$('edPlay').innerHTML=icon('play',15);say('No clip in this direction uses this cell. Try another facing on the stage.');return}
  activeAction=a;$('edAction').value=actionChoices.indexOf(a)
  liveOn=false;motion();playLive(false)
 }
 function pickAt(i){
  let v=buf[i]
  if(!v){toolPick('eraser');return}
  if(indexedMode)pick(v)
  else pick(-1,hexColor(new Uint8Array(new Uint32Array([v]).buffer)))
  toolPick('pencil')
 }
 function point(e){
  const r=c.getBoundingClientRect()
  return [clamp(Math.floor((e.clientX-r.left)/scale),0,width-1),clamp(Math.floor((e.clientY-r.top)/scale),0,height-1)]
 }
 function mark(a,b){
  let s=stroke.size
  for(let j=b-(s>>1);j<b-(s>>1)+s;j++)for(let i=a-(s>>1);i<a-(s>>1)+s;i++)if(i>=0&&i<width&&j>=0&&j<height)buf[j*width+i]=stroke.v
 }
 function touch(e){
  const [a,b]=point(e);hover=[a,b];$('pixelXY').textContent='x '+a+'   y '+b
  if(stroke){
   const s=stroke
   if(s.tool==='line')buf=s.before.slice()
   if(s.tool==='fill'){if(!s.filled)floodPixels(buf,width,height,a,b,s.v);s.filled=true}
   else rasterLine(s.a,s.b,a,b,mark)
   if(s.tool!=='line'){s.a=a;s.b=b}
   writeCell()
  }
  draw()
 }
 function finishStroke(){
  if(stroke){saveUndo(stroke.before);stroke=null}
  drag=null
 }
 c.oncontextmenu=e=>e.preventDefault()
 c.onpointerdown=e=>{
  if(stroke||drag)return
  e.preventDefault();c.setPointerCapture(e.pointerId)
  if(e.button===1||e.shiftKey){drag=[e.clientX+scroll.scrollLeft,e.clientY+scroll.scrollTop];return}
  let [a,b]=point(e)
  if(e.altKey||tool==='dropper'&&e.button!==2){pickAt(b*width+a);return}
  const action=e.button===2?'eraser':tool
  stroke={before:buf.slice(),a,b,tool:action,size:+$('brush').value,v:action==='eraser'?0:indexedMode?slot:rgbaInk()};touch(e)
 }
 c.onpointermove=e=>{if(drag){scroll.scrollLeft=drag[0]-e.clientX;scroll.scrollTop=drag[1]-e.clientY;return}touch(e)}
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=finishStroke
 c.onpointerleave=()=>{hover=null;draw()}
 scroll.onwheel=e=>{if(e.ctrlKey||e.shiftKey)return;e.preventDefault();if(!stroke)zoomGrid(-Math.sign(e.deltaY),e.clientX,e.clientY)}
 function move(dx,dy){
  const p=buf.slice();buf.fill(0)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++)if(i+dx>=0&&i+dx<width&&j+dy>=0&&j+dy<height)buf[(j+dy)*width+i+dx]=p[j*width+i]
 }
 function paste(){
  const p=clipPixels;if(!p)return
  change(()=>{
   buf.fill(0)
   for(let j=0;j<p.height;j++)for(let i=0;i<p.width;i++){
    const a=i+p.offX-offX,b=j+p.offY-offY
    if(a>=0&&a<width&&b>=0&&b<height)buf[b*width+a]=p.data[j*p.width+i]
   }
  })
 }
 function swapPalette(){
  chosen=+$('edPal').value;swatches()
  if(indexedMode){
   for(const [i,p] of work.pages.entries())if(p){recolor(p,work.indices[i],palette);p.colors=palette}
   work.pal=chosen
   if(chosen===-1)work.ownPalette=own
   else delete work.ownPalette
   markEdited();refreshArt();draw()
  }
 }
 async function saveEditor(){
  finishStroke();$('edSave').disabled=true
  const files=[],prefix=safeName(name)
  try{
   const snap=work.pages.map(copyPage),slots=work.indices?.map(a=>a?.slice()),pal=palette
   for(let [j,p]of snap.entries())if(p){
    const label=prefix+(w?'-Weapon':work.grid?'-Grid':'-Body'+(j+1))+'.png'
    files.push([label,await colorPng(p,slots?.[j],pal)])
   }
   if(files.length>1)download(zipSheets(files),prefix+'-Sheets.zip')
   else download(new Blob([files[0][1]],{type:'image/png'}),files[0][0])
   if(dlg.open)say('Download prepared. The game files are unchanged.')
  }catch(e){if(dlg.open)say('Save failed. '+e.message)}
  finally{if(dlg.open)$('edSave').disabled=false}
 }
 function finish(keep){
  finishStroke()
  if(!keep&&changedArt&&!confirm('Discard the changes made since opening this editor?'))return
  if(!keep)dirtyStudio=wasDirty
  ro.disconnect();cancelAnimationFrame(raf)
  dlg.close();dlg.replaceChildren()
  if(w){
   session.action=activeAction;session.tick=liveTick
   session.onFinish(keep?work.pages[0]:null,changedArt)
   return
  }
  unit=original;gearOn=originalGear
  if(keep&&changedArt&&!w){
   if(original.advanced){delete work.advanced;work.name=original.name+" · Flat";work.draft=true;library.push(work)}
   else if(original.draft){library[library.indexOf(original)]=work}
   else{work.name=original.name+' · Edit';work.draft=true;delete work.key;library.push(work)}
   const view=direction,z=zoom,px=panX,py=panY
   activate(work);direction=view;zoom=z;panX=px;panY=py
  }
  const next=originalAction.pose!=null?originalAction:items.find(a=>a.id===originalAction.id&&a.name===originalAction.name&&a.weapon?.id===originalAction.weapon?.id)
  tick=initialTick;listActions();choose(next||items[0],true);run(spinning)
  if(keep&&changedArt)toast('Working copy kept in Open sheets. Save sheets before closing the tab.')
 }
 if(w){
  for(const id of ['wpGrip','wpTrace'])click(id,()=>{$(id).setAttribute('aria-pressed',!flag(id));draw()})
  click('wpRotate',()=>change(()=>{const a=buf.slice();for(let i=0;i<4096;i++)buf[(i%64)*64+63-(i>>6)]=a[i]}))
  click('wpVertical',()=>change(()=>{const a=buf.slice();for(let i=0;i<4096;i++)buf[i]=a[i^4032]}))
  click('wpReset',()=>change(()=>{const page=tile;tile=sheet
   if(indexedMode){const slots=sheet.slots;for(let j=0;j<64;j++){const i=(j+y)*256+x;buf.set(slots.subarray(i,i+64),j*64)}}
   else buf=readCell()
   tile=page
  }))
  function scrub(t){
   liveTick=t;liveIdx=at(live,t);playLive(false)
  }
  $('wpSeek').oninput=e=>scrub(+e.target.value)
  click('wpPrev',()=>scrub(live.frames[(liveIdx+live.frames.length-1)%live.frames.length].start))
  click('wpNext',()=>scrub(live.frames[(liveIdx+1)%live.frames.length].start))
  changed('wpDir',()=>{session.dir=+$('wpDir').value;motion(false);playLive(liveOn)})
  changed('wpOffset',()=>{session.offset=clamp(Math.round(+$('wpOffset').value),-128,127);$('wpOffset').value=session.offset;motion(false)})
 }
 for(let [k]of tools)$('pencils').querySelector('[data-tool="'+k+'"]').onclick=()=>toolPick(k)
 $('edPaste').disabled=$('edUndo').disabled=$('edRedo').disabled=true
 click('edUndo',()=>undo(false));click('edRedo',()=>undo(true))
 click('edCopy',()=>{clipPixels={data:buf.slice(),width,height,offX,offY};$('edPaste').disabled=false;say('Copied. Paste replaces the destination cell and aligns the pivots.')})
 click('edPaste',paste);click('edFlip',()=>change(()=>{for(let j=0;j<height;j++)buf.subarray(j*width,(j+1)*width).reverse()}))
 click('edClear',()=>change(()=>buf.fill(0)))
 click('edSave',saveEditor);click('edDone',()=>finish(true));click('edCancel',()=>finish(false))
 dlg.oncancel=e=>{e.preventDefault();finish(false)}
 setupGuides(hasGuides,()=>{marks=updateGuides(pos,offX,offY,width,height);draw()})
 for(const id of ['edGrid','edOrigin','edGhost'])click(id,()=>{$(id).setAttribute('aria-pressed',!flag(id));draw()})
 click('edLess',()=>zoomGrid(-1));click('edMore',()=>zoomGrid(1));click('edFit',()=>zoomGrid(0))
 changed('piece',()=>setCell(pos,+$('piece').value))
 changed('edPal',swapPalette);$('ink').oninput=e=>{pick(-1,e.target.value);toolPick('pencil')}
 changed('edAction',()=>{activeAction=actionChoices[+$('edAction').value];motion();playLive(true)})
 click('edPlay',()=>playLive(!liveOn));click('edLink',findCell)
 dlg.onkeydown=e=>{
  if(stroke||drag||e.altKey||['SELECT','INPUT'].includes(e.target.tagName)&&(e.key.startsWith('Arrow')||e.target.type==='number'&&!e.ctrlKey))return
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey
  const cmd=mod?{z:e.shiftKey?'edRedo':'edUndo',y:'edRedo',c:'edCopy',v:'edPaste',s:'edSave'}[k]:{g:'edGrid',h:hasGuides?'edGuides':null,o:'edGhost',' ':'edPlay','+':'edMore','=':'edMore','-':'edLess','0':'edFit'}[k]
  if(cmd){e.preventDefault();$(cmd).click();return}
  if(mod)return
  const item=tools.find(t=>t[2].toLowerCase()===k)
  if(item){e.preventDefault();toolPick(item[0])}
  if(k==='['||k===']'){e.preventDefault();changeCell(k==='['?-1:1)}
  const d={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k]
  if(d){e.preventDefault();change(()=>move(...d))}
 }
 for(let i=0;i<cells.length;i++){
  const b=el('button','','<span>'+(w?'':'F')+pad(i)+'</span>');b.prepend(cv(72,72));b.disabled=!valid(i)
  b.title=b.disabled?'Outside loaded pages':w?'Weapon cell '+i:poseLabel(i)
  b.onclick=()=>{if(w){liveOn=false;$('edPlay').innerHTML=icon('play',15);$('edPlay').setAttribute('aria-label','Play preview')}setCell(i)};$('film').append(b)
 }
 toolPick('pencil');swatches();setCell(pos);updateFilm();liveTick=initialTick%preview(activeAction).length;motion(false);$('edPlay').innerHTML=icon(liveOn?'pause':'play',15);$('edPlay').setAttribute('aria-label',liveOn?'Pause preview':'Play preview')
 ro=new ResizeObserver(resizeGrid);ro.observe(scroll);raf=requestAnimationFrame(animateLive)
}
