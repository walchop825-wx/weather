// Checks a few of the studio's numbers and words, not just that scenes draw: Oxford-comma lists, school days for the snow day predictor,
// the football season, key-file reading, blend weights by lead time, hourly precipitation totals, snow ranges, and Spanish sentences.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('Page error: ' + e.message));
await page.goto(pathToFileURL(resolve('index.html')).href);
await page.waitForTimeout(2500);
const fails = await page.evaluate(() => {
  const out = [], eq = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const d = s => new Date(s + 'T12:00');
  eq('Oxford comma, 3', jn3(['rain', 'mix', 'snow']), 'rain, mix, and snow');
  eq('Oxford comma, 2', jn3(['rain', 'snow']), 'rain and snow');
  eq('school: Tue before break', schoolOff(d('2026-12-22'), {}), null);
  eq('school: Christmas Eve', schoolOff(d('2026-12-24'), {}), 'Winter break');
  eq('school: New Year', schoolOff(d('2027-01-01'), {}), 'Winter break');
  eq('school: back Jan 4', schoolOff(d('2027-01-04'), {}), null);
  eq('school: Thanksgiving Friday', schoolOff(d('2026-11-27'), {}), 'Thanksgiving break');
  eq('school: MLK Day', schoolOff(d('2027-01-18'), {}), 'Martin Luther King Jr. Day');
  eq('school: Presidents Day', schoolOff(d('2027-02-15'), {}), 'Presidents Day');
  eq('school: Good Friday', schoolOff(d('2027-03-26'), {}), 'Easter break');
  eq('school: Memorial Day', schoolOff(d('2027-05-31'), {}), 'Memorial Day');
  eq('school: weekend', schoolOff(d('2027-01-09'), {}), 'Weekend');
  eq('school: typed day', schoolOff(d('2026-12-23'), { sdOff: '12/23' }), 'Day off');
  eq('school: typed range over New Year', schoolOff(d('2027-01-04'), { sdOff: '12/23-1/4' }), 'Day off');
  eq('school: breaks off', schoolOff(d('2026-12-24'), { sdHol: false }), null);
  eq('football: October', fbSeason(d('2026-10-02')), true);
  eq('football: Christmas', fbSeason(d('2026-12-25')), false);
  eq('key file: spaces and BOM', keyFromText('\uFEFF  abcDEF123456  \r\n'), 'abcDEF123456');
  eq('key file: rich text', keyFromText('{\\rtf1\\ansi x}'), '');
  eq('blend: HRRR after hour 36', bWt('gfs_hrrr', 'qpf', 40), 0);
  eq('blend: RRFS after hour 60', bWt('ncep_rrfs_conus', 'qpf', 61), 0);
  eq('blend: HGEFS rain', bWt('ncep_hgefs025_ensemble_mean', 'qpf', 10), 0);
  eq('blend: ECMWF later temps', BLEND_W.pat.l.ecmwf_ifs025, 3);
  if (typeof pSum === 'function') { const t0 = Date.UTC(2026, 11, 14, 5, 0); eq('hourly precip: special in the hour counted once', +pSum([[t0 + 53 * 60e3, .10], [t0 + 20 * 60e3, .05], [t0 + 113 * 60e3, .20]]).toFixed(2), .30); }
  eq('snow ranges', [0.05, 0.1, 1, 3, 6, 12, 18].map(snowIdx), [-1, 0, 1, 2, 3, 4, 5]);
  { const keep = JSON.stringify(FAV); FAV.types = []; FAV.scenes = []; eq('favorites: merge counts new only', [favMerge({ types: ['radar'], scenes: [{ id: 'fx', sc: { type: 'forecast7' } }] }), favMerge({ types: ['radar'], scenes: [{ id: 'fx', sc: { type: 'forecast7' } }] })], [2, 0]); Object.assign(FAV, JSON.parse(keep)); }
  { const mr = window.modelRange; window.modelRange = () => ({ lo: 0, hi: 2.1 }); eq('snow range: UP TO that repeats the chip is dropped', snowRangeTxt('harrisburg', 48, 2), null); window.modelRange = () => ({ lo: 0, hi: 3.9 }); eq('snow range: UP TO above the chip', snowRangeTxt('harrisburg', 48, 3), 'UP TO 4"'); window.modelRange = mr; }
  eq('FAA: metering in plain words', faaWhy('TM Initiatives:Metering:INDIVIDUAL RELEASES'), 'Departures released one at a time');
  eq('FAA: wind runway change', faaWhy('WX:Wind / Ry Config'), 'Wind forcing a runway change');
  const lang = show.settings.lang; show.settings.lang = 'es'; trMemo.clear();
  eq('Spanish: rain starting', tr('RAIN STARTING AROUND 7:15 PM'), 'LLUVIA DESDE ALREDEDOR DE LAS 7:15 PM');
  eq('Spanish: title', tr('FORECAST CONFIDENCE'), 'CONFIANZA DEL PRONÓSTICO');
  show.settings.lang = lang; trMemo.clear();
  return out;
});
errors.push(...fails);
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('All number checks passed.');
