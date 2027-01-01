function helperDialog(){
 if(!unit?.poses.some(Boolean))return toast('Draw a pose first, then select Done.')
 const dlg=$('aux'),cells=waterCells(unit,bank)
 const filled=cells.filter(c=>unit.poses[c.i]&&ctx(unit.pages[c.pg]).getImageData(c.x,c.y,c.w,c.h).data.some((n,i)=>i%4===3&&n))
 if(!filled.length)return toast('No visible cells available.')
 const playingBefore=playing;run(false)
 const dims=unit.model?.dims??bank.water.dims,[aw,ah]=dims[0]
 let opt=structuredClone(unit.effects||effectDefaults(unit,bank))
 if(!unit.poses[opt.source])opt.source=effectDefaults(unit,bank).source
 let cell=filled.find(c=>c.i===track.frames[seqIndex].pose)||filled[0],halo=false,dirty=false,drag=null,history=[],timer,walkIndex=0
 const walkthrough=bank.tracks[0]?.[direction]?.rows.map(row=>[filled.find(c=>c.poses.includes(row[1])&&c.part===0),row[0]]).filter(r=>r[0])||[]
 const slider=(id,title,min,max,step=1)=>'<label class="auxRange">'+title+'<output id="'+id+'V"></output><input type="range" aria-label="'+title+'" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
 const frameNames=filled.map((c,j)=>[j,'F'+pad(c.i)+' · '+poseLabel(c.i)+(bank.frames[c.i].length>2?' / Part '+(c.part+1):'')])
 dlg.innerHTML='<div class="edhead row"><strong>Water &amp; aura</strong><span class="auxName">'+esc(unit.name)+'</span><div class="spacer"></div><button class="plain" id="fxCancel">Cancel</button><button id="fxZip">'+icon('export')+'Save set</button><button id="fxDone" class="primary">Done</button></div>'+
 '<div id="auxMain"><div id="fxStage"><div class="row"><div class="seg"><button id="waterTab">Water mask</button><button id="auraTab">Aura</button></div><div class="spacer"></div><select id="channel" aria-label="Mask preview"><option>Contact overlay</option><option>Mask RGB</option><option>Alpha</option></select></div><div id="fxMat"><canvas id="fxCanvas" aria-label="Editable mask"></canvas></div><div class="row"><span id="fxCaption"></span><div class="spacer"></div><button id="fxUndo">Undo</button></div></div>'+
 '<section id="fxTools"><div id="waterPanel"><h3>Water contact</h3><select id="fxPose" aria-label="Water pose">'+options(frameNames,filled.indexOf(cell))+'</select><div class="row"><button id="fxPrev">←</button><button id="fxWalk">Play walk</button><button id="fxNext">→</button></div>'+
 '<label class="row">Touches water<input id="wet" type="checkbox"></label>'+slider('shift','This cell · height',-40,40,2)+'<button class="auxReset" id="fxReset">Reset this cell</button><h3>All poses</h3>'+slider('level','Waterline shift',-32,32,2)+slider('fade','Depth fade',-20,20,2)+
 '<p>Drag across the grid to reshape the line. Positive shifts move it down. Cyan marks contact and blue marks depth. The overlay is a guide to the stored channels.</p></div>'+
 '<div id="auraPanel" hidden><h3>Aura silhouette</h3><select id="sourcePose" aria-label="Aura source">'+options(unit.poses.map((p,n)=>p?[n,'F'+pad(n)+' · '+poseLabel(n)]:null).filter(Boolean),opt.source)+'</select>'+
 slider('blur','Softness',0,12,.1)+slider('gain','Strength',0,160)+slider('ax','Move right',-24,24)+slider('ay','Move down',-24,24)+
 '<h3>Touch up</h3>'+slider('dab','Brush diameter',1,25)+slider('intensity','Paint value',0,255)+'<button class="auxReset" id="haloReset">Reset aura</button><p>Paint on the silhouette. Right-click erases. The red and alpha channels stay matched. The outer edge fades to zero.</p></div>'+
 '<p id="fxMsg"></p></section></div>'
 const canvas=$('fxCanvas'),view=$('channel'),msg=$('fxMsg')
 const local=()=>opt.cells[cell.key]??(opt.cells[cell.key]={})
 const remember=()=>{history.push({opt:structuredClone(opt),key:cell.key,halo});if(history.length>32)history.shift();dirty=true;$('fxUndo').disabled=false}
 const saveMessage=unit.grid?'Grid export follows your input dimensions. Use body pages for game import.':unit.pages.filter(Boolean).length===2?'Save set includes both bodies, both masks and both auras.':'Only the loaded page and its helpers will be saved.'
 msg.textContent=saveMessage
 function render(){
  let w=halo?aw:cell.w,h=halo?ah:cell.h
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  let size=$('fxMat'),zoom=Math.max(.1,Math.min((size.clientWidth-25)/w,(size.clientHeight-25)/h))
  let z=zoom>=1?Math.min(9,Math.floor(zoom)):zoom
  canvas.style.width=w*z+'px';canvas.style.height=h*z+'px'
  const g=ctx(canvas),img=g.createImageData(w,h),p=img.data
  if(halo){
   let raw=auraPixels(unit,bank,opt,w,h)
   for(let i=0;i<p.length;i+=4){p[i]=p[i+1]=p[i+2]=raw[i];p[i+3]=255}
   $('fxCaption').textContent=w+' × '+h+' px · Red = alpha'
  }else{
   const {pg,x,y}=cell
   const src=ctx(unit.pages[pg]).getImageData(x,y,w,h).data
   const mask=maskCoverage(src,w,h)
   const info=waterLine(mask,w,{...cell,x:0,y:0},opt)
   for(let i=0;i<p.length;i+=4){
    const a=mask[i],b=mask[i+1],q=mask[i+3]
    if(view.selectedIndex===1){p[i]=a;p[i+1]=b;p[i+2]=mask[i+2];p[i+3]=255}
    else if(view.selectedIndex===2){p[i]=p[i+1]=p[i+2]=q;p[i+3]=255}
    else{
     let c=a/255,d=b/420
     p[i]=src[i]*(1-d)*(1-c)+c*103
     p[i+1]=(src[i+1]*(1-d)+d*152)*(1-c)+c*255
     p[i+2]=(src[i+2]*(1-d)+d*252)*(1-c)+c*255
     p[i+3]=Math.max(src[i+3],a)
    }
   }
   if(info.active&&!view.selectedIndex&&!timer)for(let [j,k] of info.cut.entries()){
    if(k<0||2*k>=h)continue
    const i=(k*2*w+j*2)*4
    if(!p[i+3])p.set([105,235,226,140],i)
   }
   $('fxCaption').textContent='F'+pad(cell.i)+' · '+w+' × '+h+' px · '+(info.touch?'Contact':info.active?'No intersection':'Above water')
  }
  g.putImageData(img,0,0)
 }
 function sync(){
  $('fxUndo').disabled=!history.length;$('waterPanel').hidden=halo;$('auraPanel').hidden=!halo;view.hidden=halo
  $('waterTab').setAttribute('aria-pressed',!halo);$('auraTab').setAttribute('aria-pressed',halo)
  $('fxPose').value=filled.indexOf(cell);$('sourcePose').value=opt.source
  $('wet').checked=local().active??cell.enabled
  for(let k of ['shift','level','fade','blur','gain','ax','ay']){
   $(k).value=k==='shift'?local().shift||0:opt[k];$(k+'V').textContent=$(k).value
  }
  render()
 }
 function stop(){clearTimeout(timer);timer=null;$('fxWalk').textContent='Play walk'}
 function go(i){stop();cell=filled[(i+filled.length)%filled.length];sync()}
 function walk(){
  let [a,t]=walkthrough[walkIndex],duration=(walkthrough[walkIndex+1]?.[1]??bank.tracks[0][direction].length)-t
  cell=a;walkIndex=(walkIndex+1)%walkthrough.length
  timer=setTimeout(walk,Math.max(24,duration*1000/60));sync()
 }
 click('fxWalk',()=>{if(timer){stop();render()}else{$('fxWalk').textContent='Pause walk';walkIndex=0;walk()}})
 $('fxWalk').disabled=walkthrough.length<2
 click('fxPrev',()=>go(filled.indexOf(cell)-1));click('fxNext',()=>go(filled.indexOf(cell)+1))
 changed('fxPose',()=>go(+$('fxPose').value));changed('channel',render)
 changed('sourcePose',()=>{remember();opt.source=+$('sourcePose').value;sync()})
 click('fxUndo',()=>{stop();const a=history.pop();if(a){opt=a.opt;cell=filled.find(c=>c.key===a.key);halo=a.halo;sync()}})
 click('waterTab',()=>{halo=false;sync()})
 click('auraTab',()=>{stop();halo=true;sync();msg.textContent=aw<=8?'This character only has blank 8 × 8 aura slots. They will stay blank.':saveMessage})
 if(aw<=8){$('auraTab').disabled=true;$('auraTab').title='This character uses blank 8 × 8 aura slots.';msg.textContent='This actor uses two blank 8 × 8 auras. Both will be preserved.'}
 changed('wet',()=>{stop();remember();local().active=$('wet').checked;sync()})
 for(let k of ['shift','level','fade','blur','gain','ax','ay']){
  let moving=false
  $(k).oninput=()=>{stop();if(!moving)remember();moving=true
   if(k==='shift')local().shift=+$(k).value;else opt[k]=+$(k).value
   $(k+'V').textContent=$(k).value;render()
  };$(k).onchange=()=>moving=false
 }
 for(const [id,n] of [['dab',7],['intensity',220]]){$(id).value=n;$(id+'V').textContent=n;$(id).oninput=()=>$(id+'V').textContent=$(id).value}
 click('fxReset',()=>{stop();remember();delete opt.cells[cell.key];sync()})
 click('haloReset',()=>{remember();let d=effectDefaults(unit,bank);for(let k of ['source','ax','ay','blur','gain','paint'])opt[k]=d[k];sync()})
 function trace(e){
  if(!drag)return
  const r=canvas.getBoundingClientRect(),x=clamp(Math.floor((e.clientX-r.left)/r.width*canvas.width),0,canvas.width-1),y=clamp(Math.floor((e.clientY-r.top)/r.height*canvas.height),0,canvas.height-1)
  rasterLine(drag.x??x,drag.y??y,x,y,(xx,yy)=>{
   if(!halo){
    const data=local();data.active=true;data.draw??={};data.draw[xx>>1]=Math.round(yy/2)-((data.shift||0)+opt.level)/2
   }else{
    const radius=+$('dab').value/2
    for(let b=Math.max(0,Math.ceil(yy-radius));b<=Math.min(ah-1,yy+radius);b++)for(let a=Math.max(0,Math.ceil(xx-radius));a<=Math.min(aw-1,xx+radius);a++)if(Math.hypot(a-xx,b-yy)<=radius)opt.paint[b*aw+a]=drag.erase?0:+$('intensity').value
   }
  })
  drag.x=x;drag.y=y;sync()
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{stop();remember();canvas.setPointerCapture(e.pointerId);drag={erase:e.button===2};trace(e)}
 canvas.onpointermove=trace;canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null
 const ro=new ResizeObserver(render);ro.observe($('fxMat'))
 function finish(keep){
  if(!keep&&dirty&&!confirm('Discard water and aura changes?'))return
  if(keep){
   if(!unit.draft){
    const preview=sheetPreviews.get(unit)
    const pages=unit.pages.map(copyPage),indices=unit.indices?.map(i=>i?.slice())
    if(indices)for(const [i,page] of pages.entries())if(page)page.slots=indices[i]
    unit={...unit,pages,indices,name:unit.name+' · Edit',draft:true,key:undefined}
    if(preview)sheetPreviews.set(unit,preview)
    library.push(unit);$('unitName').textContent=$('unitName').title=unit.name
   }
   unit.effects=opt;dirtyStudio=true;toast('Water and aura settings kept with this working copy. Use Save set to download them.')
  }
  stop();ro.disconnect();dlg.close();dlg.replaceChildren();run(playingBefore)
 }
 click('fxDone',()=>finish(true));click('fxCancel',()=>finish(false));dlg.oncancel=e=>{e.preventDefault();finish(false)}
 click('fxZip',async()=>{
  stop();const b=$('fxZip');b.disabled=true
  try{
   const prefix=safeName(unit.name),files=await effectFiles(unit,bank,structuredClone(opt),prefix)
   download(zipSheets(files),prefix+'-Body-Mask-Aura.zip')
   msg.textContent=files.length+' PNGs prepared. The game files are unchanged.'
  }catch(e){msg.textContent='Export failed. '+e.message}finally{b.disabled=false}
 })
 dlg.showModal();sync()
}
