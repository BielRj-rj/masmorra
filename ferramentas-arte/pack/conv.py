import json,re,sys,os
from PIL import Image
P=os.environ.get('PACKS','/home/claude/packs')+'/'
import os
OUT=os.environ.get('LPC_OUT','jogo/lpc/')
DIRS=['up','left','down','right']
def load(path):
    d=json.load(open(P+path));fr=d['frames']
    L=fr if isinstance(fr,list) else [dict(v,filename=k) for k,v in fr.items()]
    T={}
    for y in L:
        m=re.search(r'(\w+)_(down|up|left|right)\s+(\d+)',y['filename'].split('#')[-1])
        if not m:continue
        T.setdefault((m.group(1),m.group(2)),[]).append((int(m.group(3)),y['frame']))
    for k in T:T[k].sort(key=lambda a:a[0])
    im=Image.open(P+path[:-5]+'.png').convert('RGBA')
    return T,im
def pick(T,names):
    for n in names:
        if (n,'down') in T:return n
    return None
def resample(lst,n):
    if not lst:return []
    return [lst[min(len(lst)-1,int(i*len(lst)/n))] for i in range(n)]
def sheet(T,im,frames_per_dir,S,g):
    # frames_per_dir: dict dir->list of frame rects
    F2={32:64,48:118,64:182}.get(S) or max(64,2*(2*g-29),2*(2*S+29-2*g))
    F2+=F2%2
    dy=F2//2+29-2*g;dx=(F2-2*S)//2
    n=max(len(v) for v in frames_per_dir.values())
    out=Image.new('RGBA',(F2*n,F2*4),(0,0,0,0))
    for r,dname in enumerate(DIRS):
        for i,fr in enumerate(frames_per_dir[dname]):
            c=im.crop((fr['x'],fr['y'],fr['x']+fr['w'],fr['y']+fr['h'])).resize((fr['w']*2,fr['h']*2),Image.NEAREST)
            # each frame is clipped to its own cell so feet/shadows never bleed into the row below
            cell=Image.new('RGBA',(F2,F2),(0,0,0,0));cell.alpha_composite(c,(dx,dy)) if dy>=0 else cell.alpha_composite(c.crop((0,-dy,c.width,c.height)),(dx,0))
            out.alpha_composite(cell,(i*F2,r*F2))
    return out
def white(im):
    a=im.split()[3];w=Image.new('RGBA',im.size,(255,255,255,0));w.putalpha(a);return w
def convert(key,path,g=None,wh=False,walk=('walk','move','fly','run'),atk=('attack1',)):
    T,im=load(path)
    S=list(T.values())[0][0][1]['w']
    if g is None:g=29 if S==32 else S-4
    wt=pick(T,walk);it=pick(T,('idle',));at=pick(T,atk) or wt
    fw={};fa={}
    for d in DIRS:
        idle=[f for _,f in T.get((it,d),[])] or [f for _,f in T[(wt,d)]]
        wl=[f for _,f in T[(wt,d)]]
        fw[d]=[idle[0]]+resample(wl,8)
        fa[d]=[f for _,f in T[(at,d)]]
    w=sheet(T,im,fw,S,g);a=sheet(T,im,fa,S,g)
    w.save(OUT+key+'_walk.png');a.save(OUT+key+'_atk.png')
    if wh:white(w).save(OUT+key+'_walk_wh.png');white(a).save(OUT+key+'_atk_wh.png')
    return S
if __name__=='__main__':
    print(convert('t_knight','top_down_heroes_v4/spritesheets/knight.json'))
