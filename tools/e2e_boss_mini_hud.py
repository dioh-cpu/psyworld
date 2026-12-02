"""Checks the chapter-only BOSS badge directly in the playable Mini campaign."""
import os
import re
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def check(browser, base, size):
    width, height = size
    page = browser.new_page(viewport={"width": width, "height": height}, is_mobile=width < 900, has_touch=width < 900)
    page.set_default_timeout(15000)
    page.route(re.compile(r"\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$"), lambda r: r.abort())
    page.route(re.compile(r"/assets/.*\.(?:png|webp|gif|jpe?g)(?:\?.*)?$"), lambda r: r.abort())
    page.route("https://**/*", lambda r: r.abort())
    page.add_init_script("localStorage.setItem('cw_batalha_vel','3'); localStorage.setItem('cw_fx_reduzir','true');")
    # Real Mini and battle modules in a minimal shell so the unrelated Refúgio
    # renderer/media cannot make this isolated HUD regression flaky.
    page.route("**/regiao1.html", lambda r: r.fulfill(content_type="text/html", body="""
      <!doctype html><meta charset="utf-8"><style>body{margin:0;font:14px system-ui}[id=modal-campanha-mini]:not(.aberto){display:none}</style>
      <script type="module">
        import { criarEstadoInicial } from './regiao1-estado.js';
        import { garantirEstadoIdle } from './regiao1-idle.js';
        import { campanhaMiniDe } from './regiao1-campanha-mini-regras.js';
        import { iniciarCampanhaMini } from './regiao1-campanha-mini.js';
        import { criarTelaBatalha } from './regiao1-batalha-tela.js';
        const save = criarEstadoInicial(), idle = garantirEstadoIdle(save);
        idle.equipe = [{ uid:'qa-1', especie:'Brasinha', nivel:120, tier:4, estrelas:1 }];
        idle.formacao = ['qa-1', null, null, null];
        const cm = campanhaMiniDe(save);
        for (const id of ['1-4','1-9','1-10','2-2']) cm.fases[id] = { vencida:true, estrelas:3 };
        save.idle.exp ||= {}; save.idle.exp.tut ||= {}; save.idle.exp.tut.trilha_interativa = 'concluido';
        const tela = criarTelaBatalha();
        const modal = (id) => document.getElementById(id);
        window.regiaoExp = { tela };
        window.regiaoCampanhaMini = iniciarCampanhaMini({ getSave:()=>save, tela,
          abrirModal:id=>modal(id).classList.add('aberto'), fecharModal:id=>modal(id).classList.remove('aberto') });
      </script>"""))
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html", wait_until="domcontentloaded")
    page.wait_for_function("!!window.regiaoCampanhaMini")
    for id, wave, expected in [('1-10', 3, True), ('2-3', 2, False), ('1-5', 3, False), ('1-1', 2, False)]:
        page.evaluate("(id) => window.regiaoCampanhaMini.abrir(Number(id.split('-')[0]), {faseId:id})", id)
        page.locator(f'[data-cm-lutar="{id}"]').click()
        page.wait_for_function("window.regiaoExp.tela.batalha()?.onda === 1")
        assert page.locator(".arena .un-boss-capitulo").count() == 0
        # Use the final wave units built by the real Lutar flow and mount them
        # through the normal restore path. Skip battle effects/timing in this HUD QA.
        page.evaluate("""onda => {
          const tela = window.regiaoExp.tela, b = tela.batalha(), final = b.ondasRestantes.at(-1);
          if (!final?.length || b.totalOndas !== onda) throw new Error('Onda final inexistente');
          b.inimigos = final;
          b.onda = onda;
          tela.restaurar();
        }""", wave)
        last = page.locator(f'.arena .un.i[data-un^="w{wave}_"]').first
        last.wait_for(state="attached")
        if expected:
            boss = page.locator(".arena .un-boss-capitulo")
            assert boss.count() == 1
            assert boss.inner_text() == 'BOSS'
            assert boss.evaluate("""el => {
              const r=el.getBoundingClientRect(), u=el.closest('.un'), hp=u.querySelector('.un-hp').getBoundingClientRect();
              return u.dataset.chefe==='1' && r.height>=10 && r.bottom<=hp.top && r.top>=0 && r.right<=innerWidth &&
                u.querySelector('.un-nv').textContent && u.querySelector('.un-elemento').textContent;
            }""")
            assert page.locator(".arena .un.i:not([data-chefe]) .un-boss-capitulo").count() == 0
        else:
            assert page.locator(".arena .un-boss-capitulo").count() == 0
            if id == '2-3':
                assert last.get_attribute('data-chefe') == '1', 'Mini-boss in non-final phase must not gain badge'
        page.evaluate("window.regiaoExp.tela.encerrarSilencioso()")
    print(f'{width}×{height}: BOSS só na onda do chefe de capítulo; comum, elite e minichefe sem selo.')
    page.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"),
                args=["--disable-dev-shm-usage", "--disable-gpu", "--renderer-process-limit=1"],
            )
            for size in [(1516, 857), (844, 390)]:
                check(browser, base, size)
            browser.close()
    finally:
        server.shutdown()
