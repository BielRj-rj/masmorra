import math
from px import Canvas,shades,hexc,mix
AX,AY=31.5,60.0   # âncora: pés
class H:
    def __init__(s,cv,S=1.0,dx=0,dy=0):s.cv=cv;s.S=S;s.dx=dx;s.dy=dy
    def T(s,x,y):return AX+(x-AX)*s.S+s.dx, AY+(y-AY)*s.S+s.dy
    def ell(s,cx,cy,rx,ry,pal,z,**k):
        x,y=s.T(cx,cy);s.cv.ell(x,y,rx*s.S,ry*s.S,pal,z=z,**k)
    def rect(s,x0,y0,x1,y1,pal,z,**k):
        a,b=s.T(x0,y0);c,d=s.T(x1,y1);s.cv.rect(a,b,c,d,pal,z=z,**k)
    def poly(s,pts,pal,z,**k):s.cv.poly([s.T(*p) for p in pts],pal,z=z,**k)
    def px(s,x,y,c,z):
        a,b=s.T(x,y)
        if s.S<=1.05:s.cv.put(a,b,c,z)
        else:
            n=max(1,int(round(s.S)))
            for i in range(n):
                for j in range(n):s.cv.put(a+i,b+j,c,z)
    def line(s,x0,y0,x1,y1,c,z,w=1):
        a,b=s.T(x0,y0);c2,d=s.T(x1,y1);s.cv.line(a,b,c2,d,c,z=z,w=max(1,int(round(w*s.S))))

SKIN={'claro':'#f3c9a0','medio':'#d9a272','escuro':'#9a6440','osso':'#e8e2cc','verde':'#7fae52','pedra':'#8d8a85','roxo':'#b49ad6'}

