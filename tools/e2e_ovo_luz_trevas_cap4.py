"""Lab: vitória jogada em 4-20, ovo nos espólios e evolução por essência no save descartável."""
import os
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://dioh-cpu.github.io/psyworld/'
URL = BASE + 'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1'


def servir(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    path = ROOT / urlsplit(route.request.url).path.removeprefix('/psyworld/')
    if path.is_file():
        return route.fulfill(path=str(path), content_type=guess_type(path.name)[0] or 'text/javascript')
    return route.fulfill(status=404, body='')


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None,
                               args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl'])
    for w, h in [(1280, 720), (844, 390)]:
        page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 1000)
        page.set_default_timeout(15000)
        page.route('**/*', servir)
        page.goto(URL)
        for selector in ['[data-acao=local]', '[data-ini=Gotalume]', '[data-acao=comecar-local]']:
            page.locator('#conta-gate ' + selector).click()
        page.evaluate("""async () => {
          const s = window.regiao1.save();
          const { campanhaMiniDe } = await import('./regiao1-campanha-mini-regras.js');
          const { adicionarEssencia, adicionarFragmentoSonho } = await import('./regiao1-regras-sonho.js');
          const { xpTotal } = await import('./regiao1-progressao.js');
          const cm = campanhaMiniDe(s);
          cm.capitulosConcluidos[3] = true;
          cm.fases['3-15'] = cm.fases['4-19'] = { vencida: true, estrelas: 3 };
          s.idle.exp.tut.trilha_interativa = 'concluido';
          document.body.classList.remove('cw-primeira-entrada');
          const reforco = { nivel: 250, xp: xpTotal(250), estrelas: 30, tier: 5 };
          Object.assign(s.idle.equipe[0], reforco);
          const uidLider = s.idle.equipe[0].uid;
          for (const [i, especie] of ['Ignaraz', 'Vaelirion', 'Florivel'].entries()) {
            const uid = 'apoio-fixture-' + i;
            s.idle.equipe.push({ ...reforco, especie, uid });
          }
          s.idle.formacao = [uidLider, 'apoio-fixture-0', 'apoio-fixture-1', 'apoio-fixture-2'];
          for (const [especie, tipo, uid] of [['Penumbrio', 'trevas', 'pen-fixture'], ['Solinho', 'luz', 'sol-fixture']]) {
            s.idle.equipe.push({ especie, uid, nivel: 81, xp: xpTotal(81), tier: 2, formaFase: 1 });
            adicionarFragmentoSonho(s, tipo, 40);
            for (const [tam, qtd] of [['menor', 20], ['media', 35], ['maior', 10]]) adicionarEssencia(s, tipo, tam, qtd);
          }
          window.regiao1.salvar();
          window.regiaoExp.abrir('descanso');
        }""")

        def ficha(uid, origem='descanso'):
            if origem != 'descanso':
                page.evaluate("window.regiaoExp.abrir('descanso')")
            page.locator('#modal-exp [data-desc-ir=equipe]').click()
            page.locator(f'[data-ficha-abrir={uid}]').click()
            return page.locator('#ficha-onirico')

        tela = ficha('pen-fixture')
        expect(tela.locator('[data-evo-forma]')).to_be_disabled()
        expect(tela.locator('[role=status]')).to_contain_text('capítulo 4')
        page.evaluate("window.regiaoExp.abrir('descanso')")
        page.locator('#modal-exp [data-desc-ir=torres]').click()
        expect(page.locator('[data-torres-bloqueadas]')).to_contain_text('Capítulo 4')
        page.evaluate("window.regiaoExp.abrir('descanso')")
        page.get_by_role('button', name='Campanha Mini', exact=True).click()
        page.locator('[data-cm-cap="4"]').click()
        page.locator('[data-cm-fase="4-20"]').click()
        page.locator('[data-cm-lutar="4-20"]').click()
        auto = page.locator('[data-auto]').first
        auto.wait_for()
        if 'on' not in (auto.get_attribute('class') or '').split():
            auto.click()
        velocidade = page.locator('[data-vel]').first
        for _ in range(2):
            if velocidade.is_visible() and velocidade.inner_text().strip() != '×3':
                velocidade.click()
        espolios = page.locator('#res-batalha-overlay')
        try:
            expect(espolios).to_contain_text('Vitória', timeout=90000)
        except AssertionError:
            print(page.locator('body').inner_text()[-3000:], flush=True)
            raise
        ovo = espolios.locator('[data-cw-ovo=trevas], [data-cw-ovo=luz]')
        expect(ovo).to_have_count(1)
        assert page.evaluate("""() => {
          const s = window.regiao1.save();
          const ovos = s.idle.mochila.ovos.filter(o => o.origem === 'campanha-mini-capitulo-4');
          return s.idle.campanhaMini.ovoLuzTrevasPago && s.idle.campanhaMini.capitulosConcluidos[4]
            && ovos.length === 1 && ['Penumbrio', 'Solinho'].includes(ovos[0].especie);
        }""")
        page.reload()
        page.locator('#modal-exp.aberto [data-refugio]').wait_for()
        page.locator('#modal-exp [data-desc-ir=torres]').click()
        for torre in ['aurora', 'umbra']:
            page.locator(f'[data-tor-el={torre}]').click()
            expect(page.locator(f'[data-tor-lutar-el="{torre}:1"]')).to_be_enabled()
        for uid, forma2 in [('pen-fixture', 'Noctarn'), ('sol-fixture', 'Solarin')]:
            tela = ficha(uid, 'outro')
            tela.locator('[data-evo-forma]').click()
            expect(tela.locator('[aria-current=step]')).to_contain_text(forma2)
            expect(tela.locator('[data-evo-forma]')).to_be_disabled()
            expect(tela.locator('[role=status]')).to_contain_text('capítulo 8')
        page.evaluate("window.regiao1.save().idle.campanhaMini.capitulosConcluidos[8] = true")
        for uid, forma3 in [('pen-fixture', 'Noctarion'), ('sol-fixture', 'Helíssio')]:
            tela = ficha(uid, 'outro')
            tela.locator('[data-evo-forma]').click()
            expect(tela.locator('[aria-current=step]')).to_contain_text(forma3)
        print(w, h, 'vitória real no 4-20, ovo único nos espólios, F2 no capítulo 4, F3 bloqueada até o 8', flush=True)
        page.close()
