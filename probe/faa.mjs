// FAA NAS Status relay: ground stops, ground delay programs, arrival and departure delays and closures for U.S. airports.
// nasstatus.faa.gov sends no CORS header, so the studio reads this file from the data branch instead.
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });
const UA = { 'User-Agent': 'Mozilla/5.0 (weather graphics relay)' };
const get = async (u, kind) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return kind === 'json' ? r.json() : r.text(); };
const tag = (s, n) => { const m = s.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`)); return m ? m[1].trim() : null; };
const all = (s, n) => [...s.matchAll(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'g'))].map(m => m[1]);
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
    if (e.groundStop && !A(k).gs) A(k).gs = { reason: e.groundStop.impactingCondition || e.groundStop.reason || null, end: e.groundStop.endTime || null, raw: 1 };
    if (e.groundDelay && !A(k).gdp) A(k).gdp = { reason: e.groundDelay.impactingCondition || e.groundDelay.reason || null, avg: e.groundDelay.avgDelay ?? null, max: e.groundDelay.maxDelay ?? null, raw: 1 };
    if (out.airports[k]) Object.assign(out.airports[k], meta);
  }
  out.events = ev.length;
  fs.writeFileSync('out/faa-events-sample.json', JSON.stringify(ev.filter(e => e.groundStop || e.groundDelay || e.arrivalDelay || e.departureDelay).slice(0, 4)));
} catch (e) { out.eventsError = String(e.message || e).slice(0, 200); }
fs.writeFileSync('out/faa.json', JSON.stringify(out));
console.log(JSON.stringify(out).slice(0, 1500));
