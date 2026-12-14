import math
from px import Canvas,shades,hexc,mix
def golem(dir,mode,f,nf=8):
    cv=Canvas(64,64);st=shades('#8d8a85');dk=shades('#6a6662');moss=shades('#5a8a3a');gl=hexc('#60e0ff')
    side=dir in(1,3);bob=0;sw=0;st_=0;atk=None
    if mode=='walk' and f>0:
        ph=(f-1)/nf*2*math.pi;bob=-round(abs(math.sin(ph)));sw=math.sin(ph)*2;st_=math.sin(ph)*3
    if mode=='atk':atk=[(-2,-8),(-3,-10),(2,4),(3,5),(1,2),(0,0)][min(f,5)]
    cx=31.5;by=bob
    # pernas
    if side:
        for o,z in((st_,5),(-st_,3)):cv.ell(cx+o,56,4,4.5,dk,z=z)
    else:
        for x in(cx-5,cx+5):cv.ell(x,56,4,4.5,dk,z=5)
    # tronco de pedra
    if side:cv.poly([(cx-8,34+by),(cx+8,34+by),(cx+10,46+by),(cx+6,54),(cx-7,54),(cx-10,45+by)],st,z=10)
    else:cv.poly([(cx-13,34+by),(cx+13,34+by),(cx+12,46+by),(cx+8,54),(cx-8,54),(cx-12,46+by)],st,z=10)
    # rachaduras e musgo
    if dir!=0:
        cv.line(cx-4,38+by,cx-1,44+by,st['dd'],z=12);cv.line(cx-1,44+by,cx+2,46+by,st['dd'],z=12)
        cv.ell(cx+6,37+by,3,1.5,moss,z=12);cv.ell(cx-8,49+by,2.5,1.2,moss,z=12)
        # runa brilhante no peito
        if not side:
            for p in[(cx,41),(cx-1,42),(cx+1,42),(cx,43),(cx,40)]:cv.put(p[0],p[1]+by,gl,z=13)
    else:
        cv.ell(cx,40+by,6,3,moss,z=12)
    # braços (pedras)
    def arm(x,y,z):
        cv.ell(x,y,4.5,4,st,z=z);cv.ell(x,y+6,4,3.5,dk,z=z+1);cv.ell(x+.5,y+11,5,4,st,z=z+2)
    if side:
        if atk:arm(cx+4+atk[0],34+by+atk[1]*.7,z=25)
        else:arm(cx+2+sw,36+by,z=25)
        arm(cx-3-sw,36+by,z=2)
    else:
        oy=atk[1]*.6 if atk else 0
        arm(cx-15,36+by-sw*.5+(oy if dir==2 else 0),z=20 if dir==2 else 4);arm(cx+15,36+by+sw*.5+(oy if dir==0 else 0),z=20 if dir==2 else 4)
    # cabeça pequena embutida
    hy=30+by
    if side:cv.ell(cx+3,hy,6,5,st,z=30)
    else:cv.ell(cx,hy,6.5,5,st,z=30)
    if dir==2:
        for x in(cx-3,cx+2):cv.put(x,hy+1,gl,z=31);cv.put(x+1,hy+1,mix(gl,(255,255,255),.5),z=31)
        cv.line(cx-5,hy-1,cx+5,hy-1,st['dd'],z=31)
    elif side:
        cv.put(cx+6,hy+1,gl,z=31);cv.put(cx+7,hy+1,gl,z=31)
    return cv
