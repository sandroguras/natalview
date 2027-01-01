"""Generate a compact index of maxima from Fred Espenak's NASA Five Millennium catalogs."""
from pathlib import Path
import re,json,datetime,subprocess
result={}
for prefix in ['SE','LE']:
    events=[]
    for year in range(1701,2501,100):
        file=Path(f'.cache/{prefix}{year}')
        if not file.exists():
            url=f'https://eclipse.gsfc.nasa.gov/{prefix}cat5/{prefix}{year}-{year+99}.html'
            subprocess.run(['curl','-fsSL','--retry','2','--max-time','25',url,'-o',str(file)],check=True)
        lines=re.sub('<[^>]*>','',file.read_text(encoding='latin1')).splitlines()
        count=0
        for line in lines:
            a=line.split()
            if len(a)<10 or not re.fullmatch(r'\d{5}',a[0]) or not re.fullmatch(r'\d\d:\d\d:\d\d',a[4]):continue
            date=datetime.datetime.strptime(' '.join(a[1:5]),'%Y %b %d %H:%M:%S')
            tt=int((date-datetime.datetime(2000,1,1,12)).total_seconds())
            kind=a[8][0]
            assert kind in 'TPAHN',line
            count+=1
            if 1798<=date.year<=2401:events.append([tt,kind])
        print(prefix,year,count,flush=True)
        assert 200<count<300
    assert all(a[0]<b[0] for a,b in zip(events,events[1:]))
    result[prefix]=events
Path('scripts/phase6/maxima.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
