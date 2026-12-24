// Train status relay: Amtrak (through the public Amtraker feed) for stations in PA, NJ, NY, CT, MA, RI, DE and MD,
// and SEPTA Regional Rail. SEPTA sends no CORS header and the Amtrak feed is about 1 MB, so the relay trims both.
import fs from 'node:fs';
import { readPrev, young } from './keep.mjs';
fs.mkdirSync('out', { recursive: true });
const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'weather graphics relay' }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return r.json(); };
const STN = ['HAR','MID','ELT','MJY','LNC','PAR','EXT','DOW','PAO','ARD','PHL','PHN','CWH','TRE','PJC','NBK','MET','NWK','NYP','PGH','GNB','LAT','JST','ATN','TYR','HGD','LEW',
  'NRO','STM','BRP','NHV','WFD','MDN','BER','HFD','WND','WNL','SPG','OSB','NLC','MYS','WLY','KIN','PVD','RTE','BBY','BOS','WIL','NRK','ABE','BAL','BWI','WAS'];
const out = { at: new Date().toISOString(), amtrak: { status: 'ok', stations: {}, routes: {} }, septa: { status: 'ok', lines: {}, alerts: [] } };
const now = Date.now(), lateMin = (sch, est) => sch && est ? Math.round((Date.parse(est) - Date.parse(sch)) / 60e3) : null;
try {
  const all = await get('https://api-v3.amtraker.com/v3/trains');
  for (const list of Object.values(all)) for (const t of list) {
    const st = t.stations || []; if (!st.length) continue;
    const dest = st[st.length - 1].name, orig = st[0].name;
    // Route summary: how late each train is at its last reported stop
    const last = [...st].reverse().find(s => s.status === 'Departed' || s.status === 'Station');
    const L = last ? lateMin(last.schDep || last.schArr, last.dep || last.arr) : null;
    if (st.some(s => STN.includes(s.code)) && t.trainState !== 'Predeparture' && last) {
      const R = out.amtrak.routes[t.routeName] || (out.amtrak.routes[t.routeName] = { n: 0, late: 0, max: 0 });
      R.n++; if (L > 0) R.late++; R.max = Math.max(R.max, L || 0);
    }
    for (const s of st) {
      if (!STN.includes(s.code)) continue;
      const sch = s.schDep || s.schArr, est = s.dep || s.arr || sch; if (!sch) continue;
      const tm = Date.parse(est); if (tm < now - 20 * 60e3 || tm > now + 8 * 3600e3) continue;
      (out.amtrak.stations[s.code] || (out.amtrak.stations[s.code] = { name: s.name, trains: [] })).trains.push({
        num: t.trainNum, route: t.routeName, to: dest, from: orig, sch, est, late: lateMin(sch, est), st: s.status, last: s.code === st[st.length - 1].code
      });
    }
  }
  for (const v of Object.values(out.amtrak.stations)) v.trains.sort((a, b) => Date.parse(a.est) - Date.parse(b.est));
} catch (e) { out.amtrak.status = 'error'; out.amtrak.error = String(e.message || e).slice(0, 200); }
try {
  const tv = await get('https://www3.septa.org/api/TrainView/index.php');
  for (const t of tv) { const ln = t.line || 'Other'; const L = out.septa.lines[ln] || (out.septa.lines[ln] = { n: 0, late: 0, max: 0, trains: [] });
    L.n++; const raw = +t.late || 0; const lt = raw >= 900 ? null : raw; /* SEPTA reports 999 when a train is not tracking */ if (lt >= 5) L.late++; if (lt != null) L.max = Math.max(L.max, lt); L.trains.push({ no: t.trainno, to: t.dest, late: lt, next: t.nextstop }); }
  for (const L of Object.values(out.septa.lines)) L.trains = L.trains.sort((a, b) => (b.late ?? -1) - (a.late ?? -1)).slice(0, 4);
} catch (e) { out.septa.status = 'error'; out.septa.error = String(e.message || e).slice(0, 200); }
try {
  const al = await get('https://www3.septa.org/api/Alerts/index.php');
  out.septa.alerts = al.filter(a => /^rr_route/.test(a.route_id || '') && (a.isdelays === 'Y' || a.issuspended === 'Y' || a.isSnow === 'Y' || (a.alert || '').trim()))
    .map(a => ({ line: a.route_name, delays: a.isdelays === 'Y', suspended: a.issuspended === 'Y', snow: a.isSnow === 'Y', text: (a.alert || a.advisory || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240) }));
} catch (e) { out.septa.alertsError = String(e.message || e).slice(0, 200); }
// A part that failed keeps its last good data (with that data's own time) for up to 3 hours, since the train list
// only covers the hours around the time it was made. The file's `at` is the older part's time, so UPDATED never reads fresher than the data.
const prev = readPrev('out/rail.json'), stamp = out.at;
for (const k of ['amtrak', 'septa']) {
  out[k].at = stamp;
  const P = prev && prev[k], pAt = P && (P.at || prev.at);
  if (out[k].status === 'error' && P && P.status === 'ok' && young(pAt, 3 * 3600e3)) out[k] = Object.assign({}, P, { at: pAt, stale: true, error: out[k].error });
}
if (out.septa.alertsError && prev && prev.septa && prev.septa.alerts && young(prev.septa.at || prev.at, 3 * 3600e3)) out.septa.alerts = prev.septa.alerts;
out.at = [out.amtrak.at, out.septa.at].sort()[0];
if (out.amtrak.status === 'error' && out.septa.status === 'error') out.at = stamp;
fs.writeFileSync('out/rail.json', JSON.stringify(out));
console.log('rail:', out.amtrak.status + (out.amtrak.stale ? ' (kept)' : ''), Object.keys(out.amtrak.stations).length, 'stations;', 'septa', out.septa.status + (out.septa.stale ? ' (kept)' : ''), Object.keys(out.septa.lines).length, 'lines');
