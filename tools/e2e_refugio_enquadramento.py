"""Testa Refúgio com a formação real do relato e o fallback de vídeo."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

JOGO = "/confusion/web/teste-quarteirao/regiao1.html"
QUADRO = """
() => {
  const rect = el => {
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom];
  };
  const membros = [...document.querySelectorAll('.ref-onirico')].map(el => {
    const ativo = el.dataset.animAtivo === '1';
    const media = el.querySelector(ativo ? '.ref-anim' : '.ref-sprite');
    const img = el.querySelector('img');
    const vaga = el.querySelector('.ref-sprite-wrap');
    const tag = el.querySelector('.ref-tag');
    const c = document.createElement('canvas');
    c.width = 120; c.height = 120;
    const g = c.getContext('2d');
    const [vx, vy, vx1, vy1] = rect(vaga), [mx, my, mx1, my1] = rect(media);
    const [larg, alt] = [vx1 - vx, vy1 - vy];
    g.drawImage(media, (mx - vx) * 120 / larg, (my - vy) * 120 / alt,
                (mx1 - mx) * 120 / larg, (my1 - my) * 120 / alt);
    const pixels = g.getImageData(0, 0, 120, 120).data;
    const row = Array(120).fill(0);
    for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) {
      if (pixels[(y * 120 + x) * 4 + 3] > 96) row[y]++;
    }
    const min = Math.max(3, Math.max(...row) * .1);
    return {
      nome: tag.querySelector('b').textContent, tag: rect(tag), vaga: rect(vaga), ativo,
      src: img.currentSrc, larguraImg: img.naturalWidth, font: parseFloat(getComputedStyle(tag.querySelector('b')).fontSize),
      cabeca: row.findIndex(n => n >= min),
      pes: row.findLastIndex(n => n >= min),
    };
  });
  return {membros, controles: [...document.querySelectorAll('.ref-lado,.ref-passe,.ref-rodape')].map(rect)};
}
"""


def colidem(a, b):
    return min(a[2], b[2]) - max(a[0], b[0]) > 1 and min(a[3], b[3]) - max(a[1], b[1]) > 1


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    page.set_default_timeout(15000)
    erros, falhas = [], []
    page.on("pageerror", lambda erro: erros.append(str(erro)))
    page.on("response", lambda r: falhas.append(r.url) if r.status >= 400 and any(
        trecho in r.url for trecho in ('descanso-v1', 'invocacao-v1', '/animacoes/', 'oniricos/abyssar', 'refugio-enquadramento')
    ) else None)
    page.goto(base + JOGO, wait_until="domcontentloaded")
    page.locator('#conta-gate.vis [data-acao="local"]').first.click()
    page.locator('#conta-gate [data-ini="Brasinha"]').click()
    page.locator('#conta-gate [data-acao="comecar-local"]').click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""() => {
      const s = window.regiao1.save(), base = s.idle.equipe[0];
      s.idle.exp.tut.trilha_interativa = 'concluido';
      s.conta.inicial = 'Tatuveludo';
      s.idle.equipe = [['Tatuveludo',2,4],['Brasinha',1,4],['Vaelirion',3,5],['Abyssar',3,5]].map(
        ([especie, formaFase, tier], i) => ({
          ...base, uid:'ref-qa-'+i, especie, formaFase, tier, raridade:tier,
          nivel:8+i, inicial:i===0, arte:undefined
        })
      );
      s.idle.formacao = s.idle.equipe.map(x=>x.uid);
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    page.wait_for_function("""() => document.querySelectorAll('.ref-onirico[data-anim-ativo="1"]').length === 3 &&
      [...document.querySelectorAll('.ref-sprite')].every(i=>i.complete&&i.naturalWidth>0)""")
    dados = page.evaluate(QUADRO)
    membros = dados["membros"]
    assert [x["nome"] for x in membros] == ["Tatuveludo", "Brasinha", "Vaelirion", "Abyssar"], membros
    assert 'abyssar/03-capa.png' in membros[-1]["src"] and not membros[-1]["ativo"], membros[-1]
    for i, m in enumerate(membros):
        assert m["font"] >= 11, m
        assert m["pes"] >= 100 and m["pes"] - m["cabeca"] >= 40, m
        assert abs(m["tag"][1] - m["vaga"][3]) <= 4, m
        for box in dados["controles"]:
            assert not colidem(m["vaga"], box) and not colidem(m["tag"], box), (m, box)
        for outro in membros[:i]:
            assert not colidem(m["tag"], outro["tag"]) and not colidem(m["vaga"], outro["vaga"]), (m, outro)
    assert max(m["tag"][3] for m in membros) - min(m["tag"][3] for m in membros) <= 3, membros
    if os.getenv("REFUGIO_QA_PRINTS"):
        os.makedirs(os.environ["REFUGIO_QA_PRINTS"], exist_ok=True)
        page.screenshot(path=f'{os.environ["REFUGIO_QA_PRINTS"]}/refugio-{width}x{height}.png')

    tatu = page.locator('.ref-onirico').first
    assert tatu.locator('video').get_attribute('data-ref-idle').endswith('/inventario-idle-frente.webm')
    tatu.dispatch_event('pointerdown', {'pointerType': 'touch'})
    page.wait_for_function("""() => {
      const v = document.querySelector('.ref-onirico:first-child video');
      return v.currentSrc.includes('/andar-frente.webm') && v.currentTime > .05 &&
        getComputedStyle(v).filter.includes('cw-refugio-limpar-chroma');
    }""")
    tatu.dispatch_event('pointerup', {'pointerType': 'touch'})

    # Desativa somente o arquivo de vídeo nesta nova renderização: a imagem local deve assumir.
    page.route('**/animacoes/tatuveludo-f2/**.webm', lambda rota: rota.abort())
    page.evaluate("window.regiaoExp.abrir('descanso')")
    tatu = page.locator('.ref-onirico').first
    tatu.locator('video').wait_for(state='detached')
    assert tatu.locator('img.ref-sprite').evaluate("img => img.naturalWidth > 0")
    assert tatu.locator('img.ref-sprite').is_visible()
    assert not falhas and not erros, (falhas, erros)
    print(f'{width}×{height}: 4 silhuetas e etiquetas alinhadas, sem colisão; Abyssar e fallback reais, 0 falhas HTTP. Pés: {[m["pes"] for m in membros]}')
    page.close()


def main():
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
            for dimensoes in [(1280, 720), (800, 360), (740, 360)]:
                verificar(browser, base, *dimensoes)
            browser.close()
    finally:
        servidor.shutdown()


if __name__ == '__main__':
    main()
