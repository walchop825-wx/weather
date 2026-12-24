// FAA NAS Status relay: ground stops, ground delay programs, arrival and departure delays and closures for U.S. airports.
// nasstatus.faa.gov sends no CORS header, so the studio reads this file from the data branch instead.
import fs from 'node:fs';
import { readPrev, keepLast } from './keep.mjs';
fs.mkdirSync('out', { recursive: true });
const UA = { 'User-Agent': 'Mozilla/5.0 (weather graphics relay)' };
const get = async (u, kind) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return kind === 'json' ? r.json() : r.text(); };
const tag = (s, n) => { const m = s.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`)); return m ? m[1].trim() : null; };
const all = (s, n) => [...s.matchAll(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'g'))].map(m => m[1]);
const prev = readPrev('out/faa.json');
const out = { at: new Date().toISOString(), status: 'ok', updated: null, airports: {} };
const A = k => out.airports[k] || (out.airports[k] = { id: k });
try {
  const x = await get('https://nasstatus.faa.gov/api/airport-status-information');
  out.updated = tag(x, 'Update_Time');
  for (const dt of all(x, 'Delay_type')) {
    const name = (tag(dt, 'Name') || '').toLowerCase();
    if (name.includes('ground stop')) for (const p of all(dt, 'Program')) { const a = A(tag(p, 'ARPT')); a.gs = { reason: tag(p, 'Reason'), end: tag(p, 'End_Time') }; }
    else if (name.includes('ground delay')) for (const p of all(dt, 'Ground_Delay')) { const a = A(tag(p, 'ARPT')); a.gdp = { reason: tag(p, 'Reason'), avg: tag(p, 'Avg'), max: tag(p, 'Max') }; }
    else if (name.includes('arrival/departure')) for (const p of all(dt, 'Delay')) { const a = A(tag(p, 'ARPT')); const reason = tag(p, 'Reason');
      for (const m of dt.length ? [...p.matchAll(/<Arrival_Departure Type="(\w+)">([\s\S]*?)<\/Arrival_Departure>/g)] : []) { const d = m[2]; a[m[1] === 'Arrival' ? 'arr' : 'dep'] = { reason, min: tag(d, 'Min'), max: tag(d, 'Max'), trend: tag(d, 'Trend') }; } }
    else if (name.includes('closure')) for (const p of all(dt, 'Airport')) { const reason = tag(p, 'Reason') || '';
      // Only full airport closures, not NOTAMs that close the field to some kinds of aircraft
      if (/AD AP CLSD/.test(reason) && !/CLSD TO /.test(reason)) { const a = A(tag(p, 'ARPT')); a.closed = { reason, start: tag(p, 'Start'), reopen: tag(p, 'Reopen') }; } }
  }
} catch (e) { out.status = 'error'; out.error = String(e.message || e).slice(0, 200); }
try {
  const ev = await get('https://nasstatus.faa.gov/api/airport-events', 'json');
  for (const e of ev) { const k = e.airportId; if (!k) continue;
    const meta = { name: e.airportLongName, lat: +e.latitude || null, lon: +e.longitude || null };
    if (out.airports[k]) Object.assign(out.airports[k], meta); else (out.names || (out.names = {}))[k] = meta;
    if (e.deicing && out.airports[k]) out.airports[k].deice = true;
    // Backup for anything the XML feed missed (its field names vary, so match loosely)
    const pick = (o, re) => { if (!o || typeof o !== 'object') return null; for (const [f, v] of Object.entries(o)) if (re.test(f) && v != null && typeof v !== 'object') return v; return null; };
    if (e.groundStop && !(out.airports[k] && out.airports[k].gs)) A(k).gs = { reason: pick(e.groundStop, /reason|impact/i), end: pick(e.groundStop, /end/i) };
    if (e.groundDelay && !(out.airports[k] && out.airports[k].gdp)) A(k).gdp = { reason: pick(e.groundDelay, /reason|impact/i), avg: pick(e.groundDelay, /avg|average/i), max: pick(e.groundDelay, /max/i) };
    for (const [f, key] of [['arrivalDelay', 'arr'], ['departureDelay', 'dep']]) { const d = e[f]; if (d && !(out.airports[k] && out.airports[k][key])) { const ad = d.arrivalDeparture || {}; A(k)[key] = { reason: d.reason || null, min: ad.min || null, max: ad.max || null, trend: ad.trend || d.trend || null }; } }
    if (out.airports[k]) Object.assign(out.airports[k], meta);
  }
  out.events = ev.length;
} catch (e) { out.eventsError = String(e.message || e).slice(0, 200); }
// The status feed failed: keep the last good file (its own `at`, so the airport scene reads NOT CURRENT after an hour)
if (out.status === 'error' && keepLast('out/faa.json', prev, out.error)) console.log('faa: kept last good file from', prev.at, '-', out.error);
else { fs.writeFileSync('out/faa.json', JSON.stringify(out)); console.log(JSON.stringify(out).slice(0, 1500)); }
