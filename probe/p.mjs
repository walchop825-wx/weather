const H={'User-Agent':'wgs-probe (walchop825@example.com)','Accept':'application/geo+json'};
const mid=new Date();const et=new Date(mid.toLocaleString('en-US',{timeZone:'America/New_York'}));const off=mid-et;const m0=new Date(et);m0.setHours(0,0,0,0);const start=new Date(m0.getTime()+off).toISOString();
const r=await fetch(`https://api.weather.gov/stations/KMDT/observations?start=${start}`,{headers:H});const j=await r.json();console.log(r.status,start,(j.features||[]).length,r.headers.get('access-control-allow-origin'));
const v=o=>o&&o.value;console.log(Object.keys(j.features[0].properties).join(","));(j.features||[]).forEach(f=>{const p=f.properties;console.log(p.timestamp,v(p.temperature),v(p.precipitationLastHour),v(p.maxTemperatureLast24Hours))});
