import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { focarRetornoResultadoTorre, renderizarPainelTorres, tratarCliqueTorres, podeLutarElemental, podeLutarUnica } from './regiao1-torres-ui.js';

import { TORRES_ELEMENTAIS_CATALOGO, iniciarAndarTorreElemental, concluirAndarTorreElemental,
  iniciarAndarTorreUnica, concluirAndarTorreUnica, podeFazerTorreUnicaHoje, saldoTicketTorre } from './regiao1-torres-regras.js';
import { podeLutarTorreEstrelas } from './regiao1-torre-estrelas-ui.js';

const saveComCapitulos = (...capitulos) => ({
  idle: { campanhaMini: { capitulosConcluidos: Object.fromEntries(capitulos.map((n) => [n, true])) } },
});

test('Torres Elementais continuam bloqueadas sem capítulo concluído, inclusive com fase escondida', () => {
  const save = { idle: { campanhaMini: { faseEscondidaConcluida: true, estrelas: 999 } } };
  const html = renderizarPainelTorres(save, 0, {});
  assert.match(html, /Torres Elementais bloqueada/);
  assert.match(html, /Capítulo 4 da Campanha Mini/);
  assert.match(html, /width:min\(460px,calc\(100% - 24px\)\)/);
  assert.doesNotMatch(html, /class="bl torres-bloqueadas"/);
  assert.doesNotMatch(html, /data-tor-lutar-el=/);
});

