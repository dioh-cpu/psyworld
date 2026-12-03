"""Autoformar prioriza Brilhante: Formação, Mini e Calabouços reais."""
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
          const original=s.idle.equipe[0];
          s.idle.equipe=Array.from({length:5},(_,i)=>({...original,uid:'qa-'+i,shiny:i===4}));
          s.idle.formacao=['qa-0','qa-1','qa-2','qa-3'];
          localStorage.setItem('cw-brilhante-previa','1');
          window.regiaoExp.abrir('descanso');
        }""")
        escolhidos=lambda:pg.evaluate("window.regiao1.save().idle.formacao")
        for modo, botao in [
            ('formacao','[data-form-auto]'),('campanhaMini','[data-cm-auto-formar]'),('calaboucos','[data-cal-auto-formar]')]:
            pg.evaluate("window.regiao1.save().idle.formacao=['qa-0','qa-1','qa-2','qa-3']")
            pg.locator(f'#modal-exp.aberto [data-refugio] [data-desc-ir="{modo}"]').click()
            if modo=='formacao':
                pg.locator('.formacao-opcoes summary').filter(has_text='Autoformar').click()
                pg.locator('[data-form-elemento="1"]').select_option('agua')
                pg.locator('[data-form-minimo="1"]').select_option('2')
            elif modo=='campanhaMini': pg.locator('[data-cm-cap="1"]').click()
            pg.locator(botao).first.click()
            assert escolhidos()==['qa-4','qa-0','qa-1','qa-2'],(modo,escolhidos())
            if modo=='campanhaMini':
                for _ in range(2): pg.locator('#modal-campanha-mini [data-cm-voltar]').click()
            else: pg.locator('#exp-fechar').click()
        print(w,h,'Formação com mínimo Água, Mini e Calabouços priorizam Brilhante real com prévia ligada',flush=True)
        pg.close()
    b.close()
