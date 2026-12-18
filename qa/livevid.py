import sys, json
from playwright.sync_api import sync_playwright
LAB='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0'
esp = sys.argv[1]; visual = sys.argv[2] if len(sys.argv) > 2 else ''
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width':1280,'height':720})
    log={'pageerror':[]}; pg.on('pageerror', lambda e: log['pageerror'].append(str(e)[:200]))
    falhas=[]; pg.on('response', lambda r: r.status >= 400 and falhas.append(f'{r.status} {r.url[-90:]}'))
    pg.on('requestfailed', lambda r: falhas.append(f'FALHOU {r.url[-90:]} {r.failure}'))
    pg.add_init_script("""
      window.__ev = [];
      const orig = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() { try { const s = this.currentSrc || this.src || ''; if (!/idle/.test(s)) { const el=this, nome=s.split('/').slice(-2).join('/'); window.__ev.push(['VIDEO', Math.round(performance.now()), nome]);
        setTimeout(() => { let op=1, vis=true, n=el; while (n && n.nodeType===1) { const cs=getComputedStyle(n); op*=Number(cs.opacity); if (cs.display==='none'||cs.visibility==='hidden') vis=false; n=n.parentElement; } const r=el.getBoundingClientRect(); window.__ev.push(['  +900ms', nome, 'conectado='+el.isConnected, 'visivel='+vis, 'opac='+op.toFixed(2), 'tam='+Math.round(r.width)+'x'+Math.round(r.height), 'paused='+el.paused, 't='+el.currentTime.toFixed(2), 'rs='+el.readyState, 'pai='+(el.parentElement?.className||el.parentElement?.id||'')]); }, 900); } } catch(e){} return orig.apply(this, arguments); };
      const ce = Document.prototype.createElement;
    """)
    pg.set_default_timeout(20000)
    pg.goto(LAB.replace('regiao1.html?mapa=C0', 'arena-teste.html')); pg.wait_for_timeout(1500)
    vals = pg.evaluate("[...document.querySelectorAll('#onirico option')].map(o=>[o.value,o.textContent])")
    alvo = next((v for v,t in vals if t.startswith(esp) or v == esp), None)
    print('opcao', alvo, len(vals))
    pg.select_option('#onirico', alvo); pg.fill('#nivel', sys.argv[4] if len(sys.argv) > 4 else '150'); pg.wait_for_timeout(300)
    if visual: 
        try: pg.select_option('#visual-inicial', visual)
        except Exception as e: print('sem visual', e)
    pg.click('#iniciar'); pg.wait_for_timeout(2500)
    usados = []
    import time; t0 = time.time()
    while time.time() - t0 < float(sys.argv[3] if len(sys.argv) > 3 else 70):
        bts = pg.evaluate("[...document.querySelectorAll('#tela-batalha .tb-hab button[data-hab]')].map(b=>[b.dataset.hab, b.disabled, b.title])")
        livres = [x for x in bts if not x[1]]
        if not bts or not pg.locator('#tela-batalha .tb-hab').count(): pg.wait_for_timeout(400); continue
        prox = next((x for x in livres if x[0] not in usados), None)
        if prox:
            usados.append(prox[0]); pg.evaluate("t => window.__ev.push(['CLICOU', Math.round(performance.now()), t])", prox[2])
            pg.locator(f'#tela-batalha .tb-hab button[data-hab="{prox[0]}"]').click()
        elif pg.locator('#tela-batalha .tb-hab button[data-acao=atacar]:enabled').count():
            pg.locator('#tela-batalha .tb-hab button[data-acao=atacar]').click()
        pg.wait_for_timeout(500)
        if len(usados) >= len(bts) and len(bts): 
            pg.wait_for_timeout(12000); break
    for e in pg.evaluate('window.__ev'): print(e)
    print('erros', log['pageerror'][:3]); print('FALHAS', falhas[:30])
    b.close()
