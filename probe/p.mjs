import { webkit } from 'playwright';import fs from 'node:fs';
const b=await webkit.launch();const p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',x=>console.log('ERR',x.message));
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(4000);await p.click('#bStarter').catch(()=>{});await p.waitForTimeout(1500);
console.log('ls' ,await p.evaluate(()=>'letterSpacing' in ctx));
await p.evaluate(()=>{show.settings.transition='wipe';goTo(0)});await p.waitForTimeout(2000);
await p.evaluate(()=>{goTo(1,true)});
for(let i=0;i<8;i++){await p.waitForTimeout(80);await p.screenshot({path:`shots/w${i}.png`,clip:{x:320,y:90,width:1150,height:660}})}
await b.close();
