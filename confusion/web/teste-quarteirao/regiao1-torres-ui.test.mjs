import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarPainelTorres, tratarCliqueTorres } from './regiao1-torres-ui.js';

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
  assert.match(painel(), /data-tor-lutar-el="chama:3" disabled>🔒 Bloqueado</);
});
