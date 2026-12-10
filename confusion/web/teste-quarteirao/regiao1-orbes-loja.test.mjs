import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { saldoOrbeBanner } from './regiao1-orbes-banner.js';
import { criarResgateLojaOrbes, listarCatalogoOrbes, proximaOperacaoLojaOrbes, resgatarLojaOrbes } from './regiao1-orbes-loja-regras.js';
import { renderCategoriasLojaOrbes, renderOfertasLojaOrbes } from './regiao1-orbes-loja-ui.js';

// Dados fictícios de QA: não habilitam ofertas em produção.
const agora = () => Date.parse('2027-01-15T00:00:00Z');
const fechado = { id: 'qa-hw', categoria: 'sazonal', nome: 'Halloween de QA', encerrouEm: '2026-12-31T23:59:59-03:00', aprovado: true,
  exclusivos: [{ chave: 'abyssar', especie: 'Abyssar', tier: 5 }] };
const historico = [fechado];
const novo = () => {
  const s = criarEstadoInicial();
  s.recompensas = { gold: 99999, diamantes: 99999, xp: 0 };
  s.idle = { exp: { orbesBanner: { semanal: 4, sazonal: 1 }, ticketsSemanais: 8, cc: 999 }, hw: { tickets: 9 }, equipe: [] };
  return s;
};

test('produção não lista roster atual, futuro ou nenhuma edição sem manifesto aprovado', () => {
  assert.deepEqual(listarCatalogoOrbes(agora()), []);
  assert.deepEqual(listarCatalogoOrbes(Date.parse('2026-12-20T00:00:00Z'), historico), []);
  const candidatos = [{ ...fechado, encerrouEm: '2027-01-30T00:00:00Z' }, { ...fechado, aprovado: false },
    { ...fechado, exclusivos: [{ chave: 'imperatriz', especie: 'Nebulimperatriz', tier: 6 }, { chave: 'fake', especie: 'Sem registro no jogo', tier: 6 }, { chave: 'reg', especie: 'Ignaraz', tier: 5 }] }];
  assert.deepEqual(listarCatalogoOrbes(agora(), candidatos), []);
  assert.equal(resgatarLojaOrbes(novo(), 'qa-hw:abyssar', 'sazonal', 1).ok, false);
});

test('somente 1 Orbe da própria categoria paga uma escolha, e operação sobrevive ao reload', () => {
  const s = novo(), resgatar = criarResgateLojaOrbes({ historico, agora });
  assert.equal(resgatar(s, 'qa-hw:abyssar', 'semanal', 1).ok, false);
  assert.equal(saldoOrbeBanner(s, 'semanal'), 4);
  const op = proximaOperacaoLojaOrbes(s);
  const r = resgatar(s, 'qa-hw:abyssar', 'sazonal', op);
  assert.equal(r.ok, true);
  assert.equal(r.membro.especie, 'Abyssar');
  assert.equal(r.membro.nivel, 1);
  assert.equal(r.membro.tier, 5);
  assert.equal(r.membro.shiny, false);
  assert.equal(r.membro.fonteBanner, 'qa-hw');
  assert.equal(saldoOrbeBanner(s, 'sazonal'), 0);
  assert.equal(saldoOrbeBanner(s, 'semanal'), 4);
  assert.equal(s.idle.exp.cc, 999);
  assert.equal(s.idle.hw.tickets, 9);
  assert.equal(s.recompensas.gold, 99999);
  assert.equal(s.recompensas.diamantes, 99999);
  const reaberto = desserializarEstado(serializarEstado(s));
  reaberto.idle.exp.orbesBanner.sazonal = 1;
  assert.equal(resgatar(reaberto, 'qa-hw:abyssar', 'sazonal', op).ok, false);
  assert.equal(saldoOrbeBanner(reaberto, 'sazonal'), 1);
  assert.equal(reaberto.idle.equipe.length, 1);
});

test('CC, tickets ou saldo em outra categoria não cobrem falta de Orbe; equipe inválida não debita', () => {
  const s = novo(), resgatar = criarResgateLojaOrbes({ historico, agora });
  s.idle.exp.orbesBanner.sazonal = 0;
  const sem = resgatar(s, 'qa-hw:abyssar', 'sazonal', 1);
  assert.match(sem.motivo, /1 Orbe Sazonal/);
  assert.equal(s.idle.exp.cc, 999);
  assert.equal(s.idle.exp.ticketsSemanais, 8);
  assert.equal(s.idle.equipe.length, 0);
  s.idle.equipe = 'dados inválidos';
  s.idle.exp.orbesBanner.sazonal = 1;
  assert.equal(resgatar(s, 'qa-hw:abyssar', 'sazonal', 1).ok, false);
  assert.equal(saldoOrbeBanner(s, 'sazonal'), 1);
});

test('painel mostra contadores separados, origem da edição e estado vazio sem inventar ofertas', () => {
  const s = novo();
  assert.match(renderCategoriasLojaOrbes(s, 'sazonal'), /Orbe Semanal: 4.*Orbe Sazonal: 1/);
  assert.match(renderOfertasLojaOrbes(s, 'sazonal', []), /Nenhum exclusivo/);
  const html = renderOfertasLojaOrbes(s, 'sazonal', listarCatalogoOrbes(agora(), historico));
  assert.match(html, /Origem: Halloween de QA/);
  assert.match(html, /Resgatar · 1 Orbe Sazonal/);
});

test('Tab circula entre controles da Loja de Orbes e Escape não chega ao painel atrás', () => {
  const fonte = readFileSync(new URL('./regiao1-orbes-loja-ui.js', import.meta.url), 'utf8');
  const corpo = fonte.match(/dlg\.addEventListener\('keydown', event => \{([\s\S]*?)\n  \}\);/)?.[1];
  assert.ok(corpo);
  const tecla = new Function('event', 'dlg', 'document', corpo);
  for (const [key, shiftKey, indice, esperado] of [
    ['Tab', false, 2, ['prevenir', 0]], ['Tab', true, 0, ['prevenir', 2]],
    ['Tab', false, 1, []], ['Escape', false, 1, ['parar']], ['Enter', false, 1, []],
  ]) {
    const efeitos = [];
    const botoes = [0, 1, 2, 3].map(i => ({
      getClientRects: () => i === 3 ? [] : [true],
      focus: () => efeitos.push(i),
    }));
    const event = { key, shiftKey, preventDefault: () => efeitos.push('prevenir'), stopPropagation: () => efeitos.push('parar') };
    tecla(event, { querySelectorAll: () => botoes }, { activeElement: botoes[indice] });
    assert.deepEqual(efeitos, esperado);
  }
});
