import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8080/index.html');await p.waitForTimeout(4000);
console.log(await p.evaluate(async()=>{const out=[];try{show.settings.forecastSource='nws';await nwsForecast('harrisburg');out.push('fc '+nws.fc.harrisburg.map(d=>d.date.toDateString().slice(0,10)+' '+d.hi+'/'+d.lo+' '+d.pop+'% c'+d.code+' '+d.text).join(' ; '));out.push('hr '+(nws.hr.harrisburg?nws.hr.harrisburg.time.length:'none'))}catch(e){out.push('nwsForecast ERR '+e.message)}
 try{const j=await fetchJSON('https://api.weather.gov/points/40.2732,-76.8867',10000);out.push('points ok '+j.properties.forecast)}catch(e){out.push('points ERR '+e.message)}
 out.push('baseDaily '+baseDaily('harrisburg').map(d=>d.hi+'/'+d.lo+' '+d.pop+' '+(d.text||'')).join(' ; '));return out.join('\n')}));
await b.close();
