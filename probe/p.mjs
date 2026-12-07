import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('https://walchop825-wx.github.io/weather/');await p.waitForTimeout(3000);
console.log(await p.evaluate(async()=>{show.settings.forecastSource='nws';show.scenes=[newScene('forecast7',{city:'harrisburg'})];const t0=Date.now();await loadNws();
 return document.getElementById('buildTag').textContent+' | '+nws.fcStatus+' '+(Date.now()-t0)+'ms err '+JSON.stringify(nws.fcErr)+' | '+f7Days(show.scenes[0]).map(d=>d.date.toDateString().slice(0,3)+' '+d.hi+'/'+d.lo+' '+d.pop+'% c'+d.code+' '+smartDesc('harrisburg',d)).join(' ; ')}));
await b.close();
