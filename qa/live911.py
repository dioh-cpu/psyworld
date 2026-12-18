import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
out = Path('shots'); out.mkdir(exist_ok=True)
W, H, dpr, tag = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
BASE='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/'
retidos = []
def lento(route):
    if route.request.url.split('?')[0].endswith('.webm'): retidos.append(route); return
    route.continue_()
def soltar():
    while retidos:
        r = retidos.pop()
        try: r.continue_()
        except Exception: pass
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for vis in ['normal', 'shiny']:
        pg = b.new_page(viewport={'width':W,'height':H}, device_scale_factor=dpr, is_mobile=W<900, has_touch=W<900)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.route('**/*', lento)
        pg.goto(BASE+'arena-teste.html', wait_until='domcontentloaded', timeout=60000); pg.wait_for_timeout(2500)
        val = pg.evaluate("[...document.querySelectorAll('#onirico option')].find(o=>/^Brasinha/.test(o.textContent))?.value")
        pg.select_option('#onirico', val); pg.wait_for_timeout(300)
        if pg.locator('#visual-inicial').is_visible(): pg.select_option('#visual-inicial', vis)
        pg.click('#iniciar'); pg.wait_for_timeout(2500)
        print(vis, 'retidos', len(retidos))
        print(vis, 'carregando figs', pg.evaluate("[...document.querySelectorAll('.un-fig')].map(f=>[f.querySelector('img')?.src.split('/').slice(-1)[0], f.querySelector('img') ? getComputedStyle(f.querySelector('img')).visibility : null, f.dataset.esperaIdle||'', f.querySelector('video')?.readyState ?? null])"))
        pg.screenshot(path=str(out/f'{tag}-{vis}-carregando.jpg'), quality=60, type='jpeg')
        soltar(); pg.unroute('**/*'); pg.wait_for_timeout(6000)
        print(vis, 'pronto figs', pg.evaluate("[...document.querySelectorAll('.un-fig')].map(f=>[f.querySelector('img') ? getComputedStyle(f.querySelector('img')).visibility : null, f.dataset.esperaIdle||'', f.querySelector('video')?.readyState ?? null, f.querySelector('video') ? getComputedStyle(f.querySelector('video')).visibility : null])"))
        pg.screenshot(path=str(out/f'{tag}-{vis}-pronto.jpg'), quality=60, type='jpeg')
        print(vis, 'erros', errs)
        pg.close()
    b.close()
