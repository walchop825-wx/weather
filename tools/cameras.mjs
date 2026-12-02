// Traffic camera list for PA (511PA) and CT (CT Roads). Both sites serve their camera images with open CORS,
// so the studio loads the images itself; only the list needs relaying. The list changes rarely, so it is
// refreshed every 6 hours and copied forward from the data branch in between.
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });
const PREV = 'https://raw.githubusercontent.com/walchop825-wx/weather/data/cams.json';
try {
  const p = await (await fetch(PREV + '?t=' + Date.now())).json();
  if (p && p.cams && p.cams.length > 100 && Date.now() - Date.parse(p.at) < 6 * 3600e3) { fs.writeFileSync('out/cams.json', JSON.stringify(p)); console.log('cams: reused', p.cams.length); process.exit(0); }
} catch (e) {}
const SRC = [['PA', 'https://www.511pa.com'], ['CT', 'https://ctroads.org']];
const cams = [];
for (const [st, base] of SRC) {
  for (let start = 0; start < 5000; start += 100) {
    const q = encodeURIComponent(JSON.stringify({ columns: [], start, length: 100 }));
    let j;
    try { j = await (await fetch(`${base}/List/GetData/Cameras?query=${q}`, { headers: { 'User-Agent': 'weather graphics relay' } })).json(); } catch (e) { console.log(st, 'page failed', start, e.message); break; }
    for (const c of j.data || []) {
      const m = /POINT \(([-\d.]+) ([-\d.]+)\)/.exec(c.latLng?.geography?.wellKnownText || '');
      const im = (c.images || []).find(i => !i.disabled && !i.blocked);
      if (!m || !im) continue;
      cams.push({ s: st, id: c.id, n: (c.location || '').trim(), r: (c.roadway || '').trim(), lon: +(+m[1]).toFixed(5), lat: +(+m[2]).toFixed(5), img: base + im.imageUrl, d: (im.description || '').trim() });
    }
    if (!j.data || j.data.length < 100) break;
    await new Promise(r => setTimeout(r, 300));
  }
}
fs.writeFileSync('out/cams.json', JSON.stringify({ at: new Date().toISOString(), cams }));
console.log('cams:', cams.length);
