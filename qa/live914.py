import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
import urllib.request
out = Path('shots'); out.mkdir(exist_ok=True)
LAB='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1'
BASE='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/'
js=urllib.request.urlopen(urllib.request.Request(BASE+'regiao1-fusao-regras.js', headers={'User-Agent':'Mozilla/5.0 lab-check'})).read().decode()
print('VERSAO fusaoPorTierNaLab:', 'fusaoPorTierNaLab' in js)
W, H, dpr, tag = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':W,'height':H}, device_scale_factor=dpr, is_mobile=W<900, has_touch=W<900)
    log={'pageerror':[]}; pg.on('pageerror', lambda e: log['pageerror'].append(str(e)[:200]))
    pg.set_default_timeout(45000)
    pg.goto(LAB, wait_until='domcontentloaded', timeout=60000)
    g=pg.locator('#conta-gate'); g.locator('[data-acao=local]').click(); g.locator('[data-ini=Brasinha]').click(); g.locator('[data-acao=comecar-local]').click()
    g.wait_for(state='hidden'); pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()'); pg.wait_for_timeout(1500)
    pg.evaluate("""() => { const s=window.regiao1.save(); s.idle.exp.tut.trilha_interativa='concluido';
      const c=(e,t,u)=>({especie:e,tier:t,raridade:t,uid:u,estrelas:1,nivel:1,obtido:true,forma:'natural'});
      s.idle.equipe.push(c('Cerifogo',1,'fa'),c('Âmbarasa',1,'fb'),c('Peninha',1,'fc'),c('Cindrinha',1,'fd'),c('Penacrista',3,'fe'),c('Musguito',1,'fx'),c('Mentinho',1,'p1'),c('Mentinho',1,'p2'),c('Mentinho',1,'p3'));
      s.recompensas.gold=(s.recompensas.gold||0)+500000; window.regiao1.salvar(); }""")
    pg.reload(); pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()'); pg.wait_for_timeout(2500)
    pg.evaluate("() => document.querySelectorAll('.modal-bg.aberto').forEach(m=>m.classList.remove('aberto'))")
    pg.evaluate("() => document.getElementById('m-mochila')?.click()"); pg.wait_for_timeout(800)
    pg.locator('#modal-mochila [data-mochila-cat="fusao"]').first.click(); pg.wait_for_timeout(800)
    fz = pg.locator('#mochila-fusao')
    print('cabecalho', fz.locator('header p').first.inner_text()[:220])
    print('filtros', pg.evaluate("[...document.querySelectorAll('#mochila-fusao [data-fus-filtro]')].map(e=>e.dataset.fusFiltro)"))
    for uid in ['fa','fb','fc']: fz.locator(f'.fus-item[data-fus-item="{uid}"]').click(); pg.wait_for_timeout(200)
    print('bloqueios', pg.evaluate("""() => Object.fromEntries(['fd','fe','fx','p1'].map(u=>[u, document.querySelector(`#mochila-fusao .fus-item[data-fus-item="${u}"]`)?.innerText.replace(/\\n/g,' · ')]))"""))
    fz.locator('.fus-item[data-fus-item="fd"]').click(); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out/f'{tag}-fusao.jpg'), quality=60, type='jpeg')
    print('pronto', fz.locator('[data-fus-fundir]').is_enabled(), fz.locator('.fus-selecao p b').first.inner_text())
    fz.locator('[data-fus-fundir]').click(); pg.wait_for_timeout(200); fz.locator('[data-fus-confirmar]').click(); pg.wait_for_timeout(600)
    print('resultado', fz.locator('[data-fus-resultado]').inner_text().replace('\n',' · ')[:200])
    eq = pg.evaluate("window.regiao1.save().idle.equipe.length")
    pg.reload(); pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()'); pg.wait_for_timeout(1500)
    print('reload equipe', pg.evaluate("window.regiao1.save().idle.equipe.length"), 'antes', eq, 'fusoes', pg.evaluate("window.regiao1.save().idle.fusoes"))
    print('erros', log['pageerror'][:3])
