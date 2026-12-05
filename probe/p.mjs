import { execSync } from 'node:child_process';import fs from 'node:fs';
execSync('node tools/rail.mjs',{stdio:'inherit'});execSync('node tools/launches.mjs',{stdio:'inherit'});
const r=JSON.parse(fs.readFileSync('out/rail.json'));console.log(JSON.stringify(r.amtrak.routes));for(const k of ['HAR','WNL','HFD','PHL','NHV'])console.log(k,JSON.stringify((r.amtrak.stations[k]||{trains:[]}).trains.slice(0,3)));
console.log(JSON.stringify(r.septa.lines).slice(0,800));console.log(JSON.stringify(r.septa.alerts).slice(0,600));
console.log(fs.readFileSync('out/launches.json','utf8').slice(0,1500));
for(const u of ['https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/dist/satellite.min.js','https://cdn.jsdelivr.net/npm/satellite.js@4.1.4/dist/satellite.min.js','https://api.weather.gov/alerts/active/zone/ANZ335']){const x=await fetch(u);const t=await x.text();console.log(u,x.status,x.headers.get('access-control-allow-origin'),t.length,t.slice(0,150).replace(/\s+/g,' '))}
