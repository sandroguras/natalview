"""Build map labels from GeoNames IDs and Natural Earth. Run after build-map-cities.mjs."""
import glob
import json
import os
import re
import unicodedata
import urllib.request
import zipfile

URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson'
CACHE = '.cache/ne/ne_10m_populated_places.geojson'
OUT = 'static/data/map/names'
LANGS = 'en ru uk pl ro it es pt fr de tr zh ja'.split()

if not os.path.exists(CACHE):
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    urllib.request.urlretrieve(URL, CACHE)

cities = json.load(open('static/data/map/cities.json'))['cities']
ids = {str(c[0]).encode() for c in cities}
wiki = {}
labels = {}
# The same GeoNames download as npm run build:places. Never transfer names from
# a nearby city merely because it has a similar population (Zapopan vs Guadalajara).
with zipfile.ZipFile('.cache/geonames/alternateNamesV2.zip') as z:
    for line in z.open('alternateNamesV2.txt'):
        cols = line.split(b'\t')
        if cols[1] not in ids or cols[6] == b'1' or cols[7] == b'1':
            continue
        cid, lang, name = int(cols[1]), cols[2].decode(), cols[3].decode().strip()
        if lang == 'wkdt':
            wiki[cid] = name
        if lang not in LANGS or not name:
            continue
        if lang == 'ro':
            if re.search('[а-яА-Я]', name):
                continue
            name = name.translate(str.maketrans('şŞţŢ', 'șȘțȚ'))
        if cols[4] == b'1' or (cid, lang) not in labels:
            labels[cid, lang] = name

def folded(s):
    return ''.join(c for c in unicodedata.normalize('NFKD', s or '').lower() if c.isalnum())

places = [f['properties'] for f in json.load(open(CACHE))['features']]
by_id = {p['WIKIDATAID']: p for p in places if p['WIKIDATAID']}
# Reject individual source fields that refer to a district or a different city.
overrides = {
    (1273294, 'uk'): 'Делі',
    (12358576, 'ru'): 'Ваньчжоу',
    (1801180, 'pt'): 'Maoming',
    (1886760, 'tr'): 'Suzhou',
    (1279945, 'ru'): 'Цзюцюань',
    (1279945, 'uk'): 'Цзюцюань',
    (1566319, 'zh'): '太原市（越南）',
    (3492914, 'zh'): '圣地亚哥德洛斯卡瓦耶罗斯',
    (1266049, 'es'): 'Kota',
    (1273780, 'ru'): 'Каттак',
    (703448, 'ja'): 'キーウ',
    **{(703448, lang): 'Kyiv' for lang in ('fr', 'es', 'it', 'pt')},
}
out = {lang: {} for lang in LANGS}
for cid, name, cc, lat, lon, pop in cities:
    p = by_id.get(wiki.get(cid))
    if not p and cid not in wiki:
        # Without a shared identifier require the same country, name and vicinity.
        key = folded(name)
        matches = [r for r in places if r['ISO_A2'] == cc and abs(r['LATITUDE'] - lat) < .25
                   and abs(r['LONGITUDE'] - lon) < .25 and key == folded(r['NAME_EN'] or r['NAME'])]
        if len(matches) == 1:
            p = matches[0]
    for lang in LANGS:
        local = ((p or {}).get('NAME_' + lang.upper()) or '').strip() or labels.get((cid, lang))
        local = overrides.get((cid, lang), local)
        if lang == 'tr' and local:
            local = local.replace('ș', 'ş').replace('Ș', 'Ş')
        if local and local != name:
            out[lang][str(cid)] = local

