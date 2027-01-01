const $=s=>document.getElementById(s),icons={
help:'M15 9a3 3 0 1 0-6 0m6 0c0 3-3 2-3 5m0 3v.2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
folder:'M2 19V5q0-1 1-1h6l3 3h8v4M2 19l3-8h17l-3 9H2z',
export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
down:'M6 9l6 6 6-6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
expand:'M7 9l5-5 5 5M7 15l5 5 5-5',grid:'M3 3h7v7H3zM3 14h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7z',
se:'M5 5l14 14M7 19h12V7',sw:'M19 5 5 19M5 7v12h12',nw:'M19 19 5 5m0 12V5h12',ne:'M5 19 19 5M7 5h12v12',
full:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',checker:'M3 3h18v18H3zM3 12h18M12 3v18M4 4l7 7m-7-3 3 3m1-7 3 3m2 6 7 7m-7-3 3 3m1-7 3 3',
cross:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v7m0 8v7M1 12h7m8 0h7',
onion:'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M22 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
rewind:'M5 4v16m14-1L8 12l11-7z',prev:'M5 5v14M19 5 8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',play:'M6 4l13 8-13 8z',
loop:'M3 10V8a3 3 0 0 1 3-3h13l-3-3m0 6 3-3M21 14v2a3 3 0 0 1-3 3H5l3 3m0-6-3 3',
camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
enlarge:'M13 3h8v8m0-8-9 9M9 5H4v15h15v-5',reset:'M3 10a9 9 0 1 1 1 7M3 4v6h6',close:'M6 6l12 12M6 18 18 6',
walk:'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M6 13V9l6-2 3 4 4 1M12 7l-2 7 5 3 1 5M10 14l-2 4-4 3',
stand:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 17v-5l7-2 7 2v5M9 15v7m6-7v7',
hurt:'M4 5l6 2 3-5 2 6 6-1-4 5 4 5-6-1-2 6-3-6-7 2 4-6z',
pencil:'M4 15 15 4l5 5-11 11-6 1zM13 6l5 5',eraser:'m3 13 11-11 8 8L11 21H9zM8 8l8 8M11 21h11',dropper:'M14 5l5 5m-3-3 4-4M15 6 4 17l-1 4 4-1L18 9',fill:'m3 13 8-8 8 8-8 8zM3 13h16M5 2l7 9m8 5 2 4-2 2-2-2z',line:'M3 21 21 3',
cast:'M12 2l2 8 7 2-7 2-2 8-2-8-7-2 7-2zM4 2v4M2 4h4m12 14h4m-2-2v4',
item:'M9 3h6M10 3v6a7 7 0 1 0 4 0V3M6 14h12',sword:'M4 20l5-5M5 12l7 7M8 14 18 3h3v4L10 16M3 19l2 2',
bow:'M3 5Q18 4 19 21L3 5zM5 19 21 3m-5 0h5v5',
flight:'M3 20 21 3M5 18 3 12l9-9h9v9l-7 7H9M9 14v-4m5-1h5',
fall:'M5 20h14M12 3v13l-6-6m6 6 6-6',
up:'M5 20h14M12 16V3l-6 6m6-6 6 6',guard:'M12 2 4 5v7q0 6 8 10 8-4 8-10V5z',other:'M12 3 3 12l9 9 9-9zM12 9v6M9 12h6'
}
const icon=(name,size=17)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" stroke="currentColor" fill="'+(['play','pause','next','prev'].includes(name)?'currentColor':'none')+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(['play','pause'].includes(name)?0:1.8)+'"><path d="'+(icons[name]||icons.other)+'"/></svg>'
document.querySelectorAll('i[i]').forEach(i=>i.innerHTML=icon(i.getAttribute('i'),i.closest('.dropicon')?44:17))
const pad=n=>String(n).padStart(2,'0'),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const el=(tag,cls='',html='')=>{let e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e}
const cv=(w,h)=>{let c=el('canvas');c.width=w;c.height=h;return c}
const ctx=c=>{let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return g}
const click=(id,fn)=>$(id).onclick=fn,changed=(id,fn)=>$(id).onchange=fn
const bytes=t=>typeof t!=='string'?t:Uint8Array.from(atob(t),c=>c.charCodeAt(0))
const unpack=async t=>typeof t!=='string'?t:JSON.parse(await new Response(new Blob([bytes(t)]).stream().pipeThrough(new DecompressionStream('deflate'))).text())
let hideId
function toast(s){clearTimeout(hideId);$('toast').hidden=false;$('toast').textContent=s;hideId=setTimeout(()=>$('toast').hidden=true,4300)}

