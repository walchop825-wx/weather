// Checks a few of the studio's numbers and words, not just that scenes draw: Oxford-comma lists, school days for the snow day predictor,
// the football season, key-file reading, blend weights by lead time, hourly precipitation totals, snow ranges, Spanish sentences, wind chill and frostbite,
// black ice, the changeover rule and hour, the forecast change headline, river flood categories and crests, and scene suggestions.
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
  eq('blend: RRFS after hour 48', bWt('ncep_rrfs_conus', 'qpf', 49), 0);
  if (typeof OMQ === 'object') eq('Open-Meteo: 3 requests at once', OMQ.max, 3);
  eq('snow: .96 reads 1"', fmtSnow(.96), '1"');
  eq('snow: .94 reads .9"', fmtSnow(.94), '.9"');
  if (typeof layerBudget === 'function') eq('map layers: budget set', layerBudget() >= 128 * 1048576, true);
  eq('blend: RRFS rain first 48 h', BLEND_W.qpf.s.ncep_rrfs_conus, 1);
  eq('blend: HRDPS rain first 48 h', BLEND_W.qpf.s.gem_hrdps_continental, 2.5);
  eq('blend: HGEFS rain', bWt('ncep_hgefs025_ensemble_mean', 'qpf', 10), 0);
  eq('blend: ECMWF later temps', BLEND_W.pat.l.ecmwf_ifs025, 3);
  if (typeof pSum === 'function') { const t0 = Date.UTC(2026, 11, 14, 5, 0); eq('hourly precip: special in the hour counted once', +pSum([[t0 + 53 * 60e3, .10], [t0 + 20 * 60e3, .05], [t0 + 113 * 60e3, .20]]).toFixed(2), .30); }
  /* Build 512: heat index, record watch flags, snow type and shoveling, and moon phases (Meeus, against the Naval Observatory's 2027 times) */
  eq('heat index', [Math.round(hiNWS(90, 50)), Math.round(hiNWS(100, 40)), hiNWS(75, 90)], [95, 109, 75]);
  { const r = { hi: { v: 60, y: 1998 }, lo: { v: 2, y: 1934 }, wlo: { v: 44, y: 2007 }, chi: { v: 15, y: 1981 } };
    eq('record watch flags', [rwFlags(58, 30, r).map(f => f.key + f.gap), rwFlags(61, 30, r).map(f => f.key + f.gap), rwFlags(40, 4, r).map(f => f.key + f.gap), rwFlags(45, 30, r).length, rwFlags(16, 45, r).map(f => f.key + f.gap)], [['hi-2'], ['hi1'], ['lo-2'], 0, ['wlo1', 'chi-1']]); }
  eq('snow type', [sxType(7), sxType(10), sxType(13), sxType(14), sxRisk(.1), sxRisk(.3), sxRisk(.7), sxRisk(1.2)], ['wet', 'avg', 'avg', 'dry', 0, 1, 2, 3]);
  eq('driveway weight', [sxLb(.3), sxLb(1.1)], ['950 LB', '1.7 TONS']);
  { const iso = d => d.toISOString().slice(0, 16); const at = (y, m, q) => skPhaseTimes(Date.UTC(y, m, 1), Date.UTC(y, m + 1, 1), q).map(iso);
    eq('moon phases 2027 (USNO)', [at(2027, 0, .5), at(2027, 0, 0), at(2027, 0, .25), at(2027, 0, .75), at(2027, 2, .5), at(2027, 3, .5), at(2027, 4, .5)], [['2027-01-22T12:17'], ['2027-01-07T20:24'], ['2027-01-15T20:34'], ['2027-01-29T10:55'], ['2027-03-22T10:44'], ['2027-04-20T22:27'], ['2027-05-20T10:59']]);
    const F = skFulls(2027).filter(x => x.d.getFullYear() === 2027).map(x => x.name); eq('full moon names 2027', [F[0], F[8], F[9], F[11]], ['Wolf Moon', 'Harvest Moon', "Hunter's Moon", 'Cold Moon']); }
  eq('meteor shower after New Year', skShower(new Date(2027, 0, 2, 12)).name, 'Quadrantids');
  /* Build 453: wind chill (NWS 2001 formula), frostbite bands, black ice, the changeover rule and hour, and the forecast change headline */
  eq('wind chill: 0° and 15 mph', Math.round(wcNWS(0, 15)), -19);
  eq('wind chill: -10° and 20 mph', Math.round(wcNWS(-10, 20)), -35);
  eq('wind chill: calm or warm', [wcNWS(40, 2), wcNWS(55, 20)], [40, 55]);
  eq('frostbite bands', [-17, -18, -34, -35, -47, -48].map(frostMin), [null, 30, 30, 10, 10, 5]);
  eq('black ice', [csIce([35, 34, 33, 31], [.05, 0, 0, 0], 3), csIce([35, 34, 33, 31], [0, 0, 0, 0], 3), csIce([36, 30], [0, 0], 1), csIce([40, 40, 30], [.2, 0, 0], 2)], [true, false, false, true]);
  eq('changeover type', [coType(38, 30, 61, .1, 80), coType(34, 28, null, .05, null), coType(35, 33, 61, .05, 90), coType(31, 30, 66, .05, 90), coType(40, 30, 3, 0, 10), coType(30, 20, 71, null, 80)], ['rain', 'snow', 'mix', 'ice', 'dry', 'snow']);
  eq('changeover hour', coChanges(['dry', 'rain', 'rain', 'mix', 'snow', 'snow', 'snow']).changes, [{ i: 4, from: 'rain', to: 'snow' }]);
  eq('changeover through mix', coChanges(['rain', 'mix', 'mix', 'snow', 'snow']).changes.map(c => c.to + c.i), ['mix1', 'snow3']);
  eq('changeover: one mix hour is not a change', coChanges(['rain', 'mix', 'rain', 'rain']).changes, []);
  { const col = a => a.map(([z, t]) => ({ z, t }));
    const zr = col([[0, 30], [1500, 28], [4000, 38], [7000, 36], [9000, 26], [13000, 15]]), sleet = col([[0, 24], [1500, 22], [3000, 20], [5000, 37], [7000, 30], [12000, 15]]),
      cold = col([[0, 31], [2000, 25], [6000, 18], [12000, 5]]), warmAloft = col([[0, 34], [1200, 31], [3500, 40], [7000, 30], [12000, 15]]), warmLow = col([[0, 36], [1500, 33], [4000, 26], [12000, 10]]);
    eq('changeover sounding', [coSndType('snow', zr), coSndType('snow', sleet), coSndType('snow', cold), coSndType('snow', warmAloft), coSndType('snow', warmLow), coSndType('dry', zr), coSndType('rain', null)], ['ice', 'ice', 'snow', 'rain', 'snow', 'dry', 'rain']); }
  { const T0 = +new Date(2027, 0, 4), B = [...Array(72)].map((_, i) => { const h = i % 24; return h >= 7 && h <= 19 ? 40 : 25 }), D = [{ date: new Date(2027, 0, 5), hi: 47, lo: 27 }, { date: new Date(2027, 0, 6), hi: 41, lo: 10 }], now = +new Date(2027, 0, 4, 12);
    const g = fcGapCalc(D, B, T0, { now }).map(x => [x.x, x.nws, x.blend, x.gap]);
    eq('NWS vs models: 5° or more over the NWS hours, 10+ model hours needed', [JSON.stringify(g), fcGapCalc(D, B, T0, { now, skip: { '2027-01-05': 1 } }).length], [JSON.stringify([['hi', 47, 40, 7]]), 0]);
    const Dn = D.map(d => Object.assign({}, d, { date: new Date(+d.date + 12 * 3600e3) }));
    eq('NWS vs models: days stored at noon read the same hours', JSON.stringify(fcGapCalc(Dn, B, T0, { now }).map(x => [x.x, x.nws, x.blend, x.gap])), JSON.stringify([['hi', 47, 40, 7]]));
    eq('NWS vs models: wording', fcGapTxt([{ date: new Date(2027, 0, 5), x: 'hi', nws: 47, blend: 40, gap: 7 }, { date: new Date(2027, 0, 5), x: 'lo', nws: 20, blend: 28, gap: -8 }, { date: new Date(2027, 0, 7), x: 'hi', nws: 50, blend: 44, gap: 6 }]), 'Tue high NWS 47°, models 40°; Tue night low NWS 20°, models 28°; and Thu high NWS 50°, models 44°'); }
  { const S = { precip: [0, .1, .1, .1, .1], temp: [30, 30, 36, 30, 30], t925: [36, 36, 38, 24, 36], t850: [39, 39, 40, 20, 33], t700: [26, 26, 26, 10, 20] };
    eq('future ice: freezing rain 60% of the liquid, sleet and freezing rain half that', iceArr(S).map(v => +v.toFixed(3)), [0, .06, 0, 0, .03]);
    eq('future ice: no temperatures aloft, no ice', iceArr({ precip: [.1], temp: [30] }), null);
    const c = { lon: -77.35, lat: 40.2, kt: 30, drct: 240, t: Date.now(), hail: 1.25, meso: 6, top: 41, posh: 60 };
    eq('storm card rows', stormCard(c, null).rows.slice(0, 4).map(r => r.join(': ')), ['HAIL: UP TO 1.25"', 'ROTATION: DETECTED', 'STORM TOP: 41,000 FT', 'MOVING: NE AT 35 MPH']); }
  eq('changeover column', [coCol(['rain', 'snow', 'snow']), coCol(['rain', 'snow']), coCol(['dry', 'ice', 'rain']), coCol(['dry', 'dry'])], ['snow', 'snow', 'ice', 'dry']);
  { const now = new Date(2026, 11, 24, 15); eq('changeover times', [coWhen(new Date(2026, 11, 24, 22), now), coWhen(new Date(2026, 11, 25, 2), now), coWhen(new Date(2026, 11, 26, 0), now), coWhen(new Date(2026, 11, 25, 14), now)], ['10 PM', '2 AM', 'FRI MIDNIGHT', 'FRI 2 PM']);
    eq('forecast change headline', fcHead(fcDiff([{ date: new Date(2026, 11, 25, 12), hi: 38, lo: 25, pop: 20, snow: 0, code: 3 }], [['2026-12-25', 44, 27, 20, 0, 0]]), 'SINCE YESTERDAY', {}, now), 'CHRISTMAS HIGH DOWN 6° SINCE YESTERDAY');
    eq('forecast change: snow added', fcHead(fcDiff([{ date: new Date(2026, 11, 26, 12), hi: 30, lo: 20, pop: 70, snow: 2, code: 73 }], [['2026-12-26', 31, 20, 60, 0, 0]]), 'SINCE YESTERDAY', {}, now), 'SNOW ADDED FOR SATURDAY: 1–3"');
    eq('forecast change: little change', fcHead(fcDiff([{ date: new Date(2026, 11, 27, 12), hi: 30, lo: 20, pop: 70, snow: 0, code: 3 }], [['2026-12-27', 31, 21, 60, 0, 0]]), 'SINCE MONDAY', {}, now), 'LITTLE CHANGE SINCE MONDAY');
    eq('forecast change: saved day', fcSince({ '2026-12-21': [], '2026-12-22': [], '2026-12-24': [] }, 1, now), '2026-12-22'); }
  /* Build 454: river flood categories, crest, trend, and headline; scene suggestions from injected forecasts and alerts; the pre-show check */
  { const C = { action: 11, minor: 17, moderate: 20, major: 23 }, at = (h, v) => ({ t: new Date(2026, 11, 24, 15 + h), v });
    eq('river: flood categories', [10.9, 11, 17.2, 20, 23.5].map(v => rfCat(v, C)), ['none', 'action', 'minor', 'moderate', 'major']);
    eq('river: no action stage set', rfCat(15, { action: null, minor: 14, moderate: null, major: null }), 'minor');
    eq('river: missing readings dropped', rfSeries({ data: [{ validTime: '2026-12-24T12:00:00Z', primary: -999 }, { validTime: '2026-12-24T13:00:00Z', primary: 3.2 }] }).map(p => p.v), [3.2]);
    eq('river: crest ahead', rfCrest([at(6, 8), at(30, 9.5), at(48, 7)], 7.5), { v: 9.5, t: at(30, 0).t, ahead: true });
    eq('river: falling, no crest ahead', rfCrest([at(6, 6), at(12, 5)], 6.2).ahead, false);
    eq('river: trend', [rfTrend([at(-3, 5), at(-2, 5.1), at(-1, 5.3), at(0, 5.5)]), rfTrend([at(-3, 5), at(0, 5.05)]), rfTrend([at(-4, 6), at(-3, 5.9), at(0, 5.7)])].map(x => x.w), ['RISING', 'STEADY', 'FALLING']);
    const now = new Date(2026, 11, 24, 15, 10), R = { cats: C, obs: [at(-3, 9.6), at(-2, 9.9), at(-1, 10.1), at(0, 10.4)], fc: [at(5, 12.2), at(23, 18.4), at(47, 12)] }, V = rfView(R, now);
    eq('river: headline', [V.head, V.maxLv, V.nowCat, V.crestCat], ['CREST 18.4 FT FRI 2 PM · MINOR FLOOD', 2, 'none', 'minor']);
    eq('river: falling headline', rfView({ cats: C, obs: [at(-3, 12.4), at(0, 12)], fc: [at(5, 11.5), at(11, 11)] }, now).head, 'FALLING · ACTION STAGE');
    eq('river: no forecast', rfView({ cats: C, obs: [at(0, 3)], fc: [] }, now).head, 'NO NWS FORECAST FOR THIS GAUGE');
    eq('river: Pennsylvania gauge moves to Hartford', [/P1$/.test('HERP1'), /P1$/.test('HFDC3')], [true, false]); }
  { const mk = (now, n, f) => { const H = { time: [], temp: [], dew: [], wind: [], gust: [], precip: [], code: [], pop: [] }; for (let i = 0; i < n; i++) { const o = f(i); H.time.push(new Date(+now + i * 3600e3)); for (const k of ['temp', 'dew', 'wind', 'gust', 'precip', 'code', 'pop']) H[k].push(o[k] ?? null) } return H },
      days = (now, a) => a.map((o, i) => { const d = new Date(now); d.setDate(d.getDate() + i); d.setHours(12, 0, 0, 0); return Object.assign({ date: d, hi: 45, lo: 30, pop: 10, snow: 0, code: 3 }, o) }), keys = R => R.items.map(x => x.key);
    const n1 = new Date(2026, 11, 24, 15), wet = mk(n1, 72, i => ({ temp: 50, dew: 48, wind: 10, gust: 20, precip: i < 30 ? .06 : 0, code: i < 30 ? 63 : 3, pop: 90 }));
    eq('suggest: flood watch', keys(sugRules({ now: n1, alerts: ['Flood Watch'], days: days(n1, [{}, {}, {}]), hrs: wet })).slice(0, 4), ['rainfall', 'radar:none', 'riverfc', 'next2h']);
    eq('suggest: heavy rain alone', keys(sugRules({ now: n1, alerts: [], days: days(n1, [{}, {}, {}]), hrs: wet })).slice(0, 3), ['rainfall', 'riverfc', 'next2h']);
    const n2 = new Date(2027, 0, 12, 15), snow = mk(n2, 72, i => ({ temp: 40 - i * .5, dew: 37 - i * .5, wind: 8, gust: 15, precip: i < 30 ? .05 : 0, code: i < 30 ? 63 : 3, pop: 90 }));
    const S2 = sugRules({ now: n2, alerts: [], days: days(n2, [{ snow: 3 }, { snow: 2 }, {}]), hrs: snow });
    eq('suggest: snow and changeover', ['snowfall', 'changeover', 'snowline', 'snowday'].map(k => keys(S2).includes(k)), [true, true, true, true]);
    eq('suggest: changeover reason', S2.items.find(x => x.key === 'changeover').why, 'Rain changes to snow tomorrow around 3 AM');
    const quiet = mk(n1, 72, () => ({ temp: 45, dew: 30, wind: 5, gust: 10, precip: 0, code: 1, pop: 0 }));
    eq('suggest: quiet day', keys(sugRules({ now: n1, alerts: [], days: days(n1, [{}, {}, {}]), hrs: quiet })), ['forecast7', 'almanac', 'hourly']);
    eq('suggest: cold', sugRules({ now: n1, alerts: [], days: days(n1, [{ lo: 2 }, {}, {}]), hrs: mk(n1, 72, () => ({ temp: 5, dew: -5, wind: 20, gust: 30, precip: 0, code: 1 })) }).items[0].why, 'Wind chills to -15° today');
    eq('suggest: wind', keys(sugRules({ now: n1, alerts: ['High Wind Warning'], days: days(n1, [{}, {}, {}]), hrs: mk(n1, 72, () => ({ temp: 45, dew: 30, wind: 30, gust: 62, precip: 0, code: 3 })) })).slice(0, 3), ['radar:none', 'wxmap:gusts', 'outages']);
    eq('suggest: holiday', sugRules({ now: n1, alerts: [], days: days(n1, [{}, {}, {}]), hrs: quiet, hol: { name: 'Christmas', i: 1 } }).items[0].why, 'Christmas is tomorrow: the forecast for the holiday');
    eq('suggest: alert list uses the Oxford comma', sugRules({ now: n1, alerts: ['Flood Watch', 'Wind Advisory', 'Winter Storm Watch'], days: [], hrs: {} }).items.find(x => x.key === 'radar:none').why, 'Flood Watch, Wind Advisory, and Winter Storm Watch in effect: show where'); }
  if (data.source === 'sample') eq('pre-show check: sample data flagged', sceneIssues(newScene('forecast7', { city: 'harrisburg' }), true).some(x => x[0] === 'bad' && /^On sample data/.test(x[1])), true);
  eq('snow ranges', [0.05, 0.1, 1, 3, 6, 12, 18].map(snowIdx), [-1, 0, 1, 2, 3, 4, 5]);
  { const keep = JSON.stringify(FAV); FAV.types = []; FAV.scenes = []; eq('favorites: merge counts new only', [favMerge({ types: ['radar'], scenes: [{ id: 'fx', sc: { type: 'forecast7' } }] }), favMerge({ types: ['radar'], scenes: [{ id: 'fx', sc: { type: 'forecast7' } }] })], [2, 0]); Object.assign(FAV, JSON.parse(keep)); }
  { const mr = window.modelRange; window.modelRange = () => ({ lo: 0, hi: 2.1 }); eq('snow range: UP TO that repeats the chip is dropped', snowRangeTxt('harrisburg', 48, 2), null); window.modelRange = () => ({ lo: 0, hi: 3.9 }); eq('snow range: UP TO above the chip', snowRangeTxt('harrisburg', 48, 3), 'UP TO 4"'); window.modelRange = mr; }
  eq('SPS card: details and impact from plain paragraphs', JSON.stringify(alertDetails({event:'Special Weather Statement',desc:'Strong winds gusting 40 to 50 mph will continue through early this evening across south central Pennsylvania. Winds will diminish after sunset.\n\nScattered power outages are possible.',params:{NWSheadline:['STRONG WINDS THROUGH EARLY THIS EVENING']},area:''}).rows.map(r=>r[0])), '["HEADLINE","DETAILS","IMPACT"]');
  eq('Snow depth gain: peak above the start', depthGain([1,1.5,3,2.5,2]), 2);
  eq('Snow depth gain: melting only reads 0', depthGain([4,3,2,1]), 0);
  eq('Airport gets its town', /^Joe Zerbey Airport \(.+\)$/.test(airTown('Joe Zerbey Airport',40.706,-76.374)), true);
  eq('Airport with a town stays', airTown('Lancaster Airport',40.12,-76.29), 'Lancaster Airport');
  eq('Not an airport stays', airTown('Fairfield',39.79,-77.37), 'Fairfield');
  {const J={events:[{id:'9',date:'2026-12-25T21:30Z',competitions:[{status:{period:3,displayClock:'6:42',type:{state:'in',name:'STATUS_IN_PROGRESS'}},venue:{fullName:'Acrisure Stadium',indoor:false,address:{city:'Pittsburgh',state:'PA'}},broadcasts:[{names:['Netflix']}],
     notes:[{headline:'Citrus Bowl Presented by Cheez-It'}],situation:{possession:'23',shortDownDistanceText:'2nd & 7 at CLE 34',isRedZone:false},
     competitors:[{homeAway:'home',score:'17',team:{id:'23',abbreviation:'PIT',shortDisplayName:'Steelers',color:'000000'},curatedRank:{current:99},records:[{summary:'10-5'}]},{homeAway:'away',score:'10',team:{id:'5',abbreviation:'CLE',shortDisplayName:'Browns',color:'311d00'},curatedRank:{current:12}}]}]}]};
   const G=scParse(J)[0];eq('Scores: away team first', G.tm.map(x=>x.ab).join(' '), 'CLE PIT');eq('Scores: unranked 99 dropped', G.tm.map(x=>x.rk).join(' '), '12 0');
   eq('Scores: sponsor dropped from bowl name', G.note, 'Citrus Bowl');eq('Scores: live status', scStatus(G), 'Q3 6:42');
   eq('Scores: final in overtime', scStatus({state:'post',per:5,name:'STATUS_FINAL'}), 'FINAL/OT');eq('Scores: halftime', scStatus({state:'in',per:2,name:'STATUS_HALFTIME'}), 'HALFTIME');
   eq('Scores: college URL by conference', scURL('cfb','5'), 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?groups=5&limit=300');
   eq('Scores: favorites', scFavs({}).join(','), 'PIT,PSU');}
  {const mk=L=>L.map(([z,tt,d])=>({z,t:tt,d,w:wetBulbF(tt,d)}));
   eq('Sounding: all cold is snow', sdCall(mk([[0,28,25],[2000,24,20],[5000,18,10],[9000,8,-2]])).type, 'SNOW');
   eq('Sounding: warm nose over shallow cold is freezing rain', sdCall(mk([[0,30,28],[1500,31,29],[3000,38,35],[5000,35,30],[7000,28,20],[10000,18,8]])).type, 'FREEZING RAIN');
   eq('Sounding: warm nose over deep cold is sleet', sdCall(mk([[0,24,22],[1500,22,20],[3000,26,24],[4500,38,34],[6000,36,30],[8000,28,20],[11000,16,6]])).type, 'SLEET');
   eq('Sounding: warm through 3,000 ft is rain', sdCall(mk([[0,40,36],[1500,37,34],[3000,34,31],[4500,30,26],[8000,22,14]])).type, 'RAIN');
   eq('Sounding: shallow warm layer at the ground is snow', sdCall(mk([[0,34,32],[800,32.5,31],[1500,30,28],[4000,24,18],[8000,14,4]])).type, 'SNOW');
   eq('Wet-bulb below the temperature in dry air', Math.round(wetBulbF(40,20)), 32);}
  {const P=proj('paonly'),pts=gridPts('paonly',6,4,[]),now=Math.floor(Date.now()/3600e3)*3600e3,time=Array.from({length:30},(_,i)=>new Date(now+i*3600e3).toISOString().slice(0,16));
   const E={nx:6,ny:4,time,pts:pts.map((q,i)=>({lat:q.lat,lon:q.lon,el:1000,s:Array(30).fill(i===9?.5:.1)}))};
   const A=seAdjust(E,10,[]);eq('Elevation grid: the snowy point keeps its total', Math.round(A[9].v*10)/10, 5);eq('Elevation grid: smooth between points', seAt(A,P,(A[9].lon+A[10].lon)/2,A[9].lat)>1&&seAt(A,P,(A[9].lon+A[10].lon)/2,A[9].lat)<5, true);
   const B=seAdjust(E,10,[{lat:A[0].lat,lon:A[0].lon,v:4}]);eq('Elevation grid: pulled to a city total', Math.round(B[0].v), 4);}
  {const R={time:[Date.now()-1800e3,...Array.from({length:50},(_,i)=>Date.now()+i*3600e3)],towns:[{k:'a',n:'Ridge',el:2000,s:{gfs_seamless:Array(51).fill(.5),ecmwf_ifs025:Array(51).fill(.2),gfs_hrrr:Array(51).fill(.2),icon_seamless:Array(51).fill(.2)}},{k:'b',n:'Valley',el:500,s:{gfs_seamless:Array(51).fill(.3),ecmwf_ifs025:Array(51).fill(.05),gfs_hrrr:Array(51).fill(.05),icon_seamless:Array(51).fill(.06)}}]};
   const V=sncView(R,24);eq('Snow check: highest town first', V.rows[0].n, 'Ridge');eq('Snow check: GFS flagged high', V.rows[0].flag.gfs_seamless, 'hi');eq('Snow check: headline', V.head, 'RUNNING HIGH: GFS');}
  for(const [a2,b2] of [['Liberty Mutual Music City Bowl','Music City Bowl'],['TaxSlayer Gator Bowl','Gator Bowl'],['Old El Paso Sun Bowl','Sun Bowl'],['Valero Alamo Bowl','Alamo Bowl'],['ReliaQuest Bowl','ReliaQuest Bowl'],['Las Vegas Bowl','Las Vegas Bowl'],
    ['College Football Playoff Quarterfinal at the Rose Bowl Game Presented by Prudential','CFP Quarterfinal · Rose Bowl'],['College Football Playoff Quarterfinal at the Capital One Orange Bowl','CFP Quarterfinal · Orange Bowl'],['College Football Playoff National Championship','CFP National Championship'],['College Football Playoff Quarterfinal at the Goodyear Cotton Bowl Classic','CFP Quarterfinal · Cotton Bowl'],['College Football Playoff Quarterfinal at the Rose Bowl Game Pres. by Prudential','CFP Quarterfinal · Rose Bowl'],['Ethos Citrus Bowl','Citrus Bowl'],['Liberty Bowl','Liberty Bowl'],['The Onion Holiday Bowl','Holiday Bowl']]) eq('Scores: bowl '+a2, scBowl(a2), b2);
  {const o=scObsParse({timestamp:new Date().toISOString(),temperature:{value:-0.6},windSpeed:{value:22.2},windDirection:{value:290},windGust:{value:44.4},textDescription:'Light Snow and Fog/Mist'});
   eq('Scores: airport report', scObsTxt(o), 'NOW 31°  ·  LIGHT SNOW  ·  WNW 14 MPH  ·  GUSTS 28');
   eq('Scores: sky from cloud layers', scObsTxt(scObsParse({timestamp:new Date().toISOString(),temperature:{value:2},windSpeed:{value:3},textDescription:'',cloudLayers:[{amount:'SCT'},{amount:'BKN'}]})), 'NOW 36°  ·  MOSTLY CLOUDY  ·  CALM');
   eq('Scores: old airport report left off', scObsTxt(Object.assign({},o,{at:new Date(Date.now()-2*3600e3)})), '');
   eq('Scores: live game reads the airport', scWx(null,{state:'in',city:'Pittsburgh',stt:'PA'},{status:'ok',v:{'Pittsburgh|PA':o}}).slice(0,7), 'NOW 31°');
   const J2={events:[{id:'1',date:'2026-12-26T01:15Z',competitions:[{status:{type:{state:'pre'}},odds:[{details:'DAL -3.5',overUnder:44.5}],competitors:[{homeAway:'home',team:{id:'1',abbreviation:'WSH'}},{homeAway:'away',team:{id:'2',abbreviation:'DAL'}}]}]}]};
   eq('Scores: betting line', JSON.stringify(scParse(J2)[0].odds), '{"d":"DAL -3.5","ou":44.5}');}
  {const cg=document.createElement('canvas').getContext('2d'),F='500 22px sans-serif';
   const A=cardFit(cg,['ADAMS','YORK','LANCASTER','DAUPHIN','LEBANON','PERRY','CUMBERLAND','FRANKLIN','FULTON','BEDFORD','BLAIR','HUNTINGDON','MIFFLIN','JUNIATA','SNYDER','UNION','CENTRE','CLINTON','LYCOMING','TIOGA'],F,560,2);
   eq('Area list ends with + N MORE', / · \+ \d+ MORE$/.test(A)&&wrapLines(cg,A,F,560,99).length<=2, true);
   const P=cardFit(cg,'Rain this evening will end as a period of snow starting as early as 9PM along the I-99 corridor and shift east overnight. Snow will continue into the pre-dawn hours of Christmas morning, with a coating to an inch on grassy surfaces.',F,560,3);
   eq('Paragraph cut at a sentence end', P, 'Rain this evening will end as a period of snow starting as early as 9PM along the I-99 corridor and shift east overnight.');}
  eq('Totals: named airport keeps Airport', totName('JOE ZERBEY AIRPORT'), 'Joe Zerbey Airport');
  eq('Totals: town airport drops Airport', totName('LANCASTER AIRPORT'), 'Lancaster');
  eq('FAA: metering in plain words', faaWhy('TM Initiatives:Metering:INDIVIDUAL RELEASES'), 'Departures released one at a time');
  eq('FAA: wind runway change', faaWhy('WX:Wind / Ry Config'), 'Wind forcing a runway change');
  // Build 450 data fixes
  eq('cut-ins: flash flood emergency outranks severe thunderstorm', brkRank({ event: 'Flash Flood Warning', headline: 'Flash Flood Emergency for Harrisburg' }) < brkRank({ event: 'Severe Thunderstorm Warning', headline: '' }), true);
  eq('cut-ins: tornado still first', brkRank({ event: 'Tornado Warning', headline: '' }) < brkRank({ event: 'Flash Flood Warning', headline: 'Flash Flood Emergency' }), true);
  eq('records: span on the first day', recSpan({ start: 'Jul 1', thru: '2026-07-01' }), 'Jul 1');
  eq('records: span in one month', recSpan({ start: 'Dec 1', thru: '2026-12-09' }), 'Dec 1–9');
  { /* season snow so far, matched by calendar date: snow on Mar 4 counts in every past season, leap years too */
    const iso = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'), season = {};
    for (let y = 1990; y <= 2026; y++) { const dd = [], days = []; for (let x = new Date(y, 6, 1, 12); x < new Date(y + 1, 6, 1, 12) && (y < 2026 || iso(x) <= '2027-03-04'); x.setDate(x.getDate() + 1)) { const s = iso(x); dd.push(s); days.push(s.slice(5) === '03-04' ? 1 : 0) } season[y] = { dd, days } }
    const c = recCur({ today: '2027-03-05', season, SN: [], D: [] }, 'snowS', null);
    eq('records: season so far through Mar 4', c && c.thru, '2027-03-04');
    eq('records: leap-year seasons matched by date', c && [...new Set(c.peers)], [1]); }
  eq('tempFill: zoomed views get their own field', (() => { const n0 = Object.keys(tfC).length, P = proj('paonly'); tempFill(document.createElement('canvas').getContext('2d'), { region: 'paonly' }, P); tempFill(document.createElement('canvas').getContext('2d'), { region: 'paonly', view: { cx: 0.4, cy: 0.5, z: 2 } }, P); return Object.keys(tfC).length - n0 >= 2 || Object.keys(tfC).length >= 2 })(), true);
  eq('relay age: current data has no note', rxOld({ at: new Date().toISOString() }, 30), '');
  eq('relay age: stale data says when', /^DATA FROM /.test(rxOld({ at: new Date(Date.now() - 3 * 3600e3).toISOString(), stale: true }, 30)), true);
  const lang = show.settings.lang; show.settings.lang = 'es'; trMemo.clear();
  eq('Spanish: rain starting', tr('RAIN STARTING AROUND 7:15 PM'), 'LLUVIA DESDE ALREDEDOR DE LAS 7:15 PM');
  eq('Spanish: title', tr('FORECAST CONFIDENCE'), 'CONFIANZA DEL PRONÓSTICO');
  eq('Spanish: changeover', [tr('SNOW BY 2 AM'), tr('SNOW BY FRI MIDNIGHT'), tr('RAIN TO MIX TO SNOW')], ['NIEVE PARA LAS 2 AM', 'NIEVE PARA EL VIE MEDIANOCHE', 'LLUVIA A MEZCLA A NIEVE']);
  eq('Spanish: forecast change', tr('CHRISTMAS HIGH DOWN 6° SINCE YESTERDAY'), 'MÁXIMA DE NAVIDAD BAJA 6° DESDE AYER');
  show.settings.lang = lang; trMemo.clear();
  return out;
});
errors.push(...fails);
// Network helpers with stand-in responses: one Iowa State METAR request shared by the almanac and Past hours, a failure that reaches the connection log, and an NWS point looked up again after a 404
errors.push(...await page.evaluate(async () => {
  const out = [], eq = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const f0 = window.fetch, calls = []; const now = Date.now(), ts = new Date(now - 3600e3).toISOString().slice(0, 16).replace('T', ' ');
  window.fetch = async (u) => { calls.push(String(u)); if (/station=ZZZ/.test(u)) return new Response('x', { status: 503 }); return new Response('station,valid,metar\nQQQ,' + ts + ',KQQQ 241354Z 00000KT 10SM OVC010 02/01 A3000 P0012\n') };
  for (const k in IEMM) delete IEMM[k];
  const a = await iemMetars('KQQQ', new Date(now - 6 * 3600e3), new Date()), b = await iemMetars('KQQQ', new Date(now - 24 * 3600e3), new Date());
  /* count only this test's requests: with open network (GitHub's runner) the page's own loaders fetch at the same time */
  eq('IEM METARs: one request for two callers', [calls.filter(u => /QQQ/.test(u)).length, a.length, b.length, /sts=\d{4}-\d\d-\d\dT\d\d%3A\d\dZ/.test(calls.find(u => /QQQ/.test(u)) || '')], [1, 1, 1, true]);
  const n0 = NETLOG.length; let failed = false; try { await iemMetars('KZZZ', new Date(now - 3600e3), new Date()) } catch (e) { failed = true }
  eq('IEM METARs: a failure rejects and is logged', [failed, NETLOG.some(L => /iastate/.test(L.src) && /503/.test(L.msg))], [true, true]);
  window.fetch = f0;
  const fj = window.fetchJSON, seen = []; let pts = 0;
  window.fetchJSON = async (u) => { seen.push(u); if (/\/points\//.test(u)) { pts++; return { properties: { forecast: 'https://api.weather.gov/gridpoints/CTP/' + (pts > 1 ? 'NEW' : 'OLD') + '/forecast', forecastHourly: 'h', forecastGridData: 'g' } } } if (/OLD/.test(u)) throw new Error('HTTP 404'); return { ok: 1 } };
  await idb.del('wgs-pt2-testcity'); CITIES.testcity = ['Test', 40.1, -76.9];
  const r = await nwsGrid('testcity', P => P.forecast, '?units=us', 1000);
  eq('NWS point: looked up again after a 404', [r.ok, pts, /NEW\/forecast\?units=us$/.test(seen[seen.length - 1])], [1, 2, true]);
  window.fetchJSON = fj; delete CITIES.testcity; await idb.del('wgs-pt2-testcity');
  { /* a tab that isn't the Open-Meteo leader doesn't call Open-Meteo, keeps it out of the connection log, and tries again in a minute */
    /* count only this test's request in the log: the page's own loaders can fail and log at the same time (no network here, or a slow runner), which made a NETLOG length check fail now and then */
    const L0 = omLeader, nf = window.netFail; let mine = 0; window.netFail = (u, m) => { if (/latitude=1&longitude=1(&|$)/.test(String(u))) mine++; return nf(u, m) };
    omLeader = false; const st = {}; const R = cacheLoad(st, 'x', 3600e3, 24 * 3600e3, async () => { await omGet('https://api.open-meteo.com/v1/forecast?latitude=1&longitude=1', 1000) });
    await new Promise(r => setTimeout(r, 2000)); window.netFail = nf; eq('leader gate: waits, not fails', [R.status, R.wait, mine], ['wait', true, 0]); omLeader = L0; }
  return out;
}));
// Thumbnails never start data loads (Build 451, every loader on cacheLoad() since Build 452): draw each scene whose data comes from a cacheLoad() loader
// the way the rundown draws a thumbnail, and check that no request to those sources starts; then draw one normally and check that it does (so the check can fail)
errors.push(...await page.evaluate(async () => {
  const out = [], f0 = window.fetch, calls = [];
  const mine = /site\.api\.espn\.com|water\.noaa\.gov|ensemble-api|previous-runs-api|marine-api|climate-api|rcc-acis|hourly=cape|wind_gusts_10m&models|minutely_15|wet_bulb|sunshine_duration|hourly=wind_speed_10m|air-quality-api|current=dew_point|hourly=precipitation,rain,showers|relative_humidity_2m,wind_speed_10m&hourly/;
  window.fetch = (u, o) => { calls.push(String(u)); return f0(u, o) };
  const scs = [['wxmap', { kind: 'gusts' }], ['wxmap', { kind: 'outage' }], ['wxmap', { kind: 'cape' }], ['wxmap', { kind: 'fwind' }], ['wxmap', { kind: 'snowprob' }], ['wxmap', { kind: 'dew' }], ['wxmap', { kind: 'chill' }], ['recwatch', {}], ['wxmap', { kind: 'aqi' }],
    ['confidence', {}], ['modelscore', {}], ['history', {}], ['almanac', {}], ['climo', { src: 'records' }], ['snowline', {}], ['next2h', {}], ['myverif', {}], ['heatsafe', {}], ['coldsafe', {}], ['fcchange', {}], ['changeover', {}], ['sunshine', {}], ['beach', {}], ['climate', {}], ['riverfc', {}], ['scores', {}], ['scores', { src: 'cfb' }], ['sounding', {}], ['snowcheck', {}], ['snowfall', {}], ['conditions', {}], ['radar', { snowSplit: true }]]
    .map(([t, o]) => newScene(t, Object.assign({ region: 'paonly', city: 'lancaster' }, o)));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  for (const sc of scs) { calls.length = 0; try { noFetchDraw(() => renderScene(g, sc, 99, { thumb: true })) } catch (e) { out.push(`thumbnail ${sc.type}: ${e.message}`) }
    await new Promise(r => setTimeout(r, 300)); const bad = calls.filter(u => mine.test(u)); if (bad.length) out.push(`thumbnail ${sc.type}${sc.kind ? ' ' + sc.kind : ''} started a load: ${bad[0].slice(0, 90)}`) }
  /* a region no earlier step loaded, so a cache filled over open network can't hide the load */
  /* and with nothing holding Open-Meteo back: on GitHub's runner a 429 from Open-Meteo, or the tab not yet holding the leader lock, would otherwise stop the load */
  const L0 = omLeader, B0 = omBlockUntil; omLeader = true; omBlockUntil = 0;
  calls.length = 0; renderScene(g, newScene('wxmap', { kind: 'cape', region: 'scpa', city: 'york' }), 99, {}); await new Promise(r => setTimeout(r, 2500));
  omLeader = L0; omBlockUntil = Math.max(omBlockUntil, B0);
  if (!calls.some(u => /open-meteo\.com.*cape/.test(u))) out.push('thumbnail check: drawing the scene normally started no load, so the check proves nothing');
  window.fetch = f0; return out;
}));
// TODAY on day cards is the city's own date (Build 452): at 6:30 PM in Pennsylvania it is already Dec 25 in Paris
{ const ctx = await browser.newContext({ timezoneId: 'America/New_York' }), pg = await ctx.newPage();
  await pg.clock.setFixedTime(Date.UTC(2026, 11, 24, 23, 30)); await pg.goto(pathToFileURL(resolve('index.html')).href); await pg.waitForTimeout(1500);
  errors.push(...await pg.evaluate(() => { const out = [], eq = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
    eq('today: Paris is on Dec 25', [isToday(new Date(2026, 11, 25, 12), 'paris'), isToday(new Date(2026, 11, 24, 12), 'paris')], [true, false]);
    eq('today: Harrisburg is still Dec 24', [isToday(new Date(2026, 11, 24, 12), 'harrisburg'), isToday(new Date(2026, 11, 24, 12))], [true, true]);
    eq('today: 7-day shift reads the city clock', [cityHour('harrisburg', Date.now()), cityHour('paris', Date.now())], [18, 0]);
    return out })); await ctx.close() }
// City-local time (Build 450): the same checks in an Eastern browser and a Pacific one
for (const tz of ['America/New_York', 'America/Los_Angeles']) {
  const ctx = await browser.newContext({ timezoneId: tz }), pg = await ctx.newPage();
  pg.on('pageerror', e => errors.push(`Page error (${tz}): ` + e.message));
  await pg.goto(pathToFileURL(resolve('index.html')).href);
  await pg.waitForTimeout(2000);
  const f2 = await pg.evaluate(() => {
    const out = [], eq = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
    setCityTZ('losangeles', 'America/Los_Angeles'); setCityTZ('harrisburg', 'America/New_York');
    const day = new Date(2026, 11, 24, 12);
    eq('local time: Harrisburg midnight', cityDay0('harrisburg', day), Date.UTC(2026, 11, 24, 5));
    eq('local time: Los Angeles midnight', cityDay0('losangeles', day), Date.UTC(2026, 11, 24, 8));
    eq('local time: Paris 7 AM', cityAt('paris', day, 7), Date.UTC(2026, 11, 24, 6));
    eq('local time: Los Angeles hour', cityHour('losangeles', Date.UTC(2026, 11, 24, 17)), 9);
    eq('local time: Harrisburg hour', cityHour('harrisburg', Date.UTC(2026, 11, 24, 17)), 12);
    eq('local time: July offset', cityHour('losangeles', Date.UTC(2026, 6, 4, 17)), 10);
    /* rain 6 to 10 AM on each city's own clock reads as morning rain */
    const src = data.source; data.source = 'live'; const fs = show.settings.forecastSource; show.settings.forecastSource = 'om';
    const d2 = new Date(); d2.setDate(d2.getDate() + 2); d2.setHours(12, 0, 0, 0);
    const mk = k => { const a = cityDay0(k, d2) / 1000, time = [], z = n => new Array(48).fill(n); for (let i = 0; i < 48; i++) time.push(a + i * 3600); const code = z(3), pop = z(0); for (let h = 6; h < 10; h++) { code[h] = 63; pop[h] = 90 } evCache[k] = { status: 'ok', t: Date.now(), h: { time, temperature_2m: z(40), wind_gusts_10m: z(10), weather_code: code, precipitation_probability: pop, precipitation: z(0), snowfall: z(0) } } };
    for (const k of ['harrisburg', 'losangeles']) { mk(k); const X = dayDetail(k, d2); const parts = X && X.parts; eq('local time: morning rain at ' + k, parts && [parts.am, parts.pm, parts.night], [4, 0, 0]) }
    data.source = src; show.settings.forecastSource = fs;
    return out;
  });
  errors.push(...f2); await ctx.close();
}
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('All number checks passed.');
