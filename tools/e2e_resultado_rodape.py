"""Vitória e derrota no componente real: rodapé clicável antes/depois de rolar."""
import os
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

FIXTURE = """<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;font:14px/1.4 system-ui}</style><body></body></html>"""

MOSTRAR = """async venceu => {
  const { mostrarResultadoBatalha } = await import('./regiao1-resultado-ui.js');
  window.cwAcoes = [];
  const eq = ['Brasinha', 'Gotalume', 'Sementil', 'Tatuveludo'].map((especie, i) =>
    ({ especie, uid:'a'+i, nivel:12+i, xp:900+i }));
  mostrarResultadoBatalha({
    titulo:venceu?'Vitória no teste de interface':'Derrota no teste de interface',
    subtitulo: 'Fase de ensaio com nomes e descrições longas',
    venceu, estrelas: venceu ? 2 : 0, condicaoEstrela3Texto:'Levar dois Oníricos do mesmo elemento',
    detalhesEstrelas:{estrela1:venceu,estrela2:venceu,estrela3:false},
    xpPorOnirico: venceu?211:47,
    premios: venceu ? { ouro:400, diamantes:20, ticketsPermanentes:10, pocoes:{pocao_xp_p:2},
      reliquias:[{raridade:'rara',parte:'anel',elemento:'agua',conjunto:'impeto'}],
      extras:Array.from({length:16},(_,i)=>'Recompensa extra de teste '+i)
    } : {extras:Array.from({length:16},(_,i)=>'Informação adicional de teste '+i)},
    save:{idle:{equipe:eq,formacao:eq.map(m=>m.uid)}},
    podeProxima:venceu,podeRepetir:true,
    onProxima:()=>window.cwAcoes.push('proxima'),
    onRepetir:()=>window.cwAcoes.push('repetir'),
    onVoltar:()=>window.cwAcoes.push('voltar'),
  });
}"""

MEDIR = """() => {
  const c=document.querySelector('.rb-card'), b=c.querySelector('.rb-corpo'), f=c.querySelector('.rb-rodape');
  const r=f.getBoundingClientRect(), cr=c.getBoundingClientRect();
  const btns=[...f.querySelectorAll('.rb-btn')].map(btn=>{
    const rect=btn.getBoundingClientRect();
    const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return {h:rect.height, dentro:rect.bottom<=cr.bottom+1 && rect.right<=cr.right+1 &&
      rect.x>=cr.x-1 && rect.top>=cr.top-1, atinge:btn===hit||btn.contains(hit)};
  });
  return {h:innerHeight, scroll:b.scrollTop, roda:b.scrollHeight>b.clientHeight, topo:r.top,
    limite:r.bottom, btns, corpo:getComputedStyle(b).display, rodape:getComputedStyle(f).display,
    fundo:getComputedStyle(document.querySelector('#res-batalha-overlay')).backgroundImage};
}"""

def testar(browser, base, width, height):
    mobile = width < 1000
    p = browser.new_page(viewport={"width": width, "height": height}, is_mobile=mobile, has_touch=mobile)
    erros = []
    p.on("pageerror", lambda erro: erros.append(str(erro)))
    url = base + "/confusion/web/teste-quarteirao/qa-resultado-rodape.html"
    p.route(url, lambda route: route.fulfill(body=FIXTURE, content_type="text/html"))
    p.goto(url)
    for vitoria in [True, False]:
        for chave, atributo in ([("proxima", "prox"), ("repetir", "rep"), ("voltar", "voltar")] if vitoria else
                                [("repetir", "rep"), ("voltar", "voltar")]):
            p.evaluate(MOSTRAR, vitoria)
            xp = p.locator(".rb-top-reward").first
            assert xp.locator("svg.rb-xp-icon").count() == 1
            assert ("+211 XP" if vitoria else "+47 XP") in xp.inner_text()
            assert xp.locator("img").count() == 0
            assert p.locator(".rb-loot-card img[src*='pocao_xp_p.webp']").count() == (1 if vitoria else 0)
            dados = p.evaluate(MEDIR)
            assert "fundo-proxima-fase.png" in dados["fundo"]
            if mobile:
                assert dados["roda"] and dados["scroll"] == 0, dados
                assert all(b["h"] >= 44 and b["dentro"] and b["atinge"] for b in dados["btns"]), dados
                p.locator(".rb-corpo").evaluate("(x)=>x.scrollTop=x.scrollHeight")
                depois = p.evaluate(MEDIR)
                assert depois["scroll"] > 0 and abs(depois["topo"]-dados["topo"]) < 1, (dados, depois)
                assert all(b["atinge"] for b in depois["btns"]), depois
            else:
                assert (dados["corpo"], dados["rodape"]) == ("contents", "contents"), dados
            btn = p.locator(f".rb-rodape [data-rb-{atributo}]")
            (btn.tap if mobile else btn.click)()
            assert p.evaluate("window.cwAcoes") == [chave]
            assert p.locator("#res-batalha-overlay").count() == 0
    assert not erros, erros
    print(f"{width}×{height}: vitória e derrota; Próxima/Repetir/Voltar funcionam, XP distinto da poção.")
    p.close()

if __name__ == "__main__":
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
            for w, h in [(1280,720), (844,390), (740,360)]:
                testar(b, base, w, h)
            b.close()
    finally:
        servidor.shutdown()
