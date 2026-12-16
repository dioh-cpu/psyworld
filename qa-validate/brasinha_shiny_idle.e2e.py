"""E2E (Chromium): Brasinha Shiny azul usa o próprio idle do R2 na escolha dos iniciais,
na Arena de Teste e na tela de batalha; Normal e Grátis (roxo) seguem com os clipes locais.
Uso: python3 brasinha_shiny_idle.e2e.py SITE_DIR OUT_DIR  (SITE_DIR = saída do build-lab-pages).
STANDIN=arquivo.webm substitui o R2 só para depurar o roteiro sem rede (nunca no CI)."""
import base64, json, os, sys
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

SITE = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/brasinha-shiny-idle-20261216.webm'
BASE = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/'
STANDIN = os.environ.get('STANDIN')
r2_respostas = []

def servir(route):
    req = route.request; u = urlsplit(req.url)
    if req.url == R2:
        if STANDIN:
            return route.fulfill(path=STANDIN, content_type='video/webm',
                                 headers={'Access-Control-Allow-Origin': 'https://dioh-cpu.github.io'})
        return route.continue_()
    if u.hostname != 'dioh-cpu.github.io' or not u.path.startswith('/psyworld/'):
        return route.abort()
    if os.environ.get('LIVE'):
        return route.continue_()
    f = SITE / u.path.removeprefix('/psyworld/')
    if not f.is_file():
        return route.fulfill(status=404, body='')
    return route.fulfill(path=str(f), content_type=guess_type(f.name)[0] or 'application/octet-stream')

INFO_VIDEO = r"""async (v) => {
  const t0 = v.currentTime; await new Promise(r => setTimeout(r, 700));
  const out = { src: v.currentSrc || v.src, cors: v.crossOrigin, ready: v.readyState, w: v.videoWidth,
    anda: v.currentTime !== t0, filtro: getComputedStyle(v).filter, propria: v.hasAttribute('data-paleta-shiny-propria'),
    visivel: getComputedStyle(v).visibility !== 'hidden' && v.getBoundingClientRect().width > 0,
    caixa: getComputedStyle(v).objectViewBox || 'none', h: v.videoHeight,
    ret: (() => { const r = v.getBoundingClientRect(); return { w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; })() };
  try { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d');
    g.drawImage(v, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let transp = 0, opaco = 0, azul = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i+3] < 16) transp++; else if (d[i+3] > 200) { opaco++; if (d[i+2] > d[i] + 25) azul++; } }
    out.alfa = { transp, opaco, azul }; } catch (e) { out.alfa = 'erro: ' + e.name; }
  return out; }"""

def foto(page, nome):
    p = OUT / f'{nome}.jpg'; page.screenshot(path=str(p), type='jpeg', quality=62)
    if os.environ.get('PRINT_SHOTS'):
        print(f'@@SHOT {p.name} ' + base64.b64encode(p.read_bytes()).decode(), flush=True)

relatorio = {}; falhas = []
# Corpo (alfa >100 em metade dos quadros), medido no quadro original: [topo, base].
NUCLEO = {'brasinha-shiny-idle-20261216.webm': (124, 661), 'idle-normal-lateral-20261209.webm': (45, 408)}
def corpo_px(info):
    import re
    nome = info['src'].split('?')[0].rsplit('/', 1)[-1]
    if nome not in NUCLEO or not info.get('w'): return None
    W, H = info['w'], info['h']; x0 = y0 = 0.0; x1, y1 = float(W), float(H)
    m = re.match(r'inset\(([^)]*)\)', info.get('caixa') or '')
    if m:
        def val(tok, tam): return float(tok[:-1]) / 100 * tam if tok.endswith('%') else float(tok.removesuffix('px'))
        tk = m.group(1).split(); tk = {1: tk * 4, 2: tk * 2, 3: tk + tk[1:2]}.get(len(tk), tk)
        y0, x1, y1, x0 = val(tk[0], H), W - val(tk[1], W), H - val(tk[2], H), val(tk[3], W)
    cw, ch = x1 - x0, y1 - y0; rw, rh = info['ret']['w'], info['ret']['h']
    alt = min(rh, rw * ch / cw)
    a, z = NUCLEO[nome]
    return round(alt * (z - a) / ch, 1)
