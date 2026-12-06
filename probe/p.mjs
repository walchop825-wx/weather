import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},timezoneId:'America/New_York'});p.on('pageerror',x=>console.log('ERR',x.message));
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(3000);await p.click('#bStarter').catch(()=>{});
await p.evaluate(()=>{show.settings.look='flat';const sc=newScene('almanac',{city:'harrisburg'});sc.almDay='0';show.scenes=[sc];goTo(0)});
for(let i=0;i<20;i++){const st=await p.evaluate(()=>almNowC.harrisburg&&almNowC.harrisburg.status);if(st&&st!=='loading')break;await p.waitForTimeout(1000)}
console.log(await p.evaluate(()=>JSON.stringify(almNowC.harrisburg)));await p.waitForTimeout(2500);
await p.screenshot({path:'shots/alm.png',clip:{x:0,y:0,width:1150,height:660}});await b.close();