def humanoid(P,dir,mode,f,nf=8):
    """P: dicionário de aparência. dir 0 cima 1 esq 2 baixo 3 dir. mode 'walk'|'atk'. f frame."""
    cv=Canvas(64,64);S=P.get('S',1.0)
    side=dir in(1,3);flip=dir==1
    if flip:dir2=3
    else:dir2=dir
    h=H(cv,S)
    sk=shades(SKIN.get(P.get('skin','claro'),P.get('skin')))
    top=shades(P['top']);pants=shades(P.get('pants','#4a3a5a'));boot=shades(P.get('boots','#5a3a24'))
    trim=shades(P.get('trim','#e8c060'));belt=shades(P.get('belt','#6a4426'))
    hair=shades(P.get('hair','#5a3a20'))
    bone=P.get('skel',False)
    # animação
    bob=0;lL=lR=0;sw=0;stride=0;atk_arm=None;lean=0
    if mode=='walk' and f>0:
        ph=(f-1)/nf*2*math.pi
        s_=math.sin(ph);bob=-round(abs(math.sin(ph))*1.0)
        lL=max(0,s_)*2.2;lR=max(0,-s_)*2.2;sw=s_*1.8;stride=s_*3.4
    if mode=='atk':
        k=[0,1,2,3,4,5][min(f,5)]
        # 0-1 preparação (braço sobe), 2-3 golpe, 4-5 volta
        atk_arm=[(-6,-9),(-7,-11),(5,2),(7,3),(3,1),(0,0)][k];lean=[0,-1,1,2,1,0][k]
    by=bob  # deslocamento vertical do corpo
    robe=P.get('robe',False);cape=P.get('cape')
    capeP=shades(cape) if cape else None
    bw=P.get('bw',7)   # meia largura do tronco
    hx=0  # deslocamento lateral pela inclinação
    if side: hx=lean
    # ---------- capa (atrás) ----------
    if capeP:
        if dir2==0:
            h.poly([(31.5-bw-1,40+by),(31.5+bw+1,40+by),(31.5+bw+4,57),(31.5-bw-4,57)],capeP,z=30)
        elif side:
            cx=31.5-4+hx
            h.poly([(cx,40+by),(cx+3,40+by),(cx-1+stride*-.3,56),(cx-7,55)],capeP,z=2)
        else:
            h.poly([(31.5-bw-1,41+by),(31.5+bw+1,41+by),(31.5+bw+3,55),(31.5-bw-3,55)],capeP,z=1)
    # ---------- pernas ----------
    if not robe or True:
        if side:
            for i,(off,lift,zz) in enumerate([(stride,lL,6),(-stride,lR,4)]):
                x=31.5+off*0.9+hx*0.3
                y1=59-lift
                h.rect(x-1.5,51+by*.5,x+1.5,y1-2,pants,z=zz)
                h.rect(x-1.5,y1-3,x+2.5+(0 if dir2==3 else 0),y1,boot,z=zz+1)
        else:
            for i,(x,lift) in enumerate([(28.5,lL),(34.5,lR)]):
                y1=59-lift
                h.rect(x-1.5,51,x+1.5,y1-3,pants,z=6)
                h.rect(x-2,y1-3,x+2,y1,boot,z=7)
    # ---------- tronco ----------
    ty0=40+by;ty1=51+by
    if robe:
        rb=P.get('robe_w',3)
        if side:
            h.poly([(31.5-bw+1+hx,ty0),(31.5+bw-1+hx,ty0),(31.5+bw+rb-1+hx*.5,57),(31.5-bw-rb+1+hx*.5,57)],top,z=10)
            h.rect(31.5-bw-rb+1,56,31.5+bw+rb-1,57,shades(P.get('trim','#e8c060')),z=11,shade=False)
        else:
            h.poly([(31.5-bw,ty0),(31.5+bw,ty0),(31.5+bw+rb,57),(31.5-bw-rb,57)],top,z=10)
            h.rect(31.5-bw-rb+1,56,31.5+bw+rb-1,57,trim,z=11,shade=False)
            if dir2==2: h.rect(31,ty0+3,32,56,trim,z=11,shade=False)
    else:
        if side: h.rect(31.5-bw+2+hx,ty0,31.5+bw-2+hx,ty1,top,z=10)
        else: h.rect(31.5-bw,ty0,31.5+bw,ty1,top,z=10)
    # cinto
    if P.get('belt_on',True) and not bone:
        if side: h.rect(31.5-bw+2+hx,ty1-2,31.5+bw-2+hx,ty1-1,belt,z=12,shade=False)
        else:
            h.rect(31.5-bw,ty1-2,31.5+bw,ty1-1,belt,z=12,shade=False)
            if dir2==2: h.rect(30.5,ty1-2,32.5,ty1-1,trim,z=13,shade=False)
    # detalhes do tronco
    if bone and not P.get('armor') and not robe:
        for yy in (42,44,46,48):
            if side:h.line(31.5-3+hx,yy+by,31.5+3+hx,yy+by,sk['dd'],z=14)
            else:h.line(31.5-bw+2,yy+by,31.5+bw-2,yy+by,sk['dd'],z=14)
        if not side:h.line(31.5,41+by,31.5,50+by,sk['dk'],z=15)
    if P.get('armor'):
        ar=shades(P['armor'])
        if side: h.rect(31.5-bw+2+hx,ty0,31.5+bw-2+hx,ty0+7,ar,z=13)
        else:
            h.rect(31.5-bw,ty0,31.5+bw,ty0+7,ar,z=13)
            h.px(31.5-bw+2,ty0+2,ar['hi'],z=14);h.px(31.5-bw+3,ty0+2,ar['hi'],z=14)
        # ombreiras
        if not side:
            h.ell(31.5-bw-1,ty0+1.5,3,2.5,ar,z=20);h.ell(31.5+bw+1,ty0+1.5,3,2.5,ar,z=20)
        else:
            h.ell(31.5+hx,ty0+1.5,3.2,2.5,ar,z=21)
    if P.get('vneck') and dir2==2 and not P.get('armor'):
        h.poly([(29.5,ty0),(33.5,ty0),(31.5,ty0+3)],sk,z=12,shade=False)
    if P.get('scarf') and dir2!=0:
        sc=shades(P['scarf'])
        if side:h.rect(31.5-3+hx,ty0-1,31.5+3+hx,ty0+1,sc,z=16)
        else:h.rect(31.5-bw+1,ty0-1,31.5+bw-1,ty0+1,sc,z=16)
    # ---------- braços ----------
    def arm(xs,ys,xh,yh,z,pal=top):
        h.line(xs,ys,xh,yh-1,pal['dk'],z=z,w=3)
        h.line(xs,ys,xh,yh-1,pal['b'],z=z)
        h.ell(xh,yh,1.8,1.8,sk if not P.get('gloves') else shades(P['gloves']),z=z+1)
    armw=top if not P.get('sleeve') else shades(P['sleeve'])
    if bone and not P.get('armor') and not robe: armw=sk
    if side:
        # braço de trás
        bx=31.5+hx-1
        arm(bx,ty0+2,bx-sw*1.2,ty0+9,z=3,pal=armw)
        # braço da frente
        if atk_arm:
            ax,ay=atk_arm;arm(31.5+hx,ty0+2,31.5+hx+ax*1.0+2,ty0+9+ay,z=25,pal=armw)
        else: arm(31.5+hx,ty0+2,31.5+hx+sw*1.4,ty0+9,z=25,pal=armw)
    else:
        lx=31.5-bw-1.5;rx=31.5+bw+1.5
        zA=22 if dir2==2 else 3
        if dir2==0: zA=24
        la=(lx-0.5,ty0+9+sw);ra=(rx+0.5,ty0+9-sw)
        if atk_arm:
            ax,ay=atk_arm
            if dir2==2: la=(lx-1+(-ax*.3),ty0+9+ay*0.9)
            else: ra=(rx+1+(ax*.3),ty0+9+ay*0.9)
        arm(lx,ty0+2,la[0],la[1],z=zA,pal=armw);arm(rx,ty0+2,ra[0],ra[1],z=zA,pal=armw)
    # ---------- cabeça ----------
    hcx=31.5+(hx if side else 0);hcy=29+by+(1 if lean>0 and not side else 0)
    hr=P.get('hr',10.5)
    hp=sk
    # sombra do pescoço
    if not bone:h.rect(hcx-3,ty0-1,hcx+3,ty0,{'hi':sk['dk'],'lt':sk['dk'],'b':sk['dk'],'dk':sk['dd'],'dd':sk['dd'],'ol':sk['ol']},z=29,shade=False)
    if bone:
        h.ell(hcx,hcy-1,hr-0.5,hr-1.5,hp,z=30)
        if side:h.rect(hcx-1,hcy+4,hcx+hr-2,hcy+8,hp,z=31)
        else:h.rect(hcx-6,hcy+4,hcx+5,hcy+8,hp,z=31)
    else:
        h.ell(hcx,hcy,hr,hr-0.8,hp,z=30)
    # orelhas
    if P.get('ears')=='point':
        if side:h.poly([(hcx-2,hcy-1),(hcx-1,hcy+3),(hcx-7,hcy-6)],hp,z=48)
        elif dir2==2:
            h.poly([(hcx-hr+1,hcy),(hcx-hr+1,hcy+3),(hcx-hr-5,hcy-4)],hp,z=29);h.poly([(hcx+hr-1,hcy),(hcx+hr-1,hcy+3),(hcx+hr+5,hcy-4)],hp,z=29)
    elif not bone and not P.get('hat') in('helmet','hood') and dir2!=0:
        if side:h.ell(hcx-2,hcy+2,1.6,2.2,hp,z=47)
    # rosto
    if dir2!=0:
        ec=hexc(P.get('eyes','#3a2a5a'));ecl=mix(ec,(255,255,255),.35);eol=mix(ec,(10,5,20),.6)
        glow=P.get('glow')
        def eye(x,y):
            if bone:
                for yy in range(-1,3):
                    for xx in range(-1,3):
                        if (yy in(-1,2)) and (xx in(-1,2)):continue
                        h.px(x+xx,y+yy,(22,12,28),z=40)
                if glow:
                    g=hexc(glow);h.px(x,y,g,z=41);h.px(x+1,y,g,z=41);h.px(x,y+1,mix(g,(255,255,255),.55),z=41);h.px(x+1,y+1,g,z=41)
                return
            for xx in range(3):h.px(x+xx,y,eol,z=40)
            for yy in (1,2):
                for xx in range(3):h.px(x+xx,y+yy,ec if not glow else hexc(glow),z=40)
            for xx in range(3):h.px(x+xx,y+3,ecl if not glow else mix(hexc(glow),(255,255,255),.4),z=40)
            h.px(x,y+1,(255,255,255),z=41)
        ey=hcy+1
        if side:
            ex=hcx+hr-5.5
            eye(ex,ey)
            if not bone:
                h.px(hcx+hr,hcy+3,sk['dk'],z=39)
                h.px(ex-1,ey+5,mix(sk['b'],(240,110,120),.5),z=39)
                if P.get('mouth',True):h.px(hcx+hr-2,ey+6,sk['dd'],z=39)
            else:
                h.px(hcx+hr-1,ey+4,(30,20,30),z=40)
                for xx in range(0,6):h.px(hcx+2+xx,ey+7,sk['dk'] if xx%2 else sk['lt'],z=40)
        else:
            eye(hcx-6,ey);eye(hcx+3,ey)
            if not bone:
                h.px(hcx-7,ey+5,mix(sk['b'],(240,110,120),.5),z=39);h.px(hcx-6,ey+5,mix(sk['b'],(240,110,120),.35),z=39)
                h.px(hcx+6,ey+5,mix(sk['b'],(240,110,120),.5),z=39);h.px(hcx+5,ey+5,mix(sk['b'],(240,110,120),.35),z=39)
                if P.get('mouth',True):h.px(hcx,ey+6,sk['dd'],z=39);h.px(hcx-1,ey+6,sk['dk'],z=39)
            else:
                h.px(hcx,ey+4,(30,20,30),z=40);h.px(hcx-1,ey+4,(30,20,30),z=40)
                for xx in range(-4,4):h.px(hcx+xx,ey+7,sk['dk'] if xx%2 else sk['lt'],z=40)
        if P.get('brow') and not side:
            bc=sk['dd']
            for xx in range(4):h.px(hcx-7+xx,ey-1+(xx//2 if True else 0),bc,z=42);h.px(hcx+6-xx,ey-1+(xx//2),bc,z=42)
        if P.get('brow') and side:
            for xx in range(4):h.px(hcx+hr-7+xx,ey-1+(xx//2),sk['dd'],z=42)
        if P.get('nose') and dir2==2:
            h.ell(hcx,ey+4,1.6,1.3,sk,z=42)
        if P.get('tusks') and dir2==2:
            for xx in(-4,3):h.px(hcx+xx,ey+6,(250,245,230),z=42);h.px(hcx+xx,ey+5,(250,245,230),z=42)
        if P.get('tusks') and side:
            h.px(hcx+hr-2,ey+6,(250,245,230),z=42);h.px(hcx+hr-2,ey+5,(250,245,230),z=42)
        if P.get('beard'):
            bd=shades(P['beard'])
            if side:h.poly([(hcx+1,hcy+5),(hcx+hr,hcy+4),(hcx+hr-2,hcy+12),(hcx+2,hcy+10)],bd,z=43)
            else:h.poly([(hcx-8,hcy+4),(hcx+8,hcy+4),(hcx+6,hcy+11),(hcx,hcy+15),(hcx-6,hcy+11)],bd,z=43)
            if P.get('mustache',True):
                if side:h.rect(hcx+hr-5,ey+5,hcx+hr-1,ey+5,bd,z=44,shade=False)
                else:h.rect(hcx-3,ey+5,hcx+2,ey+5,bd,z=44,shade=False)
        if P.get('mask'):
            mk=shades(P['mask'])
            if side:h.rect(hcx-1,hcy+4,hcx+hr,hcy+8,mk,z=43)
            else:h.rect(hcx-hr+1,hcy+4,hcx+hr-1,hcy+9,mk,z=43)
    # ---------- cabelo ----------
    hs=P.get('hairs','short')
    def hairhi(cx,cy,rx,ry):
        # brilho em arco no cabelo
        for a in range(200,290,6):
            r=math.radians(a);h.px(cx+math.cos(r)*rx*.62,cy+math.sin(r)*ry*.62,hair['hi'],z=49)
    if hs!='none' and not bone:
        if dir2==0:
            h.ell(hcx,hcy-1,hr+1,hr+.3,hair,z=45);hairhi(hcx,hcy-1,hr,hr)
            for xx in(-5,-1,3):h.line(hcx+xx,hcy+3,hcx+xx+1,hcy+8,hair['dk'],z=46)
            if hs=='long':h.poly([(hcx-hr,hcy+2),(hcx+hr,hcy+2),(hcx+hr-1,hcy+15),(hcx-hr+1,hcy+15)],hair,z=44)
            if hs=='pony':h.ell(hcx,hcy+9,3,5.5,hair,z=46)
            if hs=='spiky':
                for i in range(5):h.poly([(hcx-hr+i*4.4,hcy-7),(hcx-hr+i*4.4+5,hcy-7),(hcx-hr+i*4.4+2.5,hcy-14-(i%2)*2)],hair,z=47)
        elif side:
            back=-1 if dir2==3 else 1
            h.ell(hcx-2,hcy-3,hr+.5,hr*0.78,hair,z=45);hairhi(hcx-2,hcy-3,hr,hr*.78)
            h.poly([(hcx-hr-1,hcy-4),(hcx-1,hcy-4),(hcx-1,hcy+3),(hcx-4,hcy+6),(hcx-hr,hcy+5)],hair,z=46)
            for i in range(3):
                xx=hcx+i*2.8;h.poly([(xx,hcy-5),(xx+3,hcy-5),(xx+1,hcy-2-(i==2))],hair,z=46,shade=False)
            if hs=='long':h.poly([(hcx-hr-1,hcy),(hcx-2,hcy),(hcx-3,hcy+14),(hcx-hr,hcy+13)],hair,z=29)
            if hs=='pony':h.ell(hcx-hr-2,hcy+3,2.8,5.5,hair,z=29)
            if hs=='spiky':
                for i in range(4):h.poly([(hcx-hr+i*4,hcy-8),(hcx-hr+i*4+5,hcy-8),(hcx-hr+i*4-2,hcy-15+i)],hair,z=47)
        else:
            h.ell(hcx,hcy-4,hr+1,hr*0.7,hair,z=45);hairhi(hcx,hcy-4,hr,hr*.7)
            for i in range(7):
                xx=hcx-hr+1+i*3.0
                h.poly([(xx-.5,hcy-5),(xx+3.2,hcy-5),(xx+1.2,hcy-2.2+((i*5)%3==0))],hair,z=46,shade=False)
            h.rect(hcx-hr-1,hcy-4,hcx-hr+1,hcy+5,hair,z=46);h.rect(hcx+hr-1,hcy-4,hcx+hr+1,hcy+5,hair,z=46)
            if hs=='long':
                h.rect(hcx-hr-1,hcy,hcx-hr+1,hcy+12,hair,z=46);h.rect(hcx+hr-1,hcy,hcx+hr+1,hcy+12,hair,z=46)
            if hs=='spiky':
                for i in range(5):h.poly([(hcx-hr+i*4.4,hcy-8),(hcx-hr+i*4.4+5,hcy-8),(hcx-hr+i*4.4+2.5,hcy-15-(i%2)*2)],hair,z=47)
    # ---------- chapéus ----------
    hat=P.get('hat')
    hc=shades(P.get('hatc','#3a5a8a'))
    if hat=='wizard':
        tilt=-3 if dir2!=1 else 3
        h.ell(hcx,hcy-7,hr+5,3.2,hc,z=60)
        h.poly([(hcx-hr+1,hcy-8),(hcx+hr-1,hcy-8),(hcx+3+tilt*.3,hcy-19),(hcx+tilt+4,hcy-27),(hcx-2,hcy-20)],hc,z=61)
        h.rect(hcx-hr+1,hcy-10,hcx+hr-1,hcy-8,trim,z=62,shade=False)
        if P.get('star'):h.px(hcx+1,hcy-15,(255,240,150),z=63);h.px(hcx+2,hcy-16,(255,240,150),z=63);h.px(hcx,hcy-16,(255,240,150),z=63);h.px(hcx+1,hcy-17,(255,240,150),z=63)
    elif hat=='helmet':
        h.ell(hcx,hcy-2,hr+1.5,hr,hc,z=60)
        if dir2==2:
            h.rect(hcx-hr+2,hcy+1,hcx+hr-2,hcy+4,{'hi':(30,24,40),'lt':(30,24,40),'b':(18,14,26),'dk':(18,14,26),'dd':(0,0,0)},z=61,shade=False)
            h.rect(hcx-1,hcy-hr,hcx,hcy+1,hc,z=61,shade=False)
            for xx in(-4,4):h.px(hcx+xx,hcy+2,(255,210,120) if P.get('glow') else (60,50,70),z=62)
        elif side:
            h.rect(hcx+2,hcy+1,hcx+hr,hcy+3,{'hi':(30,24,40),'lt':(30,24,40),'b':(18,14,26),'dk':(18,14,26),'dd':(0,0,0)},z=61,shade=False)
        if P.get('plume'):
            pl=shades(P['plume'])
            if side:h.poly([(hcx-2,hcy-hr),(hcx+2,hcy-hr-1),(hcx-6,hcy-hr-6),(hcx-10,hcy-hr+2)],pl,z=63)
            else:h.ell(hcx,hcy-hr-2,2.2,4,pl,z=63)
    elif hat=='hood':
        h.ell(hcx,hcy,hr+2.2,hr+1.8,hc,z=28)          # por trás da cabeça
        if dir2==0:
            h.ell(hcx,hcy-1,hr+2,hr+1.5,hc,z=59)
            h.poly([(hcx-3,hcy+8),(hcx+3,hcy+8),(hcx,hcy+14)],hc,z=59)
        elif side:
            h.ell(hcx-2,hcy-3,hr+1.5,hr*0.8,hc,z=58)
            h.poly([(hcx-hr-2,hcy-3),(hcx-1,hcy-3),(hcx-2,hcy+8),(hcx-hr-1,hcy+9)],hc,z=58)
            h.poly([(hcx-hr,hcy-6),(hcx-hr-6,hcy+1),(hcx-hr+1,hcy+2)],hc,z=58)
        else:
            h.ell(hcx,hcy-5,hr+2,hr*0.62,hc,z=58)
            h.rect(hcx-hr-2,hcy-5,hcx-hr+1,hcy+8,hc,z=58);h.rect(hcx+hr-1,hcy-5,hcx+hr+2,hcy+8,hc,z=58)
            for xx in range(-7,8):h.px(hcx+xx,hcy-2,sk['dk'],z=57)
    elif hat=='bandana':
        h.rect(hcx-hr,hcy-6,hcx+hr,hcy-4,hc,z=60)
        if dir2==0 or side:
            bx=hcx-hr if side else hcx
            h.poly([(bx-1,hcy-5),(bx+1,hcy-5),(bx-4,hcy+3),(bx-6,hcy+1)],hc,z=61)
    elif hat=='crown':
        g=shades('#f2c03a')
        h.rect(hcx-6,hcy-hr-1,hcx+6,hcy-hr+2,g,z=62)
        for xx in(-6,-2,2,6):h.poly([(hcx+xx-1.5,hcy-hr-1),(hcx+xx+1.5,hcy-hr-1),(hcx+xx,hcy-hr-5)],g,z=62)
        h.px(hcx,hcy-hr,(220,40,60),z=63)
    elif hat=='cap':
        h.ell(hcx,hcy-6,hr+1,4.5,hc,z=60)
        if dir2==2:h.rect(hcx-hr,hcy-4,hcx+hr,hcy-3,hc,z=61)
        if side:h.poly([(hcx+2,hcy-4),(hcx+hr+4,hcy-4),(hcx+hr+3,hcy-2),(hcx+2,hcy-2)],hc,z=61)
        if P.get('feather'):
            fe=shades(P['feather'])
            h.poly([(hcx-4,hcy-8),(hcx-2,hcy-9),(hcx-10,hcy-18),(hcx-11,hcy-16)],fe,z=62)
    elif hat=='horns':
        hn=shades('#e8dcc0')
        for s_ in(-1,1):h.poly([(hcx+s_*5,hcy-hr+2),(hcx+s_*8,hcy-hr+3),(hcx+s_*12,hcy-hr-6)],hn,z=62)
    if P.get('halo'):
        for a in range(0,360,8):
            r=math.radians(a);x=hcx+math.cos(r)*6.5;y=hcy-hr-4+math.sin(r)*2
            h.px(x,y,(255,236,140) if math.sin(r)<0 else (240,190,60),z=70 if math.sin(r)>0 else 20)
    return cv
