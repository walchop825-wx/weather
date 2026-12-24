// Relay for CT Roads traffic events. Runs in GitHub Actions with the CTROADS_KEY secret,
// writes a slim public JSON file (no key) that the studio reads from the `data` branch.
import fs from 'node:fs';
import { readPrev, keepLast } from './keep.mjs';
const key = process.env.CTROADS_KEY || '';
const out = { at: new Date().toISOString(), status: 'ok', events: [] };
let sample = [];
if (!key) { out.status = 'nokey'; }
else {
  try {
    const r = await fetch(`https://ctroads.org/api/v2/get/event?key=${encodeURIComponent(key)}&format=json`, { headers: { 'User-Agent': 'weather graphics relay' } });
    const t = await r.text();
    if (!r.ok) { out.status = 'error'; out.error = `HTTP ${r.status}: ${t.split(key).join('***').slice(0, 200)}`; }
    else {
      const j = JSON.parse(t); const L = Array.isArray(j) ? j : (j.events || j.Events || []);
      sample = L.slice(0, 6);
      const pick = (e, ...k) => { for (const x of k) if (e[x] != null && e[x] !== '') return e[x]; return null; };
      out.events = L.map(e => ({
        id: pick(e, 'ID', 'Id', 'id'), type: pick(e, 'EventType', 'eventType'), sub: pick(e, 'EventSubType', 'eventSubType'),
        road: pick(e, 'RoadwayName', 'roadwayName'), dir: pick(e, 'DirectionOfTravel', 'directionOfTravel'),
        desc: pick(e, 'Description', 'description'), lanes: pick(e, 'LanesAffected', 'lanesAffected'),
        full: !!pick(e, 'IsFullClosure', 'isFullClosure'), sev: pick(e, 'Severity', 'severity'),
        lat: pick(e, 'Latitude', 'latitude'), lon: pick(e, 'Longitude', 'longitude'),
        lat2: pick(e, 'LatitudeSecondary', 'latitudeSecondary'), lon2: pick(e, 'LongitudeSecondary', 'longitudeSecondary'),
        start: pick(e, 'StartDate', 'startDate', 'Reported', 'reported'), end: pick(e, 'PlannedEndDate', 'plannedEndDate'),
        upd: pick(e, 'LastUpdated', 'lastUpdated'), poly: pick(e, 'EncodedPolyline', 'encodedPolyline')
      })).filter(e => e.lat != null && e.lon != null);
    }
  } catch (e) { out.status = 'error'; out.error = String(e.message || e).split(key).join('***').slice(0, 200); }
}
fs.mkdirSync('out', { recursive: true });
const prev = readPrev('out/ct-traffic.json');
// A failed request keeps the last good events (and the last sample); a missing key is written as nokey
if (out.status === 'error' && keepLast('out/ct-traffic.json', prev, out.error)) console.log('ct-traffic: kept last good file from', prev.at, '-', out.error);
else {
  fs.writeFileSync('out/ct-traffic.json', JSON.stringify(out));
  if (out.status === 'ok' || !fs.existsSync('out/ct-traffic-sample.json')) fs.writeFileSync('out/ct-traffic-sample.json', JSON.stringify(sample, null, 1).split(key).join('***'));
  console.log(out.status, out.events.length, out.error || '');
}
