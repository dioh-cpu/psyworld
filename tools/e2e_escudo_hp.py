"""Chromium: escudos do motor aparecem sob o HP, encolhem no golpe e somem ao expirar."""
import os
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ENTRY = "https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/"


def servir(route):
    url = urlsplit(route.request.url)
    if url.hostname != "dioh-cpu.github.io" or not url.path.startswith("/psyworld/"):
        return route.abort()
    if url.path.endswith("/qa-escudo-hp.html"):
        return route.fulfill(body="<!doctype html><meta charset=utf-8>", content_type="text/html")
    asset = ROOT / url.path.removeprefix("/psyworld/")
    if not asset.is_file():
        return route.fulfill(status=404, body="")
    return route.fulfill(path=str(asset), content_type=guess_type(asset.name)[0] or "application/octet-stream")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CW_QA_CHROMIUM") or None,
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for w, h in [(740, 360), (1280, 720)]:
        page = browser.new_page(viewport={"width": w, "height": h}, reduced_motion="reduce")
        page.route("**/*", servir)
        page.goto(ENTRY + "qa-escudo-hp.html")
        page.evaluate("""async () => {
          const { criarArena } = await import('./regiao1-batalha-tela.js');
          const { criarBatalha, criarUnidade, executar } = await import('./regiao1-estrategia-regras.js');
          const a = criarUnidade({id:'a',especie:'Gotalume',nivel:10,lado:'a'});
          const i = criarUnidade({id:'i',especie:'Tatuveludo',nivel:10,lado:'i'});
          a.hp=a.hpMax=100; i.hp=i.hpMax=200; i.atk=25;
          a.kit[1]={tipo:'apoio',alvo:'si',nome:'Escudo de teste',escudo:.6,escudoTurnos:2};
          i.kit[1]={tipo:'apoio',alvo:'si',nome:'Escudo de teste',escudo:.25,escudoTurnos:2};
          const b=criarBatalha([a],[i],{campanhaMini:true});
          const el=document.createElement('div');el.id='tela-batalha';el.style.cssText='position:fixed;inset:0';
          el.setAttribute('data-previa-hud-mini-302','');document.body.append(el);
          const tela=criarArena(el); tela.montar(b); tela.atualizar(b,{auto:true});
          window.qaEscudo={tela,a,i, agir:(id,acao) => {
            b.fila=[id]; executar(b,acao,()=>.99);
            tela.atualizar(b,{auto:true});
            const u=id==='a' ? a : i;
            return { hp:u.hp, outro:a.hp, escudo:a.efeitos?.escudo?.valor || 0 };
          }};
        }""")
        escudo_a = page.locator('[data-un=a] .un-escudo')
        escudo_i = page.locator('[data-un=i] .un-escudo')
        assert escudo_a.is_hidden() and escudo_i.is_hidden()
        def aguardar_acao():
            page.wait_for_function('!window.qaEscudo.tela.ocupada()')
        def valor(lado, n, proporcao):
            lado.wait_for(state="visible")
            assert lado.get_attribute("aria-label") == f"Escudo: {n} HP restantes"
            assert float(lado.locator('i').evaluate("el=>parseFloat(el.style.width)")) == proporcao
            assert lado.evaluate("""el => {
                const e=el.getBoundingClientRect(), hp=el.previousElementSibling.getBoundingClientRect();
                return Math.abs(e.x-hp.x)<1 && Math.abs(e.width-hp.width)<2 && e.y>=hp.bottom;
            }""")
        page.evaluate("qaEscudo.agir('a',{tipo:'habilidade',idx:1})")
        aguardar_acao()
        valor(escudo_a, 60, 60)
        page.evaluate("qaEscudo.agir('i',{tipo:'habilidade',idx:1})")
        aguardar_acao()
        valor(escudo_i, 50, 25)
        apos = page.evaluate("qaEscudo.agir('i',{tipo:'atacar',alvo:'a'})")
        assert apos['outro'] == 100 and 0 < apos['escudo'] < 60, apos
        # Antes do impacto a tela ainda mostra o escudo antigo.
        assert escudo_a.get_attribute("aria-label") == "Escudo: 60 HP restantes"
        aguardar_acao()
        valor(escudo_a, apos['escudo'], apos['escudo'])
        for _ in range(3):
            page.evaluate("qaEscudo.agir('a',{tipo:'esperar'})")
            aguardar_acao()
        assert escudo_a.is_hidden() and page.evaluate("!qaEscudo.a.efeitos.escudo")
        print(w, h, "60/100 e 50/200, absorção no impacto e expiração sem sobreposição", flush=True)
        page.close()
    browser.close()
