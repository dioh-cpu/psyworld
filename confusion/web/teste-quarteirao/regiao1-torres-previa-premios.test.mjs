import test from 'node:test';
import assert from 'node:assert/strict';

import { renderizarPainelTorres } from './regiao1-torres-ui.js';
import { concluirAndarTorreElemental, concluirAndarTorreUnica, iniciarAndarTorreUnica } from './regiao1-torres-regras.js';

const durante = new Date('2026-11-01T15:00:00Z');
const depois = new Date('2027-01-10T15:00:00Z');
const cfg = { agoraMs: +durante, rng: () => 0.99 };
const vitoria = { venceu: true };
const saveNovo = () => ({
  idle: { campanhaMini: { capitulosConcluidos: { 4: true, 10: true } }, equipe: [] },
  recompensas: { gold: 0, xp: 0, diamantes: 0 },
});

test('N149: a Torre Única anuncia o ouro deste andar e as recompensas próprias', () => {
  const save = saveNovo();
  save.idle.torres = { unicas: { eclipse: { maiorAndar: 4, pagas: {} } } };
  const op = { torreUnId: 'eclipse', andarUn: 5 };
  const html = renderizarPainelTorres(save, 1, op, { agora: durante });
  const ini = iniciarAndarTorreUnica(save, 'eclipse', 5, cfg);
  assert.equal(ini.ok, true);
  const { premios } = concluirAndarTorreUnica(save, 'eclipse', 5, vitoria, { ...cfg, batalhaId: ini.batalhaId });
  assert.equal(premios.recompensaTorre.nome, 'Prisma do Eclipse');
  assert.ok(html.includes(`${premios.ouro} ouro`));
  assert.ok(html.includes(`${premios.diamantes} diamantes`));
  assert.match(html, /1× Prisma do Eclipse|1 Fragmento de Arma Única/);
  assert.match(html, /1 Escolha Livre de Fragmento/);
  const rep = renderizarPainelTorres(save, 1, op, { agora: depois });
  assert.match(rep, /Recompensas da repetição.*15 diamantes/);
  assert.doesNotMatch(rep, /doces de Halloween/);
  assert.match(renderizarPainelTorres(save, 1, { torreUnId: 'ascensao' }), /Essência Solar menor ×1/);
  assert.match(renderizarPainelTorres(save, 1, { torreUnId: 'abismo' }), /20 moedas de calabouço/);
});

test('N272: a Elemental separa fragmento garantido, drop e recompensas sazonais', () => {
  const save = saveNovo();
  save.idle.torres = { elementais: { chama: { maiorAndar: 9, pagas: {} } } };
  const op = { torreElId: 'chama', andarEl: 10 };
  const html = renderizarPainelTorres(save, 0, op, { agora: durante });
  const { premios } = concluirAndarTorreElemental(save, 'chama', 10, vitoria, cfg);
  assert.ok(html.includes(`${premios.ouro} ouro`));
  assert.ok(html.includes(`${premios.doces} doces de Halloween`));
  assert.ok(html.includes(`${premios.ticketsEvento} Tickets de Evento`));
  assert.match(html, /1 Fragmento de Sonho do chefe \(garantido\)/);
  assert.match(html, /Fragmento de Sonho: 1% por inimigo/);
  const rep = renderizarPainelTorres(save, 0, op, { agora: depois });
  assert.match(rep, /Recompensas da repetição/);
  assert.match(rep, /100 ouro/);
  assert.doesNotMatch(rep, /Tickets de Evento|doces de Halloween/);
});

import { renderTorreEstrelas } from './regiao1-torre-estrelas-ui.js';
import { concluirAndarTorreEstrelas } from './regiao1-torre-estrelas-regras.js';

test('N335: o painel da Torre de Estrelas anuncia o ouro e o XP de formação da vitória', () => {
  const save = saveNovo();
  const html = renderTorreEstrelas(save, { tesTier: 1, tesAndar: 1 });
  const { premios } = concluirAndarTorreEstrelas(save, 1, 1, vitoria, { rng: () => 0.99, batalhaId: 'n335-1' });
  assert.ok(html.includes(`${premios.ouro} ouro`), 'prévia sem o ouro da 1ª vitória');
  assert.ok(html.includes(`${premios.xpFormacao} XP de formação`), 'prévia sem o XP de formação da 1ª vitória');
  // Repetição: a prévia passa a anunciar os valores menores da repetição.
  const rep = renderTorreEstrelas(save, { tesTier: 1, tesAndar: 1 });
  const r2 = concluirAndarTorreEstrelas(save, 1, 1, vitoria, { rng: () => 0.99, batalhaId: 'n335-2' });
  assert.ok(rep.includes(`${r2.premios.ouro} ouro`), 'prévia sem o ouro da repetição');
  assert.ok(rep.includes(`${r2.premios.xpFormacao} XP de formação`), 'prévia sem o XP de formação da repetição');
});
