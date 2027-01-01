// Editable pages keep their original slot numbers. Only the preview and PNGs are flattened.
const advModel=@@MODEL@@,advWorkerSource=@@WORKER@@
function advPlane(w,h,pal){return new (pal?Uint8Array:Uint32Array)(w*h)}
function advLayer(doc,name){
 return {name,alpha:100,show:true,locked:false,planes:doc.pages.map(p=>p?advPlane(p.w,p.h,doc.pal):null)}
}
function advSource(u){
 const pal=u.indices?(u.ownPalette||gamePalettes[u.pal]).slice():null
 const pages=u.pages.map((p,i)=>p?{w:p.width,h:p.height}:null)
 const data=u.pages.map((p,i)=>p?pal?u.indices[i].slice():new Uint32Array(ctx(p).getImageData(0,0,p.width,p.height).data.buffer):null)
 return {name:u.name,bank:u.bank,grid:u.grid,pages,pal,data}
}
function advNew(u){
 if(u.advanced){
  const doc=structuredClone(u.advanced)
  doc.effects=structuredClone(u.effects||doc.effects);doc.offset=u.offset||0
  if(doc.pal&&gamePalettes[u.pal]&&!u.ownPalette)doc.pal=gamePalettes[u.pal].slice()
  return doc
 }
 const {data,...doc}=advSource(u)
 const base={...advLayer(doc,'Base sprite'),planes:data}
 return {...doc,model:u.model,effects:structuredClone(u.effects),offset:u.offset||0,stack:[base],slot:0,ref:null,selected:[],pos:0}
}
function advColors(pal){
 if(!pal)return null
 const c=new Uint32Array(pal.buffer,pal.byteOffset,pal.length/4).slice()
 c[0]=0;return c
}
function advMatch(v,pal){
 if(!pal)return v
 if((v>>>24)<128)return 0
 let best=Infinity,which=0
 for(let i=4;i<pal.length;i+=4)if(pal[i+3]){
  const d=3*(pal[i]-(v&255))**2+6*(pal[i+1]-((v>>8)&255))**2+2*(pal[i+2]-((v>>16)&255))**2
  if(d<best){which=i/4;best=d;if(!d)break}
 }
 return which
}
function advMixed(doc,page){
 const {w,h}=doc.pages[page],out=advPlane(w,h,doc.pal),cols=advColors(doc.pal)
 for(const layer of doc.stack){
  if(!layer.show||!layer.alpha)continue
  const src=layer.planes[page],a=layer.alpha/100,cache=new Map()
  for(let i=0;i<src.length;i++){
   const v=src[i]
   if(!v)continue
   if(a===1&&(cols||v>>>24===255)){out[i]=v;continue}
   let old=out[i],key=cols?old*256+v:0
   if(cols&&cache.has(key)){out[i]=cache.get(key);continue}
   const t=cols?cols[v]:v,b=cols?cols[old]:old,k=a*(t>>>24)/255,j=(1-k)*(b>>>24)/255,o=k+j
   if(!o)continue
   let c=Math.round(o*255)<<24
   for(const shift of [0,8,16])c|=Math.round((((t>>>shift)&255)*k+((b>>>shift)&255)*j)/o)<<shift
   out[i]=advMatch(c>>>0,doc.pal)
   if(cols)cache.set(key,out[i])
  }
 }
 return out
}
function advCanvas(data,w,h,pal){
 const page=cv(w,h)
 if(pal){recolor(page,data,pal);page.slots=data;page.colors=pal}
 else ctx(page).putImageData(new ImageData(new Uint8ClampedArray(data.buffer,data.byteOffset,data.byteLength),w,h),0,0)
 return page
}
function advUnit(d,data){
 const pages=d.pages.slice(0,d.grid?1:2).map((p,i)=>p?advCanvas(data[i],p.w,p.h,d.pal):null)
 const u={name:d.name,bank:d.bank,pages,grid:d.grid,model:d.model,offset:d.offset||0,effects:d.effects,draft:true}
 if(d.pal)connectSlots(u)
 u.poses=slice(u);return u
}
function advCells(d){
 const rects=[],map=new Map()
 for(const [n,frame] of D.banks[d.bank].frames.entries()){
  let [pg,...pieces]=frame
  if(d.grid){
   const {cols,rows,ox,oy}=d.grid
   if(n>=cols*rows)continue
   const w=d.pages[0].w/cols,h=d.pages[0].h/rows
   pg=0;pieces=[[n%cols*w,Math.floor(n/cols)*h,w,h,-ox,-oy]]
  }
  for(let [part,[x,y,w,h,dx,dy]] of pieces.entries()){
   const p=d.pages[pg]
   if(!p||x+w>p.w||y+h>p.h||!w||!h)continue
   const key=[pg,x,y,w,h].join('-')
   const c={n,part,key,x,y,w,h,dx,dy,pg,stride:p.w}
   rects.push(c);if(!map.has(key))map.set(key,c)
  }
 }
 return {rects,unique:[...map.values()]}
}
function advRect(data,c){
 const a=new data.constructor(c.w*c.h)
 for(let j=0;j<c.h;j++){
  const t=(j+c.y)*c.stride+c.x;a.set(data.subarray(t,t+c.w),j*c.w)
 }
 return a
}
function advWrite(data,c,a){
 for(let j=0;j<c.h;j++)data.set(a.subarray(j*c.w,(j+1)*c.w),(j+c.y)*c.stride+c.x)
}
function advBounds(a,w){
 let left=w,right=-1,top=a.length,bottom=-1
 for(let i=0;i<a.length;i++)if(a[i]){
  const x=i%w,y=Math.floor(i/w)
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
 }
 return bottom<0?null:{left,right,top,bottom,w:right-left+1,h:bottom-top+1}
}
// Draw a floating clipboard piece on a copy. Source coordinates never change,
// including when a user drags past the cell boundary and back inside.
function advCompositePaste(p,base,w,h,dx=0,dy=0){
 const out=base.slice(),{box,stride,used,pixels}=p
 let lost=0
 for(let j=0;j<box.h;j++)for(let i=0;i<box.w;i++){
  const k=(box.top+j)*stride+box.left+i
  if(!used[k])continue
  const x=p.x+dx+(p.flipX?box.w-1-i:i),y=p.y+dy+(p.flipY?box.h-1-j:j)
  if(x<0||y<0||x>=w||y>=h){lost++;continue}
  out[y*w+x]=pixels[k]
 }
 return {out,lost}
}
function advShift(a,w,h,dx,dy){
 const out=new a.constructor(a.length)
 let lost=0
 for(let i=0;i<a.length;i++)if(a[i]){
  const x=i%w+dx,y=Math.floor(i/w)+dy
  if(x>=0&&x<w&&y>=0&&y<h)out[y*w+x]=a[i];else lost++
 }
 return {out,lost}
}
function advShade(a,w,h,pal,settings){
 const {amount,ink,detail,material}=settings,cols=advColors(pal),out=a.slice()
 const luma=v=>((v&255)*3+((v>>8)&255)*6+(v>>16&255))/10
 const rgb=i=>cols?cols[i]:i
 const family=n=>n<=8?0:1+Math.floor((n-1)/32)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=y*w+x,v=a[i];if(!v)continue
  let col=rgb(v),lum=luma(col)
  if(ink&&(lum<55||cols&&v<=8))continue
  const at=(xx,yy)=>xx<0||yy<0||xx>=w||yy>=h?0:a[yy*w+xx]
  const near=[at(x,y-1),at(x-1,y),at(x,y+1),at(x+1,y),at(x-1,y-1),at(x+1,y-1),at(x-1,y+1),at(x+1,y+1)]
  const same=n=>n&&(cols?family(n)===family(v):Math.abs(luma(n)-lum)<54)
  const group=near.filter(same)
  if(detail&&(group.length<3||lum>231||!near.includes(v)&&group.length<5))continue
  const m=material==='auto'?cols?({3:'skin',5:'metal',6:'cloth'})[family(v)]||'cloth':'cloth':material
  const edge=n=>!n||luma(rgb(n))<50?1:0
  let light=edge(near[0])+edge(near[1])-edge(near[2])-edge(near[3])
  if(m==='fur'||m==='cloth')light+=.55*(edge(at(x,y-2))-edge(at(x,y+2)))
  const avg=group.length?group.reduce((s,k)=>s+luma(rgb(k)),0)/group.length:lum
  const delta=((avg-lum)*.34+light*({metal:22,fur:15,skin:10,cloth:14}[m]))*amount/100
  if(cols){
   let best=Math.abs(delta),id=v
   for(let j=Math.max(1,v-10);j<=Math.min(v+10,cols.length-1);j++)if(cols[j]&&family(j)===family(v)){
    const err=Math.abs(luma(cols[j])-lum-delta)
    if(err<best){id=j;best=err}
   }
   out[i]=id
  }else{
   let res=col&0xff000000
   for(let s of [0,8,16])res|=clamp(Math.round(((col>>>s)&255)+delta),0,255)<<s
   out[i]=res
  }
 }
 return out
}
function advEncode(a){
 let s=''
 const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
 for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384))
 return btoa(s)
}
async function advSaveProject(doc){
 advCheck(doc)
 const json=JSON.stringify({version:1,doc},(_,v)=>ArrayBuffer.isView(v)?{pixels:advEncode(v),size:v.BYTES_PER_ELEMENT}:v)
 const raw=utf(json)
 if(raw.length>192000000)throw Error('Reduce the project size before saving. Export visible layers separately.')
 const result=await streamBytes(raw,new CompressionStream('gzip'))
 if(result.length>64000000)throw Error('Project exceeds 64 MB compressed. Export visible layers separately.')
 download(new Blob([result]),safeName(doc.name)+'.torstudio')
}
function advCheck(doc,ref=false){
 const check=ok=>{if(!ok)throw Error('This project has unsupported pages or layers.')}
 check(typeof doc.name==='string'&&Number.isInteger(doc.bank)&&D.banks[doc.bank])
 check(!doc.pal||doc.pal instanceof Uint8Array&&doc.pal.length<=1024&&doc.pal.length%4===0)
 check(Array.isArray(doc.pages)&&doc.pages.length>0&&doc.pages.length<=18)
 let total=0
 const start=doc.grid?1:2
 if(doc.grid){
  const {cols,rows,ox,oy}=doc.grid,p=doc.pages[0]
  check([cols,rows,ox,oy].every(Number.isInteger)&&cols>0&&rows>0&&p.w%cols===0&&p.h%rows===0&&ox>=0&&oy>=0&&ox<=p.w/cols&&oy<=p.h/rows&&p.w/cols<=1024&&p.h/rows<=1024)
 }
 for(const [i,p]of doc.pages.entries())if(p){
  check(Number.isInteger(p.w)&&Number.isInteger(p.h)&&p.w>0&&p.h>0&&p.w<=8192&&p.h<=8192)
  total+=p.w*p.h
  if(!doc.grid&&i<2)check(i===0?(p.w===512&&p.h===384||doc.bank===11&&p.w===2048&&p.h===1760):p.w===1024&&p.h===256)
  if(i>=start)check(p.w<=512&&p.h<=512)
 }
 check(total<=21000000&&doc.pages.slice(0,start).some(Boolean))
 const layers=ref?[{planes:doc.data}]:doc.stack
 check(Array.isArray(layers)&&layers.length&&layers.length<=12)
 for(let l of layers){
  check(Array.isArray(l.planes)&&l.planes.length===doc.pages.length)
  if(!ref)check(typeof l.name==='string'&&Number.isFinite(l.alpha)&&l.alpha>=0&&l.alpha<=100)
  doc.pages.forEach((p,i)=>{if(p)check(l.planes[i] instanceof (doc.pal?Uint8Array:Uint32Array)&&l.planes[i].length===p.w*p.h)})
 }
 if(!ref){
  check(Number.isInteger(doc.slot)&&!!layers[doc.slot]&&Number.isInteger(doc.pos))
  check(Array.isArray(doc.selected)&&doc.selected.every(Number.isInteger))
  check(!doc.views||Array.isArray(doc.views)&&doc.views.length===2&&doc.views.every(v=>v&&typeof v.source==='string'&&Number.isInteger(v.pos)&&Number.isInteger(v.part)))
  check(!doc.model?.dims||Array.isArray(doc.model.dims)&&doc.model.dims.length<=2&&doc.model.dims.every(d=>!d||Array.isArray(d)&&d.length===2&&d.every(n=>Number.isInteger(n)&&n>0&&n<=2048)))
  if(doc.effects)check(doc.effects.cells&&doc.effects.paint&&Number.isInteger(doc.effects.source))
  if(doc.ref)advCheck(doc.ref,true)
 }
 check(doc.pages.slice(start).every(p=>p&&typeof p.name==='string'))
 check(advCells(doc).rects.length>0)
}
async function advancedProject(file){
 if(file.size>64000000)throw Error('Project exceeds 64 MB compressed.')
 const reader=file.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
 const decoder=new TextDecoder()
 let json='',total=0
 while(true){
  const {value,done}=await reader.read();if(done)break
  total+=value.length;if(total>192000000){await reader.cancel();throw Error('Project is too large.')}
  json+=decoder.decode(value,{stream:true})
 }
 const pkg=JSON.parse(json+decoder.decode(),(k,v)=>{
  if(['__proto__','constructor','prototype'].includes(k))throw Error('Invalid project key.')
  if(typeof v?.pixels==='string'){
   const a=bytes(v.pixels)
   if(v.size===4)return new Uint32Array(a.buffer)
   if(v.size===1)return a
   throw Error('Unknown pixel format.')
  }
  return v
 })
 if(pkg.version!==1)throw Error('Unsupported Studio project version.')
 const d=pkg.doc;advCheck(d)
 const u=advUnit(d,d.pages.map((p,i)=>p?advMixed(d,i):null));u.advanced=d
 if(modal.open)closeBox()
 library.push(u);activate(u);advancedEditor(u,d.pos)
}
