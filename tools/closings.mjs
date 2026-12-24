// Relay for school and business closings: WGAL and abc27 (Harrisburg, Lancaster, York), WTAE (Pittsburgh),
// 28/22 News (Scranton, Wilkes-Barre), WFSB and WTNH (Connecticut).
// Station pages block browser requests from other sites, so this runs in GitHub Actions and writes slim JSON.
import fs from 'node:fs';
import { readPrev, young } from './keep.mjs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
const out = { at: new Date().toISOString(), sources: {}, items: [] };
const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); };
const clean = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, ' ').trim();

// Hearst stations embed the list in the page data as an escaped JSON string: closingsData: {head, closings:[...], total}
async function hearst(key, url, state) {
  try {
    const t = await get(url);
    const i = t.indexOf('closingsData');
    if (i < 0) throw new Error('no closingsData');
    const a = t.indexOf('closings\\":[', i);
    if (a < 0) throw new Error('no closings array');
    let j = a + 'closings\\":'.length, d = 0, k = j;
    for (; k < t.length; k++) { const c = t[k]; if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { d--; if (d === 0) { k++; break; } } }
    const raw = t.slice(j, k);
    const arr = JSON.parse(JSON.parse('"' + raw.replace(/\n/g, '\\n') + '"'));
    arr.forEach(x => {
      const loc = (x.locations || [])[0] || {};
      out.items.push({ n: clean(x.name), st: clean(x.closure && x.closure.status), type: x.type || '', state: loc.state || state, county: loc.county || '', upd: x.closure && x.closure.update_time || null, src: key });
    });
    out.sources[key] = { status: 'ok', count: arr.length };
  } catch (e) { out.sources[key] = { status: 'error', error: String(e.message || e).slice(0, 120) }; }
}
// Gray stations publish a plain table: <td class="orgname">Name</td> ... <td class="status">Closed</td>
async function gray(key, url, state) {
  try {
    const t = await get(url);
    const tds = [...t.matchAll(/<td[^>]*class="?(orgname|status|timestamp)"?[^>]*>([\s\S]*?)<\/td>/gi)];
    let cur = null, n = 0, upd = null;
    for (const m of tds) {
      const cls = m[1].toLowerCase(), v = clean(m[2]);
      if (cls === 'timestamp') { if (!cur) upd = v.replace(/^UPDATED\s*/i, ''); else cur.upd = v; continue; }
      if (cls === 'orgname') { cur = { n: v.replace(/:$/, ''), st: '', type: '', state, county: '', upd: null, src: key }; out.items.push(cur); n++; }
      else if (cls === 'status' && cur && !/no active records/i.test(v)) cur.st = cur.st ? cur.st + '; ' + v : v;
    }
    out.sources[key] = { status: 'ok', count: n, updated: upd };
  } catch (e) { out.sources[key] = { status: 'error', error: String(e.message || e).slice(0, 120) }; }
}
// Nexstar stations block their pages but serve the list from WordPress: /wp-json/nxd_app/v1/closings_alerts
async function nexstar(key, site, state) {
  try {
    const r = await fetch(`https://www.${site}/wp-json/nxd_app/v1/closings_alerts`, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const arr = await r.json();
    if (!Array.isArray(arr)) throw new Error('not a list');
    arr.forEach(x => out.items.push({ n: clean(x.content), st: [clean(x.status), clean(x.comments_line1)].filter(Boolean).join(' · '), type: x.category || '', state, county: clean(x.county), city: clean(x.city), upd: null, src: key }));
    out.sources[key] = { status: 'ok', count: arr.length };
  } catch (e) { out.sources[key] = { status: 'error', error: String(e.message || e).slice(0, 120) }; }
}
await hearst('wgal', 'https://www.wgal.com/weather/closings', 'PA');
await hearst('wtae', 'https://www.wtae.com/weather/closings', 'PA');
await nexstar('abc27', 'abc27.com', 'PA');
await nexstar('wbre', '2822news.com', 'PA');
await nexstar('wtnh', 'wtnh.com', 'CT');
await gray('wfsb', 'https://webpubcontent.gray.tv/wfsb/xml/WFSBclosings.html', 'CT');
// A station that failed keeps its last good list for up to 3 hours (closings change through the morning, and
// yesterday's must never carry into today), marked stale with that list's own time in sources[key].at
fs.mkdirSync('out', { recursive: true });
const prev = readPrev('out/closings.json');
for (const [key, S] of Object.entries(out.sources)) {
  if (S.status === 'ok') { S.at = out.at; continue; }
  const P = prev && prev.sources && prev.sources[key], pAt = P && (P.at || prev.at);
  if (P && P.status === 'ok' && young(pAt, 3 * 3600e3) && new Date(pAt).toDateString() === new Date().toDateString()) {
    const items = (prev.items || []).filter(x => x.src === key);
    out.items.push(...items);
    out.sources[key] = Object.assign({}, P, { at: pAt, stale: true, error: S.error, count: items.length });
  }
}
fs.writeFileSync('out/closings.json', JSON.stringify(out));
console.log(JSON.stringify(out.sources), out.items.length);
