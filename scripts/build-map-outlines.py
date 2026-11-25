# Builds the city outlines the astrocartography map traces when a city is picked: static/data/map/outlines/<nn>.json.
# Each city of static/data/map/cities.json gets the Natural Earth urban area it lies in (1:10m, public domain), drawn
# approximately: painted on a 250 m grid, cut to the part nearer this city than any other listed city (so Tokyo and
# Yokohama each get their own), narrow inlets closed (1.5 km), the edge softened, traced again. A city with no urban
# area within 8 km gets none (the map draws a small circle instead).
# The outlines are split into 64 files by city id (id % 64), so a pick fetches one small file.
# Run: python3 scripts/build-map-outlines.py (needs numpy, pillow, scipy, scikit-image; downloads ~28 MB into .cache/).
# The result is committed; rerun after scripts/build-map-cities.mjs.
import json, math, os, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import measure

URBAN_URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_urban_areas.geojson'
CACHE = '.cache/ne_10m_urban_areas.geojson'
OUT = 'static/data/map/outlines'
CLOSE = 1.5      # km: inlets narrower than about this are filled
CELL = 0.25      # km
NEAR_KM = 8      # a city just outside an urban area still takes it
SHARDS = 64

if not os.path.exists(CACHE):
    os.makedirs('.cache', exist_ok=True)
    urllib.request.urlretrieve(URBAN_URL, CACHE)
polys = []
for f in json.load(open(CACHE))['features']:
    g = f['geometry']
    for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
        ring = poly[0]; xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
        polys.append(((min(xs), min(ys), max(xs), max(ys)), ring))

def inside(x, y, ring):
    c = False; j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
        j = i
    return c

def dist_km(x, y, ring):
    k = math.cos(math.radians(y))
    return min(math.hypot((p[0] - x) * k, p[1] - y) for p in ring) * 111.2

cities = json.load(open('static/data/map/cities.json'))['cities']
shards = [dict() for _ in range(SHARDS)]
done = 0
for cid, name, cc, y, x, pop in cities:
    near = [(b, ring) for b, ring in polys if b[0] - .3 <= x <= b[2] + .3 and b[1] - .3 <= y <= b[3] + .3]
    best = next((ring for b, ring in near if inside(x, y, ring)), None)
    if best is None:
        d = [(dist_km(x, y, ring), ring) for b, ring in near]
        d = [n for n in d if n[0] < NEAR_KM]
        if d: best = min(d, key=lambda n: n[0])[1]
    if best is None: continue
    # The grid, in km around the city, with room for the closing.
    k = math.cos(math.radians(y))
    pts = [((p[0] - x) * k * 111.2, (p[1] - y) * 111.2) for p in best]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    pad = CLOSE * 2 + 2
    x0, y0 = min(min(xs), 0) - pad, min(min(ys), 0) - pad
    w = int((max(max(xs), 0) + pad - x0) / CELL) + 1; h = int((max(max(ys), 0) + pad - y0) / CELL) + 1
    img = Image.new('L', (w, h), 0)
    ImageDraw.Draw(img).polygon([((px - x0) / CELL, (py - y0) / CELL) for px, py in pts], fill=1)
    m = np.array(img, dtype=bool)
    # Only the part nearer this city than any other listed city in the same area.
    gx = x0 + (np.arange(w) + .5) * CELL; gy = y0 + (np.arange(h) + .5) * CELL
    GX, GY = np.meshgrid(gx, gy)
    mine = GX * GX + GY * GY
    for oid, _, _, oy, ox, _ in cities:
        if oid == cid: continue
        ox_km, oy_km = (ox - x) * k * 111.2, (oy - y) * 111.2
        if x0 - 50 <= ox_km <= x0 + w * CELL + 50 and y0 - 50 <= oy_km <= y0 + h * CELL + 50:
            m &= mine <= (GX - ox_km) ** 2 + (GY - oy_km) ** 2
    r = max(1, int(CLOSE / CELL))
    yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; disk = xx * xx + yy * yy <= r * r
    m = ndimage.binary_closing(m, structure=disk)
    m = ndimage.binary_fill_holes(m)
    # Keep the piece the city is in (or the one nearest to it).
    lab, n = ndimage.label(m)
    if n == 0: continue
    ci, cj = int((0 - y0) / CELL), int((0 - x0) / CELL)
    piece = lab[ci, cj] if 0 <= ci < h and 0 <= cj < w else 0
    if piece == 0:
        idx = np.argwhere(lab > 0); piece = lab[tuple(idx[np.argmin((idx[:, 0] - ci) ** 2 + (idx[:, 1] - cj) ** 2)])]
    m = lab == piece
    soft = ndimage.gaussian_filter(m.astype(float), sigma=max(1, r * .45))
    contours = measure.find_contours(soft, .5)
    if not contours: continue
    c = max(contours, key=len)
    ring = [[round(x + (x0 + (col + .5) * CELL) / (k * 111.2), 3), round(y + (y0 + (row + .5) * CELL) / 111.2, 3)] for row, col in c]
    ring = ring[::3]
    if len(ring) < 4: continue
    ring.append(ring[0])
    shards[cid % SHARDS][str(cid)] = ring
    done += 1

os.makedirs(OUT, exist_ok=True)
size = 0
for i, s in enumerate(shards):
    p = f'{OUT}/{i:02d}.json'
    json.dump(s, open(p, 'w'), separators=(',', ':'))
    size += os.path.getsize(p)
print(f'{done} of {len(cities)} cities outlined, {size // 1024} KB in {SHARDS} files')
