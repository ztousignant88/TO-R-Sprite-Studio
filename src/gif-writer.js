function gifWriter(w,h,palette,transparent){
 const bytes=[],push=(...items)=>bytes.push(...items),short=v=>push(v&255,v>>8&255),str=s=>{for(let c of s)bytes.push(c.charCodeAt(0))}
 str('GIF89a');short(w);short(h);push(247,0,0);push(...palette.table);push(33,255,11);str('NETSCAPE2.0');push(3,1,0,0,0)
 let prev=new Uint32Array(w*h),first=true
 function compress(data){
  let codes=new Map(),bits=9,next=258,acc=0,used=0,block=[]
  const flush=()=>{if(block.length){push(block.length,...block);block.length=0}}
  const byte=b=>{block.push(b&255);if(block.length===255)flush()}
  const emit=n=>{acc|=n<<used;used+=bits;while(used>=8){byte(acc);acc>>>=8;used-=8}}
  push(8);emit(256)
  let last=data[0]
  for(let i=1;i<data.length;i++){
   let q=data[i],key=last*256+q,hit=codes.get(key)
   if(hit!==undefined){last=hit;continue}
   emit(last)
   if(next===(1<<bits)&&bits<12)bits++
   if(next<4096)codes.set(key,next++)
   else{emit(256);bits=9;next=258;codes.clear()}
   last=q
  }
  emit(last);if(next===(1<<bits)&&bits<12)bits++
  emit(257);if(used)byte(acc);flush();push(0)
 }
 function add(g,delay){
  let data=new Uint32Array(g.getImageData(0,0,w,h).data.buffer),x0=w,y0=h,x1=-1,y1=-1
  if(first||transparent){x0=y0=0;x1=w-1;y1=h-1;first=false}
  else for(let j=0;j<h;j++){
   let k=j*w,left=0,right=w-1
   while(left<w&&data[k+left]===prev[k+left])left++
   if(left===w)continue
   while(right>left&&data[k+right]===prev[k+right])right--
   x0=Math.min(left,x0);x1=Math.max(x1,right);y0=Math.min(j,y0);y1=j
  }
  if(x1<0)x0=x1=y0=y1=0
  let rw=x1-x0+1,rh=y1-y0+1,idx=new Uint8Array(rw*rh)
  for(let j=0,i=0;j<rh;j++){
   let p=(y0+j)*w+x0
   for(let k=0;k<rw;k++,i++,p++)if(transparent?(data[p]>>>24)>=128:data[p]!==prev[p])idx[i]=palette.lookup(data[p])
  }
  push(33,249,4,transparent?9:5);short(delay);push(0,0,44);short(x0);short(y0);short(rw);short(rh);push(0);compress(idx)
  prev=data
 }
 return {add,blob(){push(59);return new Blob([new Uint8Array(bytes)],{type:'image/gif'})}}
}
