import sys, colorsys
from PIL import Image
def frames(path, fw=80):
    im=Image.open(path).convert('RGBA'); return [im.crop((x,0,x+fw,im.height)) for x in range(0,im.width,fw)]
def measure(im):
    px=im.load(); W,H=im.size
    pts={(x,y) for x in range(W) for y in range(H) if px[x,y][3]>0}
    semi=sum(1 for p in pts if px[p][3]<255)
    cols={px[p][:3] for p in pts}
    mint=lone=interior_black=0
    for (x,y) in pts:
        r,g,b=px[x,y][:3]; h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
        if 0.40<=h<=0.50 and s>=0.25 and v>=0.45: mint+=1
        nb=[(x+1,y),(x-1,y),(x,y+1),(x,y-1)]
        if not any(n in pts and px[n][:3]==(r,g,b) for n in nb): lone+=1
        if all(n in pts for n in nb) and max(r,g,b)<48: interior_black+=1
    ys=[p[1] for p in pts]
    n=len(pts)
    return dict(colours=len(cols), mint=mint/n, lone=lone/n, interior_black=interior_black/n, semi_alpha=semi, height=max(ys)-min(ys)+1, feet_y=max(ys))
def avg(ms): return {k:(sum(m[k] for m in ms)/len(ms)) for k in ms[0]}
for path in sys.argv[1:]:
    ms=[measure(f) for f in frames(path) if f.getbbox()]
    a=avg(ms)
    print(f"{path:55s} colours {a['colours']:5.0f}  mint {a['mint']*100:4.0f}%  lone {a['lone']*100:4.0f}%  int-black {a['interior_black']*100:4.0f}%  semi-alpha px {a['semi_alpha']:4.0f}  height {a['height']:.0f}  feet_y {a['feet_y']:.0f}")
