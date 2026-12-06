"""Abre a bolsa pelo Refúgio e usa as ações reais em um save local descartável."""
import os
from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, w, h):
    page = browser.new_page(viewport={'width': w, 'height': h},
                            is_mobile=w < 900, has_touch=w < 900)
    page.set_default_timeout(12000)
    page.route('https://**/*', lambda route: route.abort())
    page.goto(base + '/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1',
              wait_until='domcontentloaded')
    for selector in ('[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]'):
        page.locator('#conta-gate ' + selector).first.click()
    page.evaluate("""async () => {
      const s = regiao1.save(), original = s.idle.equipe[0];
      const {concederReliquia,equiparReliquia}=await import('./regiao1-reliquias-regras.js');
      const add = (elemento, parte) => concederReliquia(s, {
        elemento, parte, raridade:'comum', rng:()=>.37,
      }).reliquia.id;
      s.idle.equipe.push({uid:'qa-agua',especie:'Gotalume',nivel:3,estrelas:1,tier:4});
      s.idle.formacao=[original.uid, 'qa-agua', null, null];
      for (let i=0; i<45; i++) add('fogo','coroa');
      equiparReliquia(s,'qa-agua',add('agua','coroa'));
      add('fogo','anel');
      s.idle.exp.tut.trilha_interativa='concluido';
      regiao1.salvar();
      regiaoExp.abrir('descanso');
    }""")
    page.locator('#modal-exp [data-desc-ir=reliquias]').click()
    rel = page.locator('#modal-exp[data-tela=reliquias]')
    picker = rel.locator('.rel-picker')
    left = rel.locator('.rel-alvo')
    cards = picker.locator('[data-rel-item]')
    more = picker.locator('[data-rel-mais]')
    expect(cards).to_have_count(40)
    more.scroll_into_view_if_needed()
    offset = picker.evaluate('el=>el.scrollTop')
    assert offset > 100
    more.click()
    expect(cards).to_have_count(47)
    assert picker.evaluate('el=>el.scrollTop') >= offset - 8, 'Mostrar mais voltou ao topo'

    last = cards.last
    uid = last.get_attribute('data-rel-item')
    last.locator('[data-rel-eq]').click()
    expect(last.locator('[data-rel-eq]')).to_be_disabled()
    assert picker.evaluate('el=>el.scrollTop') > 100, 'Equipar voltou ao topo'
    assert page.evaluate("""id => {
      const s=regiao1.save();
      return s.idle.reliquias.equipadas[s.idle.equipe[0].uid].coroa === id;
    }""", uid)

    left.get_by_role('button', name='Auto equipar').click()
    left.get_by_role('button', name='Desequipar tudo').click()
    expect(left.get_by_role('button', name='Desequipar tudo')).to_be_disabled()
    quick = left.get_by_role('region', name='Troca rápida de Oníricos')
    expect(quick.locator('[data-rel-vaga-vazia]')).to_have_count(2)
    quick.locator('[data-rel-formacao-vaga="2"]').click()
    expect(picker.get_by_role('heading', name='Bolsa de Relíquias')).to_be_visible()
    expect(left).to_have_attribute('data-rel-uid-card','qa-agua')
    expect(left.get_by_role('button', name='Desequipar tudo')).to_be_enabled()
    assert page.evaluate("""() => {
      const s=regiao1.save(), r=s.idle.reliquias;
      return !r.equipadas[s.idle.equipe[0].uid] && !!r.equipadas['qa-agua'].coroa
        && r.bolsa.length === 47;
    }""")
    print(f'{w}×{h}: paginação, rolagem, equipar e desequipar sem afetar outro Onírico',flush=True)
    page.close()


if __name__ == '__main__':
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),
                args=['--no-sandbox','--disable-dev-shm-usage'])
            for dimensoes in [(1280,720),(740,360),(667,320)]:
                verificar(browser,base,*dimensoes)
            browser.close()
    finally:
        servidor.shutdown()
