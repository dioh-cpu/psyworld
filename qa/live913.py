import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
import urllib.request
LAB='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1'
BASE='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/'
W, H, dpr = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3])
def baixar(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'Mozilla/5.0 lab-check'})).read().decode('utf8','replace')
js = baixar(BASE+'regiao1-batalha-tela.js')
print('VERSAO sem tb-domador:', 'tb-domador' not in js, '| esconde faixa:', '[data-vfx-domador] { display: none' in js)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':W,'height':H}, device_scale_factor=dpr, is_mobile=W<900, has_touch=W<900)
    erros=[]; pg.on('pageerror', lambda e: erros.append(str(e)[:200]))
    pg.set_default_timeout(45000)
    pg.goto(LAB, wait_until='domcontentloaded', timeout=60000)
    g=pg.locator('#conta-gate'); g.locator('[data-acao=local]').click(); g.locator('[data-ini=Brasinha]').click(); g.locator('[data-acao=comecar-local]').click()
    g.wait_for(state='hidden'); pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()')
    guia = pg.locator('.trilha-interativa[data-trilha-interativa="campanha_11"] button'); guia.wait_for(); guia.click()
    mini = pg.locator('#modal-campanha-mini'); mini.locator('button[data-cm-cap="1"]').click()
    mini.locator('[data-cm-lutar="1-1"]').click()
    for k in range(4):
        pg.wait_for_timeout(2500)
        info = pg.evaluate("""() => ({card: [...document.querySelectorAll('#tela-batalha .tb-domador')].filter(e=>e.getClientRects().length).length, dica: document.querySelectorAll('#tela-batalha .tb-tut-dom').length, faixa: [...document.querySelectorAll('#tela-batalha [data-vfx-domador]')].map(e=>getComputedStyle(e).display), alvoDomador: document.querySelectorAll('#tela-batalha [data-vfx-domador-alvo]').length, unidades: document.querySelectorAll('#tela-batalha .un').length})""")
        print(W, H, 'momento', k, json.dumps(info))
    print('erros', erros[:3])
    b.close()
