// Relay for Eversource Connecticut outages by town. Eversource's outage map files block
// browser requests from other sites, so this runs in GitHub Actions and writes a slim JSON file.
import fs from 'node:fs';
import { readPrev, keepLast } from './keep.mjs';
const UA = 'Mozilla/5.0 (weather graphics relay)';
const B = 'https://outagemap.eversource.com/resources/data/external/interval_generation_data/';
const out = { at: new Date().toISOString(), status: 'ok', source: 'Eversource', towns: [] };
try {
  const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (!r.ok) throw new Error(`HTTP ${r.status} ${u.split('/').pop()}`); return r.json(); };
  const dir = (await get(B + 'metadata.json')).directory;
  const sum = await get(`${B}${dir}/data.json`);
  const rep = await get(`${B}${dir}/report_conn.json`);
  out.generated = sum?.summaryFileData?.date_generated || null;
  const walk = (n, acc) => { if (!n) return; if (n.areas && n.areas.length) n.areas.forEach(c => walk(c, acc)); else if (n.area_name) acc.push(n); };
  const leaves = []; (rep?.file_data?.areas || []).forEach(a => walk(a, leaves));
  out.towns = leaves.map(n => ({ n: String(n.area_name).trim(), a: +(n.cust_a?.val || 0), s: +(n.cust_s || 0), m: !!n.cust_a?.masked }));
  if (!out.towns.length) throw new Error('no towns');
} catch (e) { out.status = 'error'; out.error = String(e.message || e).slice(0, 200); }
fs.mkdirSync('out', { recursive: true });
const prev = readPrev('out/ct-outages.json');
if (out.status === 'error' && keepLast('out/ct-outages.json', prev, out.error)) console.log('ct-outages: kept last good file from', prev.at, '-', out.error);
else { fs.writeFileSync('out/ct-outages.json', JSON.stringify(out)); console.log(out.status, out.towns.length, out.error || ''); }
