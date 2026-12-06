const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
for(let k=0;k<3;k++)for(const [base,id] of [['https://www.511pa.com',4691],['https://ctroads.org',308]]){for(const o of [null,'https://walchop825-wx.github.io']){const h={'User-Agent':UA};if(o)h.Origin=o;
 try{const r=await fetch(`${base}/map/Cctv/${id}?t=${Date.now()}${o?'o':''}`,{headers:h});const b=await r.arrayBuffer();console.log(k,base.slice(8),o?'cors':'plain',r.status,r.headers.get('content-type'),'ACAO=',r.headers.get('access-control-allow-origin'),b.byteLength)}catch(e){console.log('ERR',e.message)}}
 await new Promise(r=>setTimeout(r,5000))}
const ip=await (await fetch('https://api.ipify.org')).text();console.log('ip',ip);
