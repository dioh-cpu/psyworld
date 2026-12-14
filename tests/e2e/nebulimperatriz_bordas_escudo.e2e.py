"""Composição dos WebM na Arena. Usa o motor real em duelos descartáveis.
Força a vez e a carga do ator e habilita a Suprema inimiga só no teste.
NEB_REVIEW_OUT define o destino das capturas e das medições.
"""
import json
import os
from pathlib import Path
import sys
from functools import partial
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from e2e_jogador_novo import QuietHandler, ThreadingHTTPServer

OUT = Path(os.getenv('NEB_REVIEW_OUT', '/tmp/neb-bordas'))
OUT.mkdir(exist_ok=True, parents=True)
WEB = 'confusion/web/teste-quarteirao'
# H1: primeiro impacto, brilho no alvo e explosão. H2 e Suprema: pico de
# luminosidade ponderada pelo alfa e pico nas bordas (fontes a 24 fps).
QUADROS = {
    0: ((3.2, 6.417, 6.7), (3.5, 5.083, 6.2)),
    1: ((4.208, 4.333), (3.417, 3.667)),
    3: ((2.667, 3.833), (4.125, 4.292)),
}

USAR = """async ([lado, idx]) => {
  const { executar } = await import('./regiao1-estrategia-regras.js');
  const { configurarSupremaMini } = await import('./regiao1-mini-suprema.js');
  const b = telaTeste.batalha(), a = b.aliados[0], i = b.inimigos[0];
  const u = lado === 'a' ? a : i, alvo = u === a ? i : a;
  if (idx === 3) {
    if (!u.supremaMini) configurarSupremaMini(u);
    u.supremaMini.ataques = 2;
  }
  b.fila = [u.id, a.id];
  executar(b, { tipo:'habilidade', idx, alvo:alvo.id }, () => 0.5);
  telaTeste.render();
  window.ator = u;
  window.un = document.querySelector('.un.' + lado);
  window.oponente = document.querySelector('.un.' + (lado === 'a' ? 'i' : 'a'));
  return [b.evento.idx, b.evento.ator === u.id, u.brilhante || false];
}"""

MEDIR = """async () => {
  const { quadroDoIdle } = await import('./regiao1-vfx.js');
  const f = un.querySelector('.un-fig'), i = f.querySelector('.anim-loop');
  const v = clipe, r = f.getBoundingClientRect(), s = r.width/f.offsetWidth;
  const q = quadroDoIdle(i, r, s), css = getComputedStyle(v);
  const rect = e => { const {x,y,width,height} = e.getBoundingClientRect(); return [x,y,width,height]; };
  const alvo = rect(oponente.querySelector('.un-fig img'));
  return {idle:rect(i), quadro:[r.left+q.x*s,r.top+q.y*s,q.w*s,q.h*s], video:rect(v),
    alvo:alvo[0]+alvo[2]/2, espelho:v.style.transform.includes('scaleX(-1)'),
    mascara:css.maskImage, tamanho:css.maskSize, corte:css.clipPath, tempo:v.currentTime,
    visivel:css.visibility, idleVisivel:getComputedStyle(i).visibility,
    fullscreen:document.querySelectorAll('[data-suprema-cinematica]').length,
    arquivo:v.currentSrc.split('/').slice(-2).join('/')};
}"""

ESCUDO = """ativo => {
  const v = un.querySelector('.anim-loop'), bolhas = un.querySelectorAll('[data-bolha-veu-da-rainha]');
  const visivel = e => e && !e.paused && e.readyState >= 2 && getComputedStyle(e).visibility === 'visible'
    && getComputedStyle(e).display !== 'none' && e.currentTime > 0;
  if (!visivel(v) || un.querySelector('.fx-clipe-no-lugar')) return false;
  const shiny = !!ator.brilhante;
  return !!ator.efeitos.escudo?.valor === ativo && un.querySelector('.un-escudo').hidden !== ativo &&
    v.currentSrc.includes('/shiny/') === shiny && v.currentSrc.includes('idle-escudo') === (ativo && !shiny) &&
    (ativo && shiny ? bolhas.length === 1 && visivel(bolhas[0]) && bolhas[0].loop : !bolhas.length);
}"""


