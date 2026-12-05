import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},timezoneId:'America/New_York'});const e=[];p.on('pageerror',x=>e.push(x.message));p.on('console',m=>{if(m.type()==='error')e.push(m.text().slice(0,200))});
p.on('requestfailed',r=>e.push('FAIL '+r.url().slice(0,100)+' '+r.failure().errorText));p.on('response',r=>{if(/celestrak|satellite/.test(r.url()))e.push('RESP '+r.status()+' '+r.url().slice(0,90))});
await p.goto('http://localhost:8080/probe/index.html');await p.waitForTimeout(3000);await p.click('#bStarter');await p.waitForTimeout(1000);
await p.evaluate(()=>{const sc=newScene('iss',{city:'harrisburg'});show.scenes.unshift(sc);goTo(0)});
for(let i=0;i<8;i++){await p.waitForTimeout(5000);console.log(i,await p.evaluate(()=>issS.status+' lib:'+!!window.satellite+' tle:'+!!issS.tle+' passes:'+JSON.stringify(Object.keys(issS.passes))))}
console.log(JSON.stringify(await p.evaluate(()=>{const P=issS.passes.harrisburg;return P&&P.list.slice(0,6).map(x=>new Date(x.start).toString().slice(0,24)+' max '+Math.round(x.max)+' '+compass(x.az0)+'->'+compass(x.az1)+' '+Math.round((x.end-x.start)/60e3)+'min')})));
await p.screenshot({path:'shots/iss.png'});
await p.evaluate(()=>{const sc=newScene('marine',{});show.scenes.unshift(sc);goTo(0)});await p.waitForTimeout(8000);await p.screenshot({path:'shots/marine.png'});
console.log(e.join('\n'));await b.close();
