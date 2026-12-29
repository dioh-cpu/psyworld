import test from 'node:test'; import assert from 'node:assert/strict';
import { poolBanner } from './regiao1-exp-regras.js';
import { consultarEvolucaoForma, FRAGMENTOS_SONHO_CFG } from './regiao1-regras-sonho.js';
test('das linhas iniciais, só a forma final T5 entra no banner permanente', () => {
  const pool = poolBanner();
  const fora = pool.filter((p) => ['Brasinha', 'Ignavor', 'Gotalume', 'Vaelith', 'Sementil', 'Brotavel'].includes(p.especie));
  assert.equal(fora.length, 0);
  const finais = pool.filter((p) => ['Ignaraz', 'Vaelirion', 'Florivel'].includes(p.especie));
  assert.equal(finais.length, 3); for (const p of finais) assert.equal(p.tier, 5);
});
test('evolução exige nível 41 (2ª forma) e nível 81 (3ª forma / T5 dos iniciais)', () => {
  assert.equal(FRAGMENTOS_SONHO_CFG.nivelPorFase[2], 41);
  assert.equal(FRAGMENTOS_SONHO_CFG.nivelPorFase[3], 81);
  assert.equal(FRAGMENTOS_SONHO_CFG.nivelIniciaisPorFase[3], 81);
  const mk = (especie, nivel) => ({ idle: { equipe: [{ uid: 'x', especie, nivel, tier: 4, estrelas: 1 }] } });
  const c40 = consultarEvolucaoForma(mk('Brasinha', 40), 0), c41 = consultarEvolucaoForma(mk('Brasinha', 41), 0);
  assert.equal(c40.faltaNivel, 1); assert.equal(c40.podeEvoluir, false); assert.match(c40.motivo, /nível 41/);
  assert.equal(c41.faltaNivel, 0);
  const c80 = consultarEvolucaoForma(mk('Ignavor', 80), 0), c81 = consultarEvolucaoForma(mk('Ignavor', 81), 0);
  assert.equal(c80.faltaNivel, 1); assert.equal(c80.podeEvoluir, false); assert.match(c80.motivo, /nível 81/);
  assert.equal(c81.faltaNivel, 0);
});
import { invocar, expDe, T5_BANNER } from './regiao1-exp-regras.js';
test('garantias do banner: 10 → T3, 30 → T4, 50 → T5 (um dos 3 finais iniciais)', () => {
  const s = { idle: { equipe: [] } }; const e = expDe(s); e.tickets = 100; e.gratis = { saldo: 0, dia: 1e9 };
  const tiers = []; for (let i = 0; i < 50; i++) tiers.push(invocar(s, () => 0.01).tier); // 0.01 = sempre comum no sorteio
  assert.equal(tiers[9], 3); assert.equal(tiers[29], 4); assert.equal(tiers[49], 5);
  assert.ok(T5_BANNER.includes(s.idle.equipe[49].especie));
  assert.equal(tiers.filter((t) => t === 1).length, 45); // garantias nas invocações 10, 20, 30 (T4), 40 e 50 (T5)
});
test('N528: pulls/garantias corrompidos não quebram nem inflam o banner permanente', () => {
  // garantias string lançava TypeError em sortearPermanente (gar.rara = ... sobre string)
  const s1 = { idle: { equipe: [] } }; const e1 = expDe(s1); e1.tickets = 1; e1.gratis = { saldo: 0, dia: 1e9 }; s1.idle.exp.garantias = 'x';
  assert.equal(invocar(s1, () => 0.01).ok, true);
  assert.deepEqual(expDe(s1).garantias, { rara: 1, epica: 1, lendaria: 1 });
  // lendaria '5' concatenava para '51' e garantia um T5 numa rolagem comum
  const s2 = { idle: { equipe: [] } }; const e2 = expDe(s2); e2.tickets = 1; e2.gratis = { saldo: 0, dia: 1e9 }; s2.idle.exp.garantias = { rara: 0, epica: 0, lendaria: '5' };
  assert.equal(invocar(s2, () => 0.01).tier, 1);
  assert.equal(expDe(s2).garantias.lendaria, 6);
  // pulls string concatenava ('5' + 1 = '51')
  const s3 = { idle: { equipe: [] } }; const e3 = expDe(s3); e3.tickets = 1; e3.gratis = { saldo: 0, dia: 1e9 }; s3.idle.exp.pulls = '5';
  invocar(s3, () => 0.01);
  assert.equal(expDe(s3).pulls, 6);
  // válido passa intacto
  const s4 = { idle: { exp: { pulls: 7, garantias: { rara: 2, epica: 3, lendaria: 4 } }, equipe: [] } };
  const e4 = expDe(s4); assert.equal(e4.pulls, 7); assert.deepEqual(e4.garantias, { rara: 2, epica: 3, lendaria: 4 });
});
test('taxas do Permanente: limiares 66/88/95, T5 a partir de 95% da rolagem, sem incluir pity', () => {
  for (const [rolagem, tier] of [[0, 1], [0.659999, 1], [0.66, 3], [0.879999, 3], [0.88, 4], [0.949999, 4], [0.95, 5], [0.999999, 5]]) {
    const s = { idle: { equipe: [] } }; const e = expDe(s); e.tickets = 1; e.gratis = { saldo: 0, dia: 1e9 };
    const fila = [rolagem, 0.5, 0.5];
    assert.equal(invocar(s, () => fila.shift()).tier, tier, String(rolagem));
  }
});

test('banner permanente inclui as três formas das linhagens dos Reinos 03–12, exceto luz e trevas', async () => {
  const { LINHAS_REINOS, ELEMENTO_DA_ESPECIE } = await import('../species.js');
  const pool = poolBanner();
  const p = new Map(pool.map((x) => [x.especie, x]));
  assert.equal(pool.length, p.size);
  let conferidas = 0;
  for (const l of LINHAS_REINOS) for (const esp of [l.inicial, l.atual, l.evolucao]) {
    const el = ELEMENTO_DA_ESPECIE[esp];
    if (['luz', 'trevas', 'sombra'].includes(el)) { assert.equal(p.has(esp), false, esp); continue; }
    assert.ok(p.has(esp), esp); conferidas += 1;
  }
  assert.ok(conferidas >= 120);
  assert.equal(pool.filter((x) => x.tier === 5).length, 3);
  assert.equal(p.get('Peninha').tier, 1); assert.equal(p.get('Penacrista').tier, 3); assert.equal(p.get('Penarubra').tier, 4);
});
