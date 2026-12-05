import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000}});const cons=[];p.on('console',m=>{if(/CORS/i.test(m.text()))cons.push(m.text().slice(0,200))});
await p.goto('http://localhost:8080/probe/index.html');await p.waitForTimeout(3000);await p.click('#bStarter');await p.waitForTimeout(1500);
for(const [city,n] of [['windsorlocks',2],['windsorlocks',4],['harrisburg',4]]){
 await p.evaluate(([c,n])=>{const sc=newScene('cams',{city:c});sc.camN=String(n);show.scenes.unshift(sc);goTo(0)},[city,n]);await p.waitForTimeout(20000);
 console.log(city,n,JSON.stringify(await p.evaluate(()=>{const sc=scene();const C=CITIES[sc.city],cl=Math.cos(C[1]*Math.PI/180);const near=camD.list.map(c=>[c,(c.lat-C[1])**2+((c.lon-C[2])*cl)**2]).sort((a,b)=>a[1]-b[1]).slice(0,8).map(x=>x[0]);
  return{shown:camPick(sc).map(c=>c.id+':'+((camImg[camKey(c)]||{}).im?'img':'none')),near:near.map(c=>c.id+' '+((camImg[camKey(c)]||{}).state||'-'))}})));
 await p.screenshot({path:`shots/${city}${n}.png`});}
console.log('CORS errors',cons.length,cons.slice(0,3));
await b.close();
