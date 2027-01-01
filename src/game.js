let baseGear={}
async function selectEquipment(){
 const w=clip.weapon,pick=$('gearPick'),item=gearChoices.find(a=>a.id===+pick.value&&a.group===w?.group)
 if(!item||!w)return
 pick.disabled=true
 try{
  const sheet=item.id===w.id?baseGear[w.id]:indexed(await unpack(item.data))
  if(!sheet)throw Error('Missing weapon sheet')
  gear[w.id]=sheet;gearSelection[w.id]=item
  listActions();choose(clip,true)
 }catch(e){toast(e.message);updateGrip()}finally{pick.disabled=false}
}
const translations={denim:'Denam',denimlord:'Denam · Lord',vice:'Vyce',kachua:'Catiua',kachuadark:'Catiua · Dark Priest',kachuaprincess:'Catiua · Princess',mildain:'Mirdyn',guildus:'Gildas',lanshami:'Lanselot Hamilton',lanstar:'Lanselot Tartaros',leonard:'Leonar',yulia:'Iuria',fairy:'Faerie',dknight:'Templar',rouge:'Rogue',nybbas:'Nybeth',sisteena:'Cistina',shelley:'Sherri',selye:'Cerya',ganb:'Ganpp',barnas:'Barbas',branta:'Brantyn',olivia:'Olyvia',orias:'Oelias',balzepho:'Balxephon',athelstan:'Azelstan',volac:'Volaq',zaebos:'Xaebos',dorgaluaxl:'Dorgalua XL',rodrickchild:'Rodrick · Child',dra_ark:'Arc Dragon',gol_vulder:'Baldur Golem',pumpkin:'Pumpkinhead'}
function actorLabel(key){
 const k=key.toLowerCase()
 if(translations[k])return translations[k]
 if(/_(f|m|overcoat)$/.test(k))return actorLabel(key.split('_')[0])+' · '+(k.endsWith('_m')?'M':k.endsWith('_f')?'F':'Overcoat')
 if(/^(dra|gol)_/.test(k))return key.slice(4)+(k.startsWith('dra')?' Dragon':' Golem')
 return key[0].toUpperCase()+key.slice(1).replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2')
}
let gameSearch='',gameType='all',loadingActor=false
async function loadActor(a){
 if(loadingActor)return
 loadingActor=true
 try{
  const pages=await unpack(a.data)
  let u={name:a.name,key:a.key,model:a.model,bank:a.bank,pages:pages.map(indexed),nativePalette:{pal:a.pal,origin:a.origin,variants:a.variants}}
  connectSlots(u)
  if(u.indices&&!u.ownPalette&&gamePalettes[a.pal]&&u.pages.every(p=>matchPalette(p.colors,[gamePalettes[a.pal]])===0))u.pal=a.pal
  else delete u.nativePalette
  if(modal.open)closeBox()
  activate(u)
 }catch(err){sampleError(err.message)}finally{loadingActor=false}
}
function browseGame(){
 if(!gameActors.length)return folderPrompt()
 show('game','Game sprites','<div class="row gameBar"><input type="text" id="query" placeholder="Find a unit, class or file name" aria-label="Find a game sprite"><select id="group" aria-label="Sprite family">'+options([['all','All layouts'],['human','Humanoids'],['large','Large monsters'],['special','Special']],gameType)+'</select><span id="amount" class="note"></span><button id="otherFolder" title="Reload this installation or read another copy of the game">Locate game folder</button></div><div class="cards" id="actors"></div>',true)
 click('otherFolder',pickGameFolder)
 const q=$('query');q.value=gameSearch
 const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 function filterGame(){
  gameSearch=q.value;gameType=$('group').value
  let result=gameActors.filter(a=>(gameType==='all'||gameType===(a.bank>=10?'special':a.bank?'large':'human'))&&clean([a.name,a.key,a.id,a.key==='Dra_Ark'?'holy':'',a.key==='Dra_Flood'?'blue water':''].join(' ')).includes(clean(q.value))).sort((a,b)=>a.name.localeCompare(b.name))
  $('actors').replaceChildren();$('amount').textContent=result.length+' / '+gameActors.length
  if(!result.length)$('actors').append(el('p','','No sprites match this search.'))
  for(const a of result){
   const c=card($('actors'),a.name,a.key+' · '+a.id+' · P'+pad(a.pal),null,()=>loadActor(a),a.key===unit?.key)
   c.parentElement.title=paletteReason(a)
   const p=indexed(a.thumb),s=Math.min(178/p.width,146/p.height)
   ctx(c).drawImage(p,Math.round((196-p.width*s)/2),Math.round((152-p.height*s)/2),Math.round(p.width*s),Math.round(p.height*s))
  }
 }
 q.oninput=filterGame;changed('group',filterGame);filterGame();q.focus();q.select()
 q.onkeydown=e=>{if(e.key==='Enter')$('actors').querySelector('button')?.click()}
}
function newSprite(){
 show('blank','New blank sprite','<label>Name<input type="text" id="blankName" value="New sprite" maxlength="60"></label><label>Layout<select id="blankBank">'+bankOptions(unit?.bank??0)+'</select></label><p>The canvas uses the original pose rectangles and foot pivots. Start on the first pose, then use Copy and Paste for related frames.</p><div class="actions"><button id="blankOK" class="primary">Start painting</button></div>')
 click('blankOK',()=>{
  const i=+$('blankBank').value,pages=[i===11?cv(2048,1760):cv(512,384),cv(1024,256)]
  const u={bank:i,name:$('blankName').value.trim()||'New sprite',pages,pal:0,draft:true}
  if(gamePalettes.length)u.indices=pages.map(p=>new Uint8Array(p.width*p.height))
  library.push(u);closeBox();activate(u);openEditor(0)
 })
}
