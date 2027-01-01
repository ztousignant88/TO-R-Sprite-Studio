// Weapon sheets use a four-column atlas of 64 px cells, independent of
// the current unit. The preview asks the normal renderer for a separate take.
const weaponCache=new Map(),weaponDrafts=[]
let lastWeaponKey='',draftNumber=0
const weaponSize=w=>w.group===15?192:64
function weaponRows(){
 const types=new Map(D.weapons.map(w=>[w.group,w]))
 return [
  ...weaponDrafts,
  ...gearChoices.map(g=>({key:'g'+g.id,kind:'game',name:g.name,w:types.get(g.group),item:g})),
  ...D.weapons.filter(w=>fallbackGear[w.id]).map(w=>({key:'b'+w.id,kind:'blue',name:w.label,w,sheet:fallbackGear[w.id]}))
 ]
}
async function weaponArt(row){
 if(row.sheet)return row.sheet
 const {item,w}=row
 if(!weaponCache.has(item.id))weaponCache.set(item.id,item.data?Promise.resolve(unpack(item.data)).then(indexed):Promise.resolve(baseGear[w.id]))
 return weaponCache.get(item.id)
}
function sheetCells(sheet){
 const data=ctx(sheet).getImageData(0,0,256,sheet.height).data
 const counts=new Array(sheet.height/16).fill(0)
 for(let i=0;i<data.length/4;i++)if(data[i*4+3])counts[(i>>14)*4+(i>>6&3)]++
 return counts
}
function weaponActions(w,b){
 return Object.keys(w.tracks).map(Number).filter(id=>b.tracks[id]?.some(Boolean)).map((id,i)=>({id,weapon:w,name:w.label+(i?' · '+(i+1):'')+'  #'+id}))
}
function weaponBank(w,actor){
 const suitable=b=>b&&weaponActions(w,b).length
 return suitable(D.banks[actor?.bank])?D.banks[actor.bank]:D.banks.find(suitable)
}
function blankWeapon(w,source){
 const c=cv(256,weaponSize(w)),p=source?.colors||weaponPalettes[0]
 if(p){c.colors=p.slice();c.slots=new Uint8Array(c.width*c.height)}
 return c
}
function weaponHands(f){
 if(!f?.w||f.w.idx==null||f.preview?.bank!==D.banks[0])return []
 const {fx,fy,x,y}=f.w,[,,bx,by,bfx,bfy]=f.b
 return (bodyLandmarks[f.pose]?.[0]||[]).map(([hx,hy])=>{
  const u=bx+(bfx?-hx-1:hx)-x+32,v=by+(bfy?-hy-1:hy)-y+32+f.preview.offset*4
  return [fx?63-u:u,fy?63-v:v]
 }).filter(([u,v])=>u>=0&&v>=0&&u<64&&v<64)
}
function weaponPreview(row,sheet,actor,dir,amount){
 const bank=weaponBank(row.w,actor),actions=weaponActions(row.w,bank)
 const poses=actor&&bank===D.banks[actor.bank]?viewedBody(actor).poses:[]
 const state={row,sheet,bank,poses,actions,dir,offset:amount,action:actions[0],tick:0}
 state.take=(a=state.action,d=state.dir,page=state.sheet)=>take(a,d,{bank,poses,offset:state.offset,sheet:page})
 return state
}
function findWeaponFrame(motion,cell){
 const fits=f=>f.w?.idx===cell
 const candidates=motion.frames.filter(fits)
 const frame=candidates.find(f=>weaponHands(f).length&&weaponContacts(f,0).length)||candidates.find(f=>weaponHands(f).length)||candidates[0]
 return frame?motion.frames.indexOf(frame):-1
}
function armoryBody(u){return u&&u.bank===0?u:null}
async function actorPreview(a){
 const pages=(await unpack(a.data)).map(indexed)
 const u={name:a.name,bank:a.bank,key:a.key,pages}
 u.poses=slice(u);return u
}
function openWeapons(onStage=false){
 const dlg=$('weapons')
 if(dlg.open||$('editor').open)return
 const rows=weaponRows(),wasPlaying=playing
 const target=clip?.weapon||D.weapons.find(w=>w.id===53)
 const pending=onStage&&custom[target.id]
 let currentKey=(!onStage&&lastWeaponKey)||rows.find(r=>pending?r.sheet===pending:r.item?.id===(gearSelection[target.id]?.id??target.id))?.key
 if(pending&&!currentKey){
  const row={w:target,name:'Stage · '+target.label,key:'stage',kind:'work',sheet:pending}
  rows.unshift(row);currentKey=row.key
 }
 const pick=rows.find(r=>r.key===currentKey)||rows.find(r=>r.w.id===target.id)||rows[0]
 const stock=gameActors.filter(a=>a.bank===0).sort((a,b)=>a.name.localeCompare(b.name))
 const base=armoryBody(unit)
 let previewUnit=base,live,playingHere=!onStage||wasPlaying,stamp=0,frame=-1,raf,selection,version=0,visible=[],currentType=0,category='all',observer,previewVersion=0
 let amount=unit?offset:0,dir=unit?direction:0
 const types=D.weapons.filter(w=>rows.some(r=>r.w===w))
 const familyOptions=types.map(w=>[w.id,w.label])
 const savedActor=stock.find(a=>a.key==='Denim')||stock[0]
 const actorOptions=[...(base?[['stage','Current · '+base.name]]:[]),['none','Weapon only'],...stock.map(a=>[a.key,a.name])]
 const initialActor=base?'stage':savedActor?.key||'none'
 const small=(id,ic,label)=>'<button id="'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(ic,16)+'</button>'
 dlg.innerHTML=`<div class="armHead row">${icon('sword',22)}<strong>Weapons</strong><span id="armTotal"></span><div class="spacer"></div>
 <button id="armImport">${icon('folder')}Import PNG</button><button id="armNew">${icon('pencil')}New weapon</button>${small('armClose','close','Close weapons')}</div>
 <div class="armBody"><aside id="armShelf"><div id="armFilters">
 <input id="armSearch" type="search" aria-label="Search weapons" placeholder="Find a weapon or item ID">
 <select id="armType" aria-label="Weapon type">${options([[0,'All weapon types'],...familyOptions],0)}</select>
 <div id="armSources" class="seg">${[['all','All'],['game','Game'],['blue','Blue'],['work','Drafts']].map(([id,label])=>'<button data-kind="'+id+'">'+label+'</button>').join('')}</div></div>
 <div id="armList"></div><button id="armGame" class="plain" title="Close Weapons and locate your Reborn installation">${icon('folder')}Locate game folder</button></aside>
 <section id="armMain"><div id="armInfo" class="row"><div><h2 id="armName"></h2><div id="armMeta"></div></div><div class="spacer"></div><button id="armExport">${icon('export')}Save PNG</button><button id="armEdit" class="primary">${icon('pencil')}Edit weapon</button></div>
 <div id="armPanel"><div id="armMotion"><canvas id="armCanvas" width="640" height="464" aria-label="Weapon motion preview"></canvas><span id="armReadout"></span>
 <div id="armTransport" class="row">${small('armPrev','prev','Previous frame')}${small('armPlay','pause','Pause or play')}${small('armNext','next','Next frame')}<input type="range" min="0" value="0" id="armSeek" aria-label="Weapon tick"><span id="armTime"></span></div></div>
 <div id="armSettings"><label>Preview unit<select id="armActor">${options(actorOptions,initialActor)}</select></label>
 <label>Attack<select id="armAction"></select></label>
 <label>Direction<select id="armDir">${options(facing.map((d,i)=>[i,d]),dir)}</select></label>
 <label title="Preview only. Each +1 raises the weapon by 4 native pixels.">Weapon offset <span id="armPx"></span><div class="seg">${small('armLower','sw','Lower 4 pixels')}<input id="armOffset" aria-label="Weapon offset" type="number" min="-128" max="127" value="${amount}">${small('armRaise','ne','Raise 4 pixels')}</div></label>
 <button id="armApply">Use on stage</button></div></div>
 <div class="row armLabel"><h3>Weapon sheet</h3><span id="armSize"></span><div class="spacer"></div><span id="armPal"></span></div>
 <div id="armCells"></div><span id="armMessage" role="status"></span>
 </section></div>
 <dialog id="armCreate"><div class="title"><h2 id="armCreateTitle"></h2></div><div class="armForm">
 <label>Animation type<select id="armFamily">${options(familyOptions,pick.w.id)}</select></label>
 <label id="armFileRow">Weapon sheet<input id="armFile" type="file" accept=".png,image/png"></label>
 <label>Name<input type="text" id="armInput" maxlength="60"></label>
 <label id="armMapRow">Colours<select id="armMap"></select></label>
 <p id="armExpected"></p><p id="armError" role="alert"></p><div class="actions"><button id="armBack">Cancel</button><button id="armOK" class="primary">Create</button></div></div></dialog>`
 run(false);dlg.showModal()
 const list=$('armList'),note=t=>$('armMessage').textContent=t
 const busy=v=>{for(const id of ['armEdit','armExport','armApply','armNew','armImport'])$(id).disabled=v}
 const badge=r=>r.kind==='game'?'Item '+r.item.id:r.kind==='blue'?'Placeholder':'Draft'
 function filter(reveal=false){
  const q=$('armSearch').value.toLowerCase().trim()
  visible=rows.filter(r=>(category==='all'||r.kind===category)&&(!currentType||r.w.id===currentType)&&[r.name,badge(r),r.w.label,r.item?.image].join(' ').toLowerCase().includes(q))
  for(let b of $('armSources').children)b.setAttribute('aria-pressed',b.dataset.kind===category)
  $('armTotal').textContent=visible.length+' shown'
  observer?.disconnect();list.replaceChildren()
  if(!visible.length){list.append(el('p','armEmpty',category==='game'&&!gameActors.length?'Locate your game folder to see installed equipment.':category==='work'?'Choose New weapon, import a PNG or edit a sheet to make a draft.':'No matching weapons.'));return}
  observer=new IntersectionObserver(changes=>{
   for(const e of changes)if(e.isIntersecting){
    const b=e.target;observer.unobserve(b)
    weaponArt(b.row).then(sheet=>{
     if(!b.isConnected||!sheet)return
     const counts=sheetCells(sheet),j=counts.indexOf(Math.max(...counts))
     ctx(b.firstChild).drawImage(sheet,j%4*64,(j>>2)*64,64,64,0,0,64,64)
    }).catch(()=>{b.title='Sheet unavailable'})
   }
  },{root:list,rootMargin:'160px'})
  for(const r of visible){
   const b=el('button','armRow','<span><b>'+esc(r.name)+'</b><small>'+esc(r.w.label)+' · '+badge(r)+'</small></span>')
   b.setAttribute('aria-pressed',r===selection);b.row=r;b.title=r.name+' · '+badge(r)
   b.prepend(cv(64,64));b.onclick=()=>select(r);list.append(b);observer.observe(b)
  }
  list.scrollTop=0
  if(reveal){
   const row=list.querySelector('[aria-pressed=true]')
   if(row)list.scrollTop=row.offsetTop-list.offsetTop-list.clientHeight*.35
  }
 }
 function refreshSheet(){
  const area=$('armCells'),s=live.sheet,counts=sheetCells(s)
  area.replaceChildren()
  const palette=s.colors?matchPalette(s.colors,weaponPalettes):-1
  $('armSize').textContent=s.width+' × '+s.height+' px'
  $('armPal').textContent=palette>=0?'W'+pad(palette):s.slots?'Indexed PNG':'RGBA'
  for(const [n,count]of counts.entries()){
   const b=el('button','','<small>'+pad(n)+'</small>'),c=cv(64,64)
   ctx(c).drawImage(s,n%4*64,(n>>2)*64,64,64,0,0,64,64)
   b.prepend(c);b.title='Edit cell '+pad(n)+' · '+count+' visible pixels'
   b.setAttribute('aria-label','Edit weapon cell '+pad(n));b.onclick=()=>edit(n)
   area.append(b)
  }
 }
 function render(force=false){
  if(!live?.track)return
  const t=live.track,i=at(t,live.tick)
  $('armSeek').value=Math.floor(live.tick);$('armTime').textContent=Math.floor(live.tick)+' / '+t.length
  if(!force&&i===frame)return
  frame=i
  const f=t.frames[i],n=f.w?.idx
  mini($('armCanvas'),f,live.box)
  $('armReadout').textContent=(n==null?'Hidden':'Cell '+pad(n))+(f.w?(f.w.under?' · Behind':' · In front'):'')+(f.pose>=0?' · F'+pad(f.pose):'')
  for(let [k,b] of [...$('armCells').children].entries())b.classList.toggle('lit',n===k)
 }
 function motion(reset=true){
  if(!live)return
  live.dir=dir;live.offset=amount;live.track=live.take()
  if(!live.track.frames.length)return
  live.box=bounds(live.track.frames)
  if(reset)live.tick=0
  live.tick%=live.track.length
  $('armSeek').max=live.track.length-1;$('armOffset').value=amount;$('armPx').textContent=amount?Math.abs(amount*4)+' px '+(amount>0?'up':'down'):'Default'
  $('armApply').disabled=!items.some(a=>a.weapon?.id===selection.w.id)
  $('armApply').title=$('armApply').disabled?'Load a compatible unit on the main stage first.':'Preview this sheet and height on the current stage unit. The game files stay unchanged.'
  render(true)
 }
 function bindPreview(row,sheet,keep=false){
  const prev=live
  live=weaponPreview(row,sheet,previewUnit,dir,amount)
  if(keep&&prev){live.tick=prev.tick;live.action=live.actions.find(a=>a.id===prev.action.id)||live.action}
  else if(onStage&&row.w.id===clip?.weapon?.id){live.tick=tick;live.action=live.actions.find(a=>a.id===clip.id)||live.action}
  $('armAction').innerHTML=options(live.actions.map((a,i)=>[i,a.name]),live.actions.indexOf(live.action))
  refreshSheet();motion(false)
  note(row.kind==='work'?'This draft stays in this tab. Save PNG before closing Studio.':'Select a cell to paint it. Edits go to a separate draft.')
  if(!live.poses.length)note('Weapon only · Load a compatible unit to check the fit. Select any cell to edit it.')
 }
 async function select(r,keep=false){
  const serial=++version
  selection=r;lastWeaponKey=r.key;busy(true);live=null
  for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',b.row===r)
  $('armMain').scrollTop=0
  $('armName').textContent=r.name
  $('armMeta').textContent=r.w.label+' · '+badge(r)+(r.item?' · Sheet '+r.item.image+' · '+r.item.atk+' ATK':'')
  try{
   const sheet=await weaponArt(r)
   if(!dlg.open||serial!==version)return
   if(!sheet)throw Error('No sheet available.')
   busy(false);bindPreview(r,sheet,keep)
  }catch(e){if(serial===version){busy(true);note(e.message)}}
 }
 function play(on){playingHere=on;$('armPlay').innerHTML=icon(on?'pause':'play',16)}
 function animateHere(ms){
  if(playingHere&&live?.track&&!$('editor').open&&!$('armCreate').open){
   live.tick=(live.tick+Math.min(100,ms-(stamp||ms))*.06*speed)%live.track.length
   render()
  }
  stamp=ms;raf=requestAnimationFrame(animateHere)
 }
 function seek(t){if(live){play(false);live.tick=t;render()}}
 function stepHere(n){if(live)seek(live.track.frames[(frame+n+live.track.frames.length)%live.track.frames.length].start)}
 function setOffset(n){if(Number.isFinite(n)){amount=clamp(Math.round(n),-128,127);motion(false)}}
 async function selectActor(){
  const key=$('armActor').value,n=++previewVersion
  try{
   const actor=key==='none'?null:key==='stage'?base:await actorPreview(stock.find(a=>a.key===key))
   if(n!==previewVersion||!dlg.open)return
   previewUnit=actor;if(live)bindPreview(selection,live.sheet,true)
  }catch(e){if(n===previewVersion)note(e.message)}
 }
 function saveDraft(r,sheet,name,reference){
  const draft={name,w:r.w,sheet,reference,kind:'work',key:'d'+(++draftNumber)}
  weaponDrafts.unshift(draft);rows.unshift(draft);return draft
 }
 function revealDraft(r){
  category='work';currentType=0;$('armType').value=0;$('armSearch').value=''
  selection=r;filter(true);return select(r)
 }
 function edit(n=null){
  if(!live)return
  const r=selection,session=live
  const oldDir=session.dir,oldHeight=session.offset
  session.reference=r.reference||live.sheet
  session.onFinish=(sheet,changed)=>{
   if(!sheet){session.dir=oldDir;session.offset=oldHeight;return}
   dir=session.dir;amount=session.offset;$('armDir').value=dir
   if(changed){
    if(r.kind==='work'&&r.key!=='stage'){
     const old=r.sheet;r.sheet=sheet
     if(custom[r.w.id]===old){custom[r.w.id]=sheet;if(unit){listActions();choose(clip,true)}}
     filter(true);bindPreview(r,sheet,true)
    }else revealDraft(saveDraft(r,sheet,r.name+' · Edit',session.reference))
   }else motion(false)
  }
  openEditor(n,session)
 }
 function close(){
  if($('editor').open)return
  ++version;++previewVersion;observer?.disconnect();cancelAnimationFrame(raf)
  dlg.close();dlg.replaceChildren();run(wasPlaying)
 }
 function apply(){
  if(!live||!unit)return
  const a=items.find(a=>a.weapon?.id===selection.w.id&&a.id===live.action.id)||items.find(a=>a.weapon?.id===selection.w.id)
  if(!a)return
  const id=selection.w.id
  if(selection.item&&!legacy[id+'-'+a.id]){
   gear[id]=live.sheet;gearSelection[id]=selection.item;delete custom[id]
  }else custom[id]=live.sheet
  direction=dir;gearOn=$('equipment').checked=true
  close();$('find').value='';listActions();choose(a);changeOffset(amount);run(true)
 }
 async function exportPNG(){
  if(!live)return
  const s=live.sheet,name=safeName(selection.name)
  try{
   const file=await colorPng(s,s.slots,s.colors)
   download(new Blob([file],{type:'image/png'}),name+'-Weapon.png')
   if(dlg.open)note('Saved the full sheet as '+name+'-Weapon.png.')
  }catch(e){if(dlg.open)note(e.message)}
 }
 function create(importing){
  const d=$('armCreate')
  $('armFileRow').hidden=!importing;$('armFile').value='';$('armError').textContent=''
  $('armInput').value='';$('armCreateTitle').textContent=importing?'Import weapon sheet':'New weapon'
  $('armOK').textContent=importing?'Import and edit':'Create and edit'
  $('armFamily').value=currentType||selection.w.id
  const choices=weaponPalettes.map((p,i)=>[i,'W'+pad(i)])
  $('armMap').innerHTML=options([[-1,importing?'Keep PNG colours':'Use template palette'],...(!importing?[[-2,'Free colour · RGBA']]:[]),...choices],-1)
  $('armMapRow').hidden=importing&&!choices.length
  function details(){
   const w=types.find(w=>w.id===+$('armFamily').value),h=weaponSize(w)
   $('armExpected').textContent='256 × '+h+' PNG · '+(h/16)+' cells of 64 × 64 px. '+(importing&&+$('armMap').value>=0?'Colours will be mapped to the closest weapon palette entries.':'The type determines the attack and cell order.')
   $('armInput').placeholder='New '+w.label
  }
  changed('armFile',()=>{const f=$('armFile').files[0];if(f)$('armInput').value=f.name.replace(/\.png$/i,'')})
  changed('armFamily',details);changed('armMap',details);details()
  click('armBack',()=>d.close())
  click('armOK',async()=>{
   const w=types.find(w=>w.id===+$('armFamily').value),pal=weaponPalettes[+$('armMap').value]
   const reference=w===selection.w?live.sheet:baseGear[w.id]||fallbackGear[w.id]
   const name=$('armInput').value.trim()||'New '+w.label
   $('armOK').disabled=true
   try{
    let sheet
    if(importing){
     sheet=await bitmap($('armFile').files[0])
     if(sheet.width!==256||sheet.height!==weaponSize(w))throw Error('Select a 256 × '+weaponSize(w)+' PNG for '+w.label+'.')
     if(pal)sheet=mapToBodyPalette([sheet],pal).pages[0]
    }else sheet=+$('armMap').value===-2?cv(256,weaponSize(w)):blankWeapon(w,pal?{colors:pal}:reference)
    if(!d.open)return
    d.close();dirtyStudio=true
    await revealDraft(saveDraft({w},sheet,name,reference));edit(0)
   }catch(e){$('armError').textContent=e.message}
   finally{if(dlg.open)$('armOK').disabled=false}
  })
  d.showModal()
 }
 for(const b of $('armSources').children)b.onclick=()=>{category=b.dataset.kind;filter()}
 $('armSearch').oninput=()=>filter()
 $('armSearch').onkeydown=e=>{if(e.key==='Enter'&&visible.length)select(visible[0])}
 changed('armType',()=>{currentType=+$('armType').value;filter();if(visible.length&&!visible.includes(selection))select(visible[0])})
 click('armGame',()=>{close();pickGameFolder()})
 changed('armActor',selectActor);changed('armDir',()=>{dir=+$('armDir').value;motion(false)})
 changed('armAction',()=>{if(live){live.action=live.actions[+$('armAction').value];motion()}})
 changed('armOffset',()=>setOffset(+$('armOffset').value));click('armLower',()=>setOffset(amount-1));click('armRaise',()=>setOffset(amount+1))
 click('armPlay',()=>play(!playingHere));click('armPrev',()=>stepHere(-1));click('armNext',()=>stepHere(1))
 $('armSeek').oninput=e=>seek(+e.target.value)
 click('armImport',()=>create(true));click('armNew',()=>create(false))
 click('armApply',apply);click('armExport',exportPNG);click('armEdit',()=>edit());click('armClose',close)
 dlg.oncancel=e=>{e.preventDefault();close()}
 dlg.onkeydown=e=>{
  if($('editor').open||$('armCreate').open||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
  if(e.key===' '){e.preventDefault();play(!playingHere)}
 }
 selection=pick;filter(true);play(playingHere)
 selectActor().then(async()=>{
  if(!dlg.open||version)return
  await select(pick)
  if(onStage&&live&&selection===pick)edit()
 })
 busy(true);raf=requestAnimationFrame(animateHere)
}
