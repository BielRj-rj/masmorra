# pequena biblioteca de pixel art: camadas com cor + contorno automático
from PIL import Image
import math
def hexc(h):
    h=h.lstrip('#');return tuple(int(h[i:i+2],16) for i in (0,2,4))
def mix(a,b,t):return tuple(int(round(a[i]+(b[i]-a[i])*t)) for i in range(3))
def shades(base):
    c=hexc(base) if isinstance(base,str) else base
    return {'hi':mix(c,(255,250,235),.38),'lt':mix(c,(255,250,235),.16),'b':c,'dk':mix(c,(20,12,40),.32),'dd':mix(c,(14,8,30),.55),'ol':mix(c,(12,6,24),.78)}
class Canvas:
    def __init__(s,w,h):
        s.w=w;s.h=h;s.px={}   # (x,y)->(rgb,layerid,z)
        s.z=0
    def put(s,x,y,c,z=None):
        x=int(x);y=int(y)
        if 0<=x<s.w and 0<=y<s.h:
            zz=s.z if z is None else z
            o=s.px.get((x,y))
            if o is None or zz>=o[1]: s.px[(x,y)]=(c,zz)
    def get(s,x,y):
        o=s.px.get((int(x),int(y)));return o[0] if o else None
    def ell(s,cx,cy,rx,ry,pal,light=(-.6,-.7),z=None,shade=True):
        # elipse com sombreamento (luz vem de cima-esquerda)
        for y in range(int(cy-ry)-1,int(cy+ry)+2):
            for x in range(int(cx-rx)-1,int(cx+rx)+2):
                dx=(x+.5-cx)/max(rx,.5);dy=(y+.5-cy)/max(ry,.5)
                d=dx*dx+dy*dy
                if d<=1.0:
                    if not shade: s.put(x,y,pal['b'],z);continue
                    l=-(dx*light[0]+dy*light[1])
                    if d>0.72 and l<0.1: c=pal['dk']
                    elif l>0.55 and d<0.5: c=pal['hi']
                    elif l>0.2: c=pal['lt']
                    elif l<-0.45: c=pal['dk']
                    else: c=pal['b']
                    s.put(x,y,c,z)
    def rect(s,x0,y0,x1,y1,pal,z=None,shade=True,vert=False):
        x0,y0,x1,y1=int(round(x0)),int(round(y0)),int(round(x1)),int(round(y1))
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                if not shade:s.put(x,y,pal['b'] if isinstance(pal,dict) else pal,z);continue
                c=pal['b']
                if x==x0: c=pal['lt']
                if x==x1 or y==y1: c=pal['dk']
                if y==y0 and x!=x1: c=pal['lt']
                s.put(x,y,c,z)
    def poly(s,pts,pal,z=None,shade=True):
        xs=[p[0] for p in pts];ys=[p[1] for p in pts]
        for y in range(int(min(ys)),int(max(ys))+1):
            for x in range(int(min(xs)),int(max(xs))+1):
                if inside(x+.5,y+.5,pts):
                    c=pal['b']
                    if shade:
                        # borda: escura à direita/embaixo, clara em cima/esquerda
                        r=inside(x+1.5,y+.5,pts);b=inside(x+.5,y+1.5,pts);l=inside(x-.5,y+.5,pts);t=inside(x+.5,y-.5,pts)
                        if not r or not b: c=pal['dk']
                        elif not l or not t: c=pal['lt']
                    s.put(x,y,c,z)
    def line(s,x0,y0,x1,y1,c,z=None,w=1):
        n=int(max(abs(x1-x0),abs(y1-y0)))+1
        for i in range(n+1):
            t=i/max(n,1);x=x0+(x1-x0)*t;y=y0+(y1-y0)*t
            for ox in range(w):
                for oy in range(w): s.put(x+ox-(w//2),y+oy-(w//2),c,z)
    def image(s,outline=True,olc=(22,14,38)):
        im=Image.new('RGBA',(s.w,s.h),(0,0,0,0));P=im.load()
        for (x,y),(c,z) in s.px.items(): P[x,y]=c+(255,)
        if outline:
            out=[]
            for y in range(s.h):
                for x in range(s.w):
                    if P[x,y][3]==0:
                        nb=[(x+1,y),(x-1,y),(x,y+1),(x,y-1)]
                        cs=[P[a,b] for a,b in nb if 0<=a<s.w and 0<=b<s.h and P[a,b][3]>0]
                        if cs:
                            # contorno colorido: versão bem escura da cor vizinha
                            c=cs[0][:3];out.append((x,y,mix(c,olc,.72)))
            for x,y,c in out:P[x,y]=c+(255,)
        return im
def inside(x,y,pts):
    n=len(pts);j=n-1;r=False
    for i in range(n):
        xi,yi=pts[i];xj,yj=pts[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi+1e-9)+xi: r=not r
        j=i
    return r
def white(im):
    im=im.copy();P=im.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            if P[x,y][3]>0:P[x,y]=(255,255,255,P[x,y][3])
    return im
