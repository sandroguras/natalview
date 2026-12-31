"""Pack Solar Cycle Science AR_Database fixed-width records. Run from this directory with the download directory as argument."""
import datetime as dt
import struct
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

source = Path(sys.argv[1])
records = defaultdict(list)
missing = set()


def parse(lines):
    for r in lines:
        if len(r) != 74:
            raise ValueError("Unexpected archive format")
        year = int(r[:4])
        day = dt.date(year, int(r[4:6]), int(r[6:8]))
        if not r[12:20].strip():
            missing.add(day)
            continue
        suffix = ord(r[20]) if year >= 1982 and r[20] != ' ' else 0
        records[day].append(struct.pack(
            '<IHHHhB', int(r[12:20]) | (suffix << 24), int(r[40:44]),
            round(float(r[45:50]) * 1000), round(float(r[51:56]) * 10),
            round(float(r[63:68]) * 10), int(r[35:39]) if year >= 1982 else 255
        ))


with zipfile.ZipFile(next(source.glob('Greenwich*1874-2024Archive.zip'))) as z:
    for year in range(1874, 2025):
        name, = [n for n in z.namelist() if n.endswith(f'/g{year}.txt')]
        parse(z.read(name).decode('ascii').splitlines())
for year in [2025, 2026]:
    parse((source / f'g{year}.txt').read_text().splitlines())

day = dt.date(1874, 5, 1)
end = dt.date(2026, 10, 31)
if missing.intersection(records) or max(records) < end:
    raise ValueError("Unexpected dates")
data = bytearray()
while day <= end:
    groups = records.get(day, [])
    data.append(255 if day in missing else len(groups))
    data.extend(b''.join(groups))
    day += dt.timedelta(days=1)
Path('groups71.bin').write_bytes(data)
