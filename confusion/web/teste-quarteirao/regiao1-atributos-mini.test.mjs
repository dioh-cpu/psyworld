import test from 'node:test';
import assert from 'node:assert/strict';
import { bonusAtributosDomadorMini, criarBatalha, criarUnidade, escalarAtributosDomadorMini, executar } from './regiao1-estrategia-regras.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { previaEquipamentoMini } from './regiao1-ficha-equip-mini.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, calcularStatusDetalhado } from './regiao1-idle.js';
import { concederReliquia, equiparReliquia } from './regiao1-reliquias-regras.js';

const criarSave = (a = {}) => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s);
  Object.assign(s.idle.jogador.atributos, a);
  return s;
};
const m = { uid: 'u1', especie: 'Gotalume', nivel: 25, tier: 4, estrelas: 2, formaFase: 1 };
const montar = (attr, config = {}) => criarUnidade({ ...m, id: 'u1', lado: 'a', baseClasseMini: true, ...config, atributosDomadorMini: bonusAtributosDomadorMini(criarSave(attr)) });
const contrario = () => criarUnidade({ id: 'x', especie: 'Xistolim', lado: 'i', nivel: 100 });
const golpe = (b, acao) => {
  b.fila = [b.aliados[0].id];
  executar(b, acao, () => 0.5);
  return b.evento.alvos[0].valor;
};

// Gotalume é mago, Nv. 25: pontos do Domador × (1 + 2% × 24) = ×1,48.
test('FOR e VIT somam com a % de classe ao aliado Mini e Ficha/relíquia mostram o mesmo ganho', () => {
  const s = criarSave({ for: 2, vit: 3, men: 2, vin: 10, sor: 8 });
  const semPontos = criarSave();
  for (const piloto of [false, true]) {
    const equip = { vidaFlat: 23, vidaPct: 0.1, ataqueFlat: 15, ataquePct: 0.1, defesaPct: 0.2 };
    const regras = { curvaNivelMiniPiloto: piloto, equip };
    const a = montar({}, regras), b = montar(s.idle.jogador.atributos, regras);
    assert.deepEqual([b.hpMax - a.hpMax, b.atk - a.atk, b.def - a.def], [67, 9, 4]);
    assert.equal(b.hp, b.hpMax);
    assert.equal(b.atkElementalMini, 6);
    assert.deepEqual(b.cd, a.cd);
  }
  const a = fichaOnirico(m, semPontos), b = fichaOnirico(m, s);
  assert.deepEqual([b.hp - a.hp, b.ataque - a.ataque, b.defesa - a.defesa, b.ataqueElementalMini], [67, 9, 4, 6]);
  assert.equal(b.velocidade, a.velocidade);
  assert.deepEqual(fichaOnirico(m, s, { baseClasseMini: false }), fichaOnirico(m, semPontos, { baseClasseMini: false }));
  assert.deepEqual(montar({ for: 20, vit: 20, men: 5 }, { lado: 'i' }), montar({}, { lado: 'i' }));
  s.idle.equipe.push(m);
  const rel = concederReliquia(s, { elemento: 'agua', raridade: 'rara', parte: 'coroa', rng: () => 0.5 }).reliquia;
  assert.ok(equiparReliquia(s, m.uid, rel.id).ok);
  const p = previaEquipamentoMini(s, m);
  assert.equal(p.hp.total - p.hp.delta, b.hp);
  assert.equal(p.atk.total - p.atk.delta, b.ataque);
  assert.equal(p.def.total - p.def.delta, b.defesa);
  // Fora da Mini, a regra prévia do avatar permanece, inclusive VIT defensiva e MEN no ATQ.
  const idle0 = calcularStatusDetalhado(semPontos), idle = calcularStatusDetalhado(s);
  assert.deepEqual([idle.hpMax - idle0.hpMax, idle.atk - idle0.atk, idle.def - idle0.def], [45, 10, 3]);
});

