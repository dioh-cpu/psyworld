import test from 'node:test';
import assert from 'node:assert/strict';
import { criarFalhasLoopAnimacao, MAX_FALHAS_LOOP_ANIMACAO, PRAZO_FALHAS_LOOP_ANIMACAO_MS } from './regiao1-poses.js';

// O teto de falhas do idle (normal e shiny da Nebulimperatriz) não pode ser
// definitivo na batalha: três timeouts transitórios no começo (rede lenta,
// troca de aba) deixavam a arte parada até o fim, mesmo com a rede de volta.
// Como o bloqueio de clipes do VFX, o teto expira e o pintar() tenta de novo.
test('idle: teto de falhas bloqueia, expira no prazo e volta a tentar', () => {
  let agora = 1_000_000;
  const falhas = criarFalhasLoopAnimacao({ agora: () => agora });
  const url = '../../../assets/confusion/interface/vfx/nebulimperatriz/visuais/shiny/idle-arena.webm';
  assert.equal(falhas.bloqueado(url), false);
  for (let i = 0; i < MAX_FALHAS_LOOP_ANIMACAO; i++) falhas.registrar(url);
  assert.equal(falhas.bloqueado(url), true);
  agora += PRAZO_FALHAS_LOOP_ANIMACAO_MS - 1;
  assert.equal(falhas.bloqueado(url), true);
  agora += 1;
  assert.equal(falhas.bloqueado(url), false);
  // Expirado, a contagem recomeça: uma falha nova não bloqueia na hora.
  falhas.registrar(url);
  assert.equal(falhas.bloqueado(url), false);
});

test('idle: carregar limpa as falhas e cada arquivo tem o seu teto', () => {
  let agora = 0;
  const falhas = criarFalhasLoopAnimacao({ agora: () => agora });
  for (let i = 0; i < MAX_FALHAS_LOOP_ANIMACAO; i++) falhas.registrar('idle.webm');
  assert.equal(falhas.bloqueado('idle.webm'), true);
  assert.equal(falhas.bloqueado('idle-escudo.webm'), false);
  falhas.limpar('idle.webm');
  assert.equal(falhas.bloqueado('idle.webm'), false);
  // Falhar de novo depois de expirar renova o prazo a partir da última falha.
  for (let i = 0; i < MAX_FALHAS_LOOP_ANIMACAO; i++) falhas.registrar('idle.webm');
  agora += PRAZO_FALHAS_LOOP_ANIMACAO_MS;
  assert.equal(falhas.bloqueado('idle.webm'), false);
  for (let i = 0; i < MAX_FALHAS_LOOP_ANIMACAO; i++) falhas.registrar('idle.webm');
  agora += PRAZO_FALHAS_LOOP_ANIMACAO_MS - 1;
  assert.equal(falhas.bloqueado('idle.webm'), true);
});
