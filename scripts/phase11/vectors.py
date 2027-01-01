"""Generate DE440s samples (km, TDB) for the Explorer and independent checks."""
import numpy as np
from jplephem.spk import SPK

kernel = SPK.open('.cache/de440s.bsp')
def pos(i, j, t):
    return kernel[i,j].compute(t)

def lunar(t):
    earth = pos(0,3,t) + pos(3,399,t)
    delay = 1.3 / 86400
    for _ in range(3):
        distance = np.linalg.norm(pos(0,3,t-delay)+pos(3,301,t-delay)-earth,axis=0)
        delay = distance / (299792.458 * 86400)
    return distance

t = np.arange(2396768.,2506336.,1.)
for start in range(0,len(t),8000):
    with open('.cache/moon11.bin','ab' if start else 'wb') as f:
        lunar(t[start:start+8000]).astype('<f8').tofile(f)
pos(0,10,t[::8]).T.astype('<f8').tofile('.cache/sun11.bin')
grid=np.arange(2400000.321,2505000,103.37)
np.column_stack([grid,lunar(grid),pos(0,10,grid).T]).astype('<f8').tofile('.cache/check11.bin')
a,b=2461472.,2461473.
for _ in range(45):
    mid=(a+b)/2
    if np.linalg.norm(pos(0,10,mid))>695700: a=mid
    else: b=mid
print('Crossing TDB',mid,'J2000 barycentric radius',np.linalg.norm(pos(0,10,2451545.))/695700)
