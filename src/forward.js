// Local worker port of the Lodis V5 enlargement predictor.
// All four transforms vote in original cell coordinates. No other pose is sampled.
let conv,local,pal,lum
const codes=[...Array.from({length:48},(_,i)=>4*i),6,10,35,135,57,71,166,163,99,154,138,37,38,78,127,31]
const family=k=>k<=8?k>>2:3+((k-1)>>5)
const offsets=[[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1],[-1,1],[1,-1],[-1,-1],[2,0],[0,2],[1,2],[2,1],[-2,0],[0,-2],[2,2],[2,-1],[-1,2],[-2,-1],[-1,-2],[-2,1],[1,-2],[-2,2],[2,-2],[-2,-2],[3,0],[0,3],[3,1],[1,3],[3,-1],[-1,3]]
const pairs=[[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[1,2],[1,3],[2,3],[1,5],[2,4],[1,7],[2,6],[4,5],[1,9],[2,10],[3,11],[3,12]]
const nextPairs=[[1,2],[1,3],[2,3],[4,2],[5,1],[3,0],[1,0],[2,0],[4,0],[5,0],[8,0],[6,2],[7,1]]
const groups=[[0,1,2,3],[0,1,2,3,4,5,6,7,8],[0,1,2],[1,2,3],[4,5,6,7,8],[1,2,4,5],Array.from({length:25},(_,i)=>i)]
const clip=n=>Math.min(255,Math.max(0,n))|0
const enc=Array.from({length:256},(_,x)=>{
 const v=new Float32Array(64)
 v[Math.min(x>>2,47)]=1.7;v[48+Math.max(0,(x-1)>>5)]=.95
 v[56]=x?.9:0;v[57]=+(x>8);v[58]=+(x===8||x===4)
 v[59]=x?((x-1)%32)/32:0;v[60]=+[32,60,92,156,124].includes(x)
 v[61]=+(x>0&&x%32<=8);v[62]=+(x%32>=20);v[63]=1
 return v
})
function dense(src,begin,n,m,k,out,o,leaky){
 for(let i=0;i<n;i++){
  const a=src[begin+i];if(!a)continue
  const off=k+i*64
  for(let j=0;j<64;j++)out[o+j]+=a*m[off+j]
 }
 if(leaky){
  for(let j=0;j<63;j++)if(out[o+j]<0)out[o+j]*=.08
  out[o+63]=1
 }
}
function cnn(src,w,h){
 let a=new Float32Array(w*h*64)
 for(let i=0;i<src.length;i++)a.set(enc[src[i]],64*i)
 for(let r=0;r<4;r++){
  const b=new Float32Array(a.length)
  for(let i=0;i<w*h;i++){
   const x=i%w,y=i/w|0
   for(let v=-1;v<=1;v++){
    if(y+v<0||y+v>=h)continue
    const l=x===0?0:-1,t=x===w-1?0:1
    dense(a,(i+v*w+l)*64,(t-l+1)*64,conv,(r*9+(v+1)*3+l+1)*4096,b,i*64,false)
   }
   for(let j=i*64;j<i*64+63;j++)if(b[j]<0)b[j]*=.08
   b[i*64+63]=1
  }
  a=b
 }
 return a
}
function features(y,w,h,u,v,X){
 const cx=u>>1,cy=v>>1,sx=u%2?1:-1,sy=v%2?1:-1
 const a=offsets.map(([i,j])=>{
  const x=cx+i*sx,r=cy+j*sy
  return x>=0&&r>=0&&x<w&&r<h?y[r*w+x]:0
 })
 const [z,x,b,d]=a
 if(!(z||x||b||d))return null
 X.fill(0)
 let p=0
 const f=(...vals)=>{for(const s of vals)X[p++]=typeof s==='boolean'?+s:clip(s)/255}
 for(let i=0;i<16;i++){
  const k=a[i];f(k,lum[k],k===0,k===4,k===8,k===z,family(k)===family(z),((k+31)%32)*8)
 }
 for(const [i,j]of pairs){const l=a[i],k=a[j];f(k===l,family(k)===family(l),128+8*(k-l),Math.abs(lum[l]-lum[k]),128+lum[l]-lum[k])}
 for(let j=0;j<11;j++)f(family(z)===j)
 for(const k of [12,16,20,24,28,32,36,60,72,92,136,156,164,180])f(z===k)
 f(sx>0,sy>0)
 for(let i=16;i<a.length;i++){const v=a[i];f(v!==0,v===z,lum[v],family(v)===family(z))}
 const dist=(l,r)=>Math.abs(lum[l]-lum[r])
 for(const [i,j]of nextPairs){const l=a[i],r=a[j];f(dist(l,r)<=38,dist(l,r)<=80,((lum[l]+lum[r])>>1)-lum[z]+128,Math.abs(l-r)===4)}
 for(let i=0;i<6;i++)for(const k of [32,60,92,156,12,36,72,136,164,100])f(a[i]===k)
 for(const g of groups){
  let clear=0,ink=0,light=0,same=0,equal=0,side=0
  for(const i of g){const k=a[i];clear+=+(k===0);ink+=+(k<=8);light+=lum[k];same+=+(family(k)===family(z));equal+=+(k===z);side+=+(k===x||k===b)}
  const n=g.length;f(clear*255/n,ink*255/n,light/n,same*255/n,equal*255/n,side*255/n)
  for(const target of [z,x,b]){
   let sum=0,count=1
   for(const i of g)if(family(a[i])===family(target)){sum+=a[i]-target;count++}
   f(sum/count*24+128)
  }
 }
 for(const [i,j]of [[1,2],[2,1],[4,5],[5,4],[0,0]])f(dist(a[i],d)<dist(a[j],z),dist(a[i],z)<dist(a[j],z),dist(a[i],d)<dist(a[j],d))
 X[511]=1
 return [z,0,8,4,x,b,d,z-4,z+4,z-8,z+8,z-1,z+1,z-2,z+2,x-4,x+4,b-4,b+4,a[4],a[5],a[6],a[7],10,35,71,135,163,99,6,12,136]
}
function vote(out,start,z,ids,wt){
 let max=-Infinity,total=0
 for(let i=0;i<ids.length;i++)max=Math.max(max,z[i])
 for(let i=0;i<ids.length;i++){z[i]=Math.exp(z[i]-max);total+=z[i]}
 for(let i=0;i<ids.length;i++)out[start+clip(ids[i])]+=wt*z[i]/total
}
function predict(a,w,h){
 const votes=new Float32Array(w*h*4*256),X=new Float32Array(512),u=new Float32Array(64),v=new Float32Array(64)
 for(let t=0;t<4;t++){
  const W=t===1?h:w,H=t===1?w:h
  const index=(x,y,m)=>t===1?x*w*m+y:t===2?(h*m-1-y)*w*m+w*m-1-x:t===3?y*w*m+w*m-1-x:y*w*m+x
  const data=Uint8Array.from(a,(_,i)=>a[index(i%W,i/W|0,1)])
  const bn=cnn(data,W,H)
  for(let y=0;y<H*2;y++)for(let x=0;x<W*2;x++){
   const ids=features(data,W,H,x,y,X)
   if(!ids)continue
   const off=index(x,y,2)*256
   u.fill(0);dense(X,0,512,local,0,u,0,true)
   v.fill(0);dense(u,0,64,local,512*64,v,0,true)
   u.fill(0);dense(v,0,64,local,576*64,u,0,true)
   v.fill(0);dense(u,0,64,local,640*64,v,0,false)
   vote(votes,off,v,ids,.2)
   const q=(y%2)*2+x%2
   u.fill(0);dense(bn,((y>>1)*W+(x>>1))*64,64,conv,(36+q)*4096,u,0,false)
   vote(votes,off,u,codes,.05)
  }
 }
 const out=new Uint8Array(w*h*4)
 for(let i=0;i<out.length;i++){
  let top=0,O=i*256,s=0,r=0,g=0,b=0
  for(let j=1;j<256;j++){
   const val=votes[O+j]
   if(!val||j>=64&&j<=68||j>=128&&j<=132)continue
   if(val>votes[O+top])top=j
   s+=val;r+=pal[j*4]*val;g+=pal[j*4+1]*val;b+=pal[j*4+2]*val
  }
  let c=top
  if(top>8&&top!==32&&top%4===0){
   let best=Infinity
   for(const j of [top,top-4,top+4]){
    if(j!==top&&(j<=8||j>255||((j-1)>>5)!==((top-1)>>5)||j===64||j===128||j>top&&j%32===0))continue
    const err=((pal[j*4]-r/s)**2+(pal[j*4+1]-g/s)**2+(pal[j*4+2]-b/s)**2)/3-1400*votes[O+j]
    if(err<best){c=j;best=err}
   }
  }
  out[i]=c
 }
 return out
}
function upscale(src,W,H){
 const w=W/4,h=H/4,a=new Uint8Array(w*h),out=new Uint8Array(W*H)
 if(!src.some(Boolean))return out
 for(let i=0;i<a.length;i++){
  const x=i%w*4,y=(i/w|0)*4,hist=new Map()
  for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){
   const k=src[(y+dy)*W+x+dx]
   const val=k===0?0:k<=6?4:k<=9?8:Math.max(12,Math.min(188,4*Math.round(k/4)))
   const v=val===64||val===68?val===64?60:72:val===128||val===132?val===128?124:136:val
   hist.set(v,(hist.get(v)||0)+1)
  }
  let best=0
  for(const [v,n] of hist)if(n>best){a[i]=v;best=n}
 }
 const result=predict(a,w,h)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)out[y*W+x]=result[(y>>1)*w*2+(x>>1)]
 return out
}
self.onmessage=e=>{
 const {weights,a,w,h}=e.data
 if(weights){
  ;[conv,local]=weights.map(s=>new Float32Array(Uint8Array.from(atob(s),k=>k.charCodeAt(0)).buffer))
  pal=e.data.pal;lum=Array.from({length:256},(_,i)=>i?Math.floor(.3*pal[4*i]+.6*pal[4*i+1]+.1*pal[4*i+2]):0)
 }else{
  const out=upscale(a,w,h)
  self.postMessage(out,[out.buffer])
 }
}
