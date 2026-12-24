// Upcoming rocket launches from The Space Devs Launch Library 2 (free tier allows 15 calls an hour),
// so the list is fetched at most every 30 minutes and copied forward from the data branch in between.
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });
const PREV = 'https://raw.githubusercontent.com/walchop825-wx/weather/data/launches.json';
// Last file: out/ (seeded from the data branch by relay-cycle.sh), else raw.githubusercontent.com
let prev = null;
try { prev = JSON.parse(fs.readFileSync('out/launches.json', 'utf8')); } catch (e) {}
if (!prev || !prev.launches) try { prev = await (await fetch(PREV + '?t=' + Date.now(), { signal: AbortSignal.timeout(15000) })).json(); } catch (e) {}
if (prev && prev.launches && !prev.stale && Date.now() - Date.parse(prev.at) < 30 * 60e3) { fs.writeFileSync('out/launches.json', JSON.stringify(prev)); console.log('launches: reused'); process.exit(0); }
try {
  const r = await fetch('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=12&mode=normal&hide_recent_previous=true', { headers: { 'User-Agent': 'weather graphics relay' }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  const launches = (j.results || []).map(l => ({
    id: l.id, name: l.name, rocket: l.rocket && l.rocket.configuration && l.rocket.configuration.name, mission: l.mission && l.mission.name,
    provider: l.launch_service_provider && l.launch_service_provider.name, net: l.net, ws: l.window_start, we: l.window_end,
    prec: l.net_precision && l.net_precision.abbrev, status: l.status && l.status.abbrev, statusName: l.status && l.status.name, wx: l.probability ?? null,
    pad: l.pad && l.pad.name, loc: l.pad && l.pad.location && l.pad.location.name, lat: l.pad && +l.pad.latitude, lon: l.pad && +l.pad.longitude, crew: /crew|human/i.test((l.mission && l.mission.type) || '')
  }));
  fs.writeFileSync('out/launches.json', JSON.stringify({ at: new Date().toISOString(), status: 'ok', launches }));
  console.log('launches:', launches.length);
} catch (e) {
  if (prev && prev.launches) { prev.stale = true; prev.error = String(e.message || e).slice(0, 200); prev.tried = new Date().toISOString(); fs.writeFileSync('out/launches.json', JSON.stringify(prev)); }
  console.log('launches error', e.message);
}
