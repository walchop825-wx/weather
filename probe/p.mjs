import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage();
await p.goto('https://walchop825-wx.github.io/weather/?v='+Date.now());await p.waitForTimeout(2000);
const r=await p.evaluate(async()=>{const ids=[340,341,424,425,426,342,654,308];const out={};
 const one=(u,co)=>new Promise(res=>{const im=new Image();if(co)im.crossOrigin='anonymous';im.onload=()=>res(1);im.onerror=()=>res(0);im.src=u});
 for(const id of ids){const a=[];for(let i=0;i<4;i++){const u=`https://ctroads.org/map/Cctv/${id}?t=${Date.now()}p${i}`;await one(u,false);a.push(await one(u,true))}
  // also: fetch no-cors prime then cors
  for(let i=0;i<2;i++){const u=`https://ctroads.org/map/Cctv/${id}?t=${Date.now()}f${i}`;try{await fetch(u,{mode:'no-cors',cache:'no-store'})}catch(e){}a.push('f'+await one(u,true))}
  out[id]=a.join(' ')}
 const pa=[];for(const id of [1,2959,3289]){const u=`https://www.511pa.com/map/Cctv/${id}?t=${Date.now()}`;pa.push(id+':'+await one(u,true))}out.pa=pa.join(' ');return out});
console.log(JSON.stringify(r,null,1));
for(const id of [340]){const u=`https://ctroads.org/map/Cctv/${id}?z=${Date.now()}`;const a=await fetch(u);const c=await fetch(u,{headers:{Origin:'https://walchop825-wx.github.io'}});console.log('noorigin then origin:',a.headers.get('access-control-allow-origin'),'|',c.headers.get('access-control-allow-origin'),c.headers.get('x-cache'))}
await b.close();
