// Advanced body editor. Work on an independent copy until Done.
function advancedEditor(original,first=null){
 const dlg=$('workbench')
 if(!original||dlg.open)return
 const doc=advNew(original),start=doc.grid?1:2,frames=advCells(doc),timeline=D.banks[doc.bank]
 const previous={play:playing,action:clip,dir:direction,tick,dirty:dirtyStudio}
 run(false)

 const button=(id,label,title='',cls='')=>'<button type="button" id="ax'+id+'" title="'+esc(title||label)+'" class="'+cls+'">'+label+'</button>'
 const iconsA={select:'M3 3h4m4 0h3m4 0h3v4m0 4v3m0 4v3h-4m-4 0h-3m-4 0H3v-4m0-4v-3m0-4V3',lasso:'M7 17c-9-5-3-14 6-14s12 12 3 14q-5 2-9 0m0 0c-4-4 2-6 3-2s-3 6-2 7',wand:'M3 21 16 8l-2-2L1 19zm6-6L6 12M7 3v4M5 5h4m10 6v6m-3-3h6m-3-13v4m-2-2h4',move:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3m14-6 3 3-3 3M9 19l3 3 3-3'}
 const glyph=id=>iconsA[id]?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+iconsA[id]+'"/></svg>':icon(id,18)
 const tools=[['pencil','Pencil','B'],['eraser','Eraser','E'],['fill','Fill','F'],['line','Line','L'],['dropper','Pick colour','I'],['select','Rectangle','M'],['lasso','Lasso','Q'],['wand','Magic wand','W'],['move','Move','V']]
 const tabs=['Paint','Layers','Position','Finish']
 const scope='<select id="axScope" title="Which poses to change"><option value="one">This cell</option><option value="marked">Marked poses</option><option value="all">All poses</option></select>'
 const pane=i=>'<section class="axPane"><div class="axRow axPaneBar"><span class="axDot"></span><select id="axSource'+i+'" aria-label="'+(i?'Second canvas':'First canvas')+'"></select><select id="axPose'+i+'" aria-label="Pose"></select><select id="axPart'+i+'" aria-label="Part"></select></div><canvas tabindex="0" id="axCanvas'+i+'"></canvas><div class="axRow axMeta"><span id="axSize'+i+'"></span><span class="spacer"></span><span id="axCoords'+i+'"></span></div></section>'
 const check=(id,label,on=true)=>'<label><input id="ax'+id+'" type="checkbox" '+(on?'checked':'')+'>'+label+'</label>'
 dlg.innerHTML=`
 <div class="axHead axRow"><b>${icon('layers',19)} Advanced</b><span id="axTitle"></span>
 <div class="spacer"></div>${button('Standard','Standard','Return to the single canvas. A Standard edit creates a separate flat copy.')}${button('Cancel','Cancel')}${button('Project','Save project','Keep all layers, scratch pages and the current reference in a private .torstudio file')}${button('Export','Export','Export flattened body pages or a complete set')}${button('Done','Done','Keep a working copy on the stage','primary')}</div>
 <div class="axMain"><div class="axDesk">
 <div class="axRow axBar">
 ${button('Undo','↶','Undo · Ctrl Z')}${button('Redo','↷','Redo · Ctrl Y')}<b></b>
 ${button('Copy','Copy','Copy the selected pixels or whole cell · Ctrl C')}${button('Cut','Cut','Cut · Ctrl X')}${button('Paste','Paste','Paste a movable copy at the pivot · Ctrl V')}<button type="button" id="axPlace" hidden class="primary" title="Place floating pixels · Enter">Place</button><button type="button" id="axDropPaste" hidden title="Cancel floating paste · Esc">Cancel paste</button>${button('FlipX','Flip X','Flip horizontally')}${button('FlipY','Flip Y','Flip vertically')}${button('Clear','Deselect','Clear selection · Esc')}
 <span class="spacer"></span>${button('Guides','Guides','Hand, foot and weapon guides · H')}${button('Grid','Grid','Pixel grid · G')}${button('Less','−','Zoom out')}${button('Fit','Fit','Fit both canvases')}${button('More','+','Zoom in')}
 </div>
 <div class="axRow axViews"><div class="axTools">${tools.map(([id,text,k])=>'<button title="'+text+' ('+k+')" aria-label="'+text+'" data-tool="'+id+'">'+glyph(id)+'</button>').join('')}</div>
 ${pane(0)}${pane(1)}</div>
 <div class="axRow axCompare">${button('Sync','Link poses','Follow the working pose on both sheets')}${button('Linked','Link view','Share pixel scale and panning')}${button('Overlay','Overlay','Trace the opposite canvas at its foot pivot')}<input id="axOpacity" type="range" min="0" max="100" value="35" title="Overlay opacity">
 <span class="spacer"></span>${button('Ref','Reference…','Use a game actor, another open sheet or a PNG')}${button('Scratch','+ Scratch','Create a separate temporary canvas')}${button('Solo','Single','Hide or show the second canvas')}</div>
 <div class="axRow axFrames"><strong>Poses</strong><span id="axMarked"></span><button id="axUnmark" class="plain">Clear marks</button><span class="spacer"></span>${scope}${button('Stamp','Paste across','Paste at the same pivot relative position in every targeted cell')}</div>
 <div id="axFilm"></div>
 </div><aside class="axSide">
 <div class="axRow axPlayback"><strong>Motion</strong><span class="spacer"></span><select id="axDir" aria-label="Facing">${options(facing.map((n,i)=>[i,n]),direction)}</select>${button('Play','Play','Play or pause · Space')}</div>
 <canvas id="axMotion" width="600" height="276" title="Click to pause and edit the current pose" style="cursor:pointer"></canvas>
 <div class="axRow axKeys"><select id="axAction" aria-label="Preview action">${options(items.map((a,i)=>[i,a.name]),Math.max(0,items.indexOf(clip)))}</select><span id="axTime"></span></div>
 <input type="range" id="axSeek" min="0" value="0" aria-label="Motion tick">
 <label id="axWeaponHeight" hidden title="Preview height. Each +1 raises the weapon by four native pixels. The body stays fixed.">Weapon offset <span class="spacer"></span><input type="number" min="-128" max="127" id="axOffset" value="0"><button type="button" id="axZero">Reset</button></label>
 <div class="axRow axTabs">${tabs.map(k=>button(k,k)).join('')}</div>
 <div class="axPanels">
 <div id="axPaintPanel">
 <div class="axRow"><strong id="axToolLabel">Pencil</strong><span class="spacer"></span><select id="axBrush" aria-label="Brush size">${options([1,2,3,4,8].map(n=>[n,n+' px']),1)}</select>${button('Logical','4× pen','Draw on a PSP-size grid. Each logical pixel covers 4 × 4 texture pixels.')}</div>
 <div class="axRow axColour"><input type="color" id="axInk"><span id="axHex"></span><span class="spacer"></span><select id="axPalette" aria-label="Palette"></select></div>
 <div id="axSwatches"></div><div class="axRow">${button('Match','Select colour','Select every matching slot in this cell')}${button('Delete','Erase area','Delete selection') }</div>
 ${check('Transparent','Skip transparent pixels on paste')}
 <p>Alt samples a colour. Right-click erases. Shift-drag pans. Use the arrow keys to nudge pixels and [ ] to step through poses.</p></div>
 <div id="axLayersPanel"><div class="axRow"><strong>Layer stack</strong><span class="spacer"></span>${button('Add','+ Layer')}${button('Remove','Remove')}</div>
 <div id="axStack"></div><input type="text" id="axLayerName" maxlength="40" aria-label="Layer name">
 <label>Opacity <input id="axAlpha" type="range" min="0" max="100"><output id="axAlphaN"></output></label>
 <div class="axRow">${button('Up','Move up')}${button('Down','Move down')}</div>
 <p>Only visible layers export. Indexed sheets blend into their own palette. The reference stays separate.</p></div>
 <div id="axPositionPanel"><strong>Position preview</strong>
 <div class="axRow axXY"><label>X <input id="axX" type="number" min="-512" max="512" value="0"></label><label>Y <input id="axY" type="number" min="-512" max="512" value="0"></label></div>
 ${check('Whole','Move every layer')}${check('Feet','Match reference foot height',false)}${check('Water','Follow body with water and aura')}
 <p>Positive Y moves down. Foot alignment uses the lowest visible pixel. Check tails and raised feet before applying.</p>
 <div class="axRow">${button('PreviewShift','Preview','Stage the offsets')}${button('ResetShift','Reset')}</div>${button('Check','Check poses','Review pose height, edge contact and placement across the sheet')}</div>
 <div id="axFinishPanel"><strong>Reborn shading</strong><label>Material<select id="axMaterial">${options(['Auto','Cloth','Metal','Skin','Fur'].map(n=>[n.toLowerCase(),n]),'auto')}</select></label>
 <label>Strength<input id="axAmount" type="range" min="0" max="200" value="100"><output id="axAmt">100%</output></label>
 ${check('Protect','Protect outlines')}${check('Detail','Preserve fine detail')}
 <p>Works on the active layer. Preview at battle scale before applying.</p>
 ${button('Shade','Preview shading')}<hr><strong>PSP → Reborn</strong><p>Rebuild each 4 × 4 block as one logical pixel and run the V5 enlargement model. Use 4× pen for clean masters.</p>
 ${button('Enlarge','Preview V5 render')}<div id="axWhy"></div></div>
 </div>
 <div id="axProposal" hidden><div id="axReview"></div><div class="axRow">${button('Before','Before')}${button('Reject','Discard')}${button('Accept','Apply','Apply preview','primary')}</div></div>
 </aside></div>
 <div class="axRow axBottom"><span id="axStatus" role="status"></span><span class="spacer"></span><button id="axLayerJump"></button></div>
 <dialog id="axPop"><h2 id="axPopTitle"></h2><div id="axPopBody"></div></dialog>`
 const E=id=>$('ax'+id),bind=(id,fn)=>E(id).onclick=fn,flag=id=>E(id).getAttribute('aria-pressed')==='true'
 const setFlag=(id,on)=>E(id).setAttribute('aria-pressed',String(!!on))
 const say=s=>E('Status').textContent=s
 const num=id=>Math.trunc(+E(id).value)||0
 const layer=()=>doc.stack[doc.slot]
 const initial=first??(original.advanced?doc.pos:track.frames[seqIndex]?.pose)??doc.pos
 const primary=frames.rects.find(c=>c.n===initial)||frames.rects[0]
 if(!primary){run(previous.play);return toast('Open a sheet with editable cells first.')}
 const p0=primary.n
 let views=[0,1].map(i=>({id:i,source:i&&doc.ref?'ref':'work',pos:p0,part:0,pan:[0,0],zoom:0,canvas:E('Canvas'+i),sel:null}))
 let active=0,history=[],future=[],clipData=null,floating=null,tool='pencil',ink=doc.pal?doc.pal.findIndex((v,i)=>i>3&&i%4===3&&v)>>2:0xfff2e1ca
 let changed=false,stroke=null,proposal=null,shown=true,worker=null,busy=false,currentRef=null,refCells=null,refId=0
 let edited,flat=[],motion,pinned=false,playingNow=false,playTick=0,last=0,raf,observer,disposed=false
 const marked=new Set(doc.selected||[]),paletteAtOpen=doc.pal?.slice()
 const side=()=>views[active],body=v=>v.source==='ref'?doc.ref:doc
 const readOnly=v=>v.source==='ref'
 const locked=()=>readOnly(side())||layer().locked||!layer().show
 const checkEdit=()=>{
  if(busy||proposal){say('Apply or discard the preview first.');return false}
  if(locked()){say(readOnly(side())?'Reference is read-only. Copy a selection or switch to your work.':'Show and unlock this layer to edit.');return false}
  return true
 }
 function rect(v){
  if(v.source.startsWith('s')){
   const pg=+v.source.slice(1),{w,h}=doc.pages[pg]
   return {pg,w,h,x:0,y:0,dx:-Math.floor(w/2),dy:-Math.floor(h*.75),key:'pad'+pg,stride:w,n:-1,part:0}
  }
  const list=(readOnly(v)?refCells:frames).rects
  return list.find(r=>r.n===v.pos&&r.part===v.part)||list.find(r=>r.n===v.pos)||null
 }
 function memory(v,merged=false){
  const r=rect(v)
  return r?(readOnly(v)?doc.ref.data:merged?flat:layer().planes)[r.pg]:null
 }
 function local(v,merged=false){const r=rect(v);return r?advRect(memory(v,merged),r):null}
 function title(){
  E('Title').textContent=doc.name+(changed?' •':'')
  E('LayerJump').textContent=layer().name+(layer().locked?' · Locked':'')
  E('Undo').disabled=!floating&&!history.length;E('Redo').disabled=!!floating||!future.length
  E('Paste').disabled=E('Stamp').disabled=!!floating||!clipData
  E('Marked').textContent=marked.size?marked.size+' marked':'Shift-click to mark multiple poses'
  E('Unmark').hidden=!marked.size
 }
 function changeState(){
  changed=dirtyStudio=true;title()
 }
 function log(entry){
  history.push(entry);future=[]
  while(history.length>60||history.length>1&&history.reduce((n,h)=>n+(h.cost||0),0)>48e6)history.shift()
  changeState()
 }
 function patch(c,after,l=layer(),before=advRect(l.planes[c.pg],c)){
  return {c,l,before,after}
 }
 function install(list,reverse=false){
  for(let p of list)advWrite(p.l.planes[p.c.pg],p.c,reverse?p.before:p.after)
 }
 function record(list,after,before){
  const edits=list.filter(p=>!p.before.every((v,i)=>v===p.after[i]))
  if(!edits.length&&!after){refresh();return false}
  const v=side(),id=active,where={pos:v.pos,part:v.part,source:v.source}
  const entry={cost:edits.reduce((sum,p)=>sum+p.before.byteLength*2,0),run(back){
   install(edits,back)
   if(back)before?.();else after?.()
   if(edits.length){
    active=id;Object.assign(views[id],where)
    if(id===1)setFlag('Solo',false)
    const i=doc.stack.indexOf(edits[0].l);if(i!==-1)doc.slot=i
   }
  }}
  entry.run(false);log(entry);refresh();return true
 }
 function undo(redo=false){
  if(floating)return !redo&&endPaste(false)
  if(stroke||busy||proposal)return
  const src=redo?future:history,dst=redo?history:future,a=src.pop()
  if(!a)return
  dst.push(a);a.run(!redo);views.forEach(v=>v.sel=null);changeState();refresh()
  say(redo?'Redone.':'Undone.')
 }
 function refreshRef(){
  refCells=doc.ref?advCells(doc.ref):null
  currentRef=doc.ref?advUnit(doc.ref,doc.ref.data):null
 }
 function refresh(){
  flat=doc.pages.map((p,i)=>p?advMixed(doc,i):null)
  edited=advUnit(doc,flat)
  updateViews();film();showStack();paletteUI();resetMotion();title()
 }
 function pop(title,html){
  E('PopTitle').textContent=title;E('PopBody').innerHTML=html
  E('PopBody').append(el('button','plain','Close'))
  E('PopBody').lastChild.onclick=()=>E('Pop').close()
  if(!E('Pop').open)E('Pop').showModal()
 }
 function switchSource(v,value){
  v.source=value;v.sel=null;v.part=0
  if(value==='ref'&&!doc.ref)v.source='work'
  if(!rect(v))v.pos=(v.source==='ref'?refCells:frames).rects[0].n
  updateViews()
 }
 function showReference(r){
  doc.ref=r;refreshRef();setFlag('Solo',false);setFlag('Sync',true)
  views[0].source='work';views[0].sel=null;views[1].pos=views[0].pos
  switchSource(views[1],'ref');active=0;changeState();refresh()
  say('Reference loaded. Copy from it with a selection. Turn off Link poses to choose a different frame.')
 }
 function pickReference(){
  if(busy||proposal)return
  const sources=[['Current sprite · another pose',null],['Original · '+original.name,original],...library.filter(u=>u!==original).map(u=>['Open · '+u.name,u]),...gameActors.map(a=>['Game · '+a.name,a])]
  pop('Compare with a sprite','<p>Game actors and open sheets are available here. A saved project includes the reference pixels.</p><input id="axFind" type="search" placeholder="Search by name"><div id="axRefs"></div><label>Load a matching body pair, grid or one frame<input id="axImport" type="file" multiple accept=".png"></label><div id="axErr"></div>')
  const error=e=>E('Err').textContent=e.message
  function filter(){
   const s=E('Find').value.toLowerCase(),root=E('Refs');root.replaceChildren()
   for(const [label,u] of sources)if(label.toLowerCase().includes(s)){
    const b=el('button','',esc(label));root.append(b)
    b.onclick=async()=>{
     const token=++refId
     try{
      if(!u){
       E('Pop').close();setFlag('Sync',false);setFlag('Solo',false)
       if(doc.ref){doc.ref=null;refreshRef();changeState();switchSource(views[0],'work');resetMotion()}
       views[1].pos=frames.rects.find(c=>c.n!==views[0].pos)?.n??p0
       switchSource(views[1],'work');return
      }
      const ref=u.data?{bank:u.bank,name:u.name,pages:(await unpack(u.data)).map(indexed)}:u
      if(token!==refId||!E('Pop').open)return
      if(u.data)connectSlots(ref)
      showReference(advSource(ref));E('Pop').close()
     }catch(e){error(e)}
    }
   }
  }
  E('Find').oninput=filter;filter();E('Find').focus()
  E('Import').onchange=async e=>{
   try{
    const files=[...e.target.files];if(!files.length||files.length>2)throw Error('Choose one PNG or two body pages.')
    const list=await Promise.all(files.map(bitmap)),ref={bank:doc.bank,name:files[0].name,pages:[null,null]}
    let single=false
    for(const p of list){
     const i=p.width===1024&&p.height===256?1:p.width===512&&p.height===384||p.width===2048&&p.height===1760&&doc.bank===11?0:-1
     if(i>=0&&!ref.pages[i])ref.pages[i]=p
     else if(list.length===1){
      ref.pages=[p]
      if(doc.grid&&p.width===doc.pages[0].w&&p.height===doc.pages[0].h)ref.grid=doc.grid
      else{single=true;ref.grid={cols:1,rows:1,ox:Math.floor(p.width/2),oy:Math.round(p.height*.84)}}
     }else throw Error('For a different grid, load it through Open sheets first.')
    }
    connectSlots(ref);const data=advSource(ref);advCheck(data,true);showReference(data)
    if(single)setFlag('Sync',false);E('Pop').close()
   }catch(err){error(err)}
  }
 }
 function pickPose(v,n,part=0){
  if(stroke)return
  pinned=true
  if(v.source.startsWith('s'))v.source='work'
  if(!readOnly(v)){doc.pos=n;doc.part=part}
  v.pos=n;v.part=part;v.sel=null
  const other=views[1-v.id]
  if(flag('Sync')&&!other.source.startsWith('s')){
   other.pos=n;other.part=part;other.sel=null
   if(!readOnly(other))doc.pos=n
  }
  updateViews();film();renderMotion()
 }
 function updateViews(){
  const list=[['work',doc.name],...(doc.ref?[['ref','Ref · '+doc.ref.name]]:[]),...doc.pages.slice(start).map((p,i)=>['s'+(start+i),p.name])]
  E('Canvas1').parentNode.hidden=flag('Solo')
  for(let v of views){
   const r=rect(v),scratch=v.source.startsWith('s'),i=v.id
   E('Source'+i).innerHTML=options(list,v.source)
   const a=(readOnly(v)?refCells:frames).rects
   const poses=[...new Set(a.map(q=>q.n))]
   E('Pose'+i).innerHTML=options([...(poses.includes(v.pos)?[]:[[v.pos,'—']]),...poses.map(k=>[k,'F'+pad(k)])],v.pos)
   E('Pose'+i).hidden=scratch
   E('Part'+i).innerHTML=options(a.filter(q=>q.n===v.pos).map(q=>[q.part,'Part '+(q.part+1)]),r?.part)
   E('Part'+i).hidden=scratch||E('Part'+i).length<=1
   v.canvas.parentElement.classList.toggle('axActive',active===i)
   v.canvas.parentElement.classList.toggle('axRead',readOnly(v))
   E('Size'+i).textContent=(readOnly(v)?'Reference · ':scratch?'Scratch · ':'')+(r?[r.w+' × '+r.h,r.n>=0?(body(v).bank===doc.bank?poseLabel(r.n):'F'+pad(r.n)):''].filter(Boolean).join(' · '):'Pose unavailable')
  }
  redraw();title()
 }
 function film(){
  const strip=E('Film'),sx=strip.scrollLeft;strip.replaceChildren()
  const poses=[...new Set(frames.rects.map(c=>c.n))]
  for(const n of poses){
   const b=el('button',n===doc.pos?'current':'','<span>'+pad(n)+'</span>'),c=cv(64,64),p=edited.poses[n]
   b.classList.toggle('marked',marked.has(n));b.title=poseLabel(n)+' · Shift-click to mark'
   if(p){
    const s=Math.min(60/p.c.width,58/p.c.height,2)
    ctx(c).drawImage(p.c,32-p.c.width*s/2,32-p.c.height*s/2,p.c.width*s,p.c.height*s)
   }
   b.prepend(c);b.onclick=e=>{
    if(e.shiftKey||e.ctrlKey||e.metaKey){
     if(marked.has(n))marked.delete(n);else marked.add(n)
     E('Scope').value=marked.size?'marked':'one';film();title()
    }else{
     const v=views.find(v=>v.source==='work'&&v.id===active)||views.find(v=>v.source==='work')||views[0]
     active=v.id;v.source='work';pickPose(v,n)
    }
   };strip.append(b)
  }
  strip.scrollLeft=sx
  const b=strip.querySelector('.current')
  if(b&&(b.offsetLeft<sx||b.offsetLeft+b.offsetWidth>sx+strip.clientWidth))strip.scrollLeft=b.offsetLeft-8
 }
 function context(v){
  const r=rect(v),c=v.canvas
  if(!r)return null
  let fit=Infinity
  for(const q of flag('Linked')?views:[v]){
   const cell=rect(q)
   if(!cell||q.canvas.parentNode.hidden)continue
   fit=Math.min(fit,(q.canvas.clientWidth-24)/cell.w,(q.canvas.clientHeight-24)/cell.h)
  }
  const z=v.zoom||Math.max(.1,fit>=1?Math.floor(fit):fit)
  let left=Math.round((c.width-r.w*z)/2+v.pan[0]),top=Math.round((c.height-r.h*z)/2+v.pan[1])
  if(flag('Linked')&&!flag('Solo')&&views.every(a=>rect(a)&&!a.source.startsWith('s'))){
   const other=rect(views[1-v.id])
   const x0=Math.min(r.dx,other.dx),y0=Math.min(r.dy,other.dy)
   const x1=Math.max(r.dx+r.w,other.dx+other.w),y1=Math.max(r.dy+r.h,other.dy+other.h)
   left=Math.round(c.width/2+(r.dx-(x0+x1)/2)*z+v.pan[0]);top=Math.round(c.height/2+(r.dy-(y0+y1)/2)*z+v.pan[1])
  }
  return {r,c,z,left,top}
 }
 function paintAt(g,v,left,top,z){
  const r=rect(v)
  if(!r)return
  const src=readOnly(v)?currentRef.pages[r.pg]:r.pg<start?edited.pages[r.pg]:advCanvas(flat[r.pg],r.w,r.h,doc.pal)
  g.drawImage(src,r.x,r.y,r.w,r.h,left,top,r.w*z,r.h*z)
 }
 function contour(g,m,w,h,z){
  g.beginPath()
  for(let i=0;i<m.length;i++)if(m[i]){
   const x=i%w,y=Math.floor(i/w),x0=x*z+.5,y0=y*z+.5
   if(!x||!m[i-1]){g.moveTo(x0,y0);g.lineTo(x0,y0+z)}
   if(x===w-1||!m[i+1]){g.moveTo(x0+z,y0);g.lineTo(x0+z,y0+z)}
   if(!m[i-w]){g.moveTo(x0,y0);g.lineTo(x0+z,y0)}
   if(!m[i+w]){g.moveTo(x0,y0+z);g.lineTo(x0+z,y0+z)}
  }
  g.strokeStyle='#001713';g.lineWidth=2;g.stroke();g.lineWidth=1;g.strokeStyle='#75ffde';g.setLineDash([5,3]);g.stroke();g.setLineDash([])
 }
 function draw(v){
  const c=v.canvas;if(c.parentNode.hidden)return
  if(c.width!==c.clientWidth||c.height!==c.clientHeight){c.width=c.clientWidth;c.height=c.clientHeight}
  const g=ctx(c);g.clearRect(0,0,c.width,c.height)
  v.guide=null;c.title=''
  const b=context(v);if(!b)return
  const {r,z,left,top}=b,w=r.w,h=r.h
  g.save();g.translate(left,top)
  g.fillStyle='#2a343c';g.fillRect(0,0,w*z,h*z)
  const step=Math.max(8,Math.ceil(12/z)*z)
  g.fillStyle='#253039'
  for(let y=0,j=0;y<h*z;y+=step,j++)for(let x=j%2*step;x<w*z;x+=step*2)g.fillRect(x,y,Math.min(step,w*z-x),Math.min(step,h*z-y))
  g.strokeStyle='#485760';g.strokeRect(-.5,-.5,w*z+1,h*z+1)
  paintAt(g,v,0,0,z)
  const other=views[1-v.id],o=rect(other)
  if(flag('Overlay')&&v.id===active&&o){
   g.globalAlpha=num('Opacity')/100;paintAt(g,other,(o.dx-r.dx)*z,(o.dy-r.dy)*z,z);g.globalAlpha=1
  }
  if(flag('Grid')&&z>=3){
   for(let k of [1,flag('Logical')?4:8]){
    if(k===1&&flag('Logical'))continue
    g.strokeStyle=k===1?'#0c131e32':'#08101e65';g.beginPath()
    for(let x=k;x<w;x+=k){g.moveTo(x*z+.5,0);g.lineTo(x*z+.5,h*z)}
    for(let y=k;y<h;y+=k){g.moveTo(0,y*z+.5);g.lineTo(w*z,y*z+.5)}
    g.stroke()
   }
  }
  if(flag('Guides')){
   g.strokeStyle='#ffbd70bb';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,-r.dy*z+.5);g.lineTo(w*z,-r.dy*z+.5);g.moveTo(-r.dx*z+.5,0);g.lineTo(-r.dx*z+.5,h*z);g.stroke();g.setLineDash([])
   if(body(v).bank===0&&r.n>=0&&bodyLandmarks[r.n]){
    const s=body(v).grid&&h<=64?.5:1,marks=guideLocations(r.n,r.dx,r.dy,s)
    const shown=motion?.frames[at(motion,Math.floor(playTick))]
    const f=shown?.pose===r.n&&shown.w?shown:motion?.frames.find(f=>f.pose===r.n&&f.w)
    if(f)marks.push(gripMarks(f,r.dx,r.dy,s,doc.offset))
    v.guide={marks,z,n:r.n}
    drawLandmarks(g,marks,z,{hands:true,feet:true,grip:true,opacity:90})
   }
  }
  if(floating?.v===v){
   const {x,y,box}=floating
   g.save();g.translate(x*z+.5,y*z+.5)
   g.lineWidth=2;g.strokeStyle='#001713';g.strokeRect(0,0,box.w*z,box.h*z)
   g.lineWidth=1;g.strokeStyle='#75ffde';g.setLineDash([5,3]);g.strokeRect(0,0,box.w*z,box.h*z);g.restore()
  }else if(v.sel&&v.sel.length===w*h)contour(g,v.sel,w,h,z)
  if(stroke?.v===v&&stroke.path?.length){
   g.strokeStyle='#81ffdb';g.beginPath();for(const [x,y] of stroke.path)g.lineTo(x*z,y*z);g.stroke()
  }
  g.restore()
  if(v.id===active)E('Fit').textContent=(Math.round(z*10)/10)+'×'
 }
 function redraw(){for(let v of views)draw(v)}
 function resetMotion(){
  const action=items[num('Action')]||items[0],dir=num('Dir')
  motion=take(action,dir);playTick%=motion.length
  E('WeaponHeight').hidden=!motion.frames.some(f=>f.w)
  E('Offset').value=doc.offset
  E('Seek').max=motion.length-1;renderMotion()
 }
 function renderMotion(){
  if(!motion)return
  const c=E('Motion'),g=ctx(c),i=Math.max(0,at(motion,Math.floor(playTick))),f=motion.frames[i]
  const second=proposal?proposal.base:currentRef||edited
  const frameOf=(u,other)=>{
   let a=f
   if(other&&u.grid?.rows*u.grid?.cols===1)a={b:[0,0,0,0,0,0],pose:0}
   else if(other&&u.bank!==doc.bank){
    const row=D.banks[u.bank].tracks[motion.a.id]?.[motion.dir]
    if(row){const b=get(row,Math.floor(playTick/motion.length*row.length));a={b,pose:b[1]}}
    else a={b:[0,views[1].pos,0,0,0,0],pose:views[1].pos}
   }
   if(!playingNow&&pinned&&!other&&doc.pos!==a.pose)a={pose:doc.pos,b:[0,doc.pos,0,0,0,0]}
   return {...a,preview:{poses:u.poses,offset:doc.offset}}
  }
  const pair=[frameOf(edited,false),frameOf(second,true)]
  if(!playingNow&&pinned&&second.bank===doc.bank&&second.grid?.rows*second.grid?.cols!==1){
   const n=proposal||flag('Sync')?doc.pos:views[1].pos
   if(n!==f.pose)pair[1]={b:[0,n,0,0,0,0],pose:n,preview:{poses:second.poses}}
  }
  g.clearRect(0,0,c.width,c.height)
  // Fit both actors and all weapon keys to one fixed camera so the stride does not bob.
  const camera=motion.frames.map(k=>({...k,preview:{poses:edited.poses}}))
  if(second!==edited){
   if(second.grid?.rows*second.grid?.cols===1)camera.push(pair[1])
   else if(second.bank===doc.bank){
    for(const k of motion.frames)camera.push({...k,preview:{poses:second.poses}})
   }else{
    const rows=D.banks[second.bank].tracks[motion.a.id]?.[motion.dir]?.rows
    if(rows)for(const b of rows)camera.push({b,preview:{poses:second.poses}})
   }
  }
  const q=bounds([...camera,...pair],doc.offset)
  const left=Math.min(q.x,0),right=Math.max(0,q.x+q.w),top=Math.min(q.y,0),bottom=Math.max(0,q.y+q.h)
  const maxScale=(doc.bank===11||second.bank===11) ? .95:doc.bank||second.bank?1.5:1.85
  const scale=Math.min(maxScale,278/(right-left),220/(bottom-top))
  const base=Math.round(clamp(207,11-top*scale,231-bottom*scale)),xShift=Math.round(-(right+left)*scale/2)
  for(let j=0;j<2;j++){
   const x=150+300*j
   g.fillStyle='#47555a';g.fillRect(x-94,base,188,2)
   paint(g,pair[j],x+xShift,base,scale,doc.offset)
   g.font='600 19px Segoe UI';g.textAlign='center';g.fillStyle=j?'#c2d0da':'#72e6c4'
   const name=j?(proposal?'Before':currentRef?doc.ref.name:'Comparison'):(proposal?(shown?'After':'Before'):'Working')
   g.fillText(name.slice(0,21),x,267)
  }
  E('Seek').value=Math.floor(playTick);E('Time').textContent='F'+pad(pair[0].pose)
 }
 function startPlay(on){
  pinned=false;playingNow=on;E('Play').innerHTML=icon(on?'pause':'play',15);E('Play').setAttribute('aria-label',on?'Pause':'Play');E('Play').title=on?'Pause · Space':'Play · Space'
  last=performance.now();renderMotion()
 }
 function loop(t){
  if(disposed)return
  if(playingNow&&motion){const old=at(motion,playTick);playTick=(playTick+clamp(t-last,0,100)*.06)%motion.length;if(old!==at(motion,playTick)){renderMotion();if(flag('Guides')&&motion.a.weapon&&!stroke)redraw()}else E('Seek').value=Math.floor(playTick)}
  last=t;raf=requestAnimationFrame(loop)
 }
 function selectTab(tab){
  for(let n of tabs){E(n+'Panel').hidden=n!==tab;setFlag(n,tab===n)}
 }
 function toolPick(t){
  tool=t;selectTab('Paint')
  for(const b of dlg.querySelectorAll('[data-tool]'))setPressed(b,b.dataset.tool===t)
  E('ToolLabel').textContent=tools.find(a=>a[0]===t)[1]
  for(const v of views)v.canvas.style.cursor=t==='move'?'move':'crosshair'
 }
 function setPressed(b,y){b.setAttribute('aria-pressed',String(y))}
 function paletteUI(){
  const c=advColors(doc.pal),pa=E('Palette')
  if(c&&(!c[ink]||!(c[ink]>>>24)))ink=Math.max(0,c.findIndex((v,i)=>i&&v>>>24))
  const hex=v=>hexColor(new Uint8Array(Uint32Array.of(v).buffer))
  const color=c?c[ink]:ink
  E('Ink').disabled=!!c;E('Ink').value=hex(color);E('Hex').textContent=c?'Slot '+ink:hex(color)
  pa.hidden=!c||!gamePalettes.length||c.length!==256
  if(c)pa.innerHTML=options([[-1,'Original'],...gamePalettes.map((p,i)=>[i,'P'+pad(i)])],matchPalette(doc.pal,gamePalettes))
  const sw=E('Swatches');sw.replaceChildren()
  const values=c?[...c.keys()].filter(i=>i&&c[i]>>>24):[...new Set([ink,...new Set(local(views.find(q=>!readOnly(q))||side(),true)?.filter(Boolean)||[]),0xff202028,0xfffdffff,0xffa9d6ff,0xff9a6855,0xff492e32,0xff4880c1,0xff292fbf,0xff9eda67])].slice(0,192)
  for(let k of values){
   const b=el('button'),v=hex(c?c[k]:k)
   b.style.background=v;b.title=(c?'Index '+k+' · ':'')+v;b.classList.toggle('axInkOn',k===ink)
   b.onclick=()=>{ink=k;paletteUI();if(tool==='dropper'||tool==='eraser')toolPick('pencil')}
   sw.append(b)
  }
  const ok=doc.pal?.length===1024&&(matchPalette(doc.pal,gamePalettes)>=0||doc.rebornSlots===true)
  E('Enlarge').disabled=!ok
  E('Why').textContent=ok?'Use on indexed artwork designed for Reborn’s colour slots.':'Load game palettes and convert to a Reborn palette to enable V5.'
 }
 function showStack(){
  const s=E('Stack');s.replaceChildren()
  for(let i=doc.stack.length-1;i>=0;i--){
   const l=doc.stack[i],row=el('div','axRow'+(doc.slot===i?' axLayerOn':''))
   const eye=el('button','',l.show?'●':'○'),b=el('button','',esc(l.name)),lock=el('button','',l.locked?'Unlock':'Lock')
   eye.title=l.show?'Hide layer':'Show layer';b.title=l.name
   eye.onclick=()=>property(l,'show',!l.show);lock.onclick=()=>property(l,'locked',!l.locked)
   b.onclick=()=>{doc.slot=i;showStack();title()}
   row.append(eye,b,lock);s.append(row)
  }
  E('LayerName').value=layer().name;E('Alpha').value=layer().alpha;E('AlphaN').textContent=layer().alpha+'%'
  E('Remove').disabled=doc.stack.length===1||layer().locked
  E('Down').disabled=!doc.slot;E('Up').disabled=doc.slot===doc.stack.length-1
 }
 function property(o,k,v){
  if(busy||proposal)return
  const prev=o[k]
  record([],()=>o[k]=v,()=>o[k]=prev)
 }
 function restructure(arr,id){
  if(busy||proposal)return
  const old=doc.stack,slot=doc.slot
  record([],()=>{doc.stack=arr;doc.slot=id},()=>{doc.stack=old;doc.slot=slot})
 }
 function point(v,e,limit=true){
  const {r,z,left,top}=context(v),b=v.canvas.getBoundingClientRect()
  const x=Math.floor((e.clientX-b.left-left)/z),y=Math.floor((e.clientY-b.top-top)/z)
  return limit?[clamp(x,0,r.w-1),clamp(y,0,r.h-1)]:[x,y]
 }
 function match(v,x,y,all){
  const r=rect(v),a=local(v),m=new Uint8Array(a.length),start=y*r.w+x,value=a[start]
  if(all){for(let i=0;i<m.length;i++)m[i]=+(a[i]===value)}
  else{
   const stack=[start];m[start]=1
   while(stack.length){
    const j=stack.pop()
    for(const q of [j-r.w,j+r.w,j%r.w===0?-1:j-1,j%r.w===r.w-1?-1:j+1])
     if(!m[q]&&a[q]===value){m[q]=1;stack.push(q)}
   }
  }
  v.sel=m;draw(v);say(m.reduce((s,k)=>s+k,0)+' pixels selected.')
 }
 function stampPen(s,x,y){
  const {v,a,r,value}=s,n=flag('Logical')?4:1,size=num('Brush')
  const tx=(Math.floor(x/n)-Math.floor(size/2))*n,ty=(Math.floor(y/n)-Math.floor(size/2))*n
  for(let j=ty;j<ty+size*n;j++)for(let i=tx;i<tx+size*n;i++){
   const k=j*r.w+i
   if(i>=0&&i<r.w&&j>=0&&j<r.h&&(!v.sel||v.sel[k]))a[k]=value
  }
 }
 function dragPaint(s,x,y){
  const {v,r,type,begin:[bx,by],prev}=s
  if(type==='select'){
   v.sel=new Uint8Array(r.w*r.h)
   for(let j=Math.min(y,by);j<=Math.max(y,by);j++)v.sel.fill(1,j*r.w+Math.min(bx,x),j*r.w+Math.max(bx,x)+1)
  }else if(type==='lasso'){s.path.push([x,y])}
  else if(type==='move'){
   const dx=x-bx,dy=y-by
   s.a=s.orig.slice()
   const m=s.mask
   for(let i=0;i<m.length;i++)if(m[i])s.a[i]=0
   s.lost=0
   const moved=advShift(m,r.w,r.h,dx,dy);v.sel=moved.out
   for(let i=0;i<m.length;i++)if(m[i]&&s.orig[i]){
    const xx=i%r.w+dx,yy=Math.floor(i/r.w)+dy
    if(xx<0||xx>=r.w||yy<0||yy>=r.h)s.lost++
    else s.a[yy*r.w+xx]=s.orig[i]
   }
   say('Move '+dx+', '+dy+' px'+(s.lost?' · '+s.lost+' pixels outside the cell':''))
  }else{
   if(type==='line')s.a=s.orig.slice()
   const [a,b]=type==='line'?s.begin:prev
   rasterLine(a,b,x,y,(u,t)=>stampPen(s,u,t))
  }
  s.prev=[x,y]
  if(s.a)showStroke(s)
  else draw(v)
 }
 function showStroke(s){
  const {r}=s
  const sub={...doc,pages:[{w:r.w,h:r.h}],stack:doc.stack.map(l=>({...l,planes:[l===layer()?s.a:advRect(l.planes[r.pg],r)]}))}
  const data=advMixed(sub,0)
  advWrite(flat[r.pg],r,data)
  if(r.pg<start){
   // Composite the preview directly. A readback here can alter colours in Brave.
   const g=ctx(edited.pages[r.pg])
   g.clearRect(r.x,r.y,r.w,r.h)
   g.drawImage(advCanvas(data,r.w,r.h,doc.pal),r.x,r.y)
  }
  redraw()
 }
 function down(v,e){
  if(stroke||busy||e.button>2)return
  if(floating){
   const p=floating
   if(!rect(v))return endPaste(true)
   const [x,y]=point(v,e,false)
   if(!e.shiftKey&&e.button!==1){
    if(v!==p.v||x<p.x||x>=p.x+p.box.w||y<p.y||y>=p.y+p.box.h)return endPaste(true)
    v.canvas.focus();v.canvas.setPointerCapture(e.pointerId)
    stroke={v,type:'paste',begin:[x,y],x:p.x,y:p.y}
    return
   }
   v.canvas.setPointerCapture(e.pointerId)
   stroke={v,type:'pan',from:[e.clientX,e.clientY,...v.pan]}
   return
  }
  if(!rect(v))return
  active=v.id;v.canvas.focus();updateViews()
  const r=rect(v),[x,y]=point(v,e,false)
  const type=e.shiftKey||e.button===1?'pan':e.altKey?'dropper':e.button===2?'eraser':tool
  if(type!=='pan'&&(x<0||y<0||x>=r.w||y>=r.h))return
  if(type==='dropper'){
   const source=body(v),val=local(v,true)[y*r.w+x],rgb=source.pal?advColors(source.pal)[val]:val
   if(val){ink=doc.pal&&source.pal&&matchPalette(source.pal,[doc.pal])===0?val:advMatch(rgb,doc.pal);paletteUI()}
   return
  }
  if(type==='wand')return match(v,x,y,e.ctrlKey)
  const edit=!['select','lasso','pan'].includes(type)
  if(edit&&!checkEdit())return
  const orig=edit?local(v):null,value=type==='eraser'?0:ink
  if(type==='fill'){
   const a=orig.slice(),k=y*r.w+x
   if(v.sel&&!v.sel[k])return
   if(v.sel){
    const idx=Uint8Array.from(orig,(c,i)=>+(v.sel[i]&&c===orig[k]))
    floodPixels(idx,r.w,r.h,x,y,2);for(let j=0;j<idx.length;j++)if(idx[j]===2)a[j]=value
   }else floodPixels(a,r.w,r.h,x,y,value)
   return record([patch(r,a)])
  }
  v.canvas.setPointerCapture(e.pointerId)
  stroke={v,type,r,orig,value,a:orig?.slice(),begin:[x,y],prev:[x,y],mask:v.sel||new Uint8Array(r.w*r.h).fill(1),wasSel:v.sel}
  if(type==='pan'){stroke.from=[e.clientX,e.clientY,...v.pan];return}
  if(type==='lasso'){v.sel=null;stroke.path=[]}
  dragPaint(stroke,x,y)
 }
 function move(v,e){
  if(!rect(v))return
  const [x,y]=point(v,e),s=stroke
  E('Coords'+v.id).textContent=x+', '+y
  if(!s&&v.guide)v.canvas.title=guideHover(x,y,v.guide.marks,v.guide.z,v.guide.n,{hands:true,feet:true,grip:true})
  if(!s||s.v!==v)return
  if(s.type==='paste'){
   const [px,py]=point(v,e,false)
   floating.x=s.x+px-s.begin[0];floating.y=s.y+py-s.begin[1]
   return updatePaste()
  }
  if(s.from){
   const [x0,y0,a,b]=s.from
   v.pan=[a+e.clientX-x0,b+e.clientY-y0]
   if(flag('Linked'))views[1-v.id].pan=v.pan.slice()
   return redraw()
  }
  dragPaint(s,x,y)
 }
 function up(v,abort=false){
  const s=stroke;if(!s||s.v!==v)return
  stroke=null
  if(floating){
   if(abort&&s.type==='paste'){floating.x=s.x;floating.y=s.y}
   return updatePaste()
  }
  const {r,a}=s
  if(abort){v.sel=s.wasSel;refresh();return}
  if(s.type==='lasso'){
   const c=cv(r.w,r.h),g=ctx(c);g.beginPath()
   for(const [x,y] of s.path)g.lineTo(x+.5,y+.5)
   g.closePath();g.fill()
   const bytes=g.getImageData(0,0,r.w,r.h).data
   v.sel=Uint8Array.from({length:r.w*r.h},(_,i)=>+(bytes[i*4+3]>=100))
  }
  if(a){
   if(s.type==='move'&&!s.wasSel)v.sel=null
   if(s.lost&&!confirm(s.lost+' pixels will be clipped. Move anyway?')){v.sel=s.wasSel;return refresh()}
   record([patch(r,a,layer(),s.orig)])
  }else draw(v)
 }
 function copy(cut=false){
  const v=side(),r=rect(v);if(!r||cut&&!checkEdit())return
  const a=local(v),mask=v.sel?.slice()||new Uint8Array(a.length).fill(1)
  clipData={r,mask,a,pal:body(v).pal}
  title()
  if(cut)erase()
  if(readOnly(v)&&!readOnly(views[1-active])&&!flag('Solo')){active=1-active;updateViews();paletteUI()}
  say('Copied '+(readOnly(v)?'reference':layer().name)+' pixels. Paste into either editable canvas.')
 }
 function erase(){
  if(!checkEdit())return
  const v=side(),r=rect(v);if(!r)return
  if(!v.sel&&!confirm('Clear this layer in the current cell?'))return
  record([patch(r,local(v).map((c,i)=>!v.sel||v.sel[i]?0:c))])
 }
 function targets(){
  const r=rect(side())
  if(r?.n<0||E('Scope').value==='one')return r?[r]:[]
  const all=E('Scope').value==='all',seen=new Set(),cells=[]
  for(const c of frames.rects)if((all||marked.has(c.n))&&!seen.has(c.key)){seen.add(c.key);cells.push(c)}
  if(!cells.length){say('Shift-click poses in the bottom strip to mark them first.');return []}
  // A few banks expose a subset of the same rectangle as a separate pose.
  const unique=cells.filter(c=>!cells.some(d=>d!==c&&c.pg===d.pg&&d.x<=c.x&&d.y<=c.y&&d.x+d.w>=c.x+c.w&&d.y+d.h>=c.y+c.h))
  if(unique.some((c,i)=>unique.slice(i+1).some(d=>d.pg===c.pg&&c.x<d.x+d.w&&c.y<d.y+d.h&&d.x<c.x+c.w&&d.y<c.y+c.h))){
   say('These poses partially overlap on the sheet. Mark a smaller set or edit one cell at a time.');return []
  }
  return unique
 }
 // The clipboard retains every source pixel. During placement the document is
 // untouched. Each preview starts from the same underlying destination.
 function paste(many=false){
  if(stroke||floating||!clipData||!checkEdit())return
  const v=side(),dest=rect(v);if(!dest)return
  const list=many?targets():[dest]
  if(!list.length)return
  const {r,mask,pal,a}=clipData,cols=advColors(pal),skip=E('Transparent').checked
  const same=pal&&doc.pal&&matchPalette(pal,[doc.pal])===0||!pal&&!doc.pal
  const cached=new Map(),pixels=advPlane(r.w,r.h,doc.pal),used=new Uint8Array(mask.length)
  for(let i=0;i<a.length;i++)if(mask[i]&&(a[i]||!skip)){
   let k=a[i]
   if(!same&&k){
    if(!cached.has(k))cached.set(k,advMatch(cols?cols[k]:k,doc.pal))
    k=cached.get(k)
   }
   if(skip&&!k)continue
   pixels[i]=k;used[i]=1
  }
  const box=advBounds(used,r.w)
  if(!box)return say('No visible pixels to paste. Check the source layer and selection.')
  const piece={pixels,used,box,stride:r.w,x:box.left+r.dx-dest.dx,y:box.top+r.dy-dest.dy}
  if(many&&(list.length>1||list[0].key!==dest.key)){
   let clipped=0
   const changes=list.map(c=>{
    const base=advRect(layer().planes[c.pg],c)
    const result=advCompositePaste(piece,base,c.w,c.h,dest.dx-c.dx,dest.dy-c.dy)
    clipped+=result.lost
    return patch(c,result.out,layer(),base)
   })
   if(clipped&&!confirm(clipped+' pasted pixels fall outside the destinations. Clip them?'))return
   v.sel=null;record(changes);say('Pasted into '+changes.length+' cells. Ctrl Z undoes the batch.')
   return
  }
  // Keep a piece accessible even if the source and destination pivots differ.
  for(const [axis,length,size] of [['x',dest.w,box.w],['y',dest.h,box.h]]){
   if(piece[axis]+size<=0||piece[axis]>=length)piece[axis]=Math.floor((length-size)/2)
  }
  floating={...piece,v,r:dest,base:local(v),originalTool:tool,selections:views.map(q=>q.sel)}
  for(const q of views)q.sel=null
  setPlacement(true);toolPick('move');v.canvas.focus()
  updatePaste()
 }
 function setPlacement(on){
  for(const id of ['Copy','Cut','Paste'])E(id).hidden=on
  for(const id of ['Place','DropPaste'])E(id).hidden=!on
  E('Clear').title=on?'Place the pasted pixels and deselect · Enter':'Clear selection · Esc'
  E('Undo').title=on?'Cancel paste · Ctrl Z':'Undo · Ctrl Z'
  E('Transparent').disabled=on
  title()
  for(const type of ['click','change']){
   if(on)dlg.addEventListener(type,leavePlacement,true)
   else dlg.removeEventListener(type,leavePlacement,true)
  }
 }
 // Switching tools, layers or poses counts as clicking away. View controls
 // and flips remain usable throughout placement.
 function leavePlacement(e){
  if(!floating)return
  const t=e.type==='click'?e.target.closest('button,#axMotion'):e.target
  if(!t||['axPlace','axDropPaste','axClear','axUndo','axFlipX','axFlipY','axDelete','axGuides','axGrid','axLess','axFit','axMore','axOverlay','axOpacity','axLinked','axPlay','axSeek','axOffset','axZero','axDir','axAction','axCancel'].includes(t.id))return
  if(t.dataset.tool==='move')return
  const value=t.value
  if(!endPaste(true)){e.preventDefault();e.stopImmediatePropagation();updateViews()}
  else if(e.type==='change')t.value=value
 }
 function updatePaste(){
  const p=floating,{v,r,base,box}=p
  p.x=clamp(p.x,1-box.w,r.w-1);p.y=clamp(p.y,1-box.h,r.h-1)
  const {out,lost}=advCompositePaste(p,base,r.w,r.h)
  p.result=out;p.lost=lost
  showStroke({v,r,a:out})
  if(r.pg<start&&!stroke){edited.poses=slice(edited);renderMotion()}
  say('Floating paste · '+p.x+', '+p.y+(lost?' · '+lost+' pixels outside':'')+' · Drag or nudge with arrows. Click outside or press Enter to place. Esc cancels.')
 }
 function endPaste(keep){
  if(!floating)return true
  const p=floating
  if(stroke)return false
  if(keep&&p.lost&&!confirm(p.lost+' pixels are outside this cell. Clip them and place the rest?'))return false
  active=p.v.id;floating=null;setPlacement(false)
  for(const q of views)q.sel=keep?null:p.selections[q.id]
  toolPick(keep&&p.originalTool==='move'?'pencil':p.originalTool)
  if(keep)record([patch(p.r,p.result,layer(),p.base)])
  else refresh()
  say(keep?'Pasted pixels placed. Ctrl Z undoes the placement.':'Paste cancelled. Underlying pixels preserved.')
  return true
 }
 function transform(kind,dx=0,dy=0){
  if(floating){
   if(kind==='x')floating.flipX=!floating.flipX
   if(kind==='y')floating.flipY=!floating.flipY
   floating.x+=dx;floating.y+=dy;updatePaste();return
  }
  if(!checkEdit())return
  const v=side(),r=rect(v);if(!r)return
  const src=local(v),a=src.slice(),mask=v.sel||new Uint8Array(a.length).fill(1),box=advBounds(mask,r.w)
  if(!box)return
  const next=new Uint8Array(a.length);let lost=0
  for(let i=0;i<src.length;i++)if(mask[i])a[i]=0
  for(let i=0;i<src.length;i++)if(mask[i]){
   let x=i%r.w,y=Math.floor(i/r.w)
   if(kind==='x')x=box.left+box.right-x
   if(kind==='y')y=box.top+box.bottom-y
   x+=dx;y+=dy
   if(x<0||y<0||x>=r.w||y>=r.h){if(src[i])lost++;continue}
   next[y*r.w+x]=1;if(src[i])a[y*r.w+x]=src[i]
  }
  if(lost&&!confirm('This will clip '+lost+' pixels. Continue?'))return
  if(v.sel)v.sel=next;record([patch(r,a)])
 }
 function adjustFx(changes){
  if(!E('Water').checked||!E('Whole').checked||!changes.some(([c])=>c.n>=0))return
  const fx=structuredClone(doc.effects||effectDefaults(edited,timeline))
  for(const [c,dx,dy]of changes){
   if(c.n<0)continue
   const local=fx.cells[c.key]??(fx.cells[c.key]={})
   local.shift=(local.shift||0)+dy
   if(local.draw){
    const old=local.draw,shift=Math.round(dx/2)
    local.draw=Array.from({length:Math.ceil(c.w/2)},(_,i)=>old[i-shift]??null)
   }
   if(timeline.frames[fx.source]&&frames.rects.some(q=>q.n===fx.source&&q.key===c.key&&q.part===0)){
    const [w,h]=(doc.model?.dims||timeline.water.dims)[0],paint={}
    for(const [k,val] of Object.entries(fx.paint)){
     const x=+k%w+dx,y=Math.floor(+k/w)+dy
     if(x>=0&&x<w&&y>=0&&y<h)paint[y*w+x]=val
    }
    fx.paint=paint
   }
  }
  return fx
 }
 function preview(list,info,effects){
  if(!list.length)return say('Choose a nonempty pose or layer first.')
  proposal={list,info,effects,base:advUnit(doc,flat)}
  E('Proposal').hidden=false;E('Review').textContent=info
  E('Before').hidden=false;E('Accept').disabled=false;
  compare(true)
  say('Preview only. Compare with Before, then Apply or Discard.')
 }
 function compare(after){
  shown=after;install(proposal.list,!after);E('Before').textContent=after?'Before':'After'
  refresh()
 }
 function closeReview(accept=false){
  if(busy){worker?.terminate();worker=null;busy=false}
  E('Proposal').hidden=true
  if(!proposal)return
  const {list,effects}=proposal;proposal=null
  install(list,true)
  const old=doc.effects
  if(accept)record(list,effects?()=>doc.effects=effects:null,()=>doc.effects=old)
  else refresh()
  say(accept?'Applied. Ctrl Z undoes this entire operation.':'Preview discarded.')
 }
 function checkPoses(){
  const comparable=currentRef?.bank===doc.bank
  const rows=[...new Set(frames.rects.map(c=>c.n))].map(n=>{
   const pose=edited.poses[n],other=comparable&&currentRef.poses[n]
   let edge=false
   for(const c of frames.rects)if(c.n===n){
    const box=advBounds(advRect(flat[c.pg],c),c.w)
    if(box&&(box.left===0||box.top===0||box.right===c.w-1||box.bottom===c.h-1))edge=true
   }
   const diff=pose&&other?pose.y+pose.c.height-other.y-other.c.height:null
   const delta=diff==null?'—':(diff>0?'+':'')+diff
   const size=pose?pose.c.width+' × '+pose.c.height:'Empty'
   const b=el('button','axCheck','<b>F'+pad(n)+'</b><span>'+esc(poseLabel(n))+'</span><span>'+size+'</span><span>'+delta+'</span><em>'+(edge?'Edge':'')+'</em>')
   b.title=poseLabel(n);b.onclick=()=>{
    E('Pop').close();active=0;views[0].source='work'
    startPlay(false);pickPose(views[0],n)
   }
   return b
  })
  pop('Check poses','<p>Choose a pose to inspect it. Edge means visible artwork touches a cell boundary. '+(comparable?'Δ is the lowest visible pixel compared with the same reference pose. Positive values sit lower.':'Load a reference with the same layout to see the height difference.')+'</p><div class="axCheck"><b>ID</b><span>Pose</span><span>Ink size</span><span>Δ px</span><span></span></div><div id="axChecks"></div>')
  E('Checks').append(...rows)
 }
 function position(){
  if(proposal)closeReview()
  if(!checkEdit())return
  const list=targets(),all=E('Whole').checked,foot=E('Feet').checked,ref=views[1-active]
  if(!list.length)return
  if(all&&doc.stack.some(l=>l.locked))return say('Unlock all layers before moving a whole pose.')
  const changes=[],offsets=[];let lost=0,skipped=0
  for(const c of list){
   const x=clamp(num('X'),-512,512)
   let y=clamp(num('Y'),-512,512)
   if(foot){
    const r=flag('Sync')&&c.n>=0?rect({...ref,pos:c.n,part:c.part}):rect(ref)
    const b=advBounds(advRect(flat[c.pg],c),c.w)
    const a=r&&advBounds(advRect((readOnly(ref)?doc.ref.data:flat)[r.pg],r),r.w)
    if(!b||!a){skipped++;continue}
    y+=a.bottom+r.dy-b.bottom-c.dy
   }
   for(const l of all?doc.stack:[layer()]){
    const {out,lost:n}=advShift(advRect(l.planes[c.pg],c),c.w,c.h,x,y)
    changes.push(patch(c,out,l));lost+=n
   }
   offsets.push([c,x,y])
  }
  if(!changes.length)return say('No matching cells. Check the reference or marked poses.')
  preview(changes,offsets.length+' cells · '+(lost?lost+' pixels will be clipped':'No clipping')+(skipped?' · '+skipped+' skipped':''),adjustFx(offsets))
 }
 function shade(){
  if(proposal)closeReview()
  if(!checkEdit())return
  const cfg={amount:num('Amount'),ink:E('Protect').checked,detail:E('Detail').checked,material:E('Material').value}
  const list=targets().map(c=>{
   const a=advRect(layer().planes[c.pg],c),b=advShade(a,c.w,c.h,doc.pal,cfg)
   if(side().sel&&c.key===rect(side()).key&&E('Scope').value==='one')for(let i=0;i<a.length;i++)if(!side().sel[i])b[i]=a[i]
   return patch(c,b)
  })
  if(!list.length)return
  const diff=list.reduce((n,p)=>n+p.before.reduce((s,k,i)=>s+(k!==p.after[i]),0),0)
  preview(list,diff+' shaded pixels · '+list.length+' cells')
 }
 function enlarge(){
  if(proposal)closeReview()
  if(!checkEdit())return
  const cells=targets()
  if(!cells.length)return
  if(cells.some(c=>c.w%4||c.h%4||c.w*c.h>160000))return say('Use cells divisible by 4 and no larger than 160,000 pixels.')
  busy=true;E('Proposal').hidden=false;E('Before').hidden=true;E('Accept').disabled=true
  const url=URL.createObjectURL(new Blob([advWorkerSource],{type:'text/javascript'}))
  worker=new Worker(url);URL.revokeObjectURL(url)
  const list=[]
  function next(){
   const c=cells[list.length]
   if(!c){
    worker.terminate();worker=null;busy=false
    return preview(list,'V5 render · '+list.length+(list.length===1?' cell':' cells')+' · Review thin details')
   }
   E('Review').textContent='Rendering '+(list.length+1)+' / '+cells.length+'…'
   worker.postMessage({a:advRect(layer().planes[c.pg],c),w:c.w,h:c.h})
  }
  worker.onmessage=e=>{list.push(patch(cells[list.length],e.data));next()}
  worker.onerror=e=>{closeReview();say('Render failed. '+e.message)}
  worker.postMessage({weights:advModel,pal:doc.pal})
  next()
 }
 function zoomBy(delta){
  const v=side(),z=context(v)?.z||1
  for(const q of flag('Linked')?views:[v]){
   q.zoom=delta?clamp(z+delta,1,40):0
   if(!delta)q.pan=[0,0]
  }
  redraw()
 }
 function exportMenu(){
  if(proposal||busy)return say('Apply or discard your preview first.')
  pop('Export artwork','<p>Visible layers will be flattened. Scratch sheets, reference artwork and guides are excluded.</p>'+button('Body','Body pages')+button('Complete','Body + water + aura')+(doc.pages.length>start?button('Pads','Scratch sheets'):'')+'<p id="axErr"></p>')
  async function save(kind){
   try{
    const files=[],prefix=safeName(doc.name)
    if(kind==='Complete'){
     const settings=doc.effects||effectDefaults(edited,timeline)
     files.push(...await effectFiles(edited,timeline,settings,prefix))
    }else{
     for(let [i,p]of doc.pages.entries())if(p&&(i>=start)===(kind==='Pads')){
      const canvas=i>=start?advCanvas(flat[i],p.w,p.h,doc.pal):edited.pages[i]
      files.push([prefix+(i>=start?'-Scratch'+(i-start+1):doc.grid?'-Grid':'-Body'+(i+1))+'.png',await colorPng(canvas,doc.pal?flat[i]:null,doc.pal)])
     }
    }
    if(files.length===1)download(new Blob([files[0][1]],{type:'image/png'}),files[0][0])
    else download(zipSheets(files),prefix+'-'+kind+'.zip')
    E('Pop').close();say('Exported '+files.length+' files. Save project to keep your editable layers.')
   }catch(e){E('Err').textContent=e.message}
  }
  for(let k of ['Body','Complete','Pads'])if(E(k))bind(k,()=>save(k))
 }
 function snapshot(){
  doc.rebornSlots=!!doc.pal&&(doc.rebornSlots||matchPalette(doc.pal,gamePalettes)>=0);doc.selected=[...marked];doc.views=views.map(({source,pos,part,pan,zoom})=>({source,pos,part,pan,zoom}))
  doc.link=flag('Sync');doc.viewLink=flag('Linked');doc.logical=flag('Logical')
  doc.action=num('Action');doc.dir=num('Dir')
 }
 async function saveProject(){
  if(proposal||busy)return say('Apply or discard the preview before saving.')
  snapshot()
  E('Project').disabled=true
  try{
   await advSaveProject(doc)
   if(!disposed)say('Project downloaded. It includes the layer and reference pixels. Export body pages separately for game use.')
  }catch(e){if(!disposed)say('Project save failed. '+e.message)}
  finally{if(!disposed)E('Project').disabled=false}
 }
 function finish(keep,standard=false){
  if(stroke)return
  if(keep&&(busy||proposal))return say('Apply or discard the preview first.')
  if(!keep&&(changed||busy||proposal)&&!confirm('Discard this Advanced editing session?'))return
  if(floating){floating=null;setPlacement(false)}
  snapshot();disposed=true;worker?.terminate();observer.disconnect();cancelAnimationFrame(raf)
  dlg.close();dlg.replaceChildren();dlg.onkeydown=dlg.oncancel=null
  if(keep){
   edited.advanced=doc
   if(original.advanced&&library.includes(original))library[library.indexOf(original)]=edited
   else{
    doc.name=edited.name=original.name+(original.draft?' · Layers':' · Edit')
    library.push(edited)
   }
   activate(edited);direction=previous.dir;offset=doc.offset
   tick=previous.tick;listActions()
   choose(items.find(a=>a.id===previous.action.id&&a.name===previous.action.name)||items[0],true)
  }else dirtyStudio=previous.dirty
  run(previous.play)
  if(standard)openEditor(doc.pos)
  else if(keep)toast('Layered copy in Open sheets. Save project to keep it after closing.')
 }
 function scratch(){
  if(busy||proposal||doc.pages.length>=start+16)return say('Finish the current preview first. Up to 16 scratch sheets are supported.')
  const i=doc.pages.length,name='Scratch '+(i-start+1),w=160,h=160
  const old=views.map(v=>v.source),oldActive=active,linked=flag('Linked'),solo=flag('Solo')
  const planes=doc.stack.map(()=>advPlane(w,h,doc.pal))
  const add=()=>{
   doc.pages.push({w,h,name})
   doc.stack.forEach((l,n)=>l.planes.push(planes[n]))
   views[1].source='s'+i;views[1].sel=null;views[1].pan=[0,0];active=1
   setFlag('Solo',false);setFlag('Linked',false);views[1].zoom=0
  }
  const remove=()=>{
   doc.pages.pop();doc.stack.forEach(l=>l.planes.pop())
   views.forEach((v,j)=>{v.source=old[j]==='ref'&&!doc.ref?'work':old[j];v.sel=null})
   active=oldActive;setFlag('Linked',linked);setFlag('Solo',solo)
  }
  record([],add,remove)
  say(name+' ready. Use the canvas dropdown to switch back. Scratch pages are saved with your project.')
 }
 function changeFrame(d){
  const v=side(),a=[...new Set((readOnly(v)?refCells:frames).rects.map(c=>c.n))]
  pickPose(v,a[(a.indexOf(v.pos)+d+a.length)%a.length])
 }
 for(const v of views){
  const c=v.canvas,i=v.id
  const focus=()=>{if(floating&&!endPaste(true))return;active=i;c.focus();updateViews();paletteUI()}
  for(const bar of c.parentNode.querySelectorAll('.axRow')){
   bar.title='Click here to focus this canvas without painting'
   bar.onclick=e=>{if(!e.target.closest('select'))focus()}
  }
  c.oncontextmenu=e=>e.preventDefault()
  c.onpointerdown=e=>down(v,e);c.onpointermove=e=>move(v,e)
  c.onpointerup=()=>up(v);c.onpointercancel=()=>up(v,true);c.onlostpointercapture=()=>up(v,true)
  c.onwheel=e=>{e.preventDefault();if(!floating)active=i;zoomBy(-Math.sign(e.deltaY))}
  E('Source'+i).onchange=e=>{active=i;switchSource(v,e.target.value);paletteUI()}
  E('Pose'+i).onchange=()=>{active=i;pickPose(v,num('Pose'+i))}
  E('Part'+i).onchange=()=>{active=i;pickPose(v,v.pos,num('Part'+i))}
 }
 for(const button of dlg.querySelectorAll('[data-tool]'))button.onclick=()=>toolPick(button.dataset.tool)
 for(const k of tabs)bind(k,()=>selectTab(k))
 for(const k of ['Guides','Grid','Overlay','Linked','Sync','Solo','Logical'])bind(k,()=>{
  setFlag(k,!flag(k))
  if(k==='Sync'&&flag(k)&&views[0].source==='work'&&!views[1].source.startsWith('s'))pickPose(views[0],views[0].pos,views[0].part)
  if(k==='Linked'&&flag(k)){views[1].pan=views[0].pan.slice();views[1].zoom=views[0].zoom}
  if(k==='Solo'){active=0;E('Solo').textContent=flag('Solo')?'Split':'Single'}
  if(k==='Logical')say(flag(k)?'4× pen enabled. Use Reborn base slots for the V5 render.':'Painting at native resolution.')
  updateViews()
 })
 E('Opacity').oninput=redraw
 E('Ink').oninput=e=>{const h=e.target.value;ink=(0xff000000|parseInt(h.slice(5,7)+h.slice(3,5)+h.slice(1,3),16))>>>0;paletteUI()}
 E('Palette').onchange=()=>{const p=gamePalettes[num('Palette')]||paletteAtOpen;if(p&&checkEdit())property(doc,'pal',p.slice());else paletteUI()}
 E('LayerName').onchange=e=>property(layer(),'name',e.target.value.trim()||'Layer')
 E('Alpha').oninput=()=>E('AlphaN').textContent=num('Alpha')+'%'
 E('Alpha').onchange=()=>property(layer(),'alpha',num('Alpha'))
 E('Amount').oninput=()=>E('Amt').textContent=num('Amount')+'%'
 E('Dir').onchange=E('Action').onchange=()=>{playTick=0;resetMotion();startPlay(true);redraw()}
 function setHeight(n){
  doc.offset=edited.offset=clamp(n,-128,127)
  changeState();renderMotion();redraw()
 }
 E('Offset').oninput=()=>{if(E('Offset').value!=='')setHeight(num('Offset'))}
 E('Offset').onchange=()=>E('Offset').value=doc.offset
 bind('Zero',()=>{E('Offset').value=0;setHeight(0)})
 E('Seek').oninput=()=>{playTick=num('Seek');startPlay(false)}
 E('Motion').onclick=()=>{
  const n=motion.frames[at(motion,playTick)]?.pose
  if(!frames.rects.some(c=>c.n===n))return say('There is no body cell at this point in the action.')
  startPlay(false);active=0;views[0].source='work';pickPose(views[0],n)
 }
 bind('Play',()=>startPlay(!playingNow))
 bind('Add',()=>{
  if(doc.stack.length>=12)return say('This project already has 12 layers.')
  const name=['Base sprite','Equipment','Details','Shading'][doc.stack.length]||'Layer '+(doc.stack.length+1)
  restructure([...doc.stack,advLayer(doc,name)],doc.stack.length)
 })
 bind('Remove',()=>{if(confirm('Remove '+layer().name+' from all poses?'))restructure(doc.stack.filter(l=>l!==layer()),Math.max(0,doc.slot-1))})
 for(let [k,d]of [['Up',1],['Down',-1]])bind(k,()=>{
  const arr=doc.stack.slice(),a=doc.slot,b=a+d
  if(arr[b]){[arr[b],arr[a]]=[arr[a],arr[b]];restructure(arr,b)}
 })
 bind('LayerJump',()=>selectTab('Layers'))
 bind('Less',()=>zoomBy(-1));bind('More',()=>zoomBy(1));bind('Fit',()=>zoomBy(0))
 bind('Ref',pickReference);bind('Scratch',scratch)
 bind('Unmark',()=>{marked.clear();E('Scope').value='one';film();title()})
 bind('Undo',()=>undo());bind('Redo',()=>undo(true));bind('Copy',()=>copy());bind('Cut',()=>copy(true));bind('Paste',()=>paste());bind('Stamp',()=>paste(true))
 bind('FlipX',()=>transform('x'));bind('FlipY',()=>transform('y'))
 bind('Place',()=>endPaste(true));bind('DropPaste',()=>endPaste(false))
 bind('Clear',()=>{if(floating)return endPaste(true);side().sel=null;redraw()})
 bind('Delete',()=>floating?endPaste(false):erase());bind('Match',()=>{
  const v=side();if(!rect(v))return
  const a=local(v),r=rect(v),i=a.indexOf(ink)
  if(i<0)return say('This colour is absent from the active cell.')
  match(v,i%r.w,Math.floor(i/r.w),true)
 })
 bind('Check',checkPoses);bind('PreviewShift',position);bind('ResetShift',()=>{closeReview();E('X').value=E('Y').value=0;E('Feet').checked=false})
 bind('Shade',shade);bind('Enlarge',enlarge);bind('Before',()=>compare(!shown))
 bind('Reject',()=>closeReview());bind('Accept',()=>closeReview(true))
 bind('Export',exportMenu);bind('Project',saveProject);bind('Cancel',()=>finish(false));bind('Done',()=>finish(true));bind('Standard',()=>finish(true,true))
 dlg.oncancel=e=>{e.preventDefault();if(floating)endPaste(false);else if(proposal||busy)closeReview();else if(side().sel){side().sel=null;redraw()}else finish(false)}
 dlg.onkeydown=e=>{
  if(E('Pop').open)return
  if(floating&&e.key==='Escape'){
   e.preventDefault()
   stroke=null
   endPaste(false);return
  }
  if(stroke||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
  if(floating&&e.key==='Enter'){e.preventDefault();endPaste(true);return}
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey
  const commands=mod?{c:'Copy',x:'Cut',v:'Paste',s:'Project',z:e.shiftKey?'Redo':'Undo',y:'Redo',d:'Clear'}:{g:'Grid',h:'Guides',' ':'Play',delete:'Delete','+':'More','-':'Less','0':'Fit'}
  if(commands[k]){e.preventDefault();E(commands[k]).click();return}
  if(mod)return
  const arrow={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k]
  if(arrow){e.preventDefault();transform('',...arrow);return}
  if(k==='['||k===']'){e.preventDefault();if(floating&&!endPaste(true))return;changeFrame(k==='['?-1:1)}
  const t=tools.find(row=>row[2].toLowerCase()===k)
  if(t){e.preventDefault();if(floating&&(t[0]==='move'||!endPaste(true)))return;toolPick(t[0])}
 }
 doc.pos=p0
 setFlag('Sync',doc.link??!!doc.ref);setFlag('Linked',doc.viewLink??true);setFlag('Logical',doc.logical)
 if(doc.views?.length===2)for(const [i,v]of views.entries()){
  const x=doc.views[i]
  if(['work',...(doc.ref?['ref']:[]),...doc.pages.slice(start).map((_,i)=>'s'+(start+i))].includes(x.source)&&Array.isArray(x.pan)&&x.pan.length===2&&x.pan.every(Number.isFinite)){
   v.source=x.source;v.pos=x.pos;v.part=x.part;v.pan=x.pan;v.zoom=clamp(+x.zoom||0,0,40)
  }
 }
 if(!doc.ref&&!doc.views){views[1].pos=frames.rects.find(c=>c.n!==p0)?.n??p0}
 if(items[doc.action])E('Action').value=doc.action
 if(Number.isInteger(doc.dir)&&doc.dir>=0&&doc.dir<=3)E('Dir').value=doc.dir
 dlg.showModal();refreshRef();refresh();toolPick('pencil')
 startPlay(true)
 observer=new ResizeObserver(redraw);for(const v of views)observer.observe(v.canvas)
 raf=requestAnimationFrame(loop);views[0].canvas.focus()
 say('Compare poses side by side, or choose Reference to load another unit.')
}
