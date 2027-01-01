// Keep all four channels intact. Canvas would erase RGB where alpha is zero.
async function rawPng(w,h,rgba){
 const rows=new Uint8Array((w*4+1)*h)
 for(let j=0;j<h;j++)rows.set(rgba.subarray(j*w*4,(j+1)*w*4),j*(w*4+1)+1)
 return joinBytes(Uint8Array.of(137,80,78,71,13,10,26,10),pngChunk('IHDR',joinBytes(be(w),be(h),Uint8Array.of(8,6,0,0,0))),pngChunk('IDAT',await streamBytes(rows,new CompressionStream('deflate'))),pngChunk('IEND'))
}
function maskCoverage(src,w,h,idx){
 const out=new Uint8Array(src.length),inside=i=>i>=0&&i<w*h&&src[4*i+3]>=128
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
  let n=y*w+x,k=0,sides=0
  if(inside(n)){
   for(let j=-2;j<=2;j+=2)for(let i=-2;i<=2;i+=2)if(i||j){
    const on=Number(x+i>=0&&x+i<w&&inside(n+j*w+i))
    k=k*2+on;if(!i||!j)sides+=on
   }
  }
  const edge=D.edge[k]
  for(let j=0;j<2&&y+j<h;j++)for(let i=0;i<2&&x+i<w;i++){
   const q=n+j*w+i,a=q*4,v=edge?.[j*2+i]
   if(!inside(q)){out[a+2]=255;continue}
   out[a+2]=v==null?(sides===4?0:255):v>>8
   out[a+3]=v==null?255:Math.max(v&255,sides<=1||idx?.[q]!==8?166:35)
  }
 }
 return out
}
function waterCells(u,bank){
 const seen=new Map(),result=[]
 for(let i=0;i<bank.frames.length;i++){
  let [pg,...pieces]=bank.frames[i]
  if(u.grid){
   const {cols,rows,ox,oy}=u.grid,w=u.pages[0].width/cols,h=u.pages[0].height/rows
   if(i>=cols*rows)continue
   pg=0;pieces=[[i%cols*w,Math.floor(i/cols)*h,w,h,-ox,-oy]]
  }
  const page=u.pages[pg]
  if(!page)continue
  for(let [part,[x,y,w,h,dx,dy]]of pieces.entries()){
   if(x<0||y<0||x+w>page.width||y+h>page.height)continue
   const key=[pg,x,y,w,h].join('-')
   if(seen.has(key)){seen.get(key).poses.push(i);continue}
   const shape=u.model?.shapes?.[i]?.[part]??bank.water.shapes[i]?.[part]
   let dy0=u.grid?bank.frames[i][1][5]-dy:0
   const edge=shape?.cut.map(y=>y+dy0)||Array(21).fill(clamp(-dy-28,2,h-2))
   let cell={i,part,key,x,y,w,h,pg,dx,dy,edge,poses:[i],enabled:!!shape,base:shape?shape.bottom+dy0:clamp(-dy,2,h-2)}
   seen.set(key,cell);result.push(cell)
  }
 }
 return result
}
// Fit a pose's measured contact profile to the new outline. The game uses a two-pixel sampling grid.
function waterLine(out,stride,cell,settings){
 const {x,y,w,h,edge,base,key}=cell,local=settings.cells[key]||{}
 const W=Math.ceil(w/2),H=Math.ceil(h/2),addr=(i,j)=>4*((y+j*2)*stride+x+i*2)
 const on=(a,b)=>a>=0&&a<W&&b>=0&&b<H&&out[addr(a,b)+3]>0
 const delta=(settings.level+(local.shift||0))/2
 const mid=Math.round([...edge].sort((a,b)=>a-b)[10]*.5+delta)
 let lo=W,hi=-1
 for(let i=0;i<W;i++)for(let j=mid-2;j<=mid+2;j++)if(on(i,j)){lo=Math.min(lo,i);hi=Math.max(hi,i)}
 if(hi<lo){lo=0;hi=W-1}
 const cut=[],line=[],active=local.active??cell.enabled
 for(let i=0;i<W;i++){
  let t=clamp((i-lo)/Math.max(1,hi-lo)*20,0,20),k=Math.floor(t)
  const v=(edge[k]+(edge[Math.min(20,k+1)]-edge[k])*(t-k))*.5
  let b=Math.round((local.draw?.[i]??v)+delta)
  if(!on(i,b)&&on(i,b-1))b--;else if(!on(i,b)&&on(i,b+1))b++
  cut.push(b)
  if(active&&on(i,b))line.push([i,b])
 }
 const band=new Uint8Array(W*H)
 for(let [i,b]of line){
  const l=i&&on(i-1,cut[i-1])?cut[i-1]:b,r=i<W-1&&on(i+1,cut[i+1])?cut[i+1]:b
  const level=(l+b*2+r)/4+.28
  for(let j=Math.max(0,b-3);j<=Math.min(H-1,b+3);j++)for(let a=Math.max(0,i-2);a<=Math.min(W-1,i+2);a++){
   const v=Math.hypot(j-level,a-i),s=v<.76?255:v<1.16?170:v<1.55?85:0
   band[j*W+a]=Math.max(band[j*W+a],!a||a===W-1?Math.min(85,s):s)
  }
 }
 if(line.length){
  for(let i=0;i<W;i++){
   let [near,b]=line.reduce((l,r)=>Math.abs(i-l[0])<=Math.abs(i-r[0])?l:r)
   const dist=Math.abs(near-i)
   let begin=clamp(b+1-Math.max(0,dist-1)*2,Math.max(0,mid-6),mid+6)
   if(dist>1)for(let q=begin;q<=b;q++)if(on(i,q)){begin=b+1;break}
   for(let j=0;j<H;j++){
    const red=band[j*W+i],green=j<begin?0:Math.floor(127.5+127.5*clamp((j-begin)/Math.max(1,base*.5+settings.fade/2-begin),0,1))
    for(let ry=0;ry<2&&j*2+ry<h;ry++)for(let rx=0;rx<2&&i*2+rx<w;rx++){
     const at=addr(i,j)+4*(ry*stride+rx);out[at]=red;out[at+1]=green
    }
   }
  }
 }
 return {cut,active,touch:line.length}
}
function waterPage(u,bank,pg,settings,cells=waterCells(u,bank)){
 const page=u.pages[pg],{width:w,height:h}=page
 const raw=ctx(page).getImageData(0,0,w,h).data,out=maskCoverage(raw,w,h,u.indices?.[pg])
 for(const cell of cells)if(cell.pg===pg)waterLine(out,w,cell,settings)
 return out
}
function auraPixels(u,bank,opt,width,height){
 const rgba=new Uint8Array(width*height*4),p=u.poses[opt.source]
 if(!p||width<=8||height<=8)return rgba
 const page=cv(width,height),g=ctx(page),f=bank.frames[opt.source]
 const cells=f.slice(1),left=Math.min(...cells.map(a=>a[4])),top=Math.min(...cells.map(a=>a[5]))
 const cx=(left+Math.max(...cells.map(a=>a[4]+a[2])))/2,cy=(top+Math.max(...cells.map(a=>a[5]+a[3])))/2
 const s=Math.min(1,(width-8)/p.c.width,(height-8)/p.c.height)
 const ax=s<1?-p.c.width*s/2:p.x-cx,ay=s<1?-p.c.height*s/2:p.y-cy
 g.drawImage(p.c,Math.round(width/2+ax+opt.ax),Math.round(height/2+ay+opt.ay),Math.round(p.c.width*s),Math.round(p.c.height*s))
 const data=g.getImageData(0,0,width,height).data,r=Math.ceil(opt.blur*2)
 const weights=Array.from({length:2*r+1},(_,i)=>opt.blur?Math.exp(-((i-r)**2)/(2*opt.blur**2)):1),sum=weights.reduce((a,b)=>a+b,0)
 const tmp=new Float32Array(width*height)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)for(let j=-r;j<=r;j++)if(x+j>=0&&x+j<width)tmp[y*width+x]+=data[(y*width+x+j)*4+3]*weights[j+r]/sum
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let a=0
  for(let j=-r;j<=r;j++)if(y+j>=0&&y+j<height)a+=tmp[(y+j)*width+x]*weights[j+r]/sum
  const n=y*width+x,d=Math.min(x,width-x-1,y,height-y-1)
  const v=clamp(Math.round((opt.paint[n]??(D.halo.lut[Math.round(a)]*opt.gain/100))*Math.min(1,d/3)),0,255)
  rgba[n*4]=rgba[n*4+3]=v
 }
 return rgba
}
function effectDefaults(u,bank){
 const source=bank.frames.findIndex(([p,...a],i)=>u.poses[i]&&!p&&a.length===1&&a[0][2]===(u.bank?96:80)&&a[0][3]===128)
 return {source:Math.max(0,source>=0?source:u.poses.findIndex(Boolean)),level:0,fade:0,blur:D.halo.blur,ax:0,ay:0,gain:100,cells:{},paint:{}}
}
async function effectFiles(u,bank,settings,prefix,includeBody=true){
 const out=[],dims=u.model?.dims??bank.water.dims
 for(const [i,p]of u.pages.entries())if(p){
  const tag=prefix+'-'+i
  if(includeBody)out.push([tag+'.png',await colorPng(p,u.indices?.[i],u.ownPalette||gamePalettes[u.pal])])
  const mask=waterPage(u,bank,i,settings)
  out.push([tag+'_mask.png',await rawPng(p.width,p.height,mask)])
  if(!u.grid||i===0){
   const [w,h]=dims[i]||[8,8],a=i?new Uint8Array(w*h*4):auraPixels(u,bank,settings,w,h)
   out.push([tag+'_aura.png',await rawPng(w,h,a)])
  }
 }
 return out
}
