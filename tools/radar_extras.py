"""Relay for products the browser can't read directly:
- MRMS rotation tracks and hail swaths (GRIB2) -> colored, transparent PNGs on a lat/lon grid
- GOES GLM lightning flashes from the last 15 minutes (netCDF on AWS) -> JSON points
Runs in GitHub Actions; output goes to the data branch with the other relay files."""
import urllib.request, gzip, json, re, os, io, datetime, traceback
# numpy and Pillow are needed only for the MRMS PNGs: without them the pass skips MRMS (each product keeps its
# last good PNG, marked stale, below) and still writes lightning and radar-extras.json, instead of crashing
try:
    import numpy as np
    from PIL import Image
    IMG_ERR = None
except Exception as e:
    np = Image = None; IMG_ERR = 'numpy/Pillow: ' + str(e)[:150]
OUT = 'out'; os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'weather graphics relay'}
def get(u, t=90):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()
meta = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'mrms': {}, 'glm': {}}

# ---------- MRMS ----------
# Grid: 0.01 deg cells? Read from the file. Output is max-pooled to 0.02 deg so a CONUS PNG stays small.
PRODUCTS = {
  'rot60': ('RotationTrack60min', [(10,'#3a8dff'),(13,'#ffe14d'),(16,'#ff9a1a'),(20,'#ff2b2b'),(28,'#ff2bd6')]),
  'mesh60': ('MESH_Max_60min', [(6.35,'#9be36b'),(12.7,'#3ec23e'),(19.05,'#ffe14d'),(25.4,'#ffa21a'),(38.1,'#ff3b3b'),(50.8,'#d93bff'),(63.5,'#ffffff')]),
  'mesh1440': ('MESH_Max_1440min', [(6.35,'#9be36b'),(12.7,'#3ec23e'),(19.05,'#ffe14d'),(25.4,'#ffa21a'),(38.1,'#ff3b3b'),(50.8,'#d93bff'),(63.5,'#ffffff')]),
  # Echo tops (18 dBZ) in km: 20, 25, 30, 35, 40, 45, 50 thousand feet
  'et18': ('EchoTop_18', [(6.1,'#4a6cff'),(7.6,'#00b4ff'),(9.1,'#00d890'),(10.7,'#ffe600'),(12.2,'#ffa000'),(13.7,'#ff3c00'),(15.2,'#ff2bd6')]),
  # Vertically integrated liquid, kg/m2
  'vil': ('VIL', [(5,'#4a6cff'),(10,'#00b4ff'),(20,'#00d890'),(30,'#ffe600'),(40,'#ffa000'),(50,'#ff3c00'),(65,'#ff2bd6')]),
  # Observed precip type (categories, not thresholds): see PTYPE below
  'ptype': ('PrecipFlag', [(0.5,'#000000')]),
}
# MRMS PrecipFlag codes: 1 warm stratiform rain, 3 snow, 6 convective rain, 7 rain with hail, 10 cold stratiform rain, 91/96 tropical rain
PTYPE = {1: '#3ec23e', 10: '#3ec23e', 91: '#3ec23e', 6: '#1f8f1f', 96: '#1f8f1f', 3: '#4d9bff', 7: '#ff3b3b'}
def hexrgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
try:
    if IMG_ERR: raise ImportError(IMG_ERR)
    import pygrib
    for key, (prod, scale) in PRODUCTS.items():
        try:
            raw = gzip.decompress(get(f'https://mrms.ncep.noaa.gov/data/2D/{prod}/MRMS_{prod}.latest.grib2.gz'))
            p = f'/tmp/{key}.grib2'; open(p, 'wb').write(raw)
            m = pygrib.open(p)[1]; v = np.array(m.values, dtype=np.float32); v[~np.isfinite(v)] = -1
            lats, lons = m.latlons(); la0, la1 = float(lats.min()), float(lats.max()); lo0, lo1 = float(lons.min()) - 360, float(lons.max()) - 360
            if lats[0, 0] < lats[-1, 0]: v = v[::-1]          # north at the top
            f = 4; H, W = (v.shape[0] // f) * f, (v.shape[1] // f) * f
            v = v[:H:f, :W:f] if key == 'ptype' else v[:H, :W].reshape(H // f, f, W // f, f).max(axis=(1, 3))
            # Drop isolated pixels (radar noise): keep a cell only if 2+ of its 8 neighbours also pass the lowest threshold
            on = v >= scale[0][0]; pad = np.pad(on, 1); nb = sum(pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx].astype(np.int8) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx)
            v = np.where(on & (nb < 2), -1, v)
            rgba = np.zeros(v.shape + (4,), np.uint8)
            if key == 'ptype':
                for code, col in PTYPE.items(): rgba[v == code] = hexrgb(col) + (235,)
            else:
                for thr, col in scale:
                    rgba[v >= thr] = hexrgb(col) + (235,)
            Image.fromarray(rgba, 'RGBA').save(f'{OUT}/mrms-{key}.png', optimize=True)
            meta['mrms'][key] = {'status': 'ok', 'valid': m.validDate.isoformat() + 'Z', 'bounds': [lo0, la0, lo1, la1], 'max': float(v.max()), 'size': [int(v.shape[1]), int(v.shape[0])]}
        except Exception as e:
            meta['mrms'][key] = {'status': 'error', 'error': str(e)[:150]}
except Exception as e:
    meta['mrms']['error'] = IMG_ERR or 'pygrib: ' + str(e)[:150]

# ---------- GLM lightning ----------
try:
    import netCDF4
    now = datetime.datetime.now(datetime.timezone.utc); flashes = []; newest = None
    for sat in ('noaa-goes19', 'noaa-goes18'):
        keys = []
        for dt in (now - datetime.timedelta(hours=1), now):
            doy = dt.timetuple().tm_yday
            x = get(f'https://{sat}.s3.amazonaws.com/?list-type=2&prefix=GLM-L2-LCFA/{dt.year}/{doy:03d}/{dt.hour:02d}/').decode()
            keys += re.findall(r'<Key>([^<]+)</Key>', x)
        recent = []
        for k in keys:
            mt = re.search(r'_s(\d{4})(\d{3})(\d{2})(\d{2})(\d{2})', k)
            if not mt: continue
            t = datetime.datetime(int(mt[1]), 1, 1, tzinfo=datetime.timezone.utc) + datetime.timedelta(days=int(mt[2]) - 1, hours=int(mt[3]), minutes=int(mt[4]), seconds=int(mt[5]))
            if (now - t).total_seconds() <= 15 * 60: recent.append((t, k))
        n = 0
        for t, k in recent:
            try:
                p = '/tmp/g.nc'; open(p, 'wb').write(get(f'https://{sat}.s3.amazonaws.com/{k}', 60))
                ds = netCDF4.Dataset(p); la = ds.variables['flash_lat'][:]; lo = ds.variables['flash_lon'][:]; ds.close()
                age = int((now - t).total_seconds() // 60)
                for a, b in zip(la, lo):
                    a, b = float(a), float(b)
                    if 18 <= a <= 56 and -135 <= b <= -60 and (sat == 'noaa-goes19' or b < -105):   # East satellite for most of the US, West for the far west
                        flashes.append([round(b, 3), round(a, 3), age]); n += 1
                newest = max(newest or t, t)
            except Exception: pass
        meta['glm'][sat] = {'files': len(recent), 'flashes': n}
    json.dump({'at': now.isoformat(), 'newest': newest.isoformat() if newest else None, 'window_min': 15, 'flashes': flashes}, open(f'{OUT}/lightning.json', 'w'), separators=(',', ':'))
except Exception as e:
    meta['glm']['error'] = traceback.format_exc()[-300:]
# A product that failed this pass (or every product, when pygrib is missing) keeps its last good PNG and entry
# for up to 3 hours, marked stale, with its own valid time
try: prev = json.load(open(f'{OUT}/radar-extras.json')).get('mrms', {})
except Exception: prev = {}
for key in PRODUCTS:
    P = prev.get(key)
    if (meta['mrms'].get(key) or {}).get('status') == 'ok' or not P or P.get('status') != 'ok' or not os.path.exists(f'{OUT}/mrms-{key}.png'): continue
    try: age = (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(P['valid'].replace('Z', '+00:00'))).total_seconds()
    except Exception: continue
    if age < 3 * 3600:
        err = (meta['mrms'].get(key) or {}).get('error') or meta['mrms'].get('error') or 'not updated'
        meta['mrms'][key] = dict(P, stale=True, error=str(err)[:150])
json.dump(meta, open(f'{OUT}/radar-extras.json', 'w'))
print(json.dumps(meta)[:800])
