// Body palettes are independent of the small, equipment-specific weapon bank.
function paletteReason(a){
 const source={
  Character:'Matching character and portrait in the battle data',
  Class:'Fixed palette of the base class',
  Battle:'Most common palette among ordinary battle appearances',
  Template:'Character template',Story:'Story scene cast',Fallback:'No matching appearance found. Using player colours'
 }
 return 'P'+pad(a.pal)+' · '+(source[a.origin]||'Game palette')
}
function bodyPaletteLabel(p,a){
 const tag=p===a?.pal?a.origin:a?.variants?.includes(p)?'Variant':['Player','Bakram','Galgastan'][p]||''
 return 'P'+pad(p)+(tag?' · '+tag:'')
}
function sheetOptions(u){
 const a=u.nativePalette,priority=a?.variants||[]
 const all=[...new Set([...priority,...gamePalettes.keys()])]
 const rows=all.map(i=>[i,bodyPaletteLabel(i,a)])
 if(u.ownPalette)rows.unshift([-1,'Sheet palette'])
 else if(u.importedIndexed){
  const idx=rows.findIndex(([id])=>id===u.pal)
  if(idx>=0){rows.splice(idx,1);rows.unshift([u.pal,'P'+pad(u.pal)+' · Sheet palette'])}
 }
 return rows
}
function updateBodyPalette(){
 const ready=gamePalettes.length&&unit.indices&&(unit.ownPalette||gamePalettes[unit.pal])
 $('convertBody').hidden=!gamePalettes.length||!!(ready&&!unit.ownPalette)
 $('bodyPaletteRow').hidden=!ready
 $('localPaletteHint').hidden=!!gamePalettes.length||!unit.ownPalette
 $('previewHint').hidden=!sheetPreviews.has(unit)
 if(!ready)return
 const a=unit.nativePalette
 const pick=$('bodyPalette')
 pick.innerHTML=options(sheetOptions(unit),viewedBody().pal)
 pick.title=a?paletteReason(a):unit.importedIndexed||unit.ownPalette?'Preview the same colour slots in another palette. The imported sheet stays unchanged.':'Change colours while retaining the indexed slots.'
}
function previewSheet(u,id){
 if(id===u.pal){sheetPreviews.delete(u);return}
 const pal=gamePalettes[id]
 if(!u.indices||!pal)return
 const pages=u.pages.map((p,i)=>{
  if(!p)return null
  const out=cv(p.width,p.height)
  recolor(out,u.indices[i],pal)
  return out
 })
 const poses=slice({...u,pages})
 sheetPreviews.set(u,{pages,poses,pal:id})
}
function previewBodyPalette(){
 const id=+$('bodyPalette').value
 if(!unit.indices)return
 if(unit.ownPalette||unit.importedIndexed){
  previewSheet(unit,id)
  $('previewHint').hidden=!sheetPreviews.has(unit)
 }else{
  const pal=gamePalettes[id]
  if(!pal)return
  unit.pal=id
  for(const [i,page] of unit.pages.entries())if(page){
   recolor(page,unit.indices[i],pal);page.colors=pal;page.slots=unit.indices[i]
  }
  unit.poses=slice(unit)
 }
 mini($('portrait'),{b:[0,Math.max(0,viewedBody().poses.findIndex(Boolean)),0,0,0,0]})
 listActions();choose(clip,true)
}
// Same RGB metric, transparency cutoff and tie order as the editor's quantizeBody.
// Keep a matching source slot even if another slot has the same colour.
function mapToBodyPalette(pages,pal){
 const cache=new Map(),used=new Set(),candidates=[]
 for(let i=1;i<pal.length/4;i++)if(pal[i*4+3])candidates.push(i)
 if(!candidates.length)throw Error('No visible colours in this palette.')
 let changed=0,soft=0,visible=0,error=0
 const result=pages.map(page=>{
  if(!page)return null
  const {width:w,height:h}=page,src=ctx(page).getImageData(0,0,w,h).data
  const out=cv(w,h),slots=new Uint8Array(w*h)
  for(let i=0;i<slots.length;i++){
   const k=4*i,a=src[k+3]
   if(a&&a!==255)soft++
   if(a<128)continue
   const r=src[k],g=src[k+1],b=src[k+2],rgb=(r<<16)|(g<<8)|b
   let slot=page.slots?.[i],p=slot*4
   if(!slot||!pal[p+3]||r!==pal[p]||g!==pal[p+1]||b!==pal[p+2]){
    slot=cache.get(rgb)
    if(!slot){
     let d=Infinity
     for(const j of candidates){
      const n=4*j,dist=3*(r-pal[n])**2+4*(g-pal[n+1])**2+2*(b-pal[n+2])**2
      if(dist<d){d=dist;slot=j;if(!d)break}
     }
     if(cache.size<65536)cache.set(rgb,slot)
    }
    p=4*slot
   }
   const delta=Math.abs(r-pal[p])+Math.abs(g-pal[p+1])+Math.abs(b-pal[p+2])
   visible++;if(delta)changed++
   error+=delta;slots[i]=slot;used.add(slot)
  }
  recolor(out,slots,pal);out.slots=slots;out.colors=pal
  return out
 })
 return {pages:result,changed,visible,soft,used:used.size,error:visible?error/visible/3:0}
}
function convertBody(){
 if(!unit||!gamePalettes.length)return
 const input=unit,initial=input.poses[track.frames[seqIndex]?.pose]?track.frames[seqIndex].pose:input.poses.findIndex(Boolean)
 if(initial<0)return toast('Paint a pose before converting this sheet.')
 const poses=input.poses.flatMap((p,i)=>p?[[i,'F'+pad(i)+' · '+poseLabel(i)]]:[])
 const palettes=gamePalettes.map((p,i)=>[i,bodyPaletteLabel(i)])
 const ref=input.pages.find(p=>p?.colors&&matchPalette(p.colors,gamePalettes)>=0)
 const target=sheetPreviews.get(input)?.pal??(ref?matchPalette(ref.colors,gamePalettes):input.suggestedPal??0)
 show('convert','Convert to game palette',
  '<label>Target palette<select id="mapBank">'+options(palettes,target)+'</select></label>'+
  '<label>Preview pose<select id="mapPose">'+options(poses,initial)+'</select></label>'+
  '<div class="mapPair"><figure><canvas id="mapBefore" width="208" height="210"></canvas><figcaption>Original</figcaption></figure>'+
  '<figure><canvas id="mapAfter" width="208" height="210"></canvas><figcaption id="mapResult"></figcaption></figure></div>'+
  '<p id="mapStats"></p><p>All loaded pages will be copied. Pixels below 50% opacity become transparent. Check faction colours after conversion, since similar colours can share a slot.</p>'+
  '<div class="actions"><button id="mapCancel">Cancel</button><button class="primary" id="mapCopy">Create indexed copy</button></div>')
 let copy
 function preview(){
  const pose=+$('mapPose').value,views=[input.poses[pose],copy.poses[pose]]
  const ext=(fn,op)=>op(...views.filter(Boolean).map(fn))
  const l=ext(p=>p.x,Math.min),t=ext(p=>p.y,Math.min),w=ext(p=>p.x+p.c.width,Math.max)-l,h=ext(p=>p.y+p.c.height,Math.max)-t
  const fit=Math.min(196/w,198/h),s=fit>=1?Math.floor(fit):fit
  for(const [i,p] of views.entries()){
   const c=$(i?'mapAfter':'mapBefore'),g=ctx(c)
   g.clearRect(0,0,c.width,c.height)
   if(p)g.drawImage(p.c,Math.round((c.width-w*s)/2+(p.x-l)*s),Math.round((c.height-h*s)/2+(p.y-t)*s),Math.round(p.c.width*s),Math.round(p.c.height*s))
  }
 }
 function convert(){
  $('mapCopy').disabled=true
  try{
   const pal=+$('mapBank').value
   const m=mapToBodyPalette(input.pages,gamePalettes[pal])
   copy={...input,name:input.name+' · P'+pad(pal),pages:m.pages,pal,indices:m.pages.map(p=>p?.slots),draft:true}
   delete copy.key;delete copy.advanced;delete copy.ownPalette;delete copy.nativePalette;delete copy.importedIndexed
   copy.poses=slice(copy)
   $('mapResult').textContent='P'+pad(pal)+' · '+m.used+' colours'
   $('mapStats').textContent=m.changed.toLocaleString()+' of '+m.visible.toLocaleString()+' visible pixels recoloured · '+m.soft.toLocaleString()+' partial alpha · Mean RGB change '+m.error.toFixed(1)+'/255'
   $('mapCopy').disabled=!copy.poses.some(Boolean)
   if($('mapCopy').disabled)$('mapStats').textContent='All poses would become transparent. Check the source opacity.'
   preview()
  }catch(e){$('mapStats').textContent=e.message}
 }
 changed('mapBank',convert);changed('mapPose',preview);click('mapCancel',closeBox)
 click('mapCopy',()=>{
  const n=+$('mapPose').value
  library.push(copy);dirtyStudio=true;closeBox();activate(copy);openEditor(n)
 })
 convert()
}
