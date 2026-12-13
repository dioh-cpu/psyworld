"""Regressão em Chromium da arena compartilhada, com clipes do checkout."""

import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = 'http://127.0.0.1:8435/confusion/web/teste-quarteirao/'
ABRIR = """async vida => {
  const [{criarTelaBatalha},{pref}] = await Promise.all([
    import('./regiao1-batalha-tela.js'),import('./regiao1-sfx.js')]);
  pref.velocidade = 3;
  const tela = window.tela = criarTelaBatalha();
  tela.abrir({titulo:'Teste', campanhaMini:true,previaHudMini302:true,semente:421,auto:false,semShiny:true,
    aliados:[{especie:'Nebulimperatriz',tier:6,nivel:65,formaFase:3},{especie:'Bronzelo',nivel:50,formaFase:2}],
    inimigos:['Cervomusgo','Florivel'].map(e=>[e,40,null,{forma:3,especieFixa:true}])});
  const alvo = tela.batalha().inimigos[1];
  tela.batalha().inimigos[0].hp = tela.batalha().inimigos[0].hpMax = 10000;
  alvo.hp = alvo.hpMax = vida;
  tela.render();
  window.fig = document.querySelector('.un.a .un-fig');
  window.idle = fig.querySelector('video.anim-loop');
  window.outro = document.querySelectorAll('.un.a')[1].querySelector('video.anim-loop');
  window.inimigo = document.querySelector('.un[data-un="i1"]');
  window.medidas = [];
  let inicial;
  window.medirIdle = () => { inicial = idle.getBoundingClientRect(); };
  for (const el of document.querySelectorAll('.un.i')) {
    const hp = el.querySelector('.un-hp i');
    let anterior = hp.style.width;
    new MutationObserver(() => {
      if (hp.style.width === anterior) return;
      anterior = hp.style.width;
      const r = idle.getBoundingClientRect();
      medidas.push({id:el.dataset.un, largura:anterior, estavel:idle.isConnected && !idle.paused &&
        !document.querySelector('.fx-clipe-no-lugar,.fx-clipe-efeito,video[data-suprema-cinematica]') &&
        ['width','height','x','y'].every(k=>Math.abs(r[k]-inicial[k])<1)});
    }).observe(hp,{attributes:true,attributeFilter:['style']});
  }
}"""


def conferir(br, vida, w, h):
    p = br.new_page(viewport={'width': w, 'height': h}, is_mobile=w < 1000, has_touch=w < 1000)
    erros = []
    p.on('pageerror', lambda e: erros.append(str(e)))
    p.set_default_timeout(8500)
    p.goto(RAIZ + 'arena-teste.html?onirico=Nebulimperatriz')
    p.mouse.click(2, 2)
    p.evaluate(ABRIR, vida)
    p.wait_for_function(
        'idle.readyState >= 2 && !idle.paused && !outro.paused && !inimigo.querySelector("video").paused'
    )
    p.locator('[data-hab="0"]:enabled').first.wait_for()
    p.evaluate("""()=>{medirIdle();inimigo.click();document.querySelector('[data-hab="0"]').click()}""")
    p.wait_for_function('medidas.length >= 3')
    dados = p.evaluate('medidas')
    ids = ['i1', 'i0', 'i0'] if vida == 1 else ['i1'] * 3
    assert [r['id'] for r in dados] == ids, dados
    assert all(r['estavel'] for r in dados), dados
    assert p.evaluate('tela.batalha().evento.alvos.map(a=>a.id)') == ids
    p.wait_for_timeout(950)
    if vida == 1:
        assert dados[0]['largura'] == '0%'
        p.wait_for_function("inimigo.classList.contains('morto') && inimigo.querySelector('video').paused")
        p.evaluate('()=>{const u=tela.batalha().inimigos[1];u.hp=u.hpMax;tela.render()}')
        p.wait_for_function("!inimigo.classList.contains('morto') && !inimigo.querySelector('video').paused")
    p.evaluate('tela.minimizar()')
    assert p.locator('.un video.anim-loop').count() == 0
    p.evaluate('tela.restaurar()')
    p.wait_for_function("document.querySelector('.un.a video.anim-loop')?.readyState>=2")
    assert not erros, erros
    print(w, h, 'HP', vida, dados, flush=True)
    p.close()


if __name__ == '__main__':
    servidor = subprocess.Popen([sys.executable, str(Path(__file__).with_name('medir.py')), 'servir', '8435'])
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium')
            )
            for largura, altura in [(568, 320), (914, 411), (1280, 800)]:
                for hp in [1, 10000]:
                    conferir(browser, hp, largura, altura)
            browser.close()
    finally:
        servidor.terminate()
        servidor.wait()
