const f=d=>d.toISOString().slice(0,16)+'Z';
for(const code of ['N0B','N0Q','N0S']){try{const r=await fetch(`https://mesonet.agron.iastate.edu/json/radar.py?operation=list&radar=CCX&product=${code}&start=${f(new Date(Date.now()-50*60e3))}&end=${f(new Date())}`);const t=await r.text();console.log('iem',code,r.status,t.slice(0,200))}catch(e){console.log('iem err',code,e.message)}}
try{const r=await fetch('https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/ridge::CCX-N0B-0/7/36/48.png');console.log('tile',r.status,r.headers.get('content-type'),(await r.arrayBuffer()).byteLength)}catch(e){console.log('tile err',e.message)}
const p2=n=>String(n).padStart(2,'0'),d=new Date(),day=`${d.getUTCFullYear()}_${p2(d.getUTCMonth()+1)}_${p2(d.getUTCDate())}`;
for(const c of ['N0B','N0S','N0G','N0U','N0Q']){const x=await (await fetch(`https://unidata-nexrad-level3.s3.amazonaws.com/?list-type=2&prefix=CCX_${c}_${day}`)).text();const k=[...x.matchAll(/<Key>([^<]+)<\/Key>/g)].map(m=>m[1]);console.log('s3',c,k.length,k.slice(-1)[0]);
 if(k.length){const b=new Uint8Array(await (await fetch('https://unidata-nexrad-level3.s3.amazonaws.com/'+k.slice(-1)[0])).arrayBuffer());require_save(c,b)}}
function require_save(c,b){import('node:fs').then(fs=>fs.writeFileSync('shots/'+c+'.bin',b))}
await new Promise(r=>setTimeout(r,1000));
