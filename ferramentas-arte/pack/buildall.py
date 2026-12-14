import glob,os,json,sys
PACKS=os.environ.get('PACKS','/home/claude/packs')
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from conv import convert
IDX={}
for f in glob.glob(PACKS+'/*/spritesheets/**/*.json',recursive=True):
    if '/strips/' in f:continue
    n=os.path.basename(f)[:-5];rel=os.path.relpath(f,PACKS)
    pk=rel.split('/')[0]
    IDX.setdefault(n,[]).append(rel)
def path(n,prefer=None):
    L=IDX[n]
    if prefer:
        for x in L:
            if x.startswith(prefer):return x
    return L[0]
HERO={'guerreiro':'knight','mago':'wizard','arqueiro':'archer','assassino':'rogue','necromante':'necromancer','curandeiro':'cleric'}
NPC={'bardo':'bard','brok':'innkeeper','ferreiro':'blacksmith','guarda':'town_guard','kiro':'fox_rogue','marceneiro':'farmer','mercador':'merchant','orc':'orc_shield_bearer','rei':'king','rosa':'villager_woman','sabio':'elder','tonho':'villager_man'}
# tipos antigos -> sprite novo
OLD={'esq':'skeleton','arq':'goblin','garq':'goblin_stabber','skmago':'cultist','ogro':'orc','golem':'golem','lich':'lich','minion':'skeleton'}
MON=set()
ROSTER=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'roster.json')))
for w in ROSTER.values():
    for k in w['m']:MON.add(k)
    MON.add(w['mini']);MON.add(w['boss'])
out={}
for c,n in HERO.items():out[c]=convert(c,path(n,'top_down_heroes'))
for c,n in NPC.items():out['npc_'+c]=convert('npc_'+c,path(n))
for c,n in OLD.items():out[c]=convert(c,path(n,'boss_pack' if n in('golem','lich') else 'top_down_monsters'),wh=True)
for n in sorted(MON):
    pref='boss_pack' if n in('golem','lich','demon','dragon','king_slime','minotaur','spider_queen') else ('top_down_monsters' if n in('spider','bat','ghost','skeleton','zombie','orc','goblin','slime') else None)
    out['n_'+n]=convert('n_'+n,path(n,pref),wh=True)

print(len(out))
