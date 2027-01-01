const safeName=s=>s.replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-|-$/g,'')||'Sprite'
function download(blob,name){
 let a=el('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
function savePose(){
 const f=track.frames[seqIndex],q=bounds([f])
 if(track.missing.includes(f.pose)||f.pose<0)return toast('This pose is blank.')
 let c=cv(q.w+8,q.h+8);paint(ctx(c),f,4-q.x,4-q.y)
 c.toBlob(b=>download(b,safeName(unit.name+'-'+clip.name+'-F'+pad(f.pose))+'-'+direction+'.png'))
}
function exportDialog(clips,sheet=false){
 if(clips.some(t=>t.missing.length))return toast('Load the missing poses first.')
 show('export','Export GIF','<p>'+esc(unit.name)+' · '+esc(sheet?clips.length+' animations':clips[0].a.name)+' · '+facing[direction]+'</p><label>Size<select id="expSize">'+options((sheet?[1,2]:[1,2,3,4,5,6]).map(n=>[n,n+'×'+(n===1?' · Native':'')]),sheet?1:2)+'</select></label><label>Background<select id="expBg">'+options([...(!sheet?[[-1,'Transparent']]:[]),...themes.slice(0,4).map((v,i)=>[i,v[0]])],sheet?Math.min(3,bg):-1)+'</select></label><label>Speed<select id="expRate">'+$('rate').innerHTML+'</select></label><p id="meta"></p><div id="summary"></div><progress id="progress" max="1" value="0" hidden></progress><div class="actions"><button id="cancel">Cancel</button><button id="begin" class="primary">'+icon('export')+'Save GIF</button></div>')
 $('expRate').value=speed
 function plan(){
  const z=+$('expSize').value,n=+$('expBg').value,rate=+$('expRate').value
  const boxes=clips.map(t=>bounds(t.frames)),cols=sheet?Math.min(5,Math.ceil(Math.sqrt(clips.length*1.28))):1,rows=Math.ceil(clips.length/cols)
  const w=Math.max(sheet?176:1,...boxes.map(q=>q.w+24)),h=Math.max(sheet?125:1,...boxes.map(q=>q.h+20))+(sheet?26:0)
  const total=Math.max(...clips.map(t=>t.length)),times=new Set([0,total])
  for(let t of clips)for(let j=0;j+t.length<=total;j+=t.length)for(let f of t.frames)times.add(j+f.start)
  return {z,bg:n,rate,boxes,cols,rows,w,h,total,W:w*cols*z,H:h*rows*z,keys:[...times].sort((a,b)=>a-b)}
 }
 function info(){
  const p=plan()
  $('meta').textContent=p.W+' × '+p.H+' px   ·   '+(p.total/60/p.rate).toFixed(2)+' s   ·   Looping GIF'
  $('summary').innerHTML=sheet?'<p>Each clip plays complete cycles, then holds its last frame until the longest clip ends.</p>':clips[0].frames.length===1?'<p class="alert">This action holds a single pose. Use Hit & recover for a moving hit preview.</p>':''
  $('begin').disabled=p.W*p.H>6000000||p.W*p.H*p.keys.length>440000000
  if($('begin').disabled)$('summary').innerHTML='<p class="alert">Choose a smaller scale or fewer clips.</p>'
 }
 for(let i of ['expSize','expBg','expRate'])changed(i,info);info()
 let cancel=false
 click('cancel',()=>{if(mode==='exporting')cancel=true;else if(sheet)overview();else closeBox()})
 click('begin',async()=>{
  const p=plan()
  mode='exporting';$('progress').hidden=false
  for(let i of ['expSize','expBg','expRate','begin','close'])$(i).disabled=true
  try{
   const blob=await renderGif(clips,p,sheet,()=>cancel)
   mode='export';if(!cancel){
    download(blob,safeName(unit.name+'-'+(sheet?'Sheet':clip.name)+'-'+facing[direction])+'-'+p.z+'x.gif')
    closeBox();toast('Saved GIF · '+p.W+' × '+p.H+' px')
   }else closeBox()
  }catch(e){mode='export';sampleError(e.message)}
  finally{for(let i of ['expSize','expBg','expRate','begin','close'])if($(i))$(i).disabled=false}
 })
}
// Preserve source colours exactly for small palettes. If needed, divide the
// widest RGB ranges until the sprite and label colours fit a global GIF table.
function colourTable(clips,p){
 const counts=new Map(),add=(r,g,b,count=1)=>{const k=r+256*g+65536*b;counts.set(k,(counts.get(k)||0)+count)}
 const seen=new Set()
 for(let t of clips)for(let f of t.frames)for(let {c} of layers(f)){
  if(seen.has(c))continue;seen.add(c)
  let d=ctx(c).getImageData(0,0,c.width,c.height).data
  for(let i=0;i<d.length;i+=4)if(d[i+3]>120)add(d[i],d[i+1],d[i+2])
 }
 if(p.bg>=0){
  let color=s=>s.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16))
  for(let s of [themes[p.bg][1],themes[p.bg][2],'#e6f1f2','#2c2a23'])add(...color(s),15000)
 }
 let entries=Array.from(counts,([v,k])=>[v&255,v>>8&255,v>>16,k,v])
 if(!entries.length)throw Error('No visible artwork in this animation.')
 const table=new Uint8Array(768),match=new Map(),colors=[]
 function record(box){
  let r=0,g=0,b=0,n=0
  for(let a of box){n+=a[3];r+=a[0]*a[3];g+=a[1]*a[3];b+=a[2]*a[3]}
  const i=colors.push([Math.round(r/n),Math.round(g/n),Math.round(b/n)])
  table.set(colors[i-1],i*3);for(let a of box)match.set(a[4],i)
 }
 if(entries.length<=255)entries.forEach(c=>record([c]))
 else{
  function block(arr){
   let lo=[255,255,255],hi=[0,0,0],cnt=0
   for(let a of arr){cnt+=a[3];for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],a[i]);hi[i]=Math.max(hi[i],a[i])}}
   let delta=hi.map((x,i)=>x-lo[i]),v=Math.max(...delta)
   return {arr,axis:delta.indexOf(v),score:v*Math.sqrt(cnt),cnt}
  }
  let bins=[block(entries)]
  while(bins.length<255){
   bins.sort((a,b)=>a.score-b.score)
   const {arr,axis,cnt}=bins.pop();arr.sort((a,b)=>a[axis]-b[axis])
   let k=0,n=0;while(n<cnt/2&&k<arr.length-1)n+=arr[k++][3]
   bins.push(block(arr.slice(0,k)),block(arr.slice(k)))
  }
  for(let b of bins)record(b.arr)
 }
 function lookup(k){
  k&=16777215
  if(match.has(k))return match.get(k)
  let err=Infinity,index=0
  for(let [i,c]of colors.entries()){let d=(c[0]-(k&255))**2+(c[1]-(k>>8&255))**2+(c[2]-(k>>16))**2;if(d<err){index=i+1;err=d}}
  match.set(k,index);return index
 }
 return {table,lookup}
}
@@WRITER@@
async function renderGif(clips,p,sheet,aborted){
 const {z,bg,rate,boxes,cols,w,h,total,W,H,keys}=p
 let c=cv(W,H),g=ctx(c),writer=gifWriter(W,H,colourTable(clips,p),bg<0)
 let elapsed=0
 for(let i=0;i<keys.length-1;i++){
  if(aborted())return null
  let t=keys[i]
  if(bg<0)g.clearRect(0,0,W,H)
  else{g.fillStyle=themes[bg][1];g.fillRect(0,0,W,H)}
  for(let [j,tr]of clips.entries()){
   let b=boxes[j],x=j%cols*w,y=Math.floor(j/cols)*h,n=t>=Math.floor(total/tr.length)*tr.length?tr.length-1:t%tr.length
   if(sheet){
    g.strokeStyle=themes[bg][2];g.strokeRect(x*z+.5,y*z+.5,w*z-1,h*z-1)
    g.textAlign='center';g.font='600 '+13*z+'px Segoe UI, sans-serif';g.fillStyle=bg===2?'#2c2a23':'#e6f1f2'
    g.fillText(tr.a.name,(x+w/2)*z,(y+h-12)*z,(w-8)*z)
   }
   paint(g,tr.frames[at(tr,n)],(x+(w-b.w)/2-b.x)*z,(y+(h-b.h-(sheet?26:0))/2-b.y)*z,z)
  }
  // Cumulative rounding keeps native loops on time at 60 Hz.
  let next=Math.round(keys[i+1]*100/(60*rate))
  const delay=Math.max(2,next-elapsed);writer.add(g,delay);elapsed+=delay
  $('progress').value=(i+1)/(keys.length-1)
  if(i%3===0)await new Promise(done=>setTimeout(done,0))
 }
 return writer.blob()
}

