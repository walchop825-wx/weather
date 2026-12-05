import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000}});const cons=[];p.on('console',m=>{if(/CORS|Access-Control/i.test(m.text()))cons.push(m.text().slice(0,300))});
await p.goto('https://walchop825-wx.github.io/weather/?v='+Date.now());await p.waitForTimeout(3000);await p.click('#bStarter');await p.waitForTimeout(1500);
for(const n of [4,2]){
 await p.evaluate(n=>{const sc=newScene('cams',{city:'windsorlocks'});sc.camN=String(n);show.scenes.unshift(sc);goTo(0)},n);await p.waitForTimeout(25000);
 console.log('N',n,JSON.stringify(await p.evaluate(()=>{const sc=scene();const C=CITIES.windsorlocks,cl=Math.cos(C[1]*Math.PI/180);const near=camD.list.map(c=>[c,(c.lat-C[1])**2+((c.lon-C[2])*cl)**2]).sort((a,b)=>a[1]-b[1]).slice(0,12).map(x=>x[0]);
  return{shown:camPick(sc).map(c=>c.id),near:near.map(c=>{const E=camImg[camKey(c)]||{};return c.id+' '+(E.state||'-')+' '+(E.why||'')+' err='+!!E.err+' '+c.n.slice(0,40)})}}),null,1));
 await p.screenshot({path:`shots/n${n}.png`});}
console.log('CORS console',cons.length,cons.slice(0,5));
await b.close();
