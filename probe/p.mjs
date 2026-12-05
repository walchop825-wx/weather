import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage();
await p.goto('https://walchop825-wx.github.io/weather/?v='+Date.now());await p.waitForTimeout(2000);
const r=await p.evaluate(async()=>{const ids=[340,341,424,425,426,342,654,308];const out={};
 const one=u=>new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(1);im.onerror=()=>res(0);im.src=u});
 for(const id of ids){const a=[];for(let i=0;i<8;i++)a.push(await one(`https://ctroads.org/map/Cctv/${id}?t=${Date.now()}x${i}`));a.push(await one(`https://ctroads.org/map/Cctv/${id}`));out[id]=a.join('')}return out});
console.log(JSON.stringify(r,null,1));
// headers with Origin header from node, several tries
for(const id of [340,342]){for(let i=0;i<4;i++){const res=await fetch(`https://ctroads.org/map/Cctv/${id}?z=${Date.now()}${i}`,{headers:{Origin:'https://walchop825-wx.github.io'}});console.log(id,res.headers.get('access-control-allow-origin'),res.headers.get('x-cache')||'',res.headers.get('server')||'',res.headers.get('via')||'')}}
await b.close();
