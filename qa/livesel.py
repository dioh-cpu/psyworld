import sys, json, time
from playwright.sync_api import sync_playwright
LAB = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0'
import os; os.makedirs('shots', exist_ok=True)
JS = """() => { const r = localStorage.getItem('cw-partida-teste-local'); const s = r ? JSON.parse(r) : null;
  const f = (x) => x && ({ini: x.conta?.inicial, gold: x.recompensas?.gold, eq: (x.idle?.equipe||[]).map(e=>e.especie+':'+e.origem)});
  return {disco: f(s), btn: document.querySelector('#conta-gate [data-acao=local]')?.innerText}; }"""
w,h,dpr,nome = int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':w,'height':h}, device_scale_factor=dpr, has_touch=w<900, is_mobile=w<900)
    erros=[]
    pg.on('pageerror', lambda e: erros.append(str(e)[:200]))
    pg.goto(LAB + '&testeLocal=1', wait_until='domcontentloaded')
    print('VERSAO', pg.evaluate("() => fetch('regiao1-conta.js',{cache:'no-store'}).then(r=>r.text()).then(t=>t.includes('precisaEscolherInicialLab'))"))
    pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()')
    pg.evaluate("""() => { const s = window.regiao1.save(); s.recompensas.gold = 120; localStorage.setItem('cw-partida-teste-local', JSON.stringify(s)); }""")
    pg.reload(); time.sleep(2)
    gate = pg.locator('#conta-gate')
    print('gate', json.dumps(pg.evaluate(JS)))
    gate.locator('[data-acao=local]').click(); time.sleep(1)
    print('escolha visivel', gate.locator('[data-ini=Brasinha]').count())
    gate.locator('[data-ini=Brasinha]').click()
    sh = gate.locator('button:has-text("Shiny")')
    if sh.count(): sh.first.click()
    time.sleep(1); pg.screenshot(path=f'shots/sel-{nome}-escolha.png')
    gate.locator('[data-acao=comecar-local]').click(); time.sleep(3)
    print('entrou', json.dumps(pg.evaluate(JS)), 'gate visivel', gate.is_visible())
    pg.screenshot(path=f'shots/sel-{nome}-dentro.png')
    pg.reload(); time.sleep(3)
    print('recarregou', json.dumps(pg.evaluate(JS)), 'gate visivel', gate.is_visible())
    print('erros', erros[:3])