def conferir(pg, lado, idx, shiny, prefixo):
    tag = f'{prefixo}-{lado}-{idx}'
    # Os prazos do jogo não devem expirar enquanto buscamos quadros em
    # uma máquina lenta. O tempo de vídeo e a animação CSS são independentes.
    pg.clock.pause_at(pg.evaluate("new Date(Date.now()+800).toISOString()"))
    assert pg.evaluate(USAR, [lado, idx]) == [idx, True, shiny]
    if pg.evaluate('telaTeste.batalha().evento.antes?.length'):
        pg.clock.fast_forward(600)
    pg.wait_for_function("""() => {
      window.clipe = document.querySelector('.fx-clipe-no-lugar, .tb-campo > video[src*="h1-arena"]');
      return clipe && clipe.currentTime > .05 && getComputedStyle(clipe).visibility === 'visible';
    }""", timeout=20000)
    for t in QUADROS[idx][shiny]:
        pg.evaluate("""async t => {
          clipe.pause();
          for (const a of clipe.getAnimations()) { a.pause(); a.currentTime = t*1000; }
          if (!clipe.isConnected) throw Error('Clipe encerrado antes da captura');
          await new Promise(ok => { clipe.onseeked = () => ok(); clipe.currentTime = t; });
        }""", t)
        pg.wait_for_timeout(90)
        m = pg.evaluate(MEDIR)
        print(tag, json.dumps(m), flush=True)
        pg.screenshot(path=OUT / f'{tag}-{t}.jpg', quality=96)
        assert m['corte'] == 'none' and m['mascara'] != 'none' and m['fullscreen'] == 0
        assert m['espelho'] == (lado == 'i') and m['visivel'] == 'visible'
        assert abs(m['tempo'] - t) < .06
        x, _, w, h = m['video']
        assert abs(w / h - 16 / 9) < .01
        if idx == 0:
            assert m['idleVisivel'] == 'visible' and '92%' in m['tamanho']
            assert abs(x + (.82 if lado == 'a' else .18) * w - m['alvo']) < 3
        else:
            assert m['idleVisivel'] == 'hidden'
            assert max(abs(a-b) for a,b in zip(m['quadro'],m['video'])) < 1
    if idx == 0:
        # A H1 termina pelo relógio dos impactos. A H2 e a Suprema aguardam ended.
        pg.clock.fast_forward(8100)
    else:
        pg.evaluate("""async () => {
          await new Promise(ok => { clipe.onseeked = () => ok(); clipe.currentTime = clipe.duration - .3; });
          await clipe.play();
        }""")
    pg.clock.resume()
    pg.wait_for_function("() => !clipe.isConnected", timeout=12000)
    pg.wait_for_function("() => !!document.querySelector('[data-hab=\"2\"]:not(:disabled)')", timeout=10000)
    if idx == 0:
        return
    pg.wait_for_function(ESCUDO, arg=True, timeout=8000)
    pg.wait_for_timeout(550)
    pg.screenshot(path=OUT / f'{tag}-escudo.jpg', quality=96)
    print(tag, 'escudo', pg.evaluate("ator.efeitos.escudo.valor"), flush=True)
    pg.evaluate("""() => {
      ator.efeitos.escudo = {fonte:'outra', valor:1, turnos:1};
      telaTeste.render();
    }""")
    pg.wait_for_function(ESCUDO, arg=True, timeout=5000)
    pg.screenshot(path=OUT / f'{tag}-resta-1.jpg', quality=96)
    pg.evaluate('() => { ator.efeitos.escudo.valor = 0; telaTeste.render(); }')
    pg.wait_for_function(ESCUDO, arg=False, timeout=5000)
    pg.screenshot(path=OUT / f'{tag}-zero.jpg', quality=96)
    pg.evaluate('() => { delete ator.efeitos.escudo; telaTeste.render(); }')


