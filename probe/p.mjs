for (const base of ['https://www.511pa.com','https://ctroads.org']) {
  const q = encodeURIComponent(JSON.stringify({ columns: [], start: 0, length: 100 }));
  for (const u of [`${base}/List/GetData/Cameras?query=${q}`, `${base}/List/GetData/Cameras?query=${q}&lang=en-US`, `${base}/cctv`, `${base}/map/mapIcons/Cameras`, `${base}/List/Cameras`]) {
    try { const r = await fetch(u, { headers: { 'User-Agent': 'weather graphics relay' } }); const t = await r.text(); console.log(r.status, u.slice(0,90), r.headers.get('content-type'), t.length, JSON.stringify(t.slice(0, 500))); } catch (e) { console.log('ERR', u, e.message); }
  }
}
