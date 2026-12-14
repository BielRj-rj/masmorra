import sys,os;sys.path.insert(0,'/home/claude/art')
from hum import humanoid
from cre import creature,golem
from px import white,mix,hexc
from presets import HER,ENE,NPC,TIERS
from PIL import Image
OUT='/home/claude/masmorra/lpc/'
def render(fn,d):
    if d==1:return fn(3).image().transpose(Image.FLIP_LEFT_RIGHT)
    return fn(d).image()
def sheet(fn,n):
    im=Image.new('RGBA',(64*n,256),(0,0,0,0))
    for d in range(4):
        for f in range(n):im.alpha_composite(render(lambda dd:fn(dd,f),d),(f*64,d*64))
    return im
def hum_sheets(P):
    return sheet(lambda d,f:humanoid(P,d,'walk',f),9),sheet(lambda d,f:humanoid(P,d,'atk',f),6)
def tierP(P,t):
    if t==0:return P
    c=TIERS[t+1] if t+1<len(TIERS) else TIERS[-1];Q=dict(P);Q['trim']=c
    if 'armor' in Q:Q['armor']='#%02x%02x%02x'%mix(hexc(Q['armor']),hexc(c),.45)
    else:Q['sleeve']='#%02x%02x%02x'%mix(hexc(Q.get('sleeve',Q['top'])),hexc(c),.35)
    if t>=2 and not Q.get('cape'):Q['cape']='#%02x%02x%02x'%mix(hexc(c),(30,20,40),.25)
    if t>=3:Q['belt']=c
    return Q
os.makedirs(OUT+'eq',exist_ok=True)
for k,P in HER.items():
    w,a=hum_sheets(P);w.save(OUT+k+'_walk.png');a.save(OUT+k+'_atk.png')
    for t in range(5):
        w,a=hum_sheets(tierP(P,t));w.save(OUT+'eq/%s_walk_a%d.png'%(k,t));a.save(OUT+'eq/%s_atk_a%d.png'%(k,t))
    print('hero',k)
for k,P in ENE.items():
    if k=='golem':
        w=sheet(lambda d,f:golem(d,'walk',f),9);a=sheet(lambda d,f:golem(d,'atk',f),6)
    else:w,a=hum_sheets(P)
    w.save(OUT+k+'_walk.png');a.save(OUT+k+'_atk.png')
    if k!='minion':white(w).save(OUT+k+'_walk_wh.png');white(a).save(OUT+k+'_atk_wh.png')
    print('ene',k)
for k,P in NPC.items():
    w=sheet(lambda d,f:humanoid(P,d,'walk',f),9);w.save(OUT+'npc_%s_walk.png'%k)
CR={'slime':('c_slime',32,32),'snake':('c_snake',32,32),'eye':('c_eyeball',32,38),'bee':('c_bee',32,32),'ghost':('c_ghost',40,46),'flor':('c_man_eater_flower',60,76),'bat':('bat',32,32)}
for k,(fn,W,H) in CR.items():
    im=Image.new('RGBA',(W*3,H*4),(0,0,0,0))
    for d in range(4):
        for f in range(3):im.alpha_composite(creature(k,d,f,W,H).image(),(f*W,d*H))
    im.save(OUT+fn+'.png');white(im).save(OUT+fn+'_wh.png')
print('ok')
