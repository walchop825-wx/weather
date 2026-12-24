// Traffic camera list for PA (511PA) and CT (CT Roads). Both sites serve their camera images with open CORS,
// so the studio loads the images itself; only the list needs relaying. The list changes rarely, so it is
// refreshed every 6 hours and copied forward from the data branch in between.
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });
const PREV = 'https://raw.githubusercontent.com/walchop825-wx/weather/data/cams.json';
// Both DOT sites sometimes block GitHub's runner addresses (CloudFront 403). A failed or short fetch never
// replaces a good list: the last good list is kept and its age shows in the studio.
let prev = null;
try {
  let p = null;
  try { p = JSON.parse(fs.readFileSync('prev-cams.json', 'utf8')); } catch (e) {}
  if (!p || !p.cams || !p.cams.length) p = await (await fetch(PREV + '?t=' + Date.now(), { signal: AbortSignal.timeout(15000) })).json();
  // Last resort: the snapshot kept in the repository (tools/cams-fallback.json), so a blocked run never leaves the studio with no cameras
  if (!p || !p.cams || p.cams.length < 100) { try { p = JSON.parse(fs.readFileSync('tools/cams-fallback.json', 'utf8')); } catch (e) {} }
  if (p && p.cams && p.cams.length > 100) prev = p;
  // st: when each state's list was last fetched (older files have only `at`); reuse only while both are under 6 hours
  const age = st => Date.now() - Date.parse((p.st && p.st[st]) || p.at);
  if (prev && age('PA') < 6 * 3600e3 && age('CT') < 6 * 3600e3) { fs.writeFileSync('out/cams.json', JSON.stringify(p)); console.log('cams: reused', p.cams.length); process.exit(0); }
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
const per = st => cams.filter(c => c.s === st).length;
if (prev && (per('PA') < 100 || per('CT') < 50)) {
  // Keep each state's last good cameras when this run could not reach that site
  const keep = st => (per(st) < (st === 'PA' ? 100 : 50) ? prev.cams.filter(c => c.s === st) : cams.filter(c => c.s === st));
  const merged = [...keep('PA'), ...keep('CT')], now = new Date().toISOString();
  // Each state's own time: a kept state keeps its old time, a fetched one gets now. `at` is when the list last got
  // fresh cameras (the newer of the two); the 6-hour reuse check reads st, so the failed state is retried next pass.
  const st = {}; for (const s0 of ['PA', 'CT']) st[s0] = per(s0) < (s0 === 'PA' ? 100 : 50) ? ((prev.st && prev.st[s0]) || prev.at) : now;
  fs.writeFileSync('out/cams.json', JSON.stringify({ at: [st.PA, st.CT].sort()[1], st, tried: now, cams: merged }));
  console.log('cams: kept last good list', merged.length, '(this run got PA', per('PA'), 'CT', per('CT') + ')');
} else if (cams.length < 100) {
  console.log('cams: too few cameras and no last good list; leaving out/cams.json alone', cams.length);
} else {
  const now = new Date().toISOString();
  fs.writeFileSync('out/cams.json', JSON.stringify({ at: now, st: { PA: now, CT: now }, cams }));
  console.log('cams:', cams.length);
}
