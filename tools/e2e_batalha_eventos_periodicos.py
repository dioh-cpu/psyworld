"""Arena em Chromium: contra-ataque, Pânico Contido e troca por dano periódico."""
import os

from playwright.sync_api import expect, sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

PAGE = "/confusion/web/teste-quarteirao/"
HTML = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 900)
    erros = []
    page.on("pageerror", lambda error: erros.append(str(error)))
    page.route("**/qa-combate.html", lambda route: route.fulfill(body=HTML, content_type="text/html"))
    page.goto(base + PAGE + "qa-combate.html")
    page.evaluate("""async () => {
      const {criarArena}=await import('./regiao1-batalha-tela.js');
      const {criarBatalha,criarUnidade,atorAtual,executar}=await import('./regiao1-estrategia-regras.js');
      const {pref}=await import('./regiao1-sfx.js'); pref.velocidade=3; pref.volume=0;
      const un=(id,lado,nivel)=>criarUnidade({id,especie:lado==='a' ? 'Sementil' : 'Brasinha',nivel,lado});
      const a=un('a','a',16), i=un('i','i',10), j=un('j','i',10);
      i.equip={contraAtaque:1,panicoContido:{limiarHp:1,turnos:2,usos:0}};
      i.hp=i.hpMax=200; a.hp=a.hpMax=200;
      const guerra=criarBatalha([a],[i],{campanhaMini:true,ondas:[[j]]});
      const el=document.createElement('div');
      el.id='tela-batalha'; el.style.cssText='position:fixed;inset:0'; document.body.append(el);
      const tela=criarArena(el); tela.montar(guerra); tela.atualizar(guerra,{auto:true});
      const pintar=()=>tela.atualizar(guerra,{auto:true});
      window.qa={tela,esperar:()=>!tela.ocupada(),golpe(){
        executar(guerra,{tipo:'atacar',alvo:'i'},()=>0.5); pintar();
      },onda(){
        i.hp=1;i.efeitos.veneno={valor:1,turnos:1,fonte:a.id};
        atorAtual(guerra,{pausarParaVisual:true}); pintar();
      }};
    }""")
    page.evaluate("qa.golpe()")
    expect(page.locator(".fx-num", has_text="Contra-ataque")).to_be_visible()
    expect(page.locator(".fx-num", has_text="Pânico Contido")).to_be_visible()
    page.wait_for_function("qa.esperar()")
    page.evaluate("qa.onda()")
    expect(page.locator(".tb-onda")).to_contain_text("Onda 2/2")
    page.wait_for_function("qa.esperar()")
    expect(page.locator('[data-un=j]')).to_be_visible()
    assert not erros, erros
    print(f"{width}×{height}: contra-ataque, Pânico Contido e faixa da segunda onda confirmados", flush=True)
    page.close()


if __name__ == "__main__":
    srv, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                executable_path=os.getenv("CW_QA_CHROMIUM") or None,
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )
            for width, height in [(568, 320), (1280, 720)]:
                verificar(browser, base, width, height)
            browser.close()
    finally:
        srv.shutdown()
