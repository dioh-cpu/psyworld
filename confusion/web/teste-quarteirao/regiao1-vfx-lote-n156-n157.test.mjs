// Regressão do lote VFX N156 + N157 (fix-fila-6min, 2026-12-08).
// N156: dano de veneno, gelo, psíquico, fada e lutador toca o clipe do próprio
// elemento (antes caía no clipe neutro). Dragão NÃO tem clipe próprio: fica no
// fallback genérico — o teste-guarda documenta isso sem inventar arte.
// N157: todo elemento do jogo tem cor própria em ELEM; o impacto procedural,
// o projétil e o apoio usam a cor do elemento (antes, cinza neutro / amarelo-luz).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ELEM, CLIPES_ELEMENTAIS, clipeElemental, EXPLOSAO_RECORTE } from './regiao1-vfx.js';
import { ELEMENTOS } from '../core.js';

const VFX_DIR = path.dirname(fileURLToPath(new URL('./regiao1-vfx.js', import.meta.url)));
const clipPath = (clip) => path.join(VFX_DIR, '../../../assets/confusion/interface/vfx', clip.replace(/^assets\/confusion\/interface\/vfx\//, ''));
const golpe = (elemento, alvo = 'um', extra = {}) => ({
  id: `golpe_teste_${elemento}_${alvo}`, tipo: 'dano', alvo, elemento, cd: 1, ...extra,
});
const HEX = /^#[0-9a-f]{6}$/;

test('N156: dano de veneno, gelo, psíquico, fada e lutador toca o clipe do elemento', () => {
  const esperado = {
    veneno: { um: 'veneno1', todos: 'nevoaToxica' },
    gelo: { um: 'gelo1', todos: 'gelo' },
    psiquico: { um: 'psiquico', todos: 'psiquico' },
    fada: { um: 'fada', todos: 'fada' },
    lutador: { um: 'luta', todos: 'luta' },
  };
  for (const [el, clips] of Object.entries(esperado)) {
    for (const alvo of ['um', 'todos']) {
      const c = clipeElemental(golpe(el, alvo));
      assert.equal(c, CLIPES_ELEMENTAIS[clips[alvo]], `${el} (${alvo}) deveria tocar ${clips[alvo]}`);
      assert.ok(existsSync(clipPath(c.clip)), `arquivo do clipe ${clips[alvo]} existe: ${c.clip}`);
    }
    // À distância também usa o clipe do elemento (antes caía em normal1, neutro).
    const cDist = clipeElemental(golpe(el, 'um', { distancia: true }));
    assert.equal(cDist, CLIPES_ELEMENTAIS[clips.um], `${el} à distância deveria tocar ${clips.um}`);
  }
});

test('N156: dano de dragão continua no fallback genérico — não há clipe de dragão', () => {
  assert.equal(clipeElemental(golpe('dragao', 'todos')), CLIPES_ELEMENTAIS.esfera);
  assert.equal(clipeElemental(golpe('dragao', 'um')), CLIPES_ELEMENTAIS.luta);
  assert.equal(clipeElemental(golpe('dragao', 'um', { distancia: true })), CLIPES_ELEMENTAIS.normal1);
  // Guarda: ninguém apontou o dragão para um clipe inexistente.
  for (const c of Object.values(CLIPES_ELEMENTAIS)) {
    if (c.clip.includes('dragao')) assert.ok(existsSync(clipPath(c.clip)), `clipe com dragao no nome existe: ${c.clip}`);
  }
});

test('N157: ELEM cobre todos os 19 elementos do jogo, com cor própria', () => {
  assert.equal(ELEMENTOS.length, 19);
  for (const el of ELEMENTOS) {
    const e = ELEM[el];
    assert.ok(e, `ELEM tem entrada para ${el}`);
    assert.match(e.cor, HEX, `cor de ${el} é hex válido`);
    assert.match(e.cor2, HEX, `cor2 de ${el} é hex válido`);
    if (el !== 'neutro') assert.notEqual(e.cor, ELEM.neutro.cor, `cor de ${el} não é o cinza neutro`);
  }
  // Os 6 elementos do lote não caem mais no amarelo-luz do apoio (genApoio :484).
  for (const el of ['veneno', 'gelo', 'psiquico', 'dragao', 'fada', 'lutador']) {
    assert.notEqual(ELEM[el].cor, ELEM.luz.cor, `cor de ${el} não é o amarelo-luz`);
  }
});

test('N157: EXPLOSAO_RECORTE inclui os 6 elementos (recorte na cor do elemento)', () => {
  for (const el of ['veneno', 'gelo', 'psiquico', 'dragao', 'fada', 'lutador']) {
    assert.ok(EXPLOSAO_RECORTE.has(el), `EXPLOSAO_RECORTE inclui ${el}`);
  }
});
