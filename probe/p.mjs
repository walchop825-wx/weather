import { chromium } from 'playwright';import fs from 'node:fs';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},timezoneId:'America/New_York'});const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('http://localhost:8080/probe/index.html');await p.waitForTimeout(3000);await p.click('#bStarter');await p.waitForTimeout(1000);
for(const [t,o] of [['iss',{city:'harrisburg'}],['rail',{src:'station',station:'HAR'}],['climo',{src:'season',city:'harrisburg'}],['climo',{src:'freeze',city:'hartford'}],['marine',{}],['uv',{city:'harrisburg'}]]){
 await p.evaluate(([t,o])=>{const sc=newScene(t,o);show.scenes.unshift(sc);goTo(0)},[t,o]);await p.waitForTimeout(t==='climo'?20000:12000);
 if(t==='iss')console.log(JSON.stringify(await p.evaluate(()=>{const P=issS.passes.harrisburg;return{status:issS.status,n:P&&P.list.length,list:P&&P.list.slice(0,6).map(x=>new Date(x.start).toString().slice(0,24)+' max '+Math.round(x.max)+' '+compass(x.az0)+'->'+compass(x.az1)+' '+Math.round((x.end-x.start)/60e3)+'min')}})));
 if(t==='climo')console.log(JSON.stringify(await p.evaluate(()=>{const C=clCalc(scene().city,scene().src);const o={};for(const k in C)if(typeof C[k]!=='function'&&k!=='mon'&&k!=='mavg')o[k]=C[k];return o})));
 await p.screenshot({path:`shots/${t}${o.src||''}.png`});}
console.log(e);await b.close();
