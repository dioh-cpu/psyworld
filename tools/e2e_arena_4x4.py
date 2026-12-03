#!/usr/bin/env python3
"""Mede a arte efetivamente visível no HUD Mini, em oito vagas e nos dois lados."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

VIEWPORTS = ((1280, 720), (844, 390), (740, 360), (667, 320), (390, 844))
CASES = (
    (('Gotalume', 1), ('Vaelirion', 3), ('Sementil', 1), ('Florivel', 3)),
    (('Xistolim', 1), ('Cobrabúfalo', 2), ('Ignavor', 2), ('Ignaraz', 3)),
    (('Hortinha', 1), ('Manguito', 1), ('Mentinho', 1), ('Musguito', 1)),
    (('Abyssar', 3), ('Florivel', 3), ('Vaelirion', 3), ('Ignaraz', 3)),
)
START = """async batch => {
  const [{ criarTelaBatalha }, { ARTE_DA_ESPECIE }] = await Promise.all([
    import('./regiao1-batalha-tela.js'), import('../species.js')
  ]);
  window.qaTela ||= criarTelaBatalha();
  const aliados = batch.map(([especie, formaFase]) => ({
    especie, formaFase, nivel: 50, arte: ARTE_DA_ESPECIE[especie],
  }));
  const inimigos = batch.map(([especie, forma]) => [
    especie, 40, undefined, { forma, arte: ARTE_DA_ESPECIE[especie] }
  ]);
  qaTela.abrir({ aliados, inimigos, auto:false, ritmo:900000, semente:42,
    previaHudMini302:true, campanhaMini:true, semShiny:true, arenaDeTeste:true,
    titulo:'E2E 4×4', arena:'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp' });
}"""
CATALOGO = """async () => {
  const [{ entradasCodex, entradasCodexComEvolucoes }, { resolverAnimacaoArena },
    { formaEfetiva }] = await Promise.all([
      import('./regiao1-codex-ui.js'), import('./regiao1-poses.js'), import('./regiao1-progressao.js')
    ]);
  const expandidas = entradasCodexComEvolucoes(entradasCodex({})).flatMap(e => e.formas?.length > 1
    ? e.formas.map(f => [e.nome, f.indice + 1, f.arte])
    : [[e.nomeCanonico || e.nome, e.formaOrigem ?? formaEfetiva(e.nomeCanonico || e.nome), e.arte]]);
  return [
    ['Corvessério',3,'assets/confusion/animacoes/corvesserio-f3/perfil.webp'],
    ['Coffrimorde',3,'assets/confusion/animacoes/coffrimorde-f3/perfil.webp'],
    ['Carvalhópio',3,'assets/confusion/animacoes/corujas-de-casca/carvalhopio.webp'],
    ...expandidas
  ].filter(([nome, f]) => ['direita','esquerda'].every(l => resolverAnimacaoArena(nome,'idle',l,f)));
}"""
START_CATALOGO = """async batch => {
  const [{ criarArena }, { criarUnidade, criarBatalha }] = await Promise.all([
    import('./regiao1-batalha-tela.js'), import('./regiao1-estrategia-regras.js')
  ]);
  const host = document.querySelector('#tela-batalha');
  host.style.display='block';
  host.setAttribute('data-previa-hud-mini-302','');
  window.qaArena ??= criarArena(host);
  const unidades = lado => batch.map(([especie, formaFase, arte], vaga) => Object.assign(
    criarUnidade({ id:lado+vaga, especie, nivel:50, lado }),
    { formaFase, arte, vaga }
  ));
  const b=criarBatalha(unidades('a'),unidades('i'),{campanhaMini:true});
  qaArena.montar(b);
  qaArena.atualizar(b,{titulo:'Catálogo animado · E2E 4×4', auto:false, previaHudMini302:true});
}"""
METRICS = """() => {
  const box = e => {const r=e?.getBoundingClientRect();return r ? {
    x:r.left, y:r.top, r:r.right, b:r.bottom, w:r.width, h:r.height
  } : null;};
  return {
    vw:innerWidth, vh:innerHeight, header:box(document.querySelector('#tela-batalha .tb-topo')),
    footer:box(document.querySelector('#tela-batalha .tb-base')),
    units:[...document.querySelectorAll('#tela-batalha .un.a,#tela-batalha .un.i')].map(u=>{
      const fig=u.querySelector('.un-fig');
      const video=fig.querySelector('video');
      const img=fig.querySelector('img:not(.pose-ataque)');
      const media=fig.dataset.animAtivo==='1' ? video : img;
      const source=media?.currentSrc || media?.src;
      return {
        species:u.dataset.especie, side:u.classList.contains('a')?'a':'i',
        slot:+u.dataset.vaga, form:+u.dataset.formaFase, source,
        media:box(media), hud:box(u.querySelector('.un-hud')),
        animated:media?.tagName==='VIDEO',
        exists:media?.tagName==='VIDEO'?media.readyState>=2 && media.loop:img?.naturalWidth>0,
        visible:media && getComputedStyle(media).visibility==='visible',
        expectedVideo:!!video, videoError:video?.error?.code || 0,
      };
    })
  };
}"""


def failures(data):
    result = []
    units = data['units']
    vw, vh = data['vw'], data['vh']
    for u in units:
        key = (u['species'], u['side'], u['slot'])
        if not u['exists'] or not u['visible']:
            result.append(('sprite', key, u['source']))
            continue
        for name in ('media', 'hud'):
            rect = u[name]
            if rect['x'] < -1 or rect['r'] > vw+1 or rect['y'] < -1 or rect['b'] > vh+1:
                result.append(('corte-'+name, key, rect))
        if u['media']['b'] > data['footer']['y'] + 2:
            result.append(('rodape', key, round(u['media']['b']-data['footer']['y'])))
        if u['hud']['y'] < data['header']['b'] - 2:
            result.append(('topo', key, round(data['header']['b']-u['hud']['y'])))
    for i, a in enumerate(units):
        for b in units[i+1:]:
            for field_a, field_b in (('media', 'media'), ('media','hud'), ('hud','media'), ('hud','hud')):
                m, n = a[field_a], b[field_b]
                if not m or not n:
                    continue
                x = min(m['r'],n['r']) - max(m['x'],n['x'])
                y = min(m['b'],n['b']) - max(m['y'],n['y'])
                if x > 7 and y > 7:
                    result.append((field_a+'-'+field_b,a['side']+str(a['slot']),b['side']+str(b['slot']),round(x),round(y)))
    return result


def run(browser, base, report_dir, catalogo=False):
    runs = []
    for w, h in VIEWPORTS:
        pg = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w<900)
        pg.set_default_timeout(10000)
        errors = []
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto(base+'/confusion/web/teste-quarteirao/arena-teste.html',wait_until='domcontentloaded')
        casos = CASES
        if catalogo:
            catalogo_animado = pg.evaluate(CATALOGO)
            assert len(catalogo_animado) >= 30
            casos = [catalogo_animado[i:i+4] for i in range(0,len(catalogo_animado),4)]
            casos[-1] += catalogo_animado[:4-len(casos[-1])]
        for i,batch in enumerate(casos):
            pg.evaluate(START_CATALOGO if catalogo else START,batch)
            expect(pg.locator('#tela-batalha .un.a')).to_have_count(4)
            expect(pg.locator('#tela-batalha .un.i')).to_have_count(4)
            pg.wait_for_function("""() => [...document.querySelectorAll('#tela-batalha .un-fig')].every(fig => {
              const img=fig.querySelector('img:not(.pose-ataque)');
              const video=fig.querySelector('video');
              return (!img || img.complete) && (!video || video.readyState>=2 || video.error);
            })""",timeout=15000)
            pg.wait_for_timeout(150)
            data = pg.evaluate(METRICS)
            issues = failures(data)
            if catalogo:
                for u in data['units']:
                    if not u['animated'] or not u['exists']:
                        issues.append(('idle',u['species'],u['side'],u['form'],u['source']))
            runs.append({'viewport':[w,h], 'case':i, 'metrics':data, 'issues':issues})
            if i==3:
                pg.screenshot(path=str(report_dir/f'arena-{w}x{h}.png'))
            print(f'{w}×{h} grupo {i+1}: {sum(x["animated"] for x in data["units"])}/8 loops, {len(issues)} conflitos {issues[:4]}',flush=True)
            if not catalogo:
                pg.evaluate("qaTela.fechar(false)")
        assert not errors,errors
        pg.close()
    (report_dir/'arena-4x4.json').write_text(json.dumps(runs,ensure_ascii=False,indent=2))
    return sum(len(x['issues']) for x in runs)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report-dir',type=Path,required=True)
    parser.add_argument('--report-only',action='store_true')
    parser.add_argument('--catalogo',action='store_true',help='Exercita cada opção com Idle dos dois lados')
    args=parser.parse_args()
    args.report_dir.mkdir(parents=True,exist_ok=True)
    base=os.getenv('CW_QA_BASE')
    server=None
    if not base:
        server,base=start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('CW_QA_BASE') and os.getenv('HTTPS_PROXY') else None
            browser=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),proxy=proxy,
                args=['--no-sandbox','--disable-dev-shm-usage']+(['--ignore-certificate-errors'] if proxy else []))
            n=run(browser,base,args.report_dir,args.catalogo)
            browser.close()
        assert args.report_only or n==0, f'{n} problemas de visibilidade/enquadramento'
    finally:
        if server:
            server.shutdown()