os.makedirs(OUT, exist_ok=True)
for lang, names in out.items():
    json.dump(names, open(f'{OUT}/{lang}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('Names per language:', {l: len(n) for l, n in out.items()})

# Search also needs the ID, coordinates, region and zone for a spelling whose
# first character has no corresponding GeoNames shard. Keep CJK on demand.
records = {}
for path in glob.glob('static/data/places/????.json'):
    for row in json.load(open(path))['rows']:
        if str(row[0]).encode() in ids:
            records[row[0]] = row[:8]

# Reviewed search-only spellings from the previous Natural Earth dictionaries.
# Never import all previous labels: some belonged to neighboring cities.
aliases = {
    1801180: ['Маомін'],  # Maoming
    1272979: ['丹巴德'],  # Dhanbad
    2548885: ['非斯'],  # Fes
    1278994: ['Праяградж'],  # Prayagraj
    1254388: ['Тіручирапаллі'],  # Tiruchirappalli
    1679432: ['Cidade de Zamboanga', 'Ciudad Zamboanga'],  # Zamboanga
    1786455: ['Xian de Yishui', 'Yishui County', 'Ішуй', '沂水县', '沂水県'],  # Yishui
    7602670: ['Zhucheng', 'Чжучен', '諸城市', '诸城'],  # Zhu Cheng City
    1256436: ['索拉普'],  # Sholapur
    2317765: ['Заріа'],  # Zaria
    1254348: ['Тірупур', 'ティルップール'],  # Tiruppur
    1269920: ['Хублі', 'フブリ', '胡布利'],  # Hubballi
    2038087: ['Ченде'],  # Chengde
    1804586: ['莱阳', '莱陽市'],  # Laiyang
    1845604: ['Чхонджу'],  # Cheongju-si
    292913: ['Ель-Айн'],  # Al Ain City
    107304: ['Bureyde', 'ブライダフ', '布赖代'],  # Buraydah
    1262801: ['ムラーダーバード', '莫拉达巴德'],  # Morādābād
    1645528: ['登巴萨'],  # Denpasar
    1804153: ['Лешань'],  # Leshan
    1259425: ['Пондичерри', 'Пудучеррі'],  # Puducherry
    2036075: ['凌源', '凌源市'],  # Lingyuan
    1642858: ['Cambi', 'Джамбі', 'ジャンビ', '占碑'],  # Jambi City
    1185186: ['Cumilla', 'Комілла', '库米拉'],  # Comilla
    1805611: ['Jingmen City', 'Цзінмень'],  # Jingmen
    360761: ['Almançora', 'Mansure', 'Ель-Мансура', 'マンスーラ', '曼苏拉'],  # Al Mansurah
    1273780: ['カタク'],  # Cuttack
    703845: ['Krivói Rog', '克里沃罗格'],  # Kryvyy Rih
    13512502: ['Mengzi City', 'Менцзи', 'Мэнцзы'],  # Mengzi
    1165221: ['シェーフープラ'],  # Shekhupura
    1734759: ['Melaka City', 'ムラカ'],  # Malacca
    121801: ['Урмія', 'オルーミーイェ', '乌尔米耶'],  # Orūmīyeh
    1269321: ['Dżammu', '查谟'],  # Jammu
    2338900: ['Іфе', 'イフェ', '伊費'],  # Ile-Ife
    1814760: ['Chuxiong City'],  # Chuxiong
    694423: ['Sivastopol'],  # Sevastopol
    1270752: ['古巴尔嘎'],  # Kalaburagi
    2540483: ['Uchda'],  # Oujda
    359783: ['Asiut', 'Asjut', 'アスユート', '艾斯尤特'],  # Assiut
    1133616: ['Mezar-ı Şerif', 'Мазарі-Шариф', '马扎里沙里夫'],  # Mazār-e Sharīf
    361320: ['Faium', 'Faiyum', 'Feyyum', 'Médinet el-Fayoum', 'Файюм', 'ファイユーム', '法尤姆'],  # Al Fayyum
    4011743: ['Вікторія-де-Дуранго'],  # Victoria de Durango
    1280849: ['Kashgar City'],  # Kashgar
    1263780: ['Мангалор'],  # Mangaluru
    609655: ['Караганди', '卡拉干达'],  # Karagandy
    1846266: ['Ciudad de Jeju', 'Jeju-si', '济州'],  # Jeju City
    57289: ['Hargejsa', 'Hargheisa', 'Гаргейса', 'Харгейса', '哈尔格萨'],  # Hargeysa
    2747373: ['Haia', 'ハーグ'],  # The Hague
    1711005: ['Cidade de Iloilo', 'Ciudad Iloílo', 'Ілоіло', 'イロイロ', '伊洛伊洛'],  # Iloilo
    6324729: ['Галіфакс', '哈利法克斯'],  # Halifax
    355449: ['Есна', 'エスナ', '伊斯纳'],  # Esna
    330186: ['Адама', 'アダマ', '阿达玛'],  # Nazrēt
    1873757: ['Nampho', '南浦特別市'],  # Namp’o
    1729564: ['バコロド', '描戈律'],  # Bacolod City
    2512989: ['Palma de Majorque'],  # Palma
    2327735: ['オグボモショ', '奥博莫绍'],  # Ogbomoso
    1806097: ['Ninde', 'Нінде'],  # Ningde
    584923: ['Сумгайыт', 'Сумгаїт', '苏姆盖特'],  # Sumgayit
    109353: ['Al-Chardż', 'al-Chardsch', 'Ель-Хардж', 'アル・カルジ'],  # Al Kharj
    3526617: ['Халапа-Энрикес', '哈拉帕'],  # Xalapa de Enríquez
    1276509: ['Белларі', 'ベラーリー'],  # Ballari
    204405: ['Увіра', 'ウビラ', '乌维拉'],  # Uvira
    10630449: ['Région de la Sunshine Coast', 'Sunshine Coast Region', 'regione di Sunshine Coast', 'Саншайн-Кост'],  # Sunshine Coast
    379003: ['Al-Ubajid', 'El Ubeyd', 'Ель-Обейд', 'オベイド', '欧拜伊德'],  # El Obeid
    3672778: ['サンフアン・デ・パスト', '帕斯托'],  # Pasto
    1621177: ['Yogyakarta City', "Джок'якарта"],  # Yogyakarta
    2326171: ['Ondo City', 'オンド', '翁多'],  # Ondo
    3466779: ['カスカーフェル'],  # Cascavel
    1279228: ['Ahmadnagar', 'アフマドナガル', '艾哈迈德讷格尔'],  # Ahilyanagar
    2441291: ['Мараді', '马拉迪'],  # Maradi
    1275198: ['ブラフマプル'],  # Brahmapur
    2214846: ['Місурата', '米苏拉塔'],  # Misratah
    3348078: ['Квито', 'Куїто', '奎托'],  # Cuíto
    3516266: ['タパチュラ'],  # Tapachula de Córdova y Ordóñez
    1721906: ['カバナチュアン', '甲万那端'],  # Cabanatuan City
    1256515: ['シヴァモッガ', '诗法摩嘎'],  # Shivamogga
    1256728: ['Şahcihanpur', 'シャージャハンプール', '斯哈赫贾汉普尔'],  # Shāhjānpur
    1520316: ['Оскемен', 'オスケメン', '厄斯克门'],  # Ust-Kamenogorsk
    1711082: ['Іліган', 'イリガン', '伊利甘'],  # Iligan City
    1870883: ['Сарівон', '沙里院', '沙里院市'],  # Sariwŏn-si
    3516355: ['Тампіко'],  # Tampico
    1277029: ['バルダマーン', '巴尔达曼'],  # Barddhamān
}

for cjk, filename in [(False, 'aliases'), (True, 'aliases-cjk')]:
    rows = []
    for cid, *_ in cities:
        variants = {names.get(str(cid)) for names in out.values()}
        variants.update(aliases.get(cid, []))
        historic = ['キエフ'] if cjk and cid == 703448 else []
        variants = sorted(s for s in variants if s and bool(re.search('[ぁ-ヿ㐀-鿿]', s)) == cjk)
        if variants or historic:
            rows.append(records[cid] + [variants, historic])
    with open(f'static/data/map/{filename}.json', 'w') as f:
        json.dump(dict(v=1, countries={}, rows=rows), f, ensure_ascii=False, separators=(',', ':'))
