# Builds the map's city names in each language: static/data/map/names/<lang>.json, {city id: name}.
# From Natural Earth's populated places (1:10m, public domain), which carry names in most of the site's languages:
# each city of static/data/map/cities.json takes the Natural Earth place at the same spot (within 8 km at a like
# population, or within 30 km under a like name). Only names that differ from the city's own (GeoNames) name are
# kept; a city without a match, or a language Natural Earth lacks, shows that name. Romanian takes the English one.
# Run: python3 scripts/build-map-names.py (downloads ~19 MB into .cache/ne/). The result is committed; rerun after
# scripts/build-map-cities.mjs.
import difflib, json, math, os, re, unicodedata, urllib.request

URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson'
CACHE = '.cache/ne/ne_10m_populated_places.geojson'
OUT = 'static/data/map/names'
LANGS = {'en': 'NAME_EN', 'ru': 'NAME_RU', 'uk': 'NAME_UK', 'pl': 'NAME_PL', 'ro': 'NAME_EN', 'it': 'NAME_IT', 'es': 'NAME_ES',
         'pt': 'NAME_PT', 'fr': 'NAME_FR', 'de': 'NAME_DE', 'tr': 'NAME_TR', 'zh': 'NAME_ZH', 'ja': 'NAME_JA'}

if not os.path.exists(CACHE):
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    urllib.request.urlretrieve(URL, CACHE)
places = [f['properties'] | {'lon': f['geometry']['coordinates'][0], 'lat': f['geometry']['coordinates'][1]} for f in json.load(open(CACHE))['features']]

def plain(s):
    s = unicodedata.normalize('NFKD', s or '')
    return re.sub(r'[^a-z]', '', ''.join(c for c in s if not unicodedata.combining(c)).lower())

def km(a_lat, a_lon, b_lat, b_lon):
    h = math.sin(math.radians(b_lat - a_lat) / 2) ** 2 + math.cos(math.radians(a_lat)) * math.cos(math.radians(b_lat)) * math.sin(math.radians(b_lon - a_lon) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))

def alike(name, p):
    a = plain(name)
    for n in [p.get('NAME'), p.get('NAME_EN'), p.get('NAMEASCII')] + (p.get('NAMEALT') or '').split('|'):
        b = plain(n)
        if a and b and (a == b or a in b or b in a or difflib.SequenceMatcher(None, a, b).ratio() >= 0.75): return True
    return False

cities = json.load(open('static/data/map/cities.json'))['cities']
out = {lang: {} for lang in LANGS}
matched = 0
for cid, name, cc, lat, lon, pop in cities:
    best = None
    for p in places:
        if abs(p['lat'] - lat) > 0.4: continue
        d = km(lat, lon, p['lat'], p['lon'])
        if d > 30: continue
        big = max(p.get('POP_MAX') or 0, 1)
        if alike(name, p) or (d < 8 and 1 / 3 <= big / max(pop, 1) <= 3):
            if best is None or d < best[0]: best = (d, p)
    if not best: continue
    matched += 1
    for lang, field in LANGS.items():
        local = (best[1].get(field) or '').strip()
        if local and local != name: out[lang][str(cid)] = local

os.makedirs(OUT, exist_ok=True)
for lang, names in out.items():
    json.dump(names, open(f'{OUT}/{lang}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{matched} of {len(cities)} cities matched; names per language:', {l: len(n) for l, n in out.items()})
