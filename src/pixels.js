// PNG and ZIP output stay in the tab. Preserve palette slots even when two slots have the same RGB.
const joinBytes=(...arr)=>{const out=new Uint8Array(arr.reduce((n,a)=>n+a.length,0));let p=0;for(let a of arr){out.set(a,p);p+=a.length}return out}
const utf=s=>new TextEncoder().encode(s)
const be=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n),le=n=>be(n).reverse(),short=n=>le(n).slice(0,2)
function crc32(data){
 let n=-1
 for(const b of data){n^=b;for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0)}
 return (n^-1)>>>0
}
function pngChunk(name,data=new Uint8Array()){
 const b=joinBytes(utf(name),data)
 return joinBytes(be(data.length),b,be(crc32(b)))
}
const streamBytes=async (data,transform)=>new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(transform)).arrayBuffer())
async function colorPng(canvas,indices,palette){
 if(!indices||!palette)return new Uint8Array(await (await new Promise(r=>canvas.toBlob(r))).arrayBuffer())
 const w=canvas.width,h=canvas.height,p=palette.filter((_,i)=>i%4!==3),a=palette.filter((_,i)=>i%4===3)
 a[0]=0
 const scan=new Uint8Array((w+1)*h)
 for(let i=0;i<h;i++)scan.set(indices.subarray(i*w,i*w+w),i*(w+1)+1)
 return joinBytes(Uint8Array.of(137,80,78,71,13,10,26,10),pngChunk('IHDR',joinBytes(be(w),be(h),Uint8Array.of(8,3,0,0,0))),pngChunk('PLTE',p),pngChunk('tRNS',a),pngChunk('IDAT',await streamBytes(scan,new CompressionStream('deflate'))),pngChunk('IEND'))
}
function zipSheets(files){
 const local=[],dir=[];let cursor=0,ds=0
 for(const [name,data]of files){
  const f=utf(name),body=joinBytes(short(20),short(2048),short(0),short(0),short(33),le(crc32(data)),le(data.length),le(data.length),short(f.length),short(0))
  const head=joinBytes(le(0x04034b50),body,f)
  const record=joinBytes(le(0x02014b50),short(20),body,new Uint8Array(10),le(cursor),f)
  local.push(head,data);dir.push(record);cursor+=head.length+data.length;ds+=record.length
 }
 return new Blob([...local,...dir,le(0x06054b50),new Uint8Array(4),short(files.length),short(files.length),le(ds),le(cursor),short(0)],{type:'application/zip'})
}
// Preserve slots on 8-bit indexed, non-interlaced PNGs including filtered rows.
async function readSlots(file,c){
 try{
  const d=new Uint8Array(await file.arrayBuffer()),v=new DataView(d.buffer)
  if(d[24]!==8||d[25]!==3||d[28]!==0)return
  let rgb,alpha,parts=[]
  for(let i=8;i<d.length-11;){
   let n=v.getUint32(i),type=String.fromCharCode(...d.subarray(i+4,i+8)),b=d.subarray(i+8,i+8+n)
   if(type==='PLTE')rgb=b
   if(type==='tRNS')alpha=b
   if(type==='IDAT')parts.push(b)
   i+=12+n
  }
  if(!rgb||!alpha||alpha[0]||rgb.length>768)return
  let pal=new Uint8Array(rgb.length/3*4)
  for(let j=0;j<pal.length/4;j++){pal.set(rgb.subarray(j*3,j*3+3),j*4);pal[j*4+3]=alpha[j]??255}
  const w=c.width,h=c.height,idx=new Uint8Array(w*h),limit=(w+1)*h,scan=new Uint8Array(limit)
  const reader=new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  let length=0
  while(true){const {value,done}=await reader.read();if(done)break
   if(length+value.length>limit){await reader.cancel();return}
   scan.set(value,length);length+=value.length
  }
  if(length!==limit)return
  for(let y=0;y<h;y++){
   const s=y*(w+1),filter=scan[s]
   if(filter>4)return
   for(let x=0,i=y*w;x<w;x++,i++){
    const l=x?idx[i-1]:0,u=y?idx[i-w]:0,ul=x&&y?idx[i-w-1]:0
    let pred=0
    if(filter===1)pred=l
    if(filter===2)pred=u
    if(filter===3)pred=(l+u)>>1
    if(filter===4){
     const p=l+u-ul,a=Math.abs(p-l),b=Math.abs(p-u),c=Math.abs(p-ul)
     pred=a<=b&&a<=c?l:b<=c?u:ul
    }
    idx[i]=scan[s+1+x]+pred
    if(idx[i]*4>=pal.length)return
   }
  }
  c.slots=idx;c.colors=pal
 }catch{}
}
function copyPage(page){
 if(!page)return null
 let c=cv(page.width,page.height);ctx(c).drawImage(page,0,0)
 if(page.slots){c.slots=page.slots.slice();c.colors=page.colors}
 return c
}
const hexColor=rgba=>'#'+Array.from(rgba.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('')
function recolor(page,indices,pal){
 const g=ctx(page),p=g.createImageData(page.width,page.height)
 const rgba=new Uint32Array(p.data.buffer),colors=new Uint32Array(pal.buffer,pal.byteOffset,pal.length/4)
 for(let i=0;i<indices.length;i++)if(indices[i])rgba[i]=colors[indices[i]]
 g.putImageData(p,0,0)
}
const matchPalette=(pal,bank)=>bank.findIndex(a=>a.length===pal.length&&a.every((n,i)=>i<4||n===pal[i]))
function connectSlots(u,bank=gamePalettes){
 const c=u.pages.find(Boolean)
 if(!c?.slots||!u.pages.every(p=>!p||p.slots&&p.colors.length===c.colors.length&&p.colors.every((n,i)=>n===c.colors[i])))return
 u.indices=u.pages.map(p=>p?.slots);u.pal=matchPalette(c.colors,bank)
 if(u.pal<0)u.ownPalette=c.colors
}
function rasterLine(x0,y0,x1,y1,write){
 const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1
 let err=dx+dy
 for(;;){write(x0,y0);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx}if(e<=dx){err+=dx;y0+=sy}}
}
function floodPixels(p,w,h,x,y,color){
 const a=y*w+x,target=p[a];if(color===target)return
 const todo=[a];p[a]=color
 function set(j){if(p[j]===target){p[j]=color;todo.push(j)}}
 while(todo.length){
  const i=todo.pop();if(i%w)set(i-1);if(i%w<w-1)set(i+1);if(i>=w)set(i-w);if(i<p.length-w)set(i+w)
 }
}