def conferir(cond, msg):
    if not cond: falhas.append(msg); print('FALHA:', msg, flush=True)

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CW_CHROMIUM') or None,
                            args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    for w, h in [(914, 411), (568, 320), (1280, 800)]:
        vp = f'{w}x{h}'; rel = relatorio[vp] = {}
        ctx = br.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000, is_mobile=w < 1000)
        page = ctx.new_page(); page.set_default_timeout(20000)
        erros = []; page.on('pageerror', lambda e: erros.append(str(e)))
        faltas = []; page.on('response', lambda r: r.status >= 400 and faltas.append(f'{r.status} {r.url}'))
        page.on('requestfailed', lambda r: faltas.append(f'falhou {r.url}'))
        page.on('response', lambda r: r.url == R2 and r2_respostas.append((vp, r.status)))
        page.route('**/*', servir)

        # 1) Escolha dos iniciais
        page.goto(BASE + 'regiao1.html?mapa=C0&testeLocal=1', wait_until='domcontentloaded')
        gate = page.locator('#conta-gate .cg[data-etapa="iniciais"]')
        try:
            page.locator('#conta-gate [data-acao="local"], #conta-gate .cg[data-etapa="iniciais"]').first.wait_for(timeout=30000)
            if not gate.is_visible(): page.locator('#conta-gate [data-acao="local"]').first.click()
            gate.wait_for()
        except Exception:
            foto(page, f'falha-gate-{vp}')
            print('DIAG', json.dumps({'erros': erros, 'faltas': faltas[:20], 'url': page.url,
                  'gate': page.evaluate("document.querySelector('#conta-gate')?.outerHTML?.slice(0,1500)")}), flush=True)
            raise
        gate.locator('[data-ini="Brasinha"]').first.click()
        ini = {}
        for variante in ['shiny', 'normal', 'gratis', 'shiny']:
            gate.locator(f'[data-ini-visual="{variante}"]').click()
            v = page.locator('#conta-gate video.sp').first; v.wait_for()
            page.wait_for_function('v => v.readyState >= 2 && v.currentTime > 0.1', arg=v.element_handle(), timeout=20000)
            ini[variante] = v.evaluate(INFO_VIDEO)
            ini[variante]['skin'] = page.evaluate("""() => {
              const r = document.querySelector('#conta-gate [data-ini="Brasinha"] .ini-elemento');
              const ics = [...document.querySelectorAll('#conta-gate .ini-previa .ini-hab-icone :is(img,svg)')];
              return { rotulo: r?.textContent.trim(), icone: r?.querySelector('img')?.getAttribute('src'),
                resumo: document.querySelector('#conta-gate .ini-resumo')?.textContent || '',
                filtros: ics.map(i => getComputedStyle(i).filter), n: ics.length };
            }""")
            if variante in ('shiny', 'normal') and f'f-{variante}' not in rel: rel[f'f-{variante}'] = 1; foto(page, f'iniciais-{variante}-{vp}')
        rel['iniciais'] = ini
        conferir(ini['shiny']['src'] == R2, f'{vp} iniciais: shiny não usa o R2')
        conferir('brasinha-f1/idle-normal' in ini['normal']['src'], f'{vp} iniciais: normal mudou')
        conferir('brasinha-f1/idle-gratis' in ini['gratis']['src'], f'{vp} iniciais: grátis mudou')
        conferir(ini['shiny']['anda'], f'{vp} iniciais: shiny parado')
        sk = {k: ini[k]['skin'] for k in ini}
        conferir(sk['shiny']['rotulo'].startswith('Elétrico') and sk['shiny']['icone'].endswith('/eletrico.png'), f'{vp} iniciais: shiny não mostra Elétrico {sk["shiny"]}')
        conferir(sk['shiny']['n'] > 0 and all('hue-rotate(178deg)' in f for f in sk['shiny']['filtros']), f'{vp} iniciais: habilidades do shiny sem azul {sk["shiny"]["filtros"]}')
        conferir(sk['normal']['rotulo'].startswith('Fogo') and sk['normal']['icone'].endswith('/fogo.png'), f'{vp} iniciais: normal não mostra Fogo {sk["normal"]}')
        conferir(sk['normal']['n'] > 0 and all(f == 'none' for f in sk['normal']['filtros']), f'{vp} iniciais: normal com filtro {sk["normal"]["filtros"]}')
        conferir(sk['gratis']['rotulo'].startswith('Noturno'), f'{vp} iniciais: roxinho não mostra Noturno {sk["gratis"]}')
        conferir(all('hue-rotate(' in f for f in sk['gratis']['filtros']), f'{vp} iniciais: roxinho sem cor própria {sk["gratis"]["filtros"]}')
        # Ficha de uma habilidade com o Shiny: o efeito em vídeo também fica azul.
        gate.locator('[data-ini-habilidade]').first.click()
        demo = page.evaluate("() => { const f = document.querySelector('#conta-gate .ini-hab-ficha .ini-demonstracao'); const v = f?.querySelector('video'); return f ? { skin: f.dataset.habSkin || null, filtro: v ? getComputedStyle(v).filter : null } : null; }")
        rel['demo_shiny'] = demo
        conferir(demo is None or (demo['skin'] == 'brasa' and 'hue-rotate(178deg)' in (demo['filtro'] or '')), f'{vp} iniciais: efeito da habilidade sem azul {demo}')
        foto(page, f'iniciais-shiny-ficha-{vp}')

        # 2) Batalha real (tela de batalha da Mini), na conta local descartável
        page.locator('#conta-gate [data-acao="comecar-local"]').first.click()
        page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
        page.evaluate("""async (wh) => {
          document.querySelectorAll('.modal.aberto,#modal-exp.aberto').forEach(m => m.classList.remove('aberto'));
          const { criarTelaBatalha } = await import('./regiao1-batalha-tela.js');
          window.qaBat = criarTelaBatalha();
          window.qaBat.abrir({ titulo: 'QA Shiny', campanhaMini: true, auto: false, regiao: 1, semShiny: true, semente: 7,
            aliados: [{ uid:'qa-s', especie:'Brasinha', nivel:8, formaFase:1, shiny:true },
                      { uid:'qa-n', especie:'Brasinha', nivel:8, formaFase:1 },
                      { uid:'qa-g', especie:'Brasinha', nivel:8, formaFase:1, visualInicial:'gratis' }],
            inimigos: [['Tatuveludo', 8, 'terra'], ['Cobrabúfalo', 8, 'neutro']] });
        }""", [w, h])
        tela = page.locator('#tela-batalha'); expect(tela.locator('.un.a')).to_have_count(3)
        page.wait_for_function("""() => [...document.querySelectorAll('#tela-batalha .un.a video.anim-loop')].length >= 3 &&
          [...document.querySelectorAll('#tela-batalha .un.a video.anim-loop')].every(v => v.readyState >= 2)""", timeout=25000)
        bat = []
        for i in range(3):
            v = tela.locator('.un.a').nth(i).locator('video.anim-loop').first
            bat.append(v.evaluate(INFO_VIDEO))
        rel['batalha'] = bat
        cs, cn = corpo_px(bat[0]), corpo_px(bat[1]); rel['corpo_batalha'] = [cs, cn]
        skins = tela.locator('.un.a').evaluate_all("us => us.map(u => u.dataset.habSkin || null)")
        elems = page.evaluate("""async () => { const B = await import('./regiao1-batalha-tela.js');
          return [{ shiny:true }, {}, { visualInicial:'gratis' }].map(x => B.prepararAliadoDaArena({ especie:'Brasinha', nivel:8, formaFase:1, ...x }, 0, { campanhaMini:true }).elemento); }""")
        rel['skin_elemento'] = [skins, elems]
        conferir(skins[0] == 'hue-rotate(178deg) saturate(1.15)' and skins[1] is None and skins[2] and skins[2] != skins[0], f'{vp} batalha: cor das habilidades {skins}')
        conferir(elems == ['eletrico', 'fogo', 'trevas'], f'{vp} batalha: elementos {elems}')
        conferir(cs and cn and abs(cs / cn - 1) <= 0.08, f'{vp} batalha: corpo do shiny {cs}px x normal {cn}px')
        foto(page, f'batalha-{vp}')
        conferir(bat[0]['src'] == R2 and bat[0]['cors'] == 'anonymous', f'{vp} batalha: shiny sem o clipe R2 com CORS')
        conferir(isinstance(bat[0]['alfa'], dict) and bat[0]['alfa']['transp'] > 0, f'{vp} batalha: alfa do shiny ilegível')
        conferir('brasinha-f1/idle-normal' in bat[1]['src'], f'{vp} batalha: normal mudou')
        conferir('brasinha-f1/idle-gratis' in bat[2]['src'], f'{vp} batalha: grátis mudou')
        conferir(bat[0]['anda'], f'{vp} batalha: shiny parado')
        conferir(bat[0]['propria'] and bat[1]['filtro'] == bat[0]['filtro'] or 'hue' not in bat[0]['filtro'], f'{vp} batalha: filtro azul por cima do clipe próprio')
        page.evaluate('window.qaBat.encerrarSilencioso?.()')

        # 3) Arena de Teste
        page.goto(BASE + 'arena-teste.html', wait_until='domcontentloaded')
        arena = {}
        for variante in ['shiny', 'normal', 'gratis']:
            if page.locator('#tela-batalha').is_visible(): page.keyboard.press('Escape')
            page.locator('#busca').fill('brasinha')
            expect(page.locator('#onirico option:checked')).to_contain_text('Brasinha')
            page.locator('#visual-inicial').select_option(variante)
            page.locator('#iniciar').click()
            v = page.locator('#tela-batalha .un.a video.anim-loop').first; v.wait_for()
            page.wait_for_function('v => v.readyState >= 2', arg=v.element_handle(), timeout=25000)
            arena[variante] = v.evaluate(INFO_VIDEO)
            if variante in ('shiny', 'normal'): foto(page, f'arena-{variante}-{vp}')
        rel['arena'] = arena
        cs, cn = corpo_px(arena['shiny']), corpo_px(arena['normal']); rel['corpo_arena'] = [cs, cn]
        conferir(cs and cn and abs(cs / cn - 1) <= 0.08, f'{vp} arena: corpo do shiny {cs}px x normal {cn}px')
        ci = rel['corpo_iniciais'] = [corpo_px(rel['iniciais']['shiny']), corpo_px(rel['iniciais']['normal'])]
        conferir(ci[0] and ci[1] and abs(ci[0] / ci[1] - 1) <= 0.08, f'{vp} iniciais: corpo do shiny {ci[0]}px x normal {ci[1]}px')
        conferir(arena['shiny']['src'] == R2 and arena['shiny']['cors'] == 'anonymous', f'{vp} arena: shiny sem o clipe R2')
        conferir('brasinha-f1/idle-normal' in arena['normal']['src'], f'{vp} arena: normal mudou')
        conferir('brasinha-f1/idle-gratis' in arena['gratis']['src'], f'{vp} arena: grátis mudou')
        rel['erros'] = erros
        conferir(not erros, f'{vp}: erros de página {erros[:3]}')
        ctx.close()
    br.close()
print(json.dumps({'relatorio': relatorio, 'r2': r2_respostas, 'falhas': falhas}, ensure_ascii=False, indent=1), flush=True)
sys.exit(1 if falhas else 0)
