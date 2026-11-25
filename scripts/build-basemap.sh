#!/usr/bin/env bash
# Builds the astrocartography map's basemap: static/data/map/basemap.pmtiles, one file of vector tiles (zoom 0-8)
# read straight from our own site with range requests, so no map service is asked for anything.
# Natural Earth 1:10m (public domain): land, minor islands, lakes, rivers, country borders, state lines, places
# (with their names in the site's languages), and the countries themselves (by ISO code) for the soft glow on the
# countries that suit you.
# Needs tippecanoe (2.x) and python3. Downloads ~110 MB into .cache/ne/. The result is committed.
# Run: bash scripts/build-basemap.sh
set -euo pipefail
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
mkdir -p .cache/ne
cd .cache/ne
for f in ne_10m_land ne_10m_minor_islands ne_10m_lakes ne_10m_rivers_lake_centerlines ne_10m_admin_0_boundary_lines_land \
	ne_10m_admin_1_states_provinces_lines ne_10m_populated_places ne_10m_admin_0_countries; do
	[ -s "$f.geojson" ] || curl -sfL -o "$f.geojson" "$NE/$f.geojson"
done
# Only the fields the map reads: a place's name, its names in the site's languages where they differ, its rank;
# a country's ISO code.
python3 - <<'EOF'
import json
d = json.load(open('ne_10m_populated_places.geojson'))
for f in d['features']:
    p = f['properties']
    q = {'name': p.get('NAME'), 'rank': p.get('SCALERANK', 10)}
    for lang in ['en', 'ru', 'uk', 'pl', 'it', 'es', 'pt', 'fr', 'de', 'tr', 'zh', 'ja']:
        local = (p.get('NAME_' + lang.upper()) or '').strip()
        if local and local != q['name']: q['name_' + lang] = local
    f['properties'] = q
json.dump(d, open('places.geojson', 'w'), ensure_ascii=False)
c = json.load(open('ne_10m_admin_0_countries.geojson'))
for f in c['features']:
    p = f['properties']
    code = p.get('ISO_A2_EH') if p.get('ISO_A2_EH') not in (None, '-99') else p.get('ISO_A2')
    f['properties'] = {'code': code}
json.dump(c, open('countries.geojson', 'w'))
EOF
# -r1: no place is dropped at low zoom (big cities would otherwise vanish until zoom 7).
tippecanoe -q -o ../../static/data/map/basemap.pmtiles --force -Z0 -z8 -r1 \
	-L land:ne_10m_land.geojson -L islands:ne_10m_minor_islands.geojson -L lakes:ne_10m_lakes.geojson \
	-L rivers:ne_10m_rivers_lake_centerlines.geojson -L borders:ne_10m_admin_0_boundary_lines_land.geojson \
	-L states:ne_10m_admin_1_states_provinces_lines.geojson -L places:places.geojson -L countries:countries.geojson \
	-y name -y rank -y code $(for l in en ru uk pl it es pt fr de tr zh ja; do printf -- '-y name_%s ' $l; done) --no-tile-size-limit --simplification=6 --detect-shared-borders --coalesce-densest-as-needed
ls -la ../../static/data/map/basemap.pmtiles
