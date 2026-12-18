import sys, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
LAB='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1'
out = Path('shots'); out.mkdir(exist_ok=True); W, H = int(sys.argv[1]), int(sys.argv[2]); tag = sys.argv[3]; modo = sys.argv[4]
dpr = float(sys.argv[5]) if len(sys.argv) > 5 else 1
stuck = sys.argv[6] if len(sys.argv) > 6 else ''
import urllib.request
def baixar(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'Mozilla/5.0 lab-check'})).read().decode('utf8','replace')
BASE='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/'
print('VERSAO regiao1.js garantirTelaComSaida:', 'garantirTelaComSaida' in baixar(BASE+'regiao1.js'))
print('VERSAO saida-garantida existe:', 'telaSemSaida' in baixar(BASE+'regiao1-saida-garantida.js'))
print('VERSAO css arena guard:', 'has(#tela-batalha[style*=' in baixar(BASE+'regiao1-campanha-mini.js'))
print('VERSAO poses esperaIdle:', 'esperaIdle' in baixar(BASE+'regiao1-poses.js'))
def topo(pg):
    return pg.evaluate("""() => { const pts=[[.5,.5],[.2,.3],[.8,.8]]; return pts.map(([x,y])=>{const e=document.elementFromPoint(innerWidth*x,innerHeight*y); if(!e) return null; const cs=getComputedStyle(e); return (e.id?'#'+e.id:'')+'.'+[...e.classList].join('.')+' <'+e.tagName+'> bg='+cs.backgroundColor;}); }""")
def estado(pg, rot):
    pg.wait_for_timeout(1200)
    pg.screenshot(path=str(out/f'{tag}-{rot}.jpg'), quality=55, type='jpeg')
    info = pg.evaluate("""() => ({body: document.body.className, abertos:[...document.querySelectorAll('.modal-bg.aberto')].map(m=>m.id+':'+getComputedStyle(m).display+(m.inert?':inert':'')+':'+m.className), rv: document.querySelectorAll('.rv').length, res: !!document.getElementById('res-batalha-overlay'), tela: document.getElementById('tela-batalha')?.className, etapa: window.regiao1.save().idle.exp.tut.trilha_interativa, equipe: window.regiao1.save().idle.equipe.length})""")
    print(rot, json.dumps(info, ensure_ascii=False)); print('   topo', topo(pg))
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':W,'height':H}, device_scale_factor=dpr, is_mobile=W<900, has_touch=W<900)
    log={'pageerror':[], 'console':[]}
    pg.on('pageerror', lambda e: log['pageerror'].append(str(e)[:300])); pg.on('console', lambda m: m.type=='error' and log['console'].append(m.text[:200]))
    pg.set_default_timeout(45000)
    pg.add_init_script("localStorage.setItem('cw_batalha_vel','3');")
    pg.goto(LAB, wait_until='domcontentloaded', timeout=60000)
    g=pg.locator('#conta-gate'); g.locator('[data-acao=local]').click(); g.locator('[data-ini=Brasinha]').click(); g.locator('[data-acao=comecar-local]').click()
    g.wait_for(state='hidden'); pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()')
    guia = pg.locator('.trilha-interativa[data-trilha-interativa="campanha_11"] button'); guia.wait_for()
    pg.evaluate("""() => { const s=window.regiao1.save(); s.idle.equipe[0].nivel=99; window.regiao1.salvar(); }""")
    guia.click()
    mini = pg.locator('#modal-campanha-mini'); mini.locator('button[data-cm-cap="1"]').click()
    mini.locator('[data-cm-lutar="1-1"]').click()
    auto = pg.locator('#tela-batalha [data-auto]')
    pg.wait_for_timeout(800)
    if auto.is_visible() and not auto.evaluate("el => el.classList.contains('on')"): auto.click()
    premiar = pg.locator('#res-batalha-overlay [data-rb-voltar]'); premiar.wait_for(timeout=90000)
    estado(pg, '1-resultado')
    premiar.click()
    claim = pg.locator('[data-invocar-premio="11"]'); claim.wait_for()
    estado(pg, '2-banner')
    if modo == 'antes':  # sair sem resgatar
        pg.locator('#exp-fechar').click(); estado(pg, '3-saiu'); 
    else:
        claim.click()
        pg.locator('.rv-topo [data-pular]').click()
        pg.locator('.rv-topo [data-fim]').click()
        estado(pg, '3-continuar')
        if stuck == 'classe': pg.evaluate("document.body.classList.add('cw-mini-arena-aberta')"); print('   marca presa forcada')
        if modo == 'fechar':
            pg.locator('#exp-fechar:visible').first.click(); estado(pg, '4-fechou')
        elif modo == 'refugio':
            pg.locator('#modal-exp .btn-voltar-refugio:visible').first.click(); estado(pg, '4-refugio')
        elif modo == 'esc':
            pg.keyboard.press('Escape'); estado(pg, '4-esc'); pg.keyboard.press('Escape'); estado(pg, '5-esc2')
        elif modo == 'pocao':
            eq = pg.locator('#modal-exp.aberto[data-tela="equipe"]'); eq.wait_for()
            eq.locator('.eq-col-ficha[data-ficha-abrir][data-cw-tut-alvo]').first.click()
            eq.locator('[data-eq-pocao="pocao_xp_p"][data-cw-tut-alvo]').first.click()
            estado(pg, '4-pocao')
            pg.locator('#exp-fechar:visible').first.click(); estado(pg, '5-fechou')
            fe = pg.locator('#exp-fechar:visible')
            if fe.count(): fe.first.click(); estado(pg, '6-fechou2')
    tot = pg.evaluate("window.regiao1.save().idle.equipe.length")
    pg.reload(); pg.wait_for_timeout(3000)
    print('reload equipe', pg.evaluate("window.regiao1?.save?.()?.idle?.equipe?.length"), 'antes', tot)
    print(json.dumps(log)[:800])
    b.close()
