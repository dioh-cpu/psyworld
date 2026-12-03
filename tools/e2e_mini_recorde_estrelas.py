"""Exerce a UI, a regra de estrelas e o temporizador reais com resumos determinísticos de arena."""
import os
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, largura, altura):
    page = browser.new_page(viewport={'width': largura, 'height': altura}, has_touch=largura < 900)
    page.set_default_timeout(10000)
    page.goto(base + '/confusion/web/teste-quarteirao/regiao1.html', wait_until='domcontentloaded')
    for sel in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + sel).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""async () => {
      const s=window.regiao1.save();
      const {campanhaMiniDe}=await import('./regiao1-campanha-mini-regras.js');
      s.idle.exp.tut.trilha_interativa='concluido';
      const cm=campanhaMiniDe(s);
      cm.fases['1-1']={estrelas:3,vencida:true,concluidas:1};
      cm.bausFasePagos['1-1']=true;
      cm.dicaPrimeiraDerrotaVista=true;
      window.cwTesteMini=[];
      window.regiaoExp.tela.abrir=(op) => window.cwTesteMini.push(op);
    }""")
    page.locator('[data-desc-ir="campanhaMini"]').first.click()
    page.locator('[data-cm-cap="1"]').first.click()
    page.locator('[data-cm-fase="1-1"]').click()
    page.locator('[data-cm-lutar="1-1"]').click()

    def concluir(numero, venceu=True, suprema=False):
        page.wait_for_function('(n)=>window.cwTesteMini.length===n', arg=numero)
        page.evaluate("""([venceu, suprema])=>{
          window.cwTesteMini.at(-1).onFim(venceu, 0, false, {
            venceu, derrota:!venceu, todosVivos:venceu, classes:{}, elementos:{},
            supremasUsadas:suprema?1:0
          });
        }""", [venceu, suprema])

    res = page.locator('#res-batalha-overlay')
    concluir(1)
    assert res.locator('.rb-est.on').count() == 3
    assert 'Nesta tentativa: 2 de 3' in res.inner_text()
    res.locator('[data-rb-rep]').click()
    concluir(2)
    assert 'Nesta tentativa: 2 de 3' in res.inner_text()
    res.locator('[data-cm-repetir-auto]').click()
    concluir(3)
    assert res.locator('.rb-est.on').count() == 3
    assert 'Nesta tentativa: 2 de 3' in res.inner_text()
    res.locator('[data-rb-rep]').click()
    concluir(4, venceu=False)
    assert 'Derrota' in res.inner_text()
    assert res.locator('.rb-est.on').count() == 3
    assert 'Nesta tentativa: 0 de 3' in res.inner_text()
    assert page.evaluate("""()=>{const cm=window.regiao1.save().idle.campanhaMini;
      return cm.fases['1-1'].estrelas===3 && cm.fases['1-1'].concluidas===4 && cm.bausFasePagos['1-1']===true;
    }""")
    res.locator('[data-rb-voltar]').click()
    page.evaluate("""()=>{window.regiao1.save().idle.campanhaMini.fases['1-1'].estrelas=2;}""")
    page.locator('[data-cm-fase="1-1"]').click()
    page.locator('[data-cm-lutar="1-1"]').click()
    concluir(5, suprema=True)
    assert res.locator('.rb-est.on').count() == 3
    assert res.locator('.rb-mini-recorde').count() == 0
    assert page.evaluate("()=>window.regiao1.save().idle.campanhaMini.fases['1-1'].estrelas") == 3
    res.locator('[data-rb-voltar]').click()
    assert "Ver resgate" in page.locator('[data-cm-bau-fase="1-1"]').get_attribute("aria-label")
    assert page.locator('[data-cm-fase="1-1"] .cm-no-est').inner_text() == "★★★"
    print(f'{largura}×{altura}: manual, Repetir, repetição automática, derrota, recorde novo e baú pago preservado')
    page.close()


if __name__ == '__main__':
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for tamanho in [(1577,872),(740,360)]:
                verificar(browser, base, *tamanho)
            browser.close()
    finally:
        servidor.shutdown()
