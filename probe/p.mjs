import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},timezoneId:'America/New_York'});p.on('pageerror',x=>console.log('ERR',x.message));
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(3000);await p.click('#bStarter').catch(()=>{});
for(const [m,f] of [['snow','r1'],['rain','r2']]){await p.evaluate(m=>{show.settings.look='flat';const sc=newScene('almanac',{city:'harrisburg'});sc.almCard=m;show.scenes=[sc];goTo(0)},m);await p.waitForTimeout(12000);
await p.screenshot({path:`shots/${f}.png`,clip:{x:300,y:80,width:850,height:500}})}
await b.close();
