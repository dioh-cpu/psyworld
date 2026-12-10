import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia } from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';

test('Mochila monta a lista de ovos só na categoria solicitada e evita repintar na mesma abertura', () => {
  const codigo = readFileSync(new URL('./regiao1-ui-idle.js',import.meta.url),'utf8');
  const abrir = codigo.slice(codigo.indexOf('  function abrirMochila('),codigo.indexOf('  function renderItensMochila('));
  assert.doesNotMatch(abrir,/renderOvosMochila\(/);
  assert.match(codigo,/atualizarIncubadora\(\{ redesenharOvos: false \}\);\s*if \(abaOvos === 'ovos'\) renderOvosMochila\(ctx\.getSave\(\)\);/);
  assert.match(codigo,/if \(redesenharOvos && mochilaCat === 'ovos'/);
});

test('Atalho da Mini Fazenda abre o destino sem montar a grade de ovos e entrega o foco', () => {
  const codigo = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const trecho = (de, ate) => codigo.slice(codigo.indexOf(de), codigo.indexOf(ate));
  const selecionar = trecho('  function selecionarCatMochila(', '  function mostrarDetalheMochila(');
  const abrir = trecho('  function abrirMochila(', '  function renderDomadorMochila(');
  const atalho = trecho('    abrirMiniFazenda: () => {', '    abrirTemporada,');
  const etapas = [];
  const urn = {idle:{mochila:{ovos:Array(300).fill({especie:'Sementil'})}}};
  const botoes = { 'btn-mini-fazenda': { focus() { etapas.push('foco fazenda'); } } };
  const context = {
    $: (id) => botoes[id],
    mochilaCat: 'domador',
    selecaoOvoMochila: null,
    ctx: { getSave: () => urn },
    selecionarAbaOvos: aba => etapas.push(aba),
    atualizarIncubadora: () => etapas.push('incubação'),
    renderOvosMochila: (save, aba) => etapas.push(aba === 'incubadora' ? 'só incubadora' : `grade ${save.idle.mochila.ovos.length}`),
    antesDeAbrirMochila: () => () => {},
    abrir: id => etapas.push(id),
  };
  const api = runInNewContext(`${selecionar}
${abrir}
({ abrirMochila, ${atalho} })`, context);
  api.abrirMiniFazenda();
  assert.deepEqual(etapas, ['fazenda', 'incubação', 'modal-mochila', 'foco fazenda']);
  etapas.length = 0;
  api.abrirMochila('ovos');
  assert.deepEqual(etapas, ['ovos', 'incubação', 'grade 300', 'modal-mochila']);
  etapas.length = 0;
  api.abrirMochila('ovos', { abaOvos: 'incubadora' });
  assert.deepEqual(etapas, ['incubadora', 'incubação', 'só incubadora', 'modal-mochila']);
});

test('Bolsa extensa preserva formato decimal de atributos sem formatar tudo com Number.toLocaleString repetidamente', () => {
  const save=prepararContaNova(criarEstadoInicial(),{inicial:'Sementil',agora:1_000});
  for (let i=0;i<80;i++) concederReliquia(save,{parte:'amuleto',elemento:'planta',raridade:'comum',rng:()=>.5});
  const original = Number.prototype.toLocaleString;
  let chamadas=0, html;
  Number.prototype.toLocaleString = function(locale,opcoes) {
    if (locale === 'pt-BR' && opcoes?.maximumFractionDigits===2) chamadas++;
    return original.call(this,locale,opcoes);
  };
  try { html=renderizarPainelReliquias(save,0,{limite:80}); }
  finally { Number.prototype.toLocaleString=original; }
  assert.equal(chamadas,0);
  assert.equal((html.match(/data-rel-item=/g)||[]).length,80);
  assert.match(html,/ATQ \+4,2\b/);
});

test('Mochila mostra o saldo de Tickets de Batalha Rápida da Campanha Mini', async () => {
  const { saldoTicketsRapidaMini } = await import('./regiao1-campanha-mini-regras.js');
  const codigo = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const render = codigo.slice(codigo.indexOf('  function renderItensMochila('), codigo.indexOf('  // ---- Temporada'));
  const painel = { querySelectorAll: () => [], innerHTML: '' };
  const renderizar = runInNewContext(`${render}\nrenderItensMochila`, {
    $: id => id === 'mochila-itens' ? painel : null,
    garantirEstadoIdle: save => save.idle,
    escMochila: String,
    mochilaArte: String,
    saldoTicketsBanner: () => 0,
    saldoTicketsRapidaMini,
    itensFazendaOficinaMochila: () => [],
    itensPocoesXpParaMochila: () => [],
  });
  const save = { idle: { campanhaMini: { ticketsBatalhaRapida: 7 } } };
  renderizar(save);
  assert.match(painel.innerHTML, /data-item-nome="Tickets de Batalha Rápida" data-item-cat="Campanha Mini" data-item-qtd="7"/);
  assert.equal(saldoTicketsRapidaMini(save), 7);
  save.idle.campanhaMini.ticketsBatalhaRapida = 4;
  renderizar(save);
  assert.match(painel.innerHTML, /data-item-nome="Tickets de Batalha Rápida" data-item-cat="Campanha Mini" data-item-qtd="4"/);
});
