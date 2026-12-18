// Decisão do usuário (18/12/2026): a fusão da Lab volta a ser por tier e
// elemento em comum, sem exigir raça. Custos e chances não mudam.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fundir, planoFusao, temIngredientesFusao, custoFusao, fusaoPorTierNaLab, elementosFusao } from './regiao1-fusao-regras.js';
import { renderFusao, tratarCliqueTorreEstrelas } from './regiao1-torre-estrelas-ui.js';

const copia = (especie, tier, uid) => ({ especie, tier, uid, estrelas: 1, nivel: 1 });
// Um Onírico fixo na formação ativa: sem ele, a formação vazia puxa o primeiro da equipe.
const saveCom = (...equipe) => ({ idle: { equipe: [{ especie: 'Ignavor', tier: 1, uid: 'ativo', estrelas: 1, nivel: 1 }, ...equipe], formacao: ['ativo', null, null, null] }, recompensas: { gold: 5000000 } });
const urlLab = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html';
const tierEl = { mesmoTier: true };
const fogoT1 = () => [copia('Cerifogo', 1, 'a'), copia('Âmbarasa', 1, 'b'), copia('Peninha', 1, 'c'), copia('Cindrinha', 1, 'd')];

function naLab(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'location');
  t.after(() => original ? Object.defineProperty(globalThis, 'location', original) : delete globalThis.location);
  globalThis.location = new URL(urlLab + '?mapa=C0');
}

test('a Lab usa tier + elemento em comum; outras rotas ficam como estão', () => {
  for (const busca of ['', '?mapa=C0', '?mapa=C0&testeLocal=1']) assert.deepEqual(fusaoPorTierNaLab(new URL(urlLab + busca)), tierEl);
  assert.deepEqual(fusaoPorTierNaLab(new URL('https://dioh-cpu.github.io/psyworld/jogar')), {});
});

test('quatro do mesmo tier com um elemento em comum fundem, sem exigir raça', () => {
  const eq = fogoT1();
  const plano = planoFusao(eq, tierEl);
  assert.equal(plano?.elemento, 'fogo');
  assert.equal(plano.raca, undefined);
  assert.equal(plano.tierBase, 1);
  assert.equal(plano.custo, custoFusao(1));
  assert.equal(plano.chanceT5, 0, 'só quatro T4 têm chance de T5, como hoje');
  assert.ok(plano.candidatosBase.every((n) => elementosFusao(n).includes('fogo')));
});

test('tier diferente ou sem elemento em comum não fundem', () => {
  assert.equal(planoFusao([...fogoT1().slice(0, 3), copia('Penacrista', 3, 'e')], tierEl), null);
  assert.equal(planoFusao([...fogoT1().slice(0, 3), copia('Gotalume', 1, 'e')], tierEl), null);
});

test('quatro T4 com elemento em comum mantêm os 2% de T5', () => {
  const t4 = [copia('Penarubra', 4, 'a'), copia('Cindrário', 4, 'b'), copia('Vermelíneo', 4, 'c'), copia('Brasamalho', 4, 'd')];
  assert.equal(planoFusao(t4, tierEl).chanceT5, 0.02);
});

test('fundir aplica a regra e explica o motivo quando falha', () => {
  const s = saveCom(...fogoT1(), copia('Penacrista', 3, 'e'));
  assert.equal(temIngredientesFusao(saveCom(...fogoT1().slice(0, 3), copia('Penacrista', 3, 'e')), tierEl), false);
  assert.equal(temIngredientesFusao(s, tierEl), true);
  const falha = fundir(structuredClone(s), ['a', 'b', 'c', 'e'], () => 0.5, 1, tierEl);
  assert.equal(falha.ok, false);
  assert.match(falha.motivo, /mesmo tier e ter um elemento em comum/);
  const r = fundir(s, ['a', 'b', 'c', 'd'], () => 0.5, 1, tierEl);
  assert.equal(r.ok, true);
  assert.equal(r.elemento, 'fogo');
  assert.equal(r.onirico.tier, 1);
});

test('tela de Fusão da Lab mostra filtro de elemento e aceita Oníricos sem raça catalogada', (t) => {
  naLab(t);
  const s = saveCom(...fogoT1(), copia('Penacrista', 3, 'e'), copia('Gotalume', 1, 'f'));
  const st = {};
  const ctx = { save: s, st, render() {}, salvar() {}, mostrarToast() {} };
  for (const uid of ['a', 'b', 'c', 'd']) tratarCliqueTorreEstrelas({ fusItem: uid }, ctx);
  assert.deepEqual(st.fusIds, ['a', 'b', 'c', 'd']);
  st.fusIds = ['a', 'b', 'c'];
  const html = renderFusao(s, st);
  assert.match(html, /data-fus-filtro="elemento"/);
  assert.doesNotMatch(html, /data-fus-filtro="raca"/);
  assert.match(html, /do mesmo tier e com um elemento em comum/);
  assert.doesNotMatch(html, /Raça ainda não catalogada|mesma raça/);
  assert.match(html, /Tier diferente dos espaços preenchidos/);
  assert.match(html, /Sem elemento em comum com os espaços preenchidos/);
});

test('Onírico com 2 elementos conta para os dois (Planta/Veneno entra com 3 Planta ou 3 Veneno)', () => {
  const duplo = copia('Musguito', 1, 'x'); // veneno/planta
  const comPlantas = [duplo, copia('Mentinho', 1, 'p1'), copia('Mentinho', 1, 'p2'), copia('Mentinho', 1, 'p3')];
  const comVenenos = [duplo, copia('Peçonhito', 1, 'v1'), copia('Peçonhito', 1, 'v2'), copia('Cervomusgo', 1, 'v3')];
  assert.equal(planoFusao(comPlantas, tierEl)?.elemento, 'planta');
  assert.equal(planoFusao(comVenenos, tierEl)?.elemento, 'veneno');
  assert.equal(planoFusao([duplo, copia('Mentinho', 1, 'p1'), copia('Peçonhito', 1, 'v1'), copia('Mentinho', 1, 'p2')], tierEl), null,
    'o elemento em comum precisa estar nos quatro');
});