def creature(kind,dir,f,W,Hh):
    cv=Canvas(W,Hh);side=dir in(1,3);t=f/3*2*math.pi
    bx=W/2-.5;gy=Hh-5
    if kind=='slime':
        sq=[0,1,-1][f];pal=shades('#5ad06a')
        cv.ell(bx,gy-7+sq*.5,10+sq,8-sq,pal,z=5);cv.ell(bx-3,gy-11,3,2,{'hi':(255,255,255),'lt':(230,255,230),'b':(200,255,210),'dk':(160,230,170),'dd':(0,0,0),'ol':(0,0,0)},z=6)
        if dir!=0:
            ex=[0,-4,0,4][dir]
            for x in(bx-4+ex,bx+3+ex):
                if side and ((dir==3 and x<bx+ex-1) or (dir==1 and x>bx+ex)):continue
                for yy in range(3):cv.put(x,gy-9+yy,(20,40,24),z=7);cv.put(x+1,gy-9+yy,(20,40,24),z=7)
                cv.put(x,gy-9,(250,255,250),z=8)
            cv.put(bx+ex,gy-4,(30,70,40),z=7);cv.put(bx+ex-1,gy-5,(30,70,40),z=7);cv.put(bx+ex+1,gy-5,(30,70,40),z=7)
    elif kind=='bat':
        pal=shades('#5a3a7a');w=[1,-2,0][f]
        cv.ell(bx,gy-14,4.5,4,pal,z=10)
        for s_ in(-1,1):
            cv.poly([(bx+s_*3,gy-15),(bx+s_*13,gy-20+w*2),(bx+s_*11,gy-12+w),(bx+s_*7,gy-13),(bx+s_*5,gy-11)],shades('#3a2450'),z=8)
        if dir!=0:
            for x in(bx-2,bx+1):cv.put(x,gy-15,(255,80,80),z=12)
            cv.put(bx-1,gy-12,(255,255,255),z=12);cv.put(bx+1,gy-12,(255,255,255),z=12)
        for s_ in(-1,1):cv.put(bx+s_*3,gy-19,pal['b'],z=11);cv.put(bx+s_*3,gy-18,pal['b'],z=11)
    elif kind=='bee':
        y=gy-14;w=[1,-1,0][f]
        cv.ell(bx,y,6,4.5,shades('#f2c030'),z=10)
        for xx in(-2,1):
            for yy in range(-4,5):cv.put(bx+xx,y+yy,(40,30,20),z=11) if abs(yy)<4 else None
        cv.ell(bx+(5 if dir==3 else -5 if dir==1 else 0),y-1 if side else y-3,3,3,shades('#3a2a1a'),z=12)
        for s_ in(-1,1):cv.ell(bx+s_*4,y-6+w,3.5,2.5,{'hi':(255,255,255),'lt':(230,240,255),'b':(200,220,255),'dk':(160,180,230),'dd':(0,0,0),'ol':(0,0,0)},z=9)
        if dir!=1:cv.put(bx-7 if dir==3 else bx,y+4 if not side else y,(60,40,20),z=12)
    elif kind=='snake':
        pal=shades('#4aa04a')
        for i in range(7):
            a=i/6;x=bx-9+a*18 if side else bx+math.sin(a*5+t)*4;y=gy-3-(0 if side else a*0)+math.sin(a*6+t)*1.5
            if not side:x=bx+math.sin(a*6+t)*5;y=gy-2-i*1.2
            cv.ell(x,y,3.6,3,pal,z=5+i)
        hx=bx+(9 if dir==3 else -9 if dir==1 else 0);hy=gy-12 if not side else gy-8
        cv.ell(hx,hy,5,4,pal,z=20)
        if dir!=0:
            for x in((hx-2,hx+1) if not side else (hx+(1 if dir==3 else -2),)):cv.put(x,hy-1,(250,220,60),z=21)
            cv.put(hx+(4 if dir==3 else -4 if dir==1 else 0),hy+2,(220,40,60),z=21)
    elif kind=='eye':
        y=gy-16;b=shades('#e8e0e0');cv.ell(bx,y,10,10,b,z=10)
        for i in range(5):
            a=i/4*math.pi;cv.line(bx+math.cos(a)*9,y+8,bx+math.cos(a)*11+math.sin(t+i)*2,y+16,(150,40,60),z=8)
        if dir!=0:
            ex=[0,-4,0,4][dir];cv.ell(bx+ex,y,5,5,shades('#c83a3a'),z=11);cv.ell(bx+ex,y,2.2,2.6,shades('#1a0a10'),z=12,shade=False);cv.put(bx+ex-1,y-2,(255,255,255),z=13)
        for i in range(3):cv.line(bx-8+i*3,y-4+i,bx-5+i*3,y-2+i,(200,90,100),z=11) if dir!=2 else None
    elif kind=='ghost':
        y=gy-20+[0,-1,1][f];pal={'hi':(255,255,255),'lt':(240,244,255),'b':(214,222,246),'dk':(170,180,220),'dd':(120,130,180),'ol':(70,70,120)}
        cv.ell(bx,y,11,11,pal,z=10)
        pts=[(bx-11,y),(bx+11,y)]+[(bx+11-i*22/6,y+14+(3 if i%2 else -1)+math.sin(t+i)) for i in range(7)]
        cv.poly(pts,pal,z=9)
        if dir!=0:
            ex=[0,-3,0,3][dir]
            for x in((bx-5+ex,bx+3+ex) if not side else (bx+ex*1.5,)):
                cv.ell(x,y,1.8,2.8,{'hi':(30,20,50),'lt':(30,20,50),'b':(30,20,50),'dk':(30,20,50),'dd':(0,0,0),'ol':(0,0,0)},z=11,shade=False)
            cv.ell(bx+ex,y+6,2,1.6,{'hi':(30,20,50),'lt':(30,20,50),'b':(30,20,50),'dk':(30,20,50),'dd':(0,0,0),'ol':(0,0,0)},z=11,shade=False)
            cv.put(bx-8+ex,y+3,(255,170,190),z=11);cv.put(bx+7+ex,y+3,(255,170,190),z=11)
    elif kind=='flor':
        st=shades('#3a8a3a');y=gy
        cv.line(bx,y,bx+math.sin(t)*3,y-30,st['b'],z=5,w=3)
        for s_ in(-1,1):cv.poly([(bx,y-8),(bx+s_*16,y-14),(bx+s_*8,y-4)],shades('#4aa04a'),z=6)
        hy=y-38+[0,-2,1][f];op=[4,8,2][f]
        hp=shades('#c83a5a')
        cv.ell(bx,hy-op*.6,14,9,hp,z=10);cv.ell(bx,hy+op*.6,13,7,hp,z=9)
        cv.ell(bx,hy,11,op*.8+.5,{'hi':(60,10,20),'lt':(60,10,20),'b':(40,6,14),'dk':(30,4,10),'dd':(0,0,0),'ol':(0,0,0)},z=11,shade=False)
        for i in range(-3,4):cv.put(bx+i*3,hy-op*.8+1,(250,245,230),z=12);cv.put(bx+i*3+1,hy+op*.8-1,(250,245,230),z=12)
        for i in range(6):
            a=i/6*2*math.pi;cv.ell(bx+math.cos(a)*14,hy-op*.6+math.sin(a)*8,2.5,2.5,shades('#f2d060'),z=8)
    return cv
