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
- Live data sources: Open-Meteo (forecast, 15-minute, ensemble, single runs, archive and air quality), ACIS station records, NWS api.weather.gov, IEM (storm reports, snow reports, SPC watches and MDs, ASOS currents, NEXRAD storm attributes), NOAA map services (WPC, SPC, NHC, CPC hazards and 6-10 day to 3-month outlooks, MRMS QPE, NOHRSC), NWS Damage Assessment Toolkit, U.S. Drought Monitor (ArcGIS), Esri World Imagery and World Hillshade (map styles), PennDOT ArcGIS (power outages, winter road conditions, road network), CT Roads traffic events, Eversource CT outages by town, closings from WGAL, WTAE, WFSB, abc27, 28/22 News and WTNH, NOAA MRMS rotation tracks, hail swaths, echo tops, VIL and precip type (GRIB2 decoded to PNG by `tools/radar_extras.py`), GOES GLM lightning from AWS, the PennDOT and CTDOT camera lists (`tools/cameras.mjs`; the camera images load straight from 511pa.com and ctroads.org) and NHC ATCF guidance tracks (`tools/tropical.mjs`) (all relayed every 10 min by `.github/workflows/ct-traffic.yml`, CT Roads with the `CTROADS_KEY` secret, to the `data` branch, read from raw.githubusercontent.com), CTDOT roadway basemap and town shapes, RainViewer, EUMETSAT, MeteoAlarm, USGS earthquake feeds and ShakeMaps, NOAA SWPC (Kp and aurora), NOAA NDGD smoke forecast, NWS Level 3 dual-pol products (N0C, N0X, N0H) read straight from the public `unidata-nexrad-level3` S3 bucket and decoded in the page (bzip2 + packet 16), NOAA CO-OPS tides and water temperatures, NWS storm-total summaries (PNS with **METADATA**, and dot-leader RRM "preliminary precipitation totals") from api.weather.gov for the Totals list. Hand gestures and the presenter key load MediaPipe tasks-vision from jsDelivr and their models from storage.googleapis.com only when turned on (Output menu). Voice control uses the browser's speech recognition. Sound files live in IndexedDB (`wgs-media`), never in show files. Anything that can't load falls back to labeled sample data or a clear on-screen message.
- Open-Meteo budget (free plan, about 10,000 location-calls a day): current and daily are separate requests (10 variables or fewer each). Current: cities on screen (`usedCities()`) every 15 min, other cities near scene maps (`hotCities()`) hourly, the rest every 6 h. Daily: 3 h near maps, 6 h elsewhere. Hourly forecasts (169 h) every hour, models (8 days) every 3 h. Extra models (NBM, Canadian, UKMO, ECMWF AI; `x:1` in MODELS) load only for cities a scene uses them for (`xNeed()`). Auto refresh never forces. After a 429, no Open-Meteo calls for an hour (`C.block`). Only one tab per browser fetches (Web Locks `wgs-om-leader`); others read the shared cache. An optional paid API key (localStorage `wgs-om-key`, never in show files) switches requests to `customer-*.open-meteo.com` with `apikey=`.
- Phone remote relays commands through ntfy.sh (topic `wgs-<code>`); the studio only acts on messages marked from the remote.
- My forecast (`show.settings.myFc[city][YYYY-MM-DD]`) overrides the daily forecast through `getDaily()` and bends hourly temps through `getHourly()`. Read forecasts through those two, not `data.daily`/`data.hourly`.
- Spanish mode (`show.settings.lang='es'`) translates through `tr()` inside `text()` and `measure()`; add new on-air labels to `ES_DICT`.
- Channel mode (`show.settings.chOn`): the rundown always loops, `chanNext()` skips scenes outside their day parts (`sc.parts`) or with nothing to show (`sceneEmpty()`), and a breaking cut-in holds for `chHold` minutes. Read the next scene through `nextIdx()`.
- Solo recording (File menu) can add the microphone and studio sounds (`SND.recDest`) and burn live captions into the picture (`drawCaptions`).
- Saved shows live in localStorage key `wgs-show-v2`. New default scenes for existing users go in through a one-time `show.settings.<flag>` migration. New devices start with an empty show (`blankShow()`, all migration flags set); Show > Reset to starter rundown loads the sample show.

## Tests
- `tests/smoke.mjs` renders every scene type in headless Chromium and fails on any script error or on two functions with the same name (a same-name function silently replaces the other; this broke winter precip type once). GitHub runs it on every push (`.github/workflows/smoke.yml`).
- Run locally: `npm install --no-save playwright && npx playwright install chromium && node tests/smoke.mjs` (set `CHROME=/path/to/chrome` to use an installed browser).
- Bump the build tag in the status bar (`id="buildTag"`) with every change. The studio compares it with the live site to show the reload notice.
