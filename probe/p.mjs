import { chromium } from 'playwright';
for(const u of ['https://www.511pa.com/map/Cctv/4691','https://ctroads.org/map/Cctv/308']){try{const r=await fetch(u+'?t=1',{headers:{'Origin':'http://localhost:8080'}});console.log(u,r.status,r.headers.get('content-type'),r.headers.get('access-control-allow-origin'),r.headers.get('x-cache'),(await r.arrayBuffer()).byteLength)}catch(e){console.log(u,'ERR',e.message)}}
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000}});
p.on('console',m=>{if(/cam|Cctv|CORS|Failed/i.test(m.text()))console.log('CONSOLE',m.text().slice(0,200))});
p.on('requestfailed',r=>{if(/Cctv/.test(r.url()))console.log('FAIL',r.url().slice(0,80),r.failure()&&r.failure().errorText)});
p.on('response',r=>{if(/Cctv/.test(r.url()))console.log('RESP',r.status(),r.url().slice(0,70),r.headers()['access-control-allow-origin'])});
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(4000);await p.click('#bStarter').catch(()=>{});
await p.evaluate(()=>{const sc=newScene('cams',{city:'harrisburg'});show.scenes=[sc];goTo(0)});await p.waitForTimeout(15000);
console.log(await p.evaluate(()=>JSON.stringify(Object.entries(camImg).slice(0,6).map(([k,v])=>[k,v.st||v.status,!!v.img,v.err,v.tries]))));
await p.screenshot({path:'shots/cams.png',clip:{x:0,y:0,width:1150,height:660}});
await p.evaluate(()=>{const sc=newScene('cams',{city:'windsorlocks'});show.scenes=[sc];goTo(0)});await p.waitForTimeout(12000);
await p.screenshot({path:'shots/cams2.png',clip:{x:0,y:0,width:1150,height:660}});await b.close();
