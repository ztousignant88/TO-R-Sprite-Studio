let zoom=0,panX=0,panY=0,bg=0,bbox=null,stageDirty=true,previousIndex=-1,lastTime=0,openAll=false
const themes=[['Slate','#202932','#414f5d'],['Charcoal','#101416','#354148'],['Parchment','#e7ddc6','#a59a87'],['Chroma','#25684e','#428469'],['Checker','#46525e','#697582']]
function screen(){
 const c=$('screen'),w=c.clientWidth,h=c.clientHeight
 if(!w||!h)return
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 const g=ctx(c),[label,col,edge]=themes[bg]
 g.fillStyle=col;g.fillRect(0,0,w,h)
 if(bg===4){
  g.fillStyle='#3b4750'
  for(let j=0;j<h;j+=16)for(let i=j%32?16:0;i<w;i+=32)g.fillRect(i,j,16,16)
 }else{
  let gradient=g.createRadialGradient(w/2,h*.48,0,w/2,h*.48,Math.max(w,h)*.62)
  gradient.addColorStop(0,'#829eb523');gradient.addColorStop(1,'#050a100d');g.fillStyle=gradient;g.fillRect(0,0,w,h)
  g.fillStyle=bg===2?'#412e1619':'#d0efff14'
  for(let j=h/2%22;j<h;j+=22)for(let i=w/2%22;i<w;i+=22)g.fillRect(i|0,j|0,1.4,1.4)
 }
 if(!track)return
 const f=track.frames[seqIndex],q=bbox,dx=Math.max(-q.x,q.x+q.w,72),dy=Math.max(-q.y,94),bottom=Math.max(q.y+q.h,30)
 const fit=Math.min((w-85)/(dx*2),(h-85)/(dy+bottom),5)
 const z=zoom||Math.max(.25,fit>=1?Math.floor(fit+.025):Math.floor(fit*4)/4)
 const x=Math.round(w/2+panX),y=Math.round(h/2+z*(dy-bottom)/2+panY)
 if($('tile').checked){
  g.save();g.translate(x,y);g.scale(z,z);g.lineWidth=1/z
  const diamond=(off,scale)=>{g.beginPath();g.moveTo(-60*scale,off);g.lineTo(0,-30*scale+off);g.lineTo(60*scale,off);g.lineTo(0,30*scale+off);g.closePath()}
  diamond(3,1);g.fillStyle='#08151a55';g.fill();g.strokeStyle=edge;g.stroke()
  diamond(0,1);g.fillStyle=bg===2?'#d1c2a6':bg===3?'#205c45':'#354550';g.fill();g.strokeStyle=bg===2?'#998567':'#708898';g.stroke()
  diamond(0,.90);g.strokeStyle=bg===2?'#a09279':'#516775';g.stroke()
  if(!track.missing.includes(f.pose)){g.fillStyle='#0811135c';g.beginPath();g.ellipse(0,2,unit.bank?41:28,unit.bank?13:9,0,0,7);g.fill()}g.restore()
 }
 if($('onion').checked&&track.frames.length>1){
  g.globalAlpha=.24;paint(g,track.frames[(seqIndex+track.frames.length-1)%track.frames.length],x,y,z);g.globalAlpha=1
 }
 paint(g,f,x,y,z)
 if($('pivot').checked){
  g.strokeStyle=bg===2?'#156855':'#6af8d4';g.lineWidth=1;g.setLineDash([4,4]);g.beginPath();g.moveTo(x+.5,0);g.lineTo(x+.5,h);g.moveTo(0,y+.5);g.lineTo(w,y+.5);g.stroke();g.setLineDash([])
  g.strokeRect(x-3.5,y-3.5,7,7);g.strokeStyle='#ffb36c'
  let rc=unit.grid?[[0,0,unit.pages[0].width/unit.grid.cols,unit.pages[0].height/unit.grid.rows,-unit.grid.ox,-unit.grid.oy]]:bank.frames[f.pose]?.slice(1)||[]
  for(let [,,cw,ch,px,py] of rc)g.strokeRect(x+(f.b[2]+(f.b[4]?-cw-px:px))*z+.5,y+(f.b[3]+(f.b[5]?-ch-py:py))*z+.5,cw*z,ch*z)
 }
 $('fit').textContent=z+'×';$('fit').title='Fit stage · '+(zoom?'manual':'auto')
 $('coords').textContent=facing[direction]+(track.fallback?' → front':'')+'  /  '+(f.pose>=0?'F'+pad(f.pose):'Hidden')
 $('stLeft').style.color=$('coords').style.color=bg===2?'#3c362e':'#c3d0d8'
 stageDirty=false
}
let locate=false
function regions(n){
 if(n<0)return []
 if(!unit.grid)return bank.frames[n]?.slice(1)||[]
 const {cols,rows}=unit.grid,w=unit.pages[0].width/cols,h=unit.pages[0].height/rows
 return n<rows*cols?[[n%cols*w,Math.floor(n/cols)*h,w,h]]:[]
}
function atlas(){
 if(!unit)return
 let c=$('atlas'),g=ctx(c),n=track.frames[seqIndex].pose
 const view=viewedBody()
 let page=unit.grid?0:bank.frames[n]?.[0],source=view.pages[page],cells=regions(n)
 const coord=cells.map(([x,y,w,h])=>x+', '+y+'  ('+w+' × '+h+')').join('  /  ')
 $('size').textContent=locate?(unit.grid?'Grid':'Body '+(page+1))+(cells.length?' · '+cells[0][0]+', '+cells[0][1]:''):(unit.grid?unit.grid.cols+' × '+unit.grid.rows+' grid':'Body pages · '+unit.pages.filter(Boolean).length+'/2')
 $('map').title=locate?'Cell origins and sizes · '+coord:'Inspect all poses'
 if(locate&&source&&cells.length){
  let ratio=Math.min(1,1024/source.width,768/source.height)
  c.width=source.width*ratio;c.height=source.height*ratio;g.imageSmoothingEnabled=false;g.scale(ratio,ratio);g.drawImage(source,0,0)
  g.fillStyle='#12171cb0';g.fillRect(0,0,source.width,source.height)
  for(let [x,y,w,h] of cells){
   g.fillStyle='#244540';g.fillRect(x,y,w,h);g.drawImage(source,x,y,w,h,x,y,w,h)
   g.lineWidth=Math.max(2,source.width/170);g.strokeStyle='#7bf5ca';g.strokeRect(x+2,y+2,w-4,h-4)
  }
 }else{
 let cols=unit.bank?Math.ceil(unit.poses.length/5):7,rows=Math.ceil(unit.poses.length/cols)
 c.width=cols*74;c.height=rows*85;g.imageSmoothingEnabled=false
 for(let [i,p]of view.poses.entries()){
  const x=74*(i%cols),y=Math.floor(i/cols)*85
  g.fillStyle=i===n?'#28574d':'#1b252d';g.fillRect(x+1,y+1,72,83)
  if(i===n){g.strokeStyle='#72e6c4';g.lineWidth=3;g.strokeRect(x+2,y+2,70,81)}
  if(p){let s=Math.min(66/p.c.width,76/p.c.height);g.drawImage(p.c,Math.round(x+(74-p.c.width*s)/2),Math.round(y+(85-p.c.height*s)/2),Math.round(p.c.width*s),Math.round(p.c.height*s))}
  else{g.fillStyle='#58636c';g.fillRect(x+29,y+41,16,3)}
 }
 }
 $('poseNo').textContent=n<0?'Hidden':'Pose '+pad(n)
 $('poseName').textContent=n<0?'':view.poses[n]?poseLabel(n):'Missing'
 $('poseName').title=coord
}
function run(v){
 playing=v;lastTime=0
 $('play').innerHTML=icon(v?'pause':'play');$('status').textContent=v?'Playing':'Paused';document.querySelector('.led').style.background=v?'var(--a)':'#b4bfc6'
}
function refresh(force=false){
 if(!track)return
 let n=Math.floor(tick)
 $('seek').value=n;$('ticks').textContent=pad(n)+' / '+track.length+' ticks'
 $('time').textContent=(n/60).toFixed(2)+' / '+(track.length/60).toFixed(2)+' s'
 seqIndex=at(track,n)
 if(seqIndex!==previousIndex||force){
  let strip=$('strip'),b=strip.children[seqIndex];strip.querySelector('.active')?.classList.remove('active')
  if(b){b.classList.add('active');let x=b.offsetLeft-strip.firstElementChild.offsetLeft;if(x<strip.scrollLeft||x+b.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=Math.max(0,x-strip.clientWidth*.35)}
  previousIndex=seqIndex;stageDirty=true;atlas()
 }
 if(stageDirty)screen()
}
function setTick(v,pause=true){if(!track)return;if(pause)run(false);tick=clamp(v,0,track.length-1);refresh()}
function step(delta){if(track)setTick(track.frames[(seqIndex+delta+track.frames.length)%track.frames.length].start)}
function animate(ms){
 const dt=lastTime?Math.min(120,ms-lastTime):0;lastTime=ms
 if(track&&playing&&mode!=='exporting'){
  tick+=dt*.06*speed
  if(tick>=track.length){if(looping)tick%=track.length;else{tick=track.length-1;run(false)}}
  refresh()
 }
 if(mode==='sheet'&&playing)for(let a of board){
  a.tick=(a.tick+dt*.06*speed)%a.track.length
  let i=at(a.track,a.tick);if(i!==a.idx){mini(a.c,a.track.frames[i],a.box);a.idx=i}
 }
 requestAnimationFrame(animate)
}
function renderStrip(){
 $('strip').replaceChildren();$('seek').max=track.length-1
 $('fcount').textContent=track.frames.length
 $('duration').textContent='60 ticks / s'
 for(let f of track.frames){
  let c=cv(140,120),b=el('button','','<small><b>'+(f.pose<0?'–':'F'+pad(f.pose))+'</b><span>'+(f.end-f.start)+'t</span></small>')
  mini(c,f,bbox);b.prepend(c);b.title='Tick '+f.start+' to '+(f.end-1)+(f.pose<0?'':' · '+poseLabel(f.pose));b.onclick=()=>setTick(f.start)
  $('strip').append(b)
 }
}
function stageBounds(){
 const box=bounds(track.frames,0)
 // Keep the feet in place for typical height comparisons without auto-zooming.
 if(!clip.weapon||Math.abs(offset)<=6)return box
 const b=bounds(track.frames)
 const y=Math.min(b.y,box.y)
 return {...box,y,h:Math.max(b.y+b.h,box.y+box.h)-y}
}
function updateGrip(){
 $('compare').hidden=!offset&&!unit.lastOffset
 $('compare').textContent='Show '+(offset?0:unit.lastOffset||0)
 let w=clip.weapon
 $('height').value=offset;$('raise').value=clamp(offset,-12,12)
 $('heightInfo').textContent=offset?Math.abs(4*offset)+' px '+(offset>0?'up':'down'):'0 px · default'
 $('geartext').textContent=weaponName(clip)
 const selected=gearSelection[w?.id]||w
 $('geartext').title=w&&gear[w.id]&&!custom[w.id]?'Item '+selected.id+' · '+selected.atk+' ATK':weaponName(clip)
 const pick=$('gearPick'),opts=w?gearChoices.filter(g=>g.group===w.group):[]
 pick.hidden=!opts.length||!!custom[w?.id]||!!legacy[w?.id+'-'+clip.id]
 $('geartext').hidden=!pick.hidden
 if(!pick.hidden)pick.innerHTML=options(opts.map(g=>[g.id,g.name+' · '+g.id+(g.id===w.id?' (default)':'')]),selected.id)
 const lock=!equipped()&&!w
 for(let id of ['custom','editWeapon','checkGrip'])$(id).disabled=lock
 $('editWeapon').title=w?'Edit '+weaponName(clip):'Edit the one-handed sword'
 $('checkGrip').textContent=w?'Find strike':'Check grip'
 $('checkGrip').title=(w?'Pause this attack at a strike pose.':'Pause a one-handed sword attack at a strike pose.')+' Open Edit pixels and turn on Guides to compare the hand and grip.'
 const heightHelp='Move the weapon only. Each +1 raises it by 4 native pixels. Negative values lower it. The gold hand rings stay fixed and the blue grip estimates follow the weapon.'
 for(const id of ['raise','height','heightInfo'])$(id).title=heightHelp
 $('less').title='Lower the weapon and grip estimates by 4 native pixels.'
 $('more').title='Raise the weapon and grip estimates by 4 native pixels.'
 $('custom').textContent=w&&custom[w.id]?'Use default':'Load weapon'
}
function changeOffset(n){
 if(!Number.isFinite(n))return
 if(offset)unit.lastOffset=offset
 offset=clamp(Math.round(n),-128,127);unit.offset=offset;updateGrip()
 bbox=stageBounds();renderStrip();refresh(true)
}
function choose(a,keep=false){
 if(!a)return
 clip=a;track=take(a);tick=keep?Math.min(track.length-1,tick):0
 if(!keep){zoom=panX=panY=0}
 bbox=stageBounds()
 $('action').textContent=a.name;$('action').title=a.weapon?weaponName(a):a.name
 $('aid').textContent=a.pose!=null?'F'+pad(a.pose):a.chain?'Sequence':'#'+pad(a.id)
 let warnings=[]
 if(track.missing.length)warnings.push('Missing '+track.missing.map(n=>'F'+pad(n)).join(', '))
 if(track.fallback)warnings.push('Front track only')
 $('warn').textContent=warnings.join('  /  ');$('warn').hidden=!warnings.length
 for(let b of $('list').querySelectorAll('button')){
  b.classList.toggle('active',b.action===clip)
  if(b.action===clip&&!keep){b.parentElement.open=true;let r=b.getBoundingClientRect(),box=$('list').getBoundingClientRect()
    if(r.bottom>box.bottom||r.top<box.top)$('list').scrollTop+=r.top-box.top-48
  }
 }
 for(let b of $('directions').children)b.setAttribute('aria-pressed',+b.dataset.dir===direction)
 updateGrip();renderStrip();refresh(true)
}
function listActions(){
 if(!unit)return
 let q=$('find').value.toLowerCase().trim(),list=$('list'),wasOpen=Array.from(list.querySelectorAll('[open]'),e=>+e.dataset.num),count=0
 list.replaceChildren()
 for(let [k,group]of groups.entries()){
  let set=items.filter(a=>a.group===k&&(!q||[a.name,a.weapon&&weaponName(a),group,'#'+pad(a.id)].join(' ').toLowerCase().includes(q)))
  if(!set.length)continue
  let d=el('details','','<summary>'+group+' <i>'+icon('down',14)+'</i>'+'</summary>')
  d.dataset.num=k;d.open=!!q||openAll||k===clip?.group||(wasOpen.length?wasOpen.includes(k):k<4)
  for(let a of set){
   let t=take(a),bad=t.missing.length>0
   const b=el('button',(a===clip?'active ':'')+(bad?'bad':''),'<i>'+icon(a.ico,16)+'</i>'+a.name+'<span class="id">'+(bad?'! ':a.chain?'↳':pad(a.id))+'</span>')
   b.action=a;b.title=(a.weapon?weaponName(a)+' · ':'')+t.length+' ticks'+(bad?' · Missing poses '+t.missing.join(', '):'')
   b.onclick=()=>choose(a);d.append(b);count++
  }
  list.append(d)
 }
 if(!count)list.append(el('div','note','No matching animation.'))
 $('count').textContent=count
}
function activate(u){
 for(let a of document.querySelectorAll('main button:disabled, main input:disabled, main select:disabled,#save'))a.disabled=false
 unit=u;bank=D.banks[u.bank];u.poses=slice(u);items=catalog()
 offset=u.offset||0;direction=0
 clip=items.find(a=>!take(a).missing.length)
 if(!clip&&u.poses.some(Boolean)){
  clip=items.find(a=>!take(a,2).missing.length)
  if(clip)direction=2
  else{const pose=u.poses.findIndex(Boolean);clip={pose,name:poseLabel(pose)}}
 }
 clip??=items[0];$('find').value='';$('welcome').hidden=true;$('list').replaceChildren()
 $('kind').textContent=(unit.bank>=10?'Special':unit.bank?'Large monster':'Humanoid')+' · Bank '+bank.num;$('kind').title=bank.name
 $('unitName').textContent=unit.name;$('unitName').title=unit.name
 $('edit').disabled=$('fastAdvanced').disabled=false;$('gear').hidden=!equipped()&&!items.some(a=>a.weapon);$('size').textContent=u.grid?u.grid.cols+' × '+u.grid.rows+' grid':'Body pages · '+u.pages.filter(Boolean).length+'/2'
 let total=u.poses.filter(Boolean).length
 $('coverage').textContent=total+' / '+u.poses.length+' poses'
 $('coverage').title=unit.bank?'Available poses for this family':'28 grounded poses plus 6 flight poses'
 updateBodyPalette()
 mini($('portrait'),{b:[0,Math.max(0,u.poses.findIndex(Boolean)),0,0,0,0]})
 listActions();choose(clip);run(clip.pose==null)
}

