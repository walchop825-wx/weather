# Weather Graphics Studio

Broadcast-style weather graphics app for PA, the Northeast, the US and Europe. Owner: Wally.

## Layout
- `index.html` is the whole app: one file, one `<script>`, drawing to a 1920x1080 canvas.
- GitHub Pages serves `index.html` from the `main` branch root.

## Working rules
- After every change Wally asks for, commit and push to `main` so the live site updates.
- Keep it a single self-contained file. No build step.
- Syntax check before committing: extract the script and run `node --check`.
- Render changed scenes headless (Playwright) and look at them before pushing.
- Live data sources: Open-Meteo (forecast, 15-minute, ensemble, single runs, archive and air quality), ACIS station records, NWS api.weather.gov, IEM (storm reports, snow reports, SPC watches and MDs, ASOS currents, NEXRAD storm attributes), NOAA map services (WPC, SPC, NHC, CPC hazards and 6-10 day to 3-month outlooks, MRMS QPE, NOHRSC), NWS Damage Assessment Toolkit, U.S. Drought Monitor (ArcGIS), Esri World Imagery and World Hillshade (map styles), PennDOT ArcGIS (power outages, winter road conditions, road network), CT Roads traffic events, Eversource CT outages by town, closings from WGAL, WTAE, WFSB, abc27, 28/22 News and WTNH, NOAA MRMS rotation tracks and hail swaths (GRIB2 decoded to PNG by `tools/radar_extras.py`) and GOES GLM lightning from AWS (all relayed every 10 min by `.github/workflows/ct-traffic.yml`, CT Roads with the `CTROADS_KEY` secret, to the `data` branch, read from raw.githubusercontent.com), CTDOT roadway basemap and town shapes, RainViewer, EUMETSAT, MeteoAlarm, USGS earthquake feeds and ShakeMaps, NOAA SWPC (Kp and aurora), NOAA NDGD smoke forecast. Hand gestures load MediaPipe tasks-vision from jsDelivr and its model from storage.googleapis.com only when turned on (Output > Hand gestures). Anything that can't load falls back to labeled sample data or a clear on-screen message.
- Open-Meteo budget (free plan, about 10,000 location-calls a day): current and daily are separate requests (10 variables or fewer each). Current: cities on screen (`usedCities()`) every 15 min, other cities near scene maps (`hotCities()`) hourly, the rest every 6 h. Daily: 3 h near maps, 6 h elsewhere. Hourly forecasts (169 h) every hour, models (8 days) every 3 h. Extra models (NBM, Canadian, UKMO, ECMWF AI; `x:1` in MODELS) load only for cities a scene uses them for (`xNeed()`). Auto refresh never forces. After a 429, no Open-Meteo calls for an hour (`C.block`). Only one tab per browser fetches (Web Locks `wgs-om-leader`); others read the shared cache. An optional paid API key (localStorage `wgs-om-key`, never in show files) switches requests to `customer-*.open-meteo.com` with `apikey=`.
- Phone remote relays commands through ntfy.sh (topic `wgs-<code>`); the studio only acts on messages marked from the remote.
- My forecast (`show.settings.myFc[city][YYYY-MM-DD]`) overrides the daily forecast through `getDaily()` and bends hourly temps through `getHourly()`. Read forecasts through those two, not `data.daily`/`data.hourly`.
- Saved shows live in localStorage key `wgs-show-v2`. New default scenes for existing users go in through a one-time `show.settings.<flag>` migration. New devices start with an empty show (`blankShow()`, all migration flags set); Show > Reset to starter rundown loads the sample show.

## Tests
- `tests/smoke.mjs` renders every scene type in headless Chromium and fails on any script error. GitHub runs it on every push (`.github/workflows/smoke.yml`).
- Run locally: `npm install --no-save playwright && npx playwright install chromium && node tests/smoke.mjs` (set `CHROME=/path/to/chrome` to use an installed browser).
- Bump the build tag in the status bar (`id="buildTag"`) with every change. The studio compares it with the live site to show the reload notice.
