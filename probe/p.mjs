import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},timezoneId:'America/New_York'});p.on('pageerror',x=>console.log('ERR',x.message));
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(3000);await p.click('#bStarter').catch(()=>{});
for(const [d,m,f] of [['1','snow','l1'],['0','rain','l2'],['1','rain','l3']]){await p.evaluate(([d,m])=>{show.settings.look='flat';const sc=newScene('almanac',{city:'lebanon'});sc.almDay=d;sc.almCard=m;show.scenes=[sc];goTo(0)},[d,m]);await p.waitForTimeout(14000);
console.log(f,await p.evaluate(()=>{const A=almCache[almKey(scene())]||{};return JSON.stringify({st:A.status,via:A.via,src:A.src,nh:A.nh,rh:A.rh})}));
await p.screenshot({path:`shots/${f}.png`,clip:{x:300,y:80,width:850,height:500}})}
await b.close();
