"""Extract bright stars and named stars from David Nash's HYG 4.1, CC BY-SA 4.0."""
import csv,json,subprocess
from pathlib import Path
src=Path('.cache/stars.csv')
if not src.exists():
    subprocess.run(['curl','-fsSL','https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv','-o',str(src)],check=True)
greek=dict(zip('Alp Bet Gam Del Eps Zet Eta The Iot Kap Lam Mu Nu Xi Omi Pi Rho Sig Tau Ups Phi Chi Psi Ome'.split(),'al be ga de ep ze et th io ka la mu nu xi om pi rh si ta up ph ch ps oo'.split()))
stars={}
for r in csv.DictReader(src.open()):
    if r['id']=='0' or not r['mag'] or not (r['proper'] or float(r['mag'])<=3.5):continue
    designation=greek.get(r['bayer'],'')+r['con'] if r['bayer'] in greek else ''
    key=designation if designation and designation not in stars else 'HYG'+r['id']
    stars[key]=[r['proper'] or r['bf'].strip() or key,float(r['mag']),*[float(r[c]) for c in ['x','y','z','vx','vy','vz']]]
assert stars['alCMa'][0]=='Sirius' and stars['alLyr'][0]=='Vega'
Path('.cache/stars8.json').write_text(json.dumps(stars,separators=(',',':')))
print(len(stars))
