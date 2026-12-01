// Relay for school and business closings: WGAL (Harrisburg, Lancaster, York), WTAE (Pittsburgh) and WFSB (Connecticut).
// Station pages block browser requests from other sites, so this runs in GitHub Actions and writes slim JSON.
import fs from 'node:fs';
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
await hearst('wgal', 'https://www.wgal.com/weather/closings', 'PA');
await hearst('wtae', 'https://www.wtae.com/weather/closings', 'PA');
await gray('wfsb', 'https://webpubcontent.gray.tv/wfsb/xml/WFSBclosings.html', 'CT');
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/closings.json', JSON.stringify(out));
console.log(JSON.stringify(out.sources), out.items.length);
