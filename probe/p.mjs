const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
for (const base of ['https://www.511pa.com','https://ctroads.org']) {
  const q = encodeURIComponent(JSON.stringify({ columns: [], start: 0, length: 5 }));
  for (const h of [{'User-Agent':UA,'Accept':'application/json, text/javascript, */*; q=0.01','X-Requested-With':'XMLHttpRequest','Referer':base+'/cctv'},{}]) {
    const u=`${base}/List/GetData/Cameras?query=${q}`;
    try { const r = await fetch(u, { headers: h }); const t = await r.text(); console.log(r.status, base, JSON.stringify(h).slice(0,40), r.headers.get('access-control-allow-origin'), t.length, JSON.stringify(t.slice(0, 200))); } catch (e) { console.log('ERR', u, e.message); }
  }
  try{const r=await fetch(base+'/map/Cctv/1',{headers:{'User-Agent':UA}});console.log('img',r.status)}catch(e){}
}
const ip=await (await fetch('https://api.ipify.org')).text();console.log('ip',ip);
