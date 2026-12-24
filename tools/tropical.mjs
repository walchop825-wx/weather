// Spaghetti tracks: NHC ATCF a-decks for active storms (Atlantic, East and Central Pacific) -> tracks.json.
// Keeps the newest run of each guidance model. Set TROP_TEST=al092025 to build from an archived storm.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { readPrev, young } from './keep.mjs';
fs.mkdirSync('out', { recursive: true });
const UA = { headers: { 'User-Agent': 'weather graphics relay' } };
const AIDS = { OFCL: 'NHC official', AVNO: 'GFS', EMXI: 'European', EMX: 'European', CMC: 'Canadian', UKX: 'UK Met', UKM: 'UK Met', NVGM: 'Navy', HFSA: 'HAFS-A', HFSB: 'HAFS-B', HWRF: 'HWRF', HMON: 'HMON', TVCN: 'Consensus', AEMN: 'GFS ensemble mean', CLP5: 'Climatology', BAMM: 'Beta-advection', LBAR: 'LBAR' };
const out = { at: new Date().toISOString(), storms: [] };
const test = process.env.TROP_TEST;
let files = [];
if (test) files = [`https://ftp.nhc.noaa.gov/atcf/archive/${test.slice(-4)}/a${test}.dat.gz`];
else {
  const idx = await (await fetch('https://ftp.nhc.noaa.gov/atcf/aid_public/', UA)).text();
  const now = Date.now();
  for (const m of idx.matchAll(/href="(a(al|ep|cp)(\d\d)(\d{4})\.dat\.gz)"[^\n]*?(\d{4}-\d\d-\d\d \d\d:\d\d)/g)) {
    if (+m[3] >= 80) continue; // skip invests and test storms
    if (now - Date.parse(m[5].replace(' ', 'T') + 'Z') < 36 * 3600e3) files.push('https://ftp.nhc.noaa.gov/atcf/aid_public/' + m[1]);
  }
}
let names = {};
try { const cs = await (await fetch('https://www.nhc.noaa.gov/CurrentStorms.json', UA)).json(); for (const s of cs.activeStorms || []) names[s.id.toLowerCase()] = s.name + (s.classification ? ' (' + s.classification + ')' : ''); } catch (e) {}
const ll = (s) => { const v = parseInt(s, 10) / 10; return /[SW]$/.test(s.trim()) ? -v : v; };
for (const f of files) {
  try {
    const txt = zlib.gunzipSync(Buffer.from(await (await fetch(f, UA)).arrayBuffer())).toString();
    const id = /a(\w{8})\.dat/.exec(f)[1];
    const runs = {};
    for (const line of txt.split('\n')) {
      const c = line.split(',').map(x => x.trim()); if (c.length < 9) continue;
      const tech = c[4]; if (!AIDS[tech]) continue;
      const init = c[2], tau = +c[5], lat = ll(c[6]), lon = ll(c[7]), v = +c[8] || null;
      if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0)) continue;
      const R = runs[tech] || (runs[tech] = {}); (R[init] || (R[init] = {}))[tau] = [tau, lat, lon, v];
    }
    const aids = {}; let latest = '';
    for (const [tech, R] of Object.entries(runs)) { const init = Object.keys(R).sort().pop(); if (init > latest) latest = init; aids[tech] = { init, pts: Object.values(R[init]).sort((a, b) => a[0] - b[0]) }; }
    // keep only runs within 18 h of the newest
    const ms = s => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10));
    for (const t in aids) if (ms(latest) - ms(aids[t].init) > 18 * 3600e3 || aids[t].pts.length < 3) delete aids[t];
    if (Object.keys(aids).length) out.storms.push({ id, name: names[id] || id.toUpperCase(), latest, aids, labels: Object.fromEntries(Object.keys(aids).map(t => [t, AIDS[t]])) });
  } catch (e) {
    console.log('tropical', f, e.message);
    // keep this storm's last good tracks (up to 12 hours) rather than dropping it from the file
    const id = (/a(\w{8})\.dat/.exec(f) || [])[1], P = readPrev('out/tracks.json');
    const old = P && (P.storms || []).find(x => x.id === id), since = old && (old.since || P.at);
    if (old && young(since, 12 * 3600e3)) out.storms.push(Object.assign({}, old, { stale: true, since }));
  }
}
fs.writeFileSync('out/tracks.json', JSON.stringify(out));
console.log('tropical storms:', out.storms.length);