test('MEN só melhora dano de habilidades elementais, sem alterar básico, neutro, cura ou outros modos', () => {
  const experimentar = (pts, tipo, el, mini = true) => {
    const u = montar({ men: pts });
    u.kit = [{ tipo, mult: 1, cd: 1, alvo: tipo === 'cura' ? 'si' : 'um', elemento: el }];
    if (tipo === 'cura') u.hp = 1;
    const b = criarBatalha([u], [contrario()], { campanhaMini: mini });
    return golpe(b, tipo ? { tipo: 'habilidade', idx: 0 } : { tipo: 'atacar' });
  };
  assert.equal(experimentar(3, 'dano', 'agua') - experimentar(0, 'dano', 'agua'), 18); // +6 ATQ ×1,48 (mago Nv. 25) = 9, ×2 Água/Pedra
  assert.equal(experimentar(3, 'dano', 'neutro'), experimentar(0, 'dano', 'neutro'));
  assert.equal(experimentar(3, 'cura', 'agua'), experimentar(0, 'cura', 'agua'));
  assert.equal(experimentar(3, 'dano', 'agua', false), experimentar(0, 'dano', 'agua', false));
  assert.equal(experimentar(3), experimentar(0));
});

test('Domador auxiliar recebe só FOR uma vez, não entra no campo nem ganha VIT/MEN', () => {
  const apoioDano = (a) => {
    const u = montar(a);
    const ab = bonusAtributosDomadorMini(criarSave(a));
    const domador = { id: 'teste', nome: 'Teste', elemento: 'neutro', stats: { poderApoio: 1 }, habilidades: [{ nome: 'Apoio', tipo: 'dano', mult: 1, cd: 1, alvo: 'todos' }] };
    const x = contrario();
    x.def = 0; x.elemento = 'neutro';
    const b = criarBatalha([u], [x], { campanhaMini: true, atributosDomadorMini: ab, domador });
    assert.equal(b.ordem.length, 2);
    b.domador.recargas[0] = 0;
    golpe(b, { tipo: 'atacar' });
    return b.eventoDomador.alvos[0].valor;
  };
  assert.equal(apoioDano({ for: 3, men: 12, vit: 12 }) - apoioDano({}), 9);
  assert.equal(apoioDano({ men: 12, vit: 12 }), apoioDano({}));
});

test('Pontos do Domador ganham a % de classe por nível (4% na stat da classe, 2% nas outras), linear', () => {
  const pts = { hp: 150, def: 10, atk: 30, atkElemental: 20 }; // VIT 10, FOR 10, MEN 10
  // Nv. 1: sem crescimento, valor plano.
  for (const c of ['guerreiro', 'tanque', 'suporte', 'mago', 'assassino']) assert.deepEqual(escalarAtributosDomadorMini(pts, 1, c), pts);
  // Nv. 50: ×(1 + 0,04 × 49) = ×2,96 na stat da classe; ×(1 + 0,02 × 49) = ×1,98 nas demais.
  assert.deepEqual(escalarAtributosDomadorMini(pts, 50, 'guerreiro'), { hp: 297, def: 20, atk: 89, atkElemental: 59 });
  assert.deepEqual(escalarAtributosDomadorMini(pts, 50, 'tanque'), { hp: 297, def: 30, atk: 59, atkElemental: 40 });
  assert.deepEqual(escalarAtributosDomadorMini(pts, 50, 'suporte'), { hp: 444, def: 20, atk: 59, atkElemental: 40 });
  assert.deepEqual(escalarAtributosDomadorMini(pts, 50, 'mago'), { hp: 297, def: 20, atk: 59, atkElemental: 40 });
  // Sem pontos, nada muda.
  assert.deepEqual(escalarAtributosDomadorMini({ hp: 0, def: 0, atk: 0, atkElemental: 0 }, 80, 'guerreiro'), { hp: 0, def: 0, atk: 0, atkElemental: 0 });

  // Na unidade: Guerreiro Nv. 50 com FOR 10 ganha +89 ATK, inimigo não ganha nada.
  const s = criarSave({ for: 10, vit: 10 });
  const g = (attr, lado = 'a') => criarUnidade({ id: 'g', especie: 'Gotalume', classe: 'guerreiro', nivel: 50, lado, curvaNivelMiniPiloto: true, baseClasseMini: true, atributosDomadorMini: bonusAtributosDomadorMini(attr) });
  const sem = g(criarSave()), com = g(s);
  assert.deepEqual([com.hpMax - sem.hpMax, com.atk - sem.atk, com.def - sem.def], [297, 89, 20]);
  assert.equal(com.atkForMini, 89);
  assert.deepEqual(g(s, 'i'), g(criarSave(), 'i'));
});
