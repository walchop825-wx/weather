import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage({timezoneId:'America/New_York'});
await p.goto('http://localhost:8080/probe/index.html');await p.waitForTimeout(3000);
const r=await p.evaluate(async()=>{const S=await issLib();const tle=await (await fetch('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE')).text();const ln=tle.trim().split(/\r?\n/).map(x=>x.trim());const rec=S.twoline2satrec(ln[1],ln[2]);
 const lat=40.27,lon=-76.88,obs={latitude:lat*AST.r,longitude:lon*AST.r,height:.2},out=[];let cur=null;const t0=Date.now();
 for(let ms=t0;ms<t0+20*864e5;ms+=20e3){const d=new Date(ms),pv=S.propagate(rec,d);const gm=S.gstime(d),la=S.ecfToLookAngles(obs,S.eciToEcf(pv.position,gm)),el=la.elevation/AST.r;
  if(el>=10){const sa=sunAlt(ms,lat,lon),L=astSun(AST.d(ms)).L,sv=[Math.cos(L),Math.cos(AST.e)*Math.sin(L),Math.sin(AST.e)*Math.sin(L)],q=pv.position,dot=q.x*sv[0]+q.y*sv[1]+q.z*sv[2],perp=Math.hypot(q.x-dot*sv[0],q.y-dot*sv[1],q.z-dot*sv[2]),lit=dot>0||perp>6371;
   if(!cur)cur={start:new Date(ms).toString().slice(0,21),max:el,dark:0,litdark:0,sa};cur.max=Math.max(cur.max,el);if(sa<-6){cur.dark++;if(lit)cur.litdark++}}else if(cur){out.push(cur);cur=null}}
 return{tle:ln,n:out.length,list:out.map(x=>x.start+' max'+Math.round(x.max)+' sa'+Math.round(x.sa)+' dark'+x.dark+' litdark'+x.litdark)}});
console.log(JSON.stringify(r,null,1));await b.close();