class ArenaHTTP(QuietHandler):
    # O servidor da suíte não suporta Range. Sem isso, buscar o instante
    # de brilho no WebM local volta ao quadro zero no Chromium.
    script = (ROOT / WEB / 'arena-teste.js').read_text().replace(
        'const tela = criarTelaBatalha();', 'const tela = window.telaTeste = criarTelaBatalha();'
    ).replace('inimigos, regiao, campanhaMini:', """inimigos: [['Nebulimperatriz', 100, null,
        {forma:3, especieFixa:true, brilhante:brilho.checked}]], regiao, campanhaMini:"""
    ).replace('menu.inert = true;', 'tela.batalha().fila = [tela.batalha().aliados[0].id]; menu.inert = true;').encode()

    def do_GET(self):
        # Playwright route() desliga o cache HTTP da página, inclusive
        # dos vídeos que a batalha acabou de pré-carregar.
        if self.path == f'/{WEB}/arena-teste.js':
            self.send_response(200)
            self.send_header('Content-Type', 'text/javascript')
            self.send_header('Content-Length', str(len(self.script)))
            self.end_headers()
            self.wfile.write(self.script)
            return
        intervalo = self.headers.get('Range', '')
        if not self.path.endswith('.webm') or not intervalo.startswith('bytes='):
            return super().do_GET()
        path = Path(self.translate_path(self.path))
        tamanho = path.stat().st_size
        inicio, fim = intervalo[6:].split('-')
        a, b = int(inicio), min(int(fim) if fim else tamanho-1, tamanho-1)
        self.send_response(206)
        self.send_header('Content-Type', 'video/webm')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {a}-{b}/{tamanho}')
        self.send_header('Content-Length', str(b-a+1))
        self.end_headers()
        with path.open('rb') as video:
            video.seek(a)
            try:
                self.wfile.write(video.read(b-a+1))
            except (BrokenPipeError, ConnectionResetError):
                # Uma nova busca do Chromium cancela o intervalo anterior.
                pass


def duelo(browser, base, w, h, shiny):
    pg = browser.new_page(viewport={'width':w, 'height':h}, has_touch=True, is_mobile=True)
    pg.clock.install()
    erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.goto(f'{base}/{WEB}/arena-teste.html?onirico=Nebulimperatriz&shiny={int(shiny)}')
    pg.fill('#nivel', '100')
    pg.click('#iniciar')
    pg.wait_for_function("""() => [...document.querySelectorAll('.un video.anim-loop')]
      .filter(v => v.currentTime > .4 && getComputedStyle(v).visibility === 'visible').length === 2""")
    pg.wait_for_timeout(2600)
    prefixo = f'{w}-{"shiny" if shiny else "normal"}'
    caixas = pg.locator('.un video.anim-loop').evaluate_all('vs=>vs.map(v=>v.getBoundingClientRect().toJSON())')
    assert all(abs(caixas[0][k]-caixas[1][k]) < 1 for k in ['width','height']), caixas
    assert pg.evaluate('''() => [...document.querySelectorAll('.un-hud')].every(h =>
      h.getBoundingClientRect().top > document.querySelector('.tb-topo').getBoundingClientRect().bottom)''')
    pg.screenshot(path=OUT / f'{prefixo}-idle.jpg', quality=96)
    for idx in [1, 3, 0]:
        for lado in ['a', 'i']:
            conferir(pg, lado, idx, shiny, prefixo)
            assert not erros, erros
    pg.close()


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(ArenaHTTP, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'),
                                    args=['--no-sandbox', '--disable-gpu', '--disable-extensions', '--autoplay-policy=no-user-gesture-required'])
        for w, h in [(914, 411), (800, 360)]:
            for shiny in [True, False]:
                caso = f'{w}-{"shiny" if shiny else "normal"}'
                if not os.getenv('NEB_CASO') or caso == os.environ['NEB_CASO']:
                    duelo(browser, base, w, h, shiny)
        browser.close()
finally:
    server.shutdown()