test('Capítulo 4 libera Elementais; seletores legados não oferecem torres de ciclo', () => {
  const save = saveComCapitulos(4);
  const elementais = renderizarPainelTorres(save, 0, {});
  assert.match(elementais, /Torres Elementais \(/);
  assert.doesNotMatch(elementais, /data-torres-bloqueadas=/);

  const quinzenal = renderizarPainelTorres(save, 1, { subTorre: 'quinzenal' });
  const mensal = renderizarPainelTorres(save, 1, { subTorre: 'mensal' });
  for (const legado of [quinzenal, mensal]) {
    assert.match(legado, /data-torres-bloqueadas="10"/);
    assert.doesNotMatch(legado, /(?:Quinzenal|Mensal|data-tor-lutar-saz)/);
  }

  const unicas = renderizarPainelTorres(save, 1, { subTorre: 'unicas' });
  assert.match(unicas, /data-tor-sub="feriados"/);
  assert.match(unicas, /data-torres-bloqueadas="10"/);
  assert.match(unicas, /Torre Única bloqueada/);
  assert.doesNotMatch(unicas, /data-tor-lutar-un=/);
});

test('Capítulo 10 libera a Torre Única', () => {
  const html = renderizarPainelTorres(saveComCapitulos(4, 10), 1, { subTorre: 'unicas' });
  assert.match(html, /Torres Únicas \(/);
  assert.doesNotMatch(html, /data-torres-bloqueadas=/);
  assert.match(html, /data-tor-lutar-un=/);
});

test('fachadas acompanham Torre selecionada; filtro, ações e estados seguem acessíveis', () => {
  const save = saveComCapitulos(4, 10);
  const el = renderizarPainelTorres(save, 0, { torreElId: 'mare', elementoFiltro: 'agua', andarEl: 2 });
  assert.match(el, /fac(hadas\/torres)\/mare\.png/);
  assert.match(el, /data-tor-el="mare"/);
  assert.doesNotMatch(el, /data-tor-el="chama"/);
  assert.match(el, /data-tor-andar-el="2" aria-pressed="true"/);
  assert.match(el, /data-tor-lutar-el="mare:2" disabled/);
  assert.match(el, /telas-v2\/torres\.webp/);
  const un = renderizarPainelTorres(save, 1, { subTorre: 'unicas', torreUnId: 'abismo' });
  assert.match(un, /torres\/abismo\/fachada\.webp/);
  assert.match(un, /data-tor-un="abismo" aria-pressed="true"/);
  assert.match(un, /data-tor-lutar-un="abismo:1"/);
});

test('Feriados: Natal exibe só o anúncio, sem combate nem alteração do save legado', () => {
  const save = saveComCapitulos(4, 8, 10);
  save.idle.torres = { sazonais: { quinzenal: { ciclo: 1, maiorAndar: 24 }, mensal: { ciclo: 2, maiorAndar: 10 } } };
  const antes = structuredClone(save);
  const feriados = renderizarPainelTorres(save, 1, { subTorre: 'feriados' });
  assert.match(feriados, /Torre de Halloween/);
  assert.match(feriados, /Torre de Natal/);
  assert.match(feriados, /data-tor-feriado="natal" data-estado="preparacao"/);
  assert.match(feriados, /datetime="2026-12-24">24\/12\/2026/);
  assert.doesNotMatch(feriados, /data-tor-lutar|data-tor-auto-formar|Quinzenal|Mensal/);
  assert.deepEqual(save, antes);
});

test('o recibo do Treino Diário identifica qual Essência entrou', () => {
  const save = saveComCapitulos(4);
  save.idle.torres = { elementais: { chama: { maiorAndar:1 } } };
  const avisos = [];
  const ui = renderizarPainelTorres(save, 0, { torreElId:'chama', andarEl:1 });
  const chave = ui.match(/data-tor-treino="([^"]+)"/)?.[1];
  assert.ok(chave, 'o botão do treino precisa estar disponível no andar vencido');
  assert.ok(tratarCliqueTorres({ torTreino:chave }, { save, salvar(){}, render(){}, mostrarToast(t){ avisos.push(t); }, st:{} }));
  assert.match(avisos[0], /Treino concluído.*Ígnea menor ×\d+/i);
});

test('Torres: filtrar ou tocar na torre atual não desfaz o andar escolhido', () => {
  const save = saveComCapitulos(4, 10);
  const st = { torreElId: 'mare', andarEl: 3, elementoFiltro: 'todos', torreUnId: 'abismo', andarUn: 4 };
  const ctx = { save, st, render() {} };
  for (const clique of [{ torFiltroEl: 'agua' }, { torFiltroEl: 'voador' }, { torFiltroEl: 'todos' }, { torEl: 'mare' }]) {
    assert.equal(tratarCliqueTorres(clique, ctx), true);
    assert.equal(st.torreElId, 'mare');
    assert.equal(st.andarEl, 3);
    assert.match(renderizarPainelTorres(save, 0, st), /data-tor-andar-el="3" aria-pressed="true"/);
  }
  assert.equal(tratarCliqueTorres({ torFiltroEl: 'fogo' }, ctx), true);
  assert.equal(st.torreElId, 'chama');
  assert.equal(st.andarEl, 1);
  assert.match(renderizarPainelTorres(save, 0, st), /data-tor-andar-el="1" aria-pressed="true"/);
  assert.equal(tratarCliqueTorres({ torUn: 'abismo' }, ctx), true);
  assert.equal(st.andarUn, 4);
  assert.match(renderizarPainelTorres(save, 1, st), /data-tor-andar-un="4" aria-pressed="true"/);
});

test('Torre Elemental distingue luta inédita, repetição com Ticket e falta de Ticket', () => {
  const save = saveComCapitulos(4);
  const st = { torreElId: 'chama', andarEl: 1 };
  const painel = () => renderizarPainelTorres(save, 0, st);
  assert.match(painel(), /data-tor-lutar-el="chama:1"\s*>⚔️ Lutar Andar 1</);
  save.idle.torres.elementais.chama = { maiorAndar: 1, pagas: { 1: true } };
  assert.match(painel(), /data-tor-lutar-el="chama:1" disabled>✓ Andar vencido · Sem Tickets</);
  save.idle.torres.tickets.chama = 2;
  assert.match(painel(), /data-tor-lutar-el="chama:1"\s*>⚔️ Repetir · 1 Ticket na vitória</);
  assert.equal(save.idle.torres.tickets.chama, 2, 'renderizar não cobra');
  st.andarEl = 3;
  assert.match(painel(), /data-tor-lutar-el="chama:3" disabled aria-describedby="tor-el-motivo-luta">🔒 Bloqueado</);
});

test('paginação das Elementais e Únicas só oferece saltos reais nos extremos', () => {
  const save = saveComCapitulos(4, 10);
  for (const [aba, campo, tipo] of [[0, 'andarEl', 'el'], [1, 'andarUn', 'un']]) {
    const render = (andar) => renderizarPainelTorres(save, aba, { [campo]: andar });
    assert.match(render(1), new RegExp(`data-tor-andar-${tipo}="1" aria-label="Primeiro andar selecionado" disabled`));
    assert.match(render(1), new RegExp(`data-tor-andar-${tipo}="11" aria-label="Avançar para o andar 11" style=`));
    assert.match(render(2), new RegExp(`data-tor-andar-${tipo}="1" aria-label="Voltar para o andar 1" style="[^"]+">« -1<`));
    assert.match(render(99), new RegExp(`data-tor-andar-${tipo}="100" aria-label="Avançar para o andar 100" style="[^"]+">\\+1 »<`));
    assert.match(render(100), new RegExp(`data-tor-andar-${tipo}="90" aria-label="Voltar para o andar 90" style=`));
    assert.match(render(100), new RegExp(`data-tor-andar-${tipo}="100" aria-label="Último andar selecionado" disabled`));
  }
});

test('Troca de Pó mostra o saldo da linhagem escolhida mesmo fora do resumo inicial', () => {
  const save = saveComCapitulos(4, 10);
  const st = { torreUnId: 'eclipse' };
  const abrir = () => renderizarPainelTorres(save, 1, st);
  const alvos = Array.from(abrir().matchAll(/data-tor-linhagem-troca="([^"]+)"/g), (m) => m[1]);
  assert.ok(alvos.length >= 10, 'a lista do Eclipse vai além do resumo de oito');
  const fragmentos = Object.fromEntries(alvos.slice(0, 8).map((id) => [id, 1]));
  fragmentos[alvos[8]] = 3;
  save.idle.armasUnicas = { fragmentos, poUnico: 5, escolhasPendentes: 0 };
  let ui = '';
  const ctx = { save, st, render() { ui = abrir(); } };
  tratarCliqueTorres({ torLinhagemTroca: alvos[8] }, ctx);
  assert.match(ui, /\+1 fora do resumo/);
  assert.match(ui, new RegExp(`data-tor-frag-selecionado="${alvos[8]}">Fragmentos de ${alvos[8]}: <b>3</b>`));
  tratarCliqueTorres({ torLinhagemTroca: alvos[9] }, ctx);
  assert.match(ui, new RegExp(`data-tor-frag-selecionado="${alvos[9]}">Fragmentos de ${alvos[9]}: <b>0</b>`));
  assert.equal(save.idle.armasUnicas.poUnico, 5);
  assert.equal(fragmentos[alvos[8]], 3);
});

test('selecionar linhagem na Troca de Pó mantém foco no novo botão selecionado', () => {
  const save = saveComCapitulos(4, 10);
  const st = { torreUnId: 'eclipse' };
  const linhagem = 'lanurico';
  const faixa = { scrollLeft: 45 };
  let focoRestaurado = false;
  const ativo = { dataset: { torLinhagemTroca: linhagem } };
  const depois = {
    dataset: { torLinhagemTroca: linhagem },
    getAttribute(nome) { return nome === 'aria-pressed' ? 'true' : null; },
    focus(opcoes) { focoRestaurado = opcoes.preventScroll; },
  };
  const raiz = {
    querySelector: () => faixa,
    querySelectorAll: () => [depois],
  };
  const docAnterior = globalThis.document;
  globalThis.document = { querySelector: () => raiz, activeElement: ativo };
  try {
    const ctx = { save, st, render() { globalThis.document.activeElement = null; faixa.scrollLeft = 0; } };
    assert.equal(tratarCliqueTorres({ torLinhagemTroca: linhagem }, ctx), true);
    assert.equal(st.linhagemTroca, linhagem);
    assert.equal(focoRestaurado, true);
    assert.equal(faixa.scrollLeft, 45);
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Torre de Estrelas mantém o foco ao selecionar outro tier ou andar', () => {
  const save = saveComCapitulos(4, 10);
  const st = {};
  const docAnterior = globalThis.document;
  let foco;
  try {
    for (const chave of ['tesTier', 'tesAndar']) {
      const original = { dataset: { [chave]: '2' } };
      const substituir = {
        dataset: { [chave]: '2' },
        getAttribute: (nome) => nome === 'aria-pressed' ? 'true' : null,
        focus: (opcoes) => { foco = opcoes.preventScroll ? chave : null; },
      };
      const raiz = { querySelector: () => null, querySelectorAll: () => [substituir] };
      globalThis.document = { querySelector: () => raiz, activeElement: original };
      const render = () => { globalThis.document.activeElement = null; };
      assert.equal(tratarCliqueTorres({ [chave]: '2' }, { save, st, render }), true);
      assert.equal(st[chave], 2);
      assert.equal(foco, chave);
    }
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Voltar de um resultado de Torre foca o andar selecionado ou a ação atual, nunca outra aba', () => {
  const docAnterior = globalThis.document;
  try {
    for (const [aba, lutar, andar] of [[0, 'data-tor-lutar-el', 'data-tor-andar-el'], [1, 'data-tor-lutar-un', 'data-tor-andar-un'], [2, 'data-tes-lutar', 'data-tes-andar']]) {
      const focados = [];
      for (const [abaAtiva, podeLutar, temAndar, esperado] of [
        [true, true, true, 'Andar'], [true, true, false, 'Lutar'], [true, false, true, 'Andar'],
        [true, false, false, 'Aba'], [false, true, true, null],
      ]) {
        const alvo = (nome) => ({ focus: () => focados.push(nome) });
        const controles = {
          [`#exp-abas [data-aba="${aba}"][aria-selected="true"]`]: abaAtiva ? alvo('Aba') : null,
          [`button[${lutar}]:enabled`]: podeLutar ? alvo('Lutar') : null,
          [`button[${andar}][aria-pressed="true"]:enabled`]: temAndar ? alvo('Andar') : null,
        };
        globalThis.document = {
          querySelector: (seletor) => seletor === '#modal-exp.aberto[data-tela="torres"]'
            ? { querySelector: (busca) => controles[busca] } : null,
        };
        focarRetornoResultadoTorre(aba, lutar, andar);
        assert.equal(focados.pop() ?? null, esperado);
      }
    }
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('retorno das Torres distingue o atalho do Refúgio da Ficha e só foca o atalho visível', () => {
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf('        const veioDasEssencias =');
  const fim = fonte.indexOf("        if (dest === 'reliquias')", inicio);
  const abrir = new Function('dest', 'painel', 'aba', 'fichaUid', 't', 'historicoExp',
    'save', 'torresUi', 'consultarEvolucaoForma', 'selecionarTorreDaEssencia', fonte.slice(inicio, fim));
  const entradas = [
    ['torres', 'descanso', '.ref-lado', { voltarTorresRefugio: true }],
    ['torres', 'equipe', '#ficha-onirico', { voltarFonteEssencias: true }],
    ['torres', 'descanso', '#outro-atalho', null],
    ['reliquias', 'descanso', '.ref-lado', null],
    ['reliquias', 'descanso', 'button.ref-dock[data-desc-ir="reliquias"]', { voltarReliquiasRefugio: true }],
  ];
  for (const [dest, painel, ancestral, retorno] of entradas) {
    const historico = [];
    const fichaUid = painel === 'equipe' ? 'abc' : null;
    const membro = { uid: 'abc' }, partida = { idle: { equipe: [membro] } }, torresUi = {};
    const chamadas = [];
    abrir(dest, painel, 0, fichaUid, { closest: (seletor) => seletor === ancestral, matches: (seletor) => seletor === ancestral }, historico,
      () => partida, torresUi, (s, o) => { assert.equal(s, partida); assert.equal(o, membro); return { parEssencia: 'verde' }; },
      (s, st, par) => { assert.equal(s, partida); assert.equal(st, torresUi); chamadas.push(par); });
    assert.deepEqual(chamadas, retorno?.voltarFonteEssencias ? ['verde'] : []);
    assert.deepEqual(historico, retorno ? [{ painel, aba: 0, fichaUid, ...retorno }] : []);
  }

  const marcador = 'if (ant.voltarTorresRefugio) {';
  const volta = fonte.indexOf(marcador);
  const ate = fonte.indexOf('        } else if (ant.voltarAlertaLotacaoCalabouco)', volta);
  assert.ok(volta >= 0 && ate > volta);
  const restaurar = new Function('ant', 'modal', `${fonte.slice(volta, ate)} }`);
  const esperado = '.ref-lado button[data-desc-ir="torres"]:enabled';
  for (const visivel of [true, false]) {
    let focou = false;
    restaurar({ voltarTorresRefugio: true }, {
      querySelector(seletor) {
        assert.equal(seletor, esperado);
        return { getClientRects: () => visivel ? [{}] : [], focus: () => { focou = true; } };
      },
    });
    assert.equal(focou, visivel);
  }
});

test('Torres Únicas explicam o andar anterior exigido, só enquanto o andar está bloqueado', () => {
  const save = saveComCapitulos(10);
  for (const torreUnId of ['ascensao', 'abismo', 'eclipse']) {
    const renderNo = andarUn => renderizarPainelTorres(save, 1, { torreUnId, andarUn });
    const bloqueado = renderNo(2);
    assert.match(bloqueado, new RegExp(`data-tor-lutar-un="${torreUnId}:2" disabled aria-describedby="tor-un-motivo-luta"`));
    assert.match(bloqueado, /id="tor-un-motivo-luta" role="status">Vença o andar 1 para liberar este andar/);
    assert.match(renderNo(3), /Vença o andar 2 para liberar este andar/);
    save.idle.torres.unicas[torreUnId] = { maiorAndar: 1 };
    const liberado = renderNo(2);
    assert.match(liberado, new RegExp(`data-tor-lutar-un="${torreUnId}:2" *>⚔️ Lutar Andar 2`));
    assert.doesNotMatch(liberado, /tor-un-motivo-luta/);
  }
});

test('Elementais explicam o pré-requisito do andar, sem confundir outros bloqueios', () => {
  const progresso = { maiorAndar: 0, pagas: {} };
  const save = {
    idle: { campanhaMini: { capitulosConcluidos: {} }, torres: { elementais: { raiz: progresso } } },
    recompensas: { diamantes: 0 },
  };
  const renderNo = (andarEl) => renderizarPainelTorres(save, 0, { torreElId: 'raiz', andarEl });
  const semCapitulo = renderNo(2);
  assert.match(semCapitulo, /Conclua o Capítulo 4/);
  assert.doesNotMatch(semCapitulo, /tor-el-motivo-luta/);
  save.idle.campanhaMini.capitulosConcluidos[4] = true;
  const bloqueado = renderNo(2);
  assert.match(bloqueado, /data-tor-lutar-el="raiz:2" disabled aria-describedby="tor-el-motivo-luta"/);
  assert.match(bloqueado, /id="tor-el-motivo-luta" role="status">Vença o andar 1 para liberar este andar/);
  assert.match(renderNo(3), /Vença o andar 2 para liberar este andar/);
  assert.doesNotMatch(renderNo(1), /tor-el-motivo-luta/);
  progresso.maiorAndar = 1;
  progresso.pagas['1'] = true;
  const repeticaoSemTicket = renderNo(1);
  assert.match(repeticaoSemTicket, /Andar vencido · Sem Tickets/);
  assert.doesNotMatch(repeticaoSemTicket, /tor-el-motivo-luta/);
  assert.doesNotMatch(renderNo(2), /tor-el-motivo-luta/);
});

test('salto nas Elementais e Únicas mantém o andar focado visível sem mexer na faixa horizontal', () => {
  const anterior = globalThis.document;
  try {
    for (const chave of ['torAndarEl', 'torAndarUn']) {
      for (const [top, bottom, deslocamento] of [[15, 55, -89], [130, 170, 0], [215, 255, 19]]) {
        const faixa = { scrollLeft: 72 };
        const corpo = { scrollTop: 100, getBoundingClientRect: () => ({ top: 100, bottom: 240 }) };
        let focou = false;
        const novo = {
          dataset: { [chave]: '11' }, getAttribute: () => 'true',
          getBoundingClientRect: () => ({ top, bottom }),
          focus: ({ preventScroll }) => { focou = preventScroll; },
        };
        const raiz = {
          querySelector: (s) => s === '#exp-corpo' ? corpo : faixa,
          querySelectorAll: () => [novo],
        };
        globalThis.document = { activeElement: { dataset: { [chave]: '11' } }, querySelector: () => raiz };
        tratarCliqueTorres({ [chave]: '11' }, { save: saveComCapitulos(4, 10), st: {}, render() { faixa.scrollLeft = 0; } });
        assert.equal(focou, true);
        assert.equal(corpo.scrollTop, 100 + deslocamento);
        assert.equal(faixa.scrollLeft, 72);
      }
    }
  } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
});

test('Bolsa aberta pelo alerta da Torre de Estrelas volta ao mesmo painel e refoca o aviso ou o andar', () => {
  const ler = (arq) => readFileSync(new URL(arq, import.meta.url), 'utf8');
  const estrelas = ler('./regiao1-torre-estrelas-ui.js');
  const fonte = ler('./regiao1-expansao.js');
  assert.equal([...estrelas.matchAll(/abrirBolsa: .*\('reliquias', 0, 'torres', \{ voltarAlertaLotacaoEstrelas: true \}\)/g)].length, 2);
  assert.match(fonte, /voltarAlertaLotacaoEstrelas && painel === 'torres' && aba === 2 && p === 'reliquias' && origem === 'torres'/);
  assert.match(fonte, /const voltaBolsaTorre = painel === 'reliquias' && \(origem\?\.voltarAlertaLotacaoEstrelas \|\| origem\?\.voltarAlertaLotacaoTorre\) &&\s+refugioEmPrimeiroPlano\(\) && !tela\.aberta\(\)/);
  assert.match(fonte, /voltaFormacao \|\| voltaBolsaTorre \|\| voltaEquipe \|\| voltaGuilda\)\) return;/);
  const corpo = fonte.match(/else if \(ant\.voltarAlertaLotacaoEstrelas\) \{([^}]+)\}/)?.[1];
  assert.ok(corpo);
  const restaurar = new Function('modal', corpo);
  for (const aviso of [true, false]) {
    let foco = '';
    restaurar({ querySelector(seletor) {
      if (seletor === '[data-tes-liberar-vagas]:enabled') return aviso ? { focus: () => { foco = 'aviso'; } } : null;
      assert.equal(seletor, '[data-tes-andar][aria-pressed="true"]');
      return { focus: () => { foco = 'andar'; } };
    } });
    assert.equal(foco, aviso ? 'aviso' : 'andar');
  }
});

test('Bolsa aberta pelo alerta de vagas das Elementais e Única refoca o aviso ou o andar da aba original', () => {
  const ler = arq => readFileSync(new URL(arq, import.meta.url), 'utf8');
  const torres = ler('./regiao1-torres-ui.js');
  const exp = ler('./regiao1-expansao.js');
  assert.match(torres, /abrirBolsa: .*\('reliquias', 0, 'torres', \{ voltarAlertaLotacaoTorre: true \}\)/);
  assert.match(exp, /voltarAlertaLotacaoTorre && painel === 'torres' && \(aba === 0 \|\| aba === 1\) && p === 'reliquias' && origem === 'torres'/);
  const bloco = exp.match(/else if \(ant\.voltarAlertaLotacaoTorre\) \{([\s\S]*?)\n        \}/)?.[1];
  assert.ok(bloco);
  const restaurar = new Function('modal', 'ant', bloco);
  for (const [aba, nave] of [[0, 'el'], [1, 'un']]) {
    for (const aviso of [true, false]) {
      let foco;
      restaurar({ querySelector(s) {
        if (s === '[data-tor-liberar-vagas]:enabled') return aviso ? { focus: () => { foco = 'aviso'; } } : null;
        assert.equal(s, `[data-tor-andar-${nave}][aria-pressed="true"]`);
        return { focus: () => { foco = 'andar'; } };
      } }, { aba });
      assert.equal(foco, aviso ? 'aviso' : 'andar');
    }
  }
});

test('fuga da Torre de Estrelas devolve foco ao andar apenas com a mesma aba em primeiro plano', () => {
  const docAnterior = globalThis.document;
  try {
    for (const [painelPresente, abaAtiva, inert, hidden, sobreposto, esperado] of [
      [true, true, false, false, false, 1],
      [true, false, false, false, false, 0],
      [true, true, true, false, false, 0],
      [true, true, false, true, false, 0],
      [true, true, false, false, true, 0],
      [false, true, false, false, false, 0],
    ]) {
      const save = saveComCapitulos(4);
      let inicio, renderizou = 0, focou = 0;
      const painel = { inert, querySelector(s) {
        return s.includes('data-aba="2"') ? (abaAtiva ? {} : null) :
          s.includes('data-tes-andar') ? { focus: () => focou++ } : null;
      } };
      globalThis.document = { hidden, querySelector(s) {
        if (s === '#modal-exp.aberto[data-tela="torres"]') return painelPresente ? painel : null;
        return sobreposto ? {} : null;
      } };
      const ctx = { save, salvar: () => {}, aliadosDoSave: () => [], st: {},
        tela: { abrir(opcoes) { inicio = opcoes; } }, render: () => renderizou++ };
      assert.equal(tratarCliqueTorres({ tesLutar: '2:1' }, ctx), true);
      assert.ok(inicio);
      const antes = JSON.stringify(save);
      inicio.onFim(false, null, false, { motivoFim: 'fuga' });
      assert.equal(focou, esperado);
      assert.equal(renderizou, 2);
      assert.equal(JSON.stringify(save), antes, 'fuga não registra vitória, consumo nem prêmios');
    }
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('o painel de Torre acompanha o andar iniciado pelo resultado sem trocar a seleção se a entrada falhar', () => {
  for (const [chave, id, seletor] of [
    ['torLutarEl','chama','andarEl'], ['torLutarUn','ascensao','andarUn'], ['tesLutar','2','tesAndar'],
  ]) {
    const save = saveComCapitulos(4, 8, 10);
    const st = { [seletor]: 2 };
    const aberto = [], renderizado = [], avisos = [];
    const ctx = { save, st, salvar: () => {}, render: () => renderizado.push(st[seletor]),
      mostrarToast: t => avisos.push(t), aliadosDoSave: () => [],
      tela: { abrir: ({ titulo }) => aberto.push(titulo) },
    };
    assert.equal(tratarCliqueTorres({ [chave]: `${id}:3` }, ctx), true);
    assert.equal(st[seletor], 2, 'não seleciona o andar bloqueado');
    assert.equal(aberto.length, 0);
    assert.equal(avisos.length, 1);
    assert.equal(tratarCliqueTorres({ [chave]: `${id}:1` }, ctx), true);
    assert.equal(st[seletor], 1, 'retoma o andar da batalha, não o selecionado pela vitória anterior');
    assert.equal(renderizado.at(-1), 1, 'seleção atualiza antes de montar o painel');
    assert.match(aberto[0], /Andar 1$/);
  }
});

test('Torres: resultado só oferece próximo andar ou repetir com cinco vagas livres', () => {
  const s = saveComCapitulos(4, 10);
  s.idle.torres = {
    elementais: { chama: { maiorAndar: 1, pagas: { 1: true } } },
    unicas: { 'armas-iniciais': { maiorAndar: 1, pagas: { 1: true } } },
    tickets: { chama: 1, 'armas-iniciais': 1 },
  };
  s.idle.torreEstrelas = { maiorAndar: { 1: 1 } };
  s.idle.reliquias = { capacidade: 200, bolsa: Array.from({ length: 196 }, (_, id) => ({id})) };
  const anterior = globalThis.location;
  globalThis.location = new URL('https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0');
  try {
    const acoes = andar => [podeLutarElemental(s, 'chama', andar),
      podeLutarUnica(s, 'armas-iniciais', andar), podeLutarTorreEstrelas(s, 1, andar)];
    assert.deepEqual(acoes(1), [false, false, false]);
    assert.deepEqual(acoes(2), [false, false, false]);
    s.idle.reliquias.bolsa.pop();
    assert.deepEqual(acoes(1), [true, true, true]);
    assert.deepEqual(acoes(2), [true, true, true]);
    assert.deepEqual(acoes(3), [false, false, false]);
  } finally {
    if (anterior === undefined) delete globalThis.location;
    else globalThis.location = anterior;
  }
});

test('URL pública da Lab: Cap. 4 abre todas Elementais sem reexibir Torres Únicas aposentadas', () => {
  const anterior = globalThis.location;
  globalThis.location = new URL('https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0');
  try {
    assert.equal(TORRES_ELEMENTAIS_CATALOGO.length, 9);
    for (const { id } of TORRES_ELEMENTAIS_CATALOGO) {
      const op = { agoraMs: Date.UTC(2026, 11, 11), batalhaId: 'el-' + id, rng: () => 0.999 };
      assert.equal(iniciarAndarTorreElemental(saveComCapitulos(), id, 1, op).ok, false);
      const s = saveComCapitulos(4, 10);
      assert.equal(iniciarAndarTorreElemental(s, id, 2, op).ok, false);
      assert.equal(iniciarAndarTorreElemental(s, id, 1, op).ok, true, id);
      assert.equal(concluirAndarTorreElemental(s, id, 1, { venceu: true }, op).venceu, true, id);
      assert.equal(podeLutarElemental(s, id, 2), true, id);
      assert.equal(iniciarAndarTorreUnica(s, 'ascensao', 1, op).ok, false);
    }
  } finally {
    if (anterior === undefined) delete globalThis.location;
    else globalThis.location = anterior;
  }
});

test('URL pública da Lab: Torre Única mantém a vitória diária e só consome ticket de repetição ao vencer', () => {
  const anterior = globalThis.location;
  globalThis.location = new URL('https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0');
  const agoraMs = Date.UTC(2026, 11, 11);
  const id = 'armas-iniciais';
  const op = batalhaId => ({ agoraMs, batalhaId, rng: () => 0.001 });
  const s = saveComCapitulos(4, 10);
  s.idle.torres = { tickets: { [id]: 1 } };
  try {
    assert.equal(iniciarAndarTorreUnica(saveComCapitulos(4), id, 1, op('sem-C10')).ok, false);
    assert.equal(iniciarAndarTorreUnica(s, id, 1, op('primeira')).usaTicket, false);
    assert.equal(concluirAndarTorreUnica(s, id, 1, { venceu: true }, op('primeira')).premios.fragmentosUniversais, 1);
    assert.equal(podeFazerTorreUnicaHoje(s, id, 1, agoraMs), false);
    assert.equal(iniciarAndarTorreUnica(s, id, 1, op('derrota')).usaTicket, true);
    assert.equal(concluirAndarTorreUnica(s, id, 1, { venceu: false }, op('derrota')).premios.xpFormacao, 0);
    assert.equal(saldoTicketTorre(s, id), 1);
    assert.equal(iniciarAndarTorreUnica(s, id, 1, op('repeticao')).usaTicket, true);
    assert.equal(concluirAndarTorreUnica(s, id, 1, { venceu: true }, op('repeticao')).premios.fragmentosUniversais, 1);
    assert.equal(saldoTicketTorre(s, id), 0);
    assert.equal(iniciarAndarTorreUnica(s, id, 1, op('esgotado')).precisaTicket, true);
    assert.equal(iniciarAndarTorreUnica(s, id, 1, { ...op('amanha'), agoraMs: agoraMs + 86400000 }).usaTicket, false);
  } finally {
    if (anterior === undefined) delete globalThis.location;
    else globalThis.location = anterior;
  }
});

test('duplo clique na troca de Pó Único / resgate de escolha não converte duas vezes', () => {
  const save = { idle: { armasUnicas: { poUnico: 20, fragmentos: {}, escolhasPendentes: 2 } }, recompensas: {} };
  const ctx = { save, salvar() {}, render() {}, mostrarToast() {}, st: {} };
  // 1º clique troca; o 2º do duplo clique cai no botão recriado na mesma
  // posição após o render e não pode gastar outros 5 de Pó.
  tratarCliqueTorres({ torTrocarPo: 'ignavor' }, ctx);
  tratarCliqueTorres({ torTrocarPo: 'ignavor' }, ctx);
  assert.equal(save.idle.armasUnicas.poUnico, 15);
  assert.equal(save.idle.armasUnicas.fragmentos.ignavor, 1);
  // Outra linhagem é ação distinta e executa normalmente.
  tratarCliqueTorres({ torTrocarPo: 'vaelirion' }, ctx);
  assert.equal(save.idle.armasUnicas.poUnico, 10);
  // Resgate de escolha pendente tem a mesma trava por linhagem.
  tratarCliqueTorres({ torResgatarEscolha: 'ignavor' }, ctx);
  tratarCliqueTorres({ torResgatarEscolha: 'ignavor' }, ctx);
  assert.equal(save.idle.armasUnicas.escolhasPendentes, 1);
  assert.equal(save.idle.armasUnicas.fragmentos.ignavor, 2);
});
