import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},timezoneId:'America/New_York'});p.on('pageerror',x=>console.log('ERR',x.message));
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(3000);await p.click('#bStarter').catch(()=>{});
for(const [ty,src,f] of [['almanac',null,'a1'],['climo','season','a2']]){await p.evaluate(([ty,src])=>{show.settings.look='flat';const sc=newScene(ty,{city:'lebanon'});if(src)sc.src=src;show.scenes=[sc];goTo(0)},[ty,src]);
for(let i=0;i<25;i++){const st=await p.evaluate(()=>{const c=clCalc('lebanon','season');return c.status});if(st!=='loading')break;await p.waitForTimeout(1000)}
console.log(ty,await p.evaluate(()=>{const c=clCalc('lebanon','season');return JSON.stringify({st:c.status,why:c.why,via:c.via,tot:c.tot,norm:c.norm,miss:c.miss,name:c.name})}));await p.waitForTimeout(3000);
await p.screenshot({path:`shots/${f}.png`,clip:{x:300,y:80,width:850,height:500}})}
await b.close();
