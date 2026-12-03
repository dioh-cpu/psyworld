"""Chromium real: a Lab continua jogável em 2D quando o WebGL está desativado."""
import os
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[1]
URL = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0'


def servir(route):
    u = urlsplit(route.request.url)
    if u.hostname != 'dioh-cpu.github.io':
        return route.abort()
    if not u.path.startswith('/psyworld/'):
        return route.fulfill(status=404, body='')
    f = REPO / u.path[len('/psyworld/'):]
    return (route.fulfill(path=str(f), content_type=guess_type(f.name)[0] or 'text/javascript')
            if f.is_file() else route.fulfill(status=404, body=''))


with sync_playwright() as p:
    for sem_webgl in (True, False):
        args = ['--no-sandbox', '--disable-dev-shm-usage']
        args += ['--disable-webgl'] if sem_webgl else ['--enable-unsafe-swiftshader']
        b = p.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None, args=args)
        for w, h in [(740, 360), (1280, 720)]:
            pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900)
            pg.set_default_timeout(10000)
            erros = []
            pg.on('pageerror', lambda e: erros.append(str(e)))
            pg.route('**/*', servir)
            pg.route('**/*.{mp4,webm,mp3,ogg}',lambda route: route.abort())
            pg.goto(URL)
            gate = pg.locator('#conta-gate.vis')
            gate.wait_for()
            assert pg.evaluate("Boolean(document.createElement('canvas').getContext('webgl2'))") != sem_webgl
            assert gate.locator('[data-cw-sem-webgl]').count() == int(sem_webgl)
            gate.locator('[data-acao=local]').click()
            gate.locator('[data-ini=Gotalume]').click()
            gate.locator('[data-acao=comecar-local]').click()
            refugio = pg.locator('#modal-exp.aberto[data-tela=descanso]')
            refugio.wait_for()
            assert pg.locator('#cena').is_hidden()
            # Fixture de força para uma vitória determinística, independente do balanceamento da fase.
            pg.evaluate("window.regiao1.save().idle.equipe[0].nivel=99")
            refugio.locator('[data-desc-ir=campanhaMini]').first.click()
            mini = pg.locator('#modal-campanha-mini.aberto')
            mini.locator('[data-cm-cap="1"]').click()
            mini.locator('[data-cm-lutar="1-1"]').click()
            arena = pg.locator('#tela-batalha')
            arena.locator('.un.i').first.wait_for()
            vel = arena.locator('[data-vel]')
            for _ in range(3):
                if '×3' in vel.inner_text():
                    break
                vel.click()
            resultado = pg.locator('#res-batalha-overlay')
            resultado.wait_for(timeout=25000)
            assert pg.evaluate("window.regiao1.save().idle.campanhaMini.fases['1-1'].vencida")
            assert not erros, erros
            assert pg.evaluate('window.regiao1.save().conta.inicial') == 'Gotalume'
            print(w, h, f'WebGL {"desativado" if sem_webgl else "normal"}: tela inicial, Refúgio, vitória na Mini 1-1', flush=True)
            pg.close()
        b.close()
