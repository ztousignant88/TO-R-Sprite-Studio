// Offsets relative to the body origin, at native resolution.
// Ground figures use the Denam landmark study. Flight uses visible Canopus
// hands and boot tips. An occluded extremity has no target.
const bodyLandmarks=@@LANDMARKS@@
let guideSettings={on:false,hands:true,feet:true,grip:true,opacity:85}
function guideLocations(pos,ox,oy,scale=1){
 return bodyLandmarks[pos].map(list=>list.map(([x,y])=>[Math.floor(x*scale)-ox,Math.floor(y*scale)-oy]))
}
// The weapon track supplies a transformed picture, without a handle socket.
// Find nearby opaque pixels at offset zero, then move that exact point with
// the weapon. Searching again after raising it would pin it to the hand.
function weaponContacts(f,amount){
 const hands=bodyLandmarks[f.pose]?.[0]
 if(!f.w||!hands?.length)return []
 const p=layers(f,0).find(l=>l.idx!=null||l.flat)
 if(!p)return []
 const [, ,bx,by,flipX,flipY]=f.b
 const flip=(x,on)=>on?-1-x:x
 const canvas=cv(p.w,p.h),g=ctx(canvas)
 if(p.flat)g.drawImage(p.c,0,0)
 else g.drawImage(p.c,(p.idx%4)*64,(p.idx>>2)*64,64,64,0,0,64,64)
 const rgba=g.getImageData(0,0,p.w,p.h).data
 const hits=[]
 for(const [hx,hy] of hands){
  let best=Infinity,hit
  for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){
   const d=dx*dx+dy*dy
   if(d>64||d>=best)continue
   let u=bx+flip(hx+dx,flipX)-p.x,v=by+flip(hy+dy,flipY)-p.y
   if(p.fx)u=p.w-1-u
   if(p.fy)v=p.h-1-v
   if(u<0||u>=p.w||v<0||v>=p.h||rgba[(v*p.w+u)*4+3]<128)continue
   best=d;hit=[hx+dx,hy+dy+(flipY?1:-1)*amount*4]
  }
  if(hit)hits.push(hit)
 }
 return hits
}
function guideTip(kind,n){
 const who=n<28?'Denam':'Canopus'
 if(kind===0)return 'Gold rings mark '+who+'’s visible hand centres for this pose. They stay fixed when you change Weapon offset.'
 if(kind===1)return 'Mint lines mark '+who+'’s boot tips, including raised feet. Use them to compare the stride. A raised foot can sit above the floor.'
 return 'Blue crosses estimate grip from weapon pixels near the reference hands. Each +1 in Weapon offset raises the weapon by 4 native pixels.'
}
function gripMarks(frame,ox,oy,scale,amount){
 return weaponContacts(frame,amount).map(([x,y])=>[Math.floor(x*scale)-ox,Math.floor(y*scale)-oy])
}
function guideHover(x,y,marks,z,n,settings=guideSettings){
 const tips=[]
 for(const [i,pts] of marks.entries()){
  if(!settings[['hands','feet','grip'][i]])continue
  for(const [px,py] of pts){
   const dx=Math.abs(px-x)*z,dy=Math.abs(py-y)*z
   const hit=i===0?Math.hypot(dx,dy)<=Math.max(4,Math.min(22,2.65*z))+2:
    i===1?dx<=Math.max(5,Math.min(35,4.6*z))+2&&dy<=Math.max(4,Math.min(12,z*1.5)):
    Math.max(dx,dy)<=Math.max(7,Math.min(19,1.8*z))+2
   if(hit){tips.push((i===2&&settings===guideSettings?$('refGrip').title:guideTip(i,n))+'  ('+px+', '+py+')');break}
  }
 }
 return tips.join('\n')
}
function drawLandmarks(g,marks,z,settings){
 const {hands,feet,grip,opacity}=settings
 g.save();g.globalAlpha=opacity/100;g.lineCap='round'
 const stroke=(tint,width=2)=>{
  g.strokeStyle='#0a141e';g.lineWidth=width+2.5;g.stroke()
  g.strokeStyle=tint;g.lineWidth=width;g.stroke()
 }
 for(let [kind,pts] of marks.entries()){
  if(![hands,feet,grip][kind])continue
  for(const [px,py] of pts){
   const x=(px+.5)*z,y=(py+.5)*z
   if(!kind){
    const r=Math.max(4,Math.min(22,2.65*z))
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);stroke('#ffd073')
    g.beginPath();g.arc(x,y,Math.max(.75,Math.min(z*.23,2.5)),0,2*Math.PI)
    g.fillStyle='#ffd073';g.fill()
   }else if(kind===1){
    const r=Math.max(5,Math.min(35,4.6*z)),n=Math.max(3,Math.min(10,z*1.45))
    g.beginPath();g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y);g.lineTo(x,y-n);stroke('#60eed8')
   }else{
    const r=Math.max(7,Math.min(19,1.8*z))
    g.beginPath();g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);stroke('#64c4ff')
   }
  }
 }
 g.restore()
}
function guideBar(half){
 return '<div id="refBar" hidden><div class="row"><button id="refHands" aria-pressed="'+guideSettings.hands+'"><i></i>Hands</button>'+
  '<button id="refFeet" aria-pressed="'+guideSettings.feet+'"><i></i>Feet</button>'+
  '<button id="refGrip" aria-pressed="'+guideSettings.grip+'"><span aria-hidden="true">+</span>Grip</button>'+
  '<select id="refScale" aria-label="Reference scale" title="Scale the guide positions around the pose pivot. Use 1× for native sheets or ½× for a 64-pixel grid. Your artwork stays the same size.">'+options([[1,'1× native'],[0.5,'½× grid']],half?.5:1)+'</select>'+
  '<label title="Fade the guides to see your drawing underneath. This affects the overlay only.">Opacity<input type="range" id="refAlpha" min="10" max="100" value="'+guideSettings.opacity+'"><output id="refPercent">'+guideSettings.opacity+'%</output></label>'+
  '<span id="refReadout"></span></div></div>'
}
function setupGuides(enabled,redraw){
 if(!enabled){$('edGuides').hidden=true;return}
 function toggle(){
  $('edGuides').setAttribute('aria-pressed',guideSettings.on)
  $('refBar').hidden=!guideSettings.on
 }
 toggle()
 click('edGuides',()=>{guideSettings.on=!guideSettings.on;toggle();redraw()})
 for(const [id,k] of [['refHands','hands'],['refFeet','feet'],['refGrip','grip']])click(id,()=>{
  guideSettings[k]=!guideSettings[k];$(id).setAttribute('aria-pressed',guideSettings[k]);redraw()
 })
 $('refAlpha').oninput=e=>{
  guideSettings.opacity=+e.target.value;$('refPercent').textContent=guideSettings.opacity+'%';redraw()
 }
 changed('refScale',redraw)
}
function updateGuides(n,ox,oy,width,height){
 const mk=guideLocations(n,ox,oy,+$('refScale').value)
 const count=mk.flat().filter(([x,y])=>x<0||x>=width||y<0||y>=height).length
 const label=n<28?'Denam':'Canopus'
 $('refHands').title=guideTip(0,n)
 $('refFeet').title=guideTip(1,n)
 const e=$('refReadout')
 e.textContent=count?count+' outside cell':label+' · F'+pad(n)
 e.title=label+' reference positions in cell pixels from the top left. Hidden limbs have no marker.\n'+mk.map((list,i)=>(i?'Feet  ':'Hands  ')+(list.map(p=>'('+p.join(', ')+')').join('  ')||'hidden')).join('\n')
 return mk
}
