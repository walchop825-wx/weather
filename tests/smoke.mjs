// Loads the studio in headless Chromium, renders every scene type, and fails on any script error.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

import { readFileSync } from 'node:fs';
// Two functions with the same name silently replace each other in one script; this has broken features before.
const dupes = Object.entries((readFileSync('index.html', 'utf8').match(/function [A-Za-z_$][\w$]*\(/g) || []).reduce((m, f) => (m[f] = (m[f] || 0) + 1, m), {})).filter(([, n]) => n > 1).map(([f]) => f);
if (dupes.length) { console.error('Duplicate function names: ' + dupes.join(', ')); process.exit(1); }
const url = pathToFileURL(resolve('index.html')).href;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on('pageerror', e => errors.push('Page error: ' + e.message));
await page.goto(url);
await page.waitForTimeout(3000);

const result = await page.evaluate(() => {
  const out = [];
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const extra = { rail: [{}, { src: 'routes' }, { src: 'septa' }], climo: [{}, { src: 'streaks' }, { src: 'freeze' }], futuremap: [{ v: 'temp' }, { v: 'rain' }, { v: 'snow' }, { v: 'ptype' }, { v: 'wind' }], forecast7: [{}, { mode: 'custom' }], quake: [{}, { region: 'us', feature: 'latest', period: 'month' }], aurora: [{}], smoke: [{}, { loop: true }], holtravel: [{}, { day: '2' }], trend: [{}, { tVar: 'rain' }], seasonal: [{}, { sWhat: 'precip', sMonth: '1' }], history: [{}, { hDate: '12/25' }], garden: [{}], wxmap: ['change','dew','aqi','freeze','snowprob','departure','gusts','outage','cape','vis','clouds','uv','snowdepth','soil','wind','fwind'].map(k => ({ kind: k })), radar: [{}, { cells: true }, { product: 'none' }, { product: 'sitecc' }, { product: 'sitehca' }, { product: 'siteref', split: '4', autoMarks: true, tracks: [{ id: 't1', lon: -76.88, lat: 40.27, dir: 70, mph: 35, t0: Date.now(), mins: 60 }] }, { product: 'siteref', split: '2', tracks: [{ id: 't2', lon: -76.88, lat: 40.27, dir: 70, mph: 35, t0: Date.now(), mins: 60 }] }], roads: [{}, { region: 'paonly' }, { region: 'ct' }], outages: [{}, { region: 'ct' }], briefing: Object.keys(BRF_PRESETS).map(k => ({ preset: k })).concat([{ bmap: 'radar' }, { bmap: 'snow' }, { loop: true }, { bmap: 'spc1' }, { bmap: 'ero2' }, { bmap: 'wssi13' }, { bmap: 'qpf' }, { bmap: 'nhc' }]) };
  // every scene in both graphics looks
  for (const look of ['studio', 'flat']) { show.settings.look = look;
  for (const type of Object.keys(TYPE_NAMES)) {
    for (const o of (extra[type] || [{}])) {
      for (const t of [0.4, 2, 99]) {
        try { const sc = newScene(type, Object.assign({ region: 'pa', city: 'harrisburg' }, o)); if (sc.mode === 'custom') sc.custom = customFromModel(sc); renderScene(g, sc, t, {}); drawChrome(g, t); }
        catch (e) { out.push(`${look} ${type} ${JSON.stringify(o)} at ${t}s: ${e.message}`); }
      }
    }
  }
  }
  show.settings.look = 'studio';
  try { show.scenes.forEach((s, i) => { goTo(i); renderInspector(); }); } catch (e) { out.push('Scene panel: ' + e.message); }
  // the refresh city lists must handle every scene type
  try { const saved = show.scenes; show.scenes = Object.keys(TYPE_NAMES).map(t => newScene(t, { region: 'pa', city: 'harrisburg' })); for (const f of ['usedCities', 'hotCities', 'modelCities', 'omCities', 'xNeed']) if (typeof window[f] === 'function' || typeof eval(f) === 'function') eval(f)(); show.scenes = saved; } catch (e) { out.push('City lists: ' + e.message); }
  return out;
});
errors.push(...result);
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('All scene types rendered without errors.');
