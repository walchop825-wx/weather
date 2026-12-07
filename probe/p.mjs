import { chromium } from 'playwright';
const b=await chromium.launch();const p=await b.newPage();
await p.goto('https://walchop825-wx.github.io/weather/');await p.waitForTimeout(3000);
console.log(await p.evaluate(async()=>{show.settings.forecastSource='nws';show.settings.myFc={};show.scenes=[newScene('forecast7',{city:'harrisburg'})];await loadNws();
 const url=(await cacheGet('wgs-pt-harrisburg'));const per=(await fetchJSON(url,12000)).properties.periods.map(p=>p.name+': '+p.temperature+' '+(p.probabilityOfPrecipitation.value||0)+'% '+p.shortForecast).join('\n');
 const H=nws.hr.harrisburg;const wet=H.time.map((t,i)=>H.pop[i]>=30?new Date(t*1000).toLocaleString('en-US',{weekday:'short',hour:'numeric'})+' '+H.pop[i]+'%':null).filter(Boolean).join(', ');
 return 'NWS PERIODS ('+url+')\n'+per+'\n\nHOURLY 30%+: '+wet+'\n\nSTUDIO CARDS\n'+f7Days(show.scenes[0]).slice(0,7).map(d=>d.date.toDateString().slice(0,10)+' '+d.hi+'/'+d.lo+' '+d.pop+'% '+WMO[d.code]+' | '+smartDesc('harrisburg',d)).join('\n')}));
await b.close();
