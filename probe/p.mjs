import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},timezoneId:'America/New_York'});const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('http://localhost:8080/probe/index.html');await p.waitForTimeout(4000);await p.click('#bStarter');await p.waitForTimeout(1000);
for(const look of ['studio','flat']){await p.evaluate(l=>{show.settings.look=l;const sc=newScene('cams',{city:'windsorlocks'});sc.camN='4';show.scenes=[sc];goTo(0)},look);await p.waitForTimeout(25000);
 const u=await p.evaluate(()=>cv.toDataURL('image/jpeg',.85));(await import('node:fs')).writeFileSync(`shots/cam_${look}.jpg`,Buffer.from(u.split(',')[1],'base64'))}
console.log(e);await b.close();
