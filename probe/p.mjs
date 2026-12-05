import { chromium } from 'playwright';import fs from 'node:fs';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',x=>console.log('ERR',x.message));
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(4000);await p.click('#bStarter').catch(()=>{});
for(let i=0;i<30;i++){const n=await p.evaluate(()=>mdHours());if(n>100)break;await p.waitForTimeout(3000)}
console.log('mdHours',await p.evaluate(()=>mdHours()),await p.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(data.models.harrisburg||{}).map(([k,v])=>[k,v.time&&v.time.length-startIndex(v)])))));
for(const [ty,h] of [['rainfall',168],['snowfall',120],['rainfall',120],['snowfall',168]]){await p.evaluate(([ty,h])=>{show.settings.look='flat';const sc=newScene(ty,{region:'pa'});sc.hours=h;show.scenes=[sc];goTo(0)},[ty,h]);await p.waitForTimeout(3500);
 console.log(ty,h,await p.evaluate(()=>JSON.stringify(MODELS.map(m=>[m.id,rainTotal('harrisburg',m.id,scene().hours,scene().type==='snowfall'?'snow':'precip')]).concat([['blend',rainTotal('harrisburg','consensus',scene().hours,scene().type==='snowfall'?'snow':'precip')]]))));
 await p.screenshot({path:`shots/${ty}${h}.png`,clip:{x:0,y:0,width:1150,height:660}})}
await b.close();
