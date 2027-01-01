let D,bank,unit,items=[],clip,track,tick=0,direction=0,playing=true,looping=true,speed=1,offset=0,gearOn=true
let library=[],gear={},legacy={},custom={},currentPreset='Essentials',mode='',board=[],seqIndex=-1
let fallbackGear={},gameActors=[],gamePalettes=[],weaponPalettes=[],gearChoices=[],gearSelection={}
// Keep the viewer's colour overrides out of the source pages, editor and body exports.
const sheetPreviews=new WeakMap()
const viewedBody=(u=unit)=>sheetPreviews.get(u)||u
const equipped=()=>unit.bank===0||unit.bank===10
function weaponName(a){
 const w=a?.weapon
 if(!w)return Object.keys(legacy).length?'Imported weapons':Object.keys(gear).length?'Game weapons':'Light blue placeholders'
 if(custom[w.id])return 'Custom sheet'
 return legacy[w.id+'-'+a.id]?'Imported · '+w.name:gear[w.id]?gearSelection[w.id]?.name||w.name:'Light blue · '+w.label
}
const facing=['Front right','Front left','Rear left','Rear right']
const humanPoses=['Stand','Passing step','Wide step','Knee raised','Stand','Wide step','Passing step','Knee raised','Cast','Crouch','Cast','Crouch','Brace','Brace','Down, head near','Down, feet near','Wind-up','Strike','Follow-through','Wind-up','Strike','Follow-through','Overhead swing','Overhead swing','Reach','Reach','Arms spread','Arms spread','Wings level','Wings down','Wings up','Wings level','Wings down','Wings up']
const poseLabel=n=>unit.bank? (['Rest','Step A','Step B','Hit','Rest','Step A','Step B','Hit','Action','Action','Action','Action','Brace','Brace','Down','Down'][n]||'Body pose') : humanPoses[n]||'Body pose'
const named={0:'Walk',1:'Walk II',2:'Quick walk',3:'Dash',4:'Brisk walk',5:'Spring',6:'Step hold',7:'Crouch hold',8:'Flight',9:'Landing',10:'Ready',11:'Take hit',12:'Brace',13:'Downed',14:'Stand up',15:'Fall down',16:'Incapacitated',17:'Turn & raise',18:'Use item',19:'Item motion II',20:'Idle',21:'Slow walk',22:'Step pose',23:'Cast spell',24:'Special attack',25:'Short cast',26:'Arms raised',27:'Special motion',28:'Reach',29:'Reach II',30:'Reach III',93:'Special sequence',94:'Special cast',95:'Special stance',96:'Long walk',97:'Fast movement',98:'Slow movement',99:'Boulder blow',100:'Boulder toss',113:'Special idle',114:'Raise',115:'Turn around',116:'Crouch & rise'}
const groups=['Movement','Reactions','Attacks','Magic & items','Sequences','Weapon variants','More movement','Other actions']
function catalog(){
 const a=[],seen=new Set()
 function add(id,group,name,ico,weapon=null,chain=null){
  if(!bank.tracks[id]||!weapon&&seen.has(id)&&!chain)return
  if(!chain)seen.add(id)
  a.push({id,name:name||named[id]||'Action '+id,group,ico,weapon,chain})
 }
 add(0,0,null,'walk');add(20,0,null,'stand');add(10,0,null,'guard');add(21,0,null,'walk');add(8,0,null,'flight');add(115,0,null,'loop')
 add(11,1,null,'hurt');add(12,1,null,'guard');add(15,1,null,'fall');add(13,1,null,'layers');add(14,1,null,'up');add(16,1,null,'stand')
 if(equipped()){
  for(let w of D.weapons.filter(v=>v.group<32||v.group===34))for(let [i,v]of Object.keys(w.tracks).entries()){
   const ico=w.id===397?'guard':[303,313,340,367,387].includes(w.id)?'bow':'sword'
   add(+v,i?5:w.id>=377&&![387,397].includes(w.id)?7:2,w.label+(i?' · '+(i+1):''),ico,w)
  }
 }else{
  const atk=unit.bank===11?'Strike':unit.bank===7?'Rake':unit.bank===8?'Haymaker':unit.bank===6?'Flog':'Bite'
  for(let j=0;j<4;j++)add(101+j,2,atk+['',' · uphill',' · downhill',' · variant'][j],'sword')
  for(let j of [99,100])add(j,2,null,'hurt',D.weapons.find(w=>w.id===j+292&&gear[w.id]))
 }
 for(let j of [23,25,18,19,24,26,27])add(j,3,null,j===18||j===19?'item':'cast')
 add(11,4,'Hit & recover','hurt',null,[10,11,10]);add(15,4,'Knockout & rise','loop',null,[11,15,13,14,10])
 for(let j of [1,2,3,4,5,6,7,9,22,96,97,98])add(j,6,null,'walk')
 for(let k of Object.keys(bank.tracks)){
  const id=+k
  let note=unit.bank===0&&id>=101&&id<=104?'Unarmed '+(id-100):unit.bank===0&&id===100?'Boulder toss':unit.bank===0&&id>=31&&id<=46?'Special motion '+id:({64:'Polearm motion I',65:'Polearm motion II',69:'Heavy swing I',70:'Heavy swing II',71:'Heavy swing III',88:'Throw motion I',89:'Throw motion II',90:'Throw motion III'})[id]
  add(id,7,note,'other')
 }
 return a.sort((x,y)=>x.group-y.group)
}
function indexed([w,h,bin,pal]){
 let c=cv(w,h),g=ctx(c),p=g.createImageData(w,h),idx=bytes(bin),colors=bytes(pal)
 for(let i=0;i<idx.length;i++){const off=idx[i]*4;if(off)for(let j=0;j<4;j++)p.data[i*4+j]=colors[off+j]}
 g.putImageData(p,0,0);c.slots=idx;c.colors=colors;return c
}
function cut(parts){
 if(!parts.length)return null
 let x=Math.min(...parts.map(p=>p[5])),y=Math.min(...parts.map(p=>p[6]))
 let w=Math.max(...parts.map(p=>p[5]+p[3]))-x,h=Math.max(...parts.map(p=>p[6]+p[4]))-y,c=cv(w,h),g=ctx(c)
 for(let [pg,u,v,cw,ch,x0,y0]of parts)g.drawImage(pg,u,v,cw,ch,x0-x,y0-y,cw,ch)
 let data=g.getImageData(0,0,w,h).data,l=w,r=0,t=h,b=0
 for(let i=3;i<data.length;i+=4)if(data[i]){
  let j=(i-3)/4,xx=j%w,yy=Math.floor(j/w);l=Math.min(l,xx);r=Math.max(r,xx+1);t=Math.min(t,yy);b=Math.max(b,yy+1)
 }
 if(r<=l)return null
 let trim=cv(r-l,b-t);ctx(trim).drawImage(c,-l,-t)
 return {c:trim,x:x+l,y:y+t}
}
function slice(u){
 const bank=D.banks[u.bank],p=u.pages
 if(u.grid){
  let {cols,rows,ox,oy}=u.grid,W=p[0].width/cols,H=p[0].height/rows
  return bank.frames.map((_,i)=>i>=cols*rows?null:cut([[p[0],i%cols*W,Math.floor(i/cols)*H,W,H,-ox,-oy]]))
 }
 return bank.frames.map(([n,...parts])=>!p[n]?null:cut(parts.map(a=>[p[n],...a])))
}
const get=(a,t)=>a.rows.findLast(r=>r[0]<=t)
function take(a,dir=direction,preview=null){
 const poses=preview?preview.poses:viewedBody().poses
 if(a.pose!=null)return {frames:[{start:0,end:60,pose:a.pose,b:[0,a.pose,0,0,0,0],w:null}],length:60,dir,missing:poses[a.pose]?[]:[a.pose],a}
 let frames=[],length=0,missing=new Set(),fallback=false
 for(let id of a.chain||[a.id]){
  let set=(preview?.bank??bank).tracks[id];if(!set?.some(Boolean))continue
  let v=set[dir]?dir:set[dir%2]?dir%2:set.findIndex(Boolean)
  if(dir!==v)fallback=true
  let b=set[v],w=a.weapon,source=preview?preview.sheet:w&&gearOn&&(custom[w.id]||gear[w.id]||fallbackGear[w.id]),old=!preview&&w&&gearOn&&!custom[w.id]&&legacy[w.id+'-'+id]
  const tr=old?old.views[v>=2?1:0]:source?w.tracks[id]?.[v]:null
  const duration=Math.max(b.length,w?.tracks[id]?.[v]?.length||0)
  const keys=[...new Set([...b.rows.map(r=>r[0]),...(!tr?[]:old?tr.frames.map(r=>r[0]):tr.rows.map(r=>r[0]))])].filter(t=>t<duration).sort((a,b)=>a-b)
  for(let start of keys){
   let body=get(b,start),pose=body[1],arm=null
   if(pose>=0&&!poses[pose])missing.add(pose)
   if(tr&&old){
    let r=tr.frames.findLast(z=>z[0]<=start),c=old.images[r?.[4]]
    if(c)arm={c,x:r[5],y:r[6]+8,fx:v%2,fy:false,under:r[7],flat:true}
   }else if(tr){
    let r=get(tr,start)
    if(r&&r[1]>=0)arm={c:source,x:r[2],y:r[3],fx:r[4],fy:r[5],under:r[6],idx:r[1]}
   }
   frames.push({start:length+start,b:body,pose,w:arm,preview})
  }
  length+=duration
 }
 frames.forEach((f,i)=>f.end=frames[i+1]?.start??length)
 return {a,frames,length,dir,missing:[...missing],fallback}
}
const at=(t,n)=>t.frames.findLastIndex(f=>f.start<=n%t.length)
function layers(f,o=f.preview?.offset??offset){
 let [t,id,x,y,fx,fy]=f.b,part=(f.preview?f.preview.poses:viewedBody().poses)[id],arm=f.w,res=[]
 if(part)res.push({c:part.c,x:x+(fx?-part.x-part.c.width:part.x),y:y+(fy?-part.y-part.c.height:part.y),fx,fy,w:part.c.width,h:part.c.height})
 if(arm)res[arm.under?'unshift':'push']({...arm,x:arm.flat?(arm.fx?-arm.x-arm.c.width:arm.x):arm.x-32,y:(arm.flat?arm.y:arm.y-32)-o*4,w:arm.flat?arm.c.width:64,h:arm.flat?arm.c.height:64})
 return res
}
function paint(g,f,x,y,z=1,o=f.preview?.offset??offset){
 for(let p of layers(f,o)){
  g.save();g.translate(Math.round(x+(p.x+(p.fx?p.w:0))*z),Math.round(y+(p.y+(p.fy?p.h:0))*z));g.scale(p.fx?-z:z,p.fy?-z:z)
  if(p.idx!=null)g.drawImage(p.c,p.idx%4*64,(p.idx>>2)*64,64,64,0,0,64,64)
  else g.drawImage(p.c,0,0)
  g.restore()
 }
}
function bounds(frames,o=frames[0]?.preview?.offset??offset){
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
 for(let f of frames)for(let p of layers(f,o)){l=Math.min(l,p.x);r=Math.max(r,p.x+p.w);t=Math.min(t,p.y);b=Math.max(b,p.y+p.h)}
 if(!Number.isFinite(l))return {x:-64,y:-100,w:128,h:128}
 return {x:l,y:t,w:r-l,h:b-t}
}
function mini(c,f,box=null){
 let g=ctx(c);g.clearRect(0,0,c.width,c.height)
 let q=box||bounds([f]),s=Math.min((c.width-8)/q.w,(c.height-8)/q.h)
 paint(g,f,(c.width-q.w*s)*.5-q.x*s,(c.height-q.h*s)*.5-q.y*s,s)
}

