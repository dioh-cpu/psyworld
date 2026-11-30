import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CAMPO,
  SLOTS_ALIADOS,
  SLOTS_INIMIGOS,
  ESPACAMENTO_ALIADO,
  MAX_ALIADOS_CAMPO,
  MAX_INIMIGOS_CAMPO,
} from './regiao1-tempo-real-posicoes.js';
import {
  COOLDOWN_POR_SLOT,
  TEMPO_REAL_CFG,
  cooldownDoSlot,
  forcaDoSlot,
  distancia,
  visaoDoInimigo,
  limitePerseguicao,
  inimigoDetecta,
  inimigoPodePerseguir,
  aliadoDetecta,
  alvoDeCura,
  liderAtingivel,
} from './regiao1-tempo-real-ia.js';

// ---------- Posições fixas ----------
test('posicoes: 4 slots de aliados e 6 de inimigos, com indices fixos e sem repeticao', () => {
  assert.equal(SLOTS_ALIADOS.length, MAX_ALIADOS_CAMPO);
  assert.equal(SLOTS_ALIADOS.length, 4);
  assert.equal(SLOTS_INIMIGOS.length, MAX_INIMIGOS_CAMPO);
  assert.deepEqual(SLOTS_ALIADOS.map((s) => s.indice), [0, 1, 2, 3]);
  assert.deepEqual(SLOTS_INIMIGOS.map((s) => s.indice), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(SLOTS_ALIADOS.map((s) => s.rotulo), ['vanguarda', 'esquerda', 'direita', 'retaguarda']);
});

test('posicoes: slots dos aliados sao relativos ao lider (offsets), nao absolutos', () => {
  const vanguarda = SLOTS_ALIADOS[0];
  assert.equal(vanguarda.dx, 0);
  assert.ok(vanguarda.dz < 0, 'vanguarda fica a frente do lider');
  assert.equal(SLOTS_ALIADOS[1].dx, -ESPACAMENTO_ALIADO);
  assert.equal(SLOTS_ALIADOS[2].dx, ESPACAMENTO_ALIADO);
  assert.ok(SLOTS_ALIADOS[3].dz > 0, 'retaguarda fica atras do lider');
});

test('posicoes: slot do aliado nao muda quando o lider anda (mesmo offset)', () => {
  const lider = { x: 20, z: 30 };
  const posDe = (slot, base) => ({ x: base.x + slot.dx, z: base.z + slot.dz });
  const antes = SLOTS_ALIADOS.map((s) => posDe(s, lider));
  const liderDepois = { x: 55, z: 12 };
  const depois = SLOTS_ALIADOS.map((s) => posDe(s, liderDepois));
  for (let i = 0; i < SLOTS_ALIADOS.length; i++) {
    const dAntes = distancia(antes[i], { x: lider.x, z: lider.z });
    const dDepois = distancia(depois[i], { x: liderDepois.x, z: liderDepois.z });
    assert.ok(Math.abs(dAntes - dDepois) < 1e-9, `slot ${i} deve manter a distancia ao lider`);
  }
});

test('posicoes: slots dos inimigos de campo nao se sobrepoem', () => {
  const campo = SLOTS_INIMIGOS.filter((s) => s.linha === 'campo');
  assert.equal(campo.length, 4);
  assert.equal(SLOTS_INIMIGOS.filter((s) => s.linha === 'reserva').length, 2);
  for (let i = 0; i < campo.length; i++) {
    for (let j = i + 1; j < campo.length; j++) {
      const d = Math.hypot(campo[i].dx - campo[j].dx, campo[i].dz - campo[j].dz);
      assert.ok(d > 0, `inimigos ${campo[i].indice} e ${campo[j].indice} ocupam a mesma posicao`);
    }
  }
  assert.ok(CAMPO.altura > 0 && CAMPO.largura > 0);
});

// ---------- Cooldowns ----------
test('cooldowns: habilidade 1 = 3 s, 2 = 5 s, 3 = 10 s', () => {
  assert.deepEqual(COOLDOWN_POR_SLOT, [3, 5, 10]);
  assert.equal(cooldownDoSlot(0), 3);
  assert.equal(cooldownDoSlot(1), 5);
  assert.equal(cooldownDoSlot(2), 10);
});

test('cooldowns: recarga maior significa habilidade mais forte', () => {
  assert.ok(forcaDoSlot(0) < forcaDoSlot(1));
  assert.ok(forcaDoSlot(1) < forcaDoSlot(2));
  assert.equal(forcaDoSlot(2), 1);
  assert.equal(TEMPO_REAL_CFG.cooldownPorSlot[2], 10);
});

test('cooldowns: indice fora da faixa satura em 3 s e 10 s', () => {
  assert.equal(cooldownDoSlot(-5), 3);
  assert.equal(cooldownDoSlot(99), 10);
});

// ---------- Gatilho e perseguicao ----------
test('visao do inimigo: tela inteira em 16:9 e leash de 1,5x', () => {
  assert.equal(visaoDoInimigo(90), 90 * (16 / 9));
  assert.equal(limitePerseguicao(160), 240);
  assert.equal(TEMPO_REAL_CFG.multiplicadorPerseguicao, 1.5);
});

test('aggro: o inimigo detecta sem clique quando o alvo entra no campo de visao', () => {
  const inimigo = { x: 0, z: 0 };
  assert.equal(inimigoDetecta(inimigo, { x: 10, z: 0 }, 90), true);
  assert.equal(inimigoDetecta(inimigo, { x: 1000, z: 0 }, 90), false);
});

test('perseguicao: para no leash de 1,5x e nao volta a origem antes do limite', () => {
  const origem = { x: 0, z: 0 };
  const alturaTela = 90;
  const limite = limitePerseguicao(visaoDoInimigo(alturaTela));
  const perto = { x: 10, z: 0 };
  assert.equal(inimigoPodePerseguir(perto, origem, { x: 20, z: 0 }, alturaTela), true);
  const longe = { x: limite, z: 0 };
  assert.equal(inimigoPodePerseguir(longe, origem, { x: limite + 10, z: 0 }, alturaTela), false);
});

test('gatilho do aliado: corre atras quando o inimigo entra em 50% do alcance dele', () => {
  assert.equal(TEMPO_REAL_CFG.fracaoVisaoAliado, 0.5);
  const aliado = { x: 0, z: 0 };
  assert.equal(aliadoDetecta(aliado, { x: 40, z: 0 }, 100), true);
  assert.equal(aliadoDetecta(aliado, { x: 60, z: 0 }, 100), false);
});

// ---------- IA de cura e lider ----------
test('IA de cura: escolhe o aliado mais ferido abaixo do limiar e ignora quem esta inteiro', () => {
  assert.equal(TEMPO_REAL_CFG.limiarCuraAliado, 0.35);
  const aliados = [
    { id: 'a', hp: 100, hpMax: 100 },
    { id: 'b', hp: 30, hpMax: 100 },
    { id: 'c', hp: 10, hpMax: 100 },
    { id: 'd', hp: 0, hpMax: 100 },
  ];
  assert.equal(alvoDeCura(aliados).id, 'c');
  assert.equal(alvoDeCura([{ id: 'x', hp: 90, hpMax: 100 }]), null);
  assert.equal(alvoDeCura([]), null);
});

test('lider: so e atingivel quando todos os aliados da formacao cairam', () => {
  assert.equal(liderAtingivel([{ hp: 0 }, { hp: 0 }, { hp: 0 }, { hp: 0 }]), true);
  assert.equal(liderAtingivel([{ hp: 0 }, { hp: 5 }, { hp: 0 }, { hp: 0 }]), false);
  assert.equal(liderAtingivel([]), true);
});

test('luta automatica: o jogador nao clica e o lider nao ataca', () => {
  assert.equal(TEMPO_REAL_CFG.ataqueAutomatico, true);
  assert.equal(TEMPO_REAL_CFG.liderAtaca, false);
  assert.equal(TEMPO_REAL_CFG.liderSoApoio, true);
});
