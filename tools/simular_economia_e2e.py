import random, statistics as st
random.seed(7)
N = 4000
# dias de conclusão de capítulo (ECONOMIA_PROGRESSAO.md, ritmo do jogador ativo)
CAP_ATIVO = {1:1,2:3,3:6,4:10,5:14,6:21,7:28,8:35,9:42,10:49,11:56,12:63}
FATOR_CASUAL = 1.8  # suposição: casual tem metade da energia de campanha
PERFIS = {
  'casual': dict(pulls=10+1.35+1.23, fator=FATOR_CASUAL, idle=1300, mini=20, chefes=1, torre=8, salas=8, chefcal=1, passe_xp=1450),
  'ativo':  dict(pulls=10+2.60+2.79, fator=1.0, idle=2000, mini=50, chefes=2, torre=15, salas=20, chefcal=2, passe_xp=3200),
  'pag_atual': dict(pulls=10+2.60+2.79+50, fator=1.0, idle=2000, mini=50, chefes=2, torre=15, salas=20, chefcal=2, passe_xp=3600),
}
T5_POOL = 8      # suposição: espécies T5 no permanente a partir do cap. 5
def caps(p): return {c: round(d*p['fator']) for c,d in CAP_ATIVO.items()}

def banner_run(p, regra, dias=400):
    """devolve dia do 1º T5 e dia da 1ª quadra de T5 iguais (fusão)"""
    cp = caps(p); pity = 0; primeiro = None; quad = None; cont = {}
    gate = cp[5] if regra == 'spec' else 0
    lim = 150 if regra == 'spec' else 50
    frac = 0.0
    for d in range(1, dias+1):
        frac += p['pulls'] + sum(10 for c,dd in cp.items() if dd == d)
        n = int(frac); frac -= n
        if d < gate: continue
        for _ in range(n):
            pity += 1
            if random.random() < 0.03 or pity >= lim:
                pity = 0
                primeiro = primeiro or d
                s = random.randrange(T5_POOL); cont[s] = cont.get(s,0)+1
                if cont[s] >= 4 and quad is None: quad = d
        if quad: break
    return primeiro, quad

def frag_run(p, alvo):
    """Fragmento Mítico T5: 5 tentativas/dia; 1% andares 1-10, 2% 11-19, 5% andar 20 (média ~1,6%)"""
    d0 = caps(p)[8]; f = 0; d = d0
    while f < alvo:
        d += 1
        for _ in range(5):
            andar = random.randint(1,20)
            pr = 0.01 if andar <= 10 else 0.02 if andar < 20 else 0.05
            if random.random() < pr: f += 1
    return d

def med(xs): xs=[x for x in xs if x]; return round(st.median(xs)) if xs else None
def p90(xs): xs=sorted(x for x in xs if x); return xs[int(len(xs)*.9)] if xs else None

for nome, p in PERFIS.items():
    cp = caps(p)
    sp = [banner_run(p,'spec') for _ in range(N)]
    cd = [banner_run(p,'codigo') for _ in range(N)]
    f1 = [frag_run(p,1) for _ in range(N)]
    f5 = [frag_run(p,5) for _ in range(N)]
    nv_mes = min(100, p['passe_xp']*30//1000)
    print(nome, 'cap5', cp[5], 'cap8', cp[8], 'cap12', cp[12])
    print('  1o T5 spec  med/p90', med([a for a,_ in sp]), p90([a for a,_ in sp]))
    print('  1o T5 codigo med/p90', med([a for a,_ in cd]), p90([a for a,_ in cd]))
    print('  fusao T5 spec med/p90', med([b for _,b in sp]), p90([b for _,b in sp]))
    print('  frag T5 1o med', med(f1), ' 5 frag (6 estrelas) med', med(f5), p90(f5))
    print('  passe nivel no mes', nv_mes)

# ---- Essência Shiny (decisão do usuário, 02/12/2026) ----
# 1% de chance de qualquer inimigo ser shiny (inclusive chefes); 10% de dropar a essência da própria espécie.
BREEDING_SHINY = 0.01  # 1% por ovo de breeding (igual à Fusão)
BREEDINGS_DIA = {'casual': 1, 'ativo': 3, 'pag_atual': 3}  # suposição (Fazenda sem número definido)
OVO_SHINY = 0.003  # 0,3%: shiny derrotado solta o próprio ovo, já shiny (sem essência)
# Idle: 0,1% por abate (decisão do usuário, 02/12/2026); demais conteúdos 1%
TAB = {k: (0.01, 0.10) for k in ('mini', 'chefes', 'torre', 'salas', 'chefcal')}
TAB['idle'] = (0.001, 0.10)
def essencias_por_dia(p): return sum(p[k]*a*b for k,(a,b) in TAB.items()), sum(p[k]*a for k,(a,b) in TAB.items())
def ovo_shiny_tentativas():
    t=0
    while True:
        t+=1
        if random.random()<0.25 or t>=4: return t
E = st.mean(ovo_shiny_tentativas() for _ in range(100000))
print('essencias por ovo shiny (25%, garantia na 4a):', round(E,2))
for nome,p in PERFIS.items():
    e, s = essencias_por_dia(p)
    print(nome, 'shiny vistos/dia %.3f  (1 a cada %.1f dias)'%(s,1/s), 'essencias/dia %.3f (1 a cada %.0f dias)'%(e,1/e), '1o shiny ~%.0f dias'%(E/e))

for nome,p in PERFIS.items():
    sem = {k:v for k,v in TAB.items() if k!='idle'}
    e = sum(p[k]*a*b for k,(a,b) in sem.items())
    print(nome, 'sem o Idle: essencias/dia %.3f (1 a cada %.0f dias)'%(e,1/e))

print('--- ovo shiny direto (0,3% por shiny derrotado) e total de shinies por dia ---')
for nome,p in PERFIS.items():
    e, s_ = essencias_por_dia(p)
    ovos = s_*OVO_SHINY
    via_ess = e/E  # teto, se sempre houver ovo da família
    sem = sum(p[k]*TAB[k][0] for k in TAB if k!='idle')
    print(nome, 'ovos shiny/dia %.3f (1 a cada %.0f dias)'%(ovos,1/ovos), '| via essencia ate %.2f/dia'%via_ess,
          '| total ate %.2f/dia (+%.0f%%)'%(via_ess+ovos, 100*ovos/via_ess), '| sem Idle: 1 ovo a cada %.0f dias'%(1/(sem*OVO_SHINY)))

print('--- soma das fontes (shinies por dia) ---')
for nome,p in PERFIS.items():
    e, s_ = essencias_por_dia(p)
    ess = e/E; ovo = s_*OVO_SHINY; br = BREEDINGS_DIA[nome]*BREEDING_SHINY
    print(nome, 'essencia ate %.3f | ovo direto %.3f | breeding %.3f | teto total %.2f/dia (~%.0f/mes) | sem depender de ovo da familia %.3f/dia (1 a cada %.0f dias)'
          % (ess, ovo, br, ess+ovo+br, 30*(ess+ovo+br), ovo+br, 1/(ovo+br)))
