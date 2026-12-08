const s=new Date(Date.now()-14*3600e3).toISOString();
const j=await (await fetch(`https://api.weather.gov/stations/KMDT/observations?start=${s}&limit=500`,{headers:{'User-Agent':'wgs probe'}})).json();
for(const f of j.features.reverse()){const p=f.properties;console.log(p.timestamp.slice(11,16),'|',(p.rawMessage||'(none)').slice(0,90),'| ws',p.windSpeed&&p.windSpeed.value,'wg',p.windGust&&p.windGust.value)}
