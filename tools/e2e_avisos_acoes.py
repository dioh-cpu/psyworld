"""Confere indicadores do Refúgio e seu desaparecimento após resgate em perfil descartável."""
from mimetypes import guess_type
from pathlib import Path
import os
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://dioh-cpu.github.io/psyworld/'
def servir(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    f = ROOT / urlsplit(route.request.url).path.removeprefix('/psyworld/')
    if f.is_file():
        return route.fulfill(path=str(f), content_type=guess_type(f.name)[0] or 'text/javascript')
    return route.fulfill(status=404, body='')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM'), args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1577,872),(740,360)]:
        pg = b.new_page(viewport={'width':w,'height':h}, has_touch=w<1000, reduced_motion='reduce')
        pg.route('**/*', servir)
        pg.goto(BASE + 'confusion/web/teste-quarteirao/regiao1.html?mapa=C0')
        for x in ['[data-acao="local"]','[data-ini="Gotalume"]','[data-acao="comecar-local"]']:
            pg.locator('#conta-gate '+x).first.click(timeout=8000)
        pg.locator('#modal-exp.aberto [data-refugio]').wait_for()
        pg.evaluate("""() => {
          const s=window.regiao1.save();
          s.idle.exp.tut.trilha_interativa='concluido';document.body.classList.remove('cw-primeira-entrada');
          s.idle.campanhaMini={fases:{'1-1':{estrelas:3,vencida:true}}};
          window.regiaoExp.abrir('descanso');
        }""")
        ref=pg.locator('#modal-exp.aberto [data-refugio]')
        mini=ref.locator('[data-desc-ir=campanhaMini]')
        expect(mini).to_have_attribute('data-cw-acao-pronta','')
        expect(mini).to_have_attribute('aria-description','Baú pronto para resgatar')
        assert mini.evaluate("e=>getComputedStyle(e,'::after').animationName==='none'")
        expect(ref.locator('[data-desc-ir=oniricos]')).to_have_attribute('data-cw-acao-pronta','')
        mini.click()
        pg.locator('#modal-campanha-mini [data-cm-coletar-baus]').click()
        pg.locator('dialog.cm-bau-recibo[open]').get_by_role('button',name='Continuar').click()
        pg.locator('#modal-campanha-mini [data-cm-voltar]').click()
        expect(mini).not_to_have_attribute('data-cw-acao-pronta','')
        print(w,h,'indicadores aparecem e o baú some após resgate')
        pg.close()
    b.close()
