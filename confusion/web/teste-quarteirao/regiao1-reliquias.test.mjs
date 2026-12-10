import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONJUNTOS_RELIQUIAS,
  CATALOGO_ARMAS_UNICAS,
  SECUNDARIOS_POR_RARIDADE,
  POOL_SECUNDARIOS,
  FAIXAS_SECUNDARIOS,
  reliquiasDe,
  armasUnicasDe,
  nivelMaximoReliquia,
  valorPrincipalNoNivel,
  custoReforcoReliquia,
  concederReliquia,
  reforcarReliquia,
  recalibrarReliquia,
  trancarReliquia,
  desmontarReliquia,
  filtrarReliquias,
  equiparReliquia,
  desequiparTodasReliquias,
  desequiparArmaUnica,
  salvarPredefinicaoReliquias,
  aplicarPredefinicaoReliquias,
  equiparReliquiasRecomendadas,
  criarArmaUnica,
  reforcarArmaUnica,
  equiparArmaUnica,
  calcularBonusEquipamentoOnirico,
  perfilCombateEquipamento,
} from './regiao1-reliquias-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { validateSave } from '../../../api/_lib/confusion-save-lib.js';

const novoSave = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 30_000_000);
  s.idle.equipe = [
    { uid: 'f0', especie: 'Brasinha', nivel: 100, xp: 0, tier: 4, estrelas: 5 },
    { uid: 'w0', especie: 'Gotalume', nivel: 40, xp: 0, tier: 4, estrelas: 2 },
  ];
  return s;
};

test('Relíquias: teto por raridade (10/20/30/50/80/200), Gold obrigatório, lendária +80 exata, recalibração nv.100, trancar e desmontar', () => {
  assert.equal(Object.keys(CONJUNTOS_RELIQUIAS).length, 14);
  // Teto de reforço por raridade: mítica vai até +200 (set Zenith, decisão do João 2026-12-07).
  assert.deepEqual(['comum', 'incomum', 'rara', 'epica', 'lendaria', 'mitica'].map(nivelMaximoReliquia), [10, 20, 30, 50, 80, 200]);
  assert.equal(valorPrincipalNoNivel('ataque_pct', 'lendaria', 80), 0.14309568);
  assert.equal(valorPrincipalNoNivel('critico', 'lendaria', 80), 0.1192464);
  assert.equal(valorPrincipalNoNivel('velocidade', 'lendaria', 80), 11.92464);
  assert.equal(valorPrincipalNoNivel('roubo_vida', 'lendaria', 80), 0.04769856);
  assert.equal(SECUNDARIOS_POR_RARIDADE.comum, 2);
  assert.equal(SECUNDARIOS_POR_RARIDADE.lendaria, 8);

  const s = novoSave();
  s.recompensas.gold = 100_000_000;
  reliquiasDe(s).poReforco = 50_000;

  const rCom = concederReliquia(s, { parte: 'coroa', elemento: 'fogo', raridade: 'comum', conjunto: 'furia' }).reliquia;
  assert.equal(rCom.principal.attr, 'vida_flat');
  assert.equal(rCom.secundarios.length, 2);
  // O comum começa com dois secundários; teto do comum = +10
  for (let k = 0; k < 10; k++) assert.equal(reforcarReliquia(s, rCom.id).ok, true);
  assert.equal(rCom.reforco, 10);
  assert.equal(reforcarReliquia(s, rCom.id).jaMaximo, true);

  const rLen = concederReliquia(s, { parte: 'anel', elemento: 'fogo', raridade: 'lendaria', conjunto: 'furia', principalAttr: 'ataque_pct' }).reliquia;
  assert.equal(rLen.secundarios.length, 8);
  for (let k = 0; k < 80; k++) assert.equal(reforcarReliquia(s, rLen.id).ok, true);
  assert.equal(rLen.reforco, 80);
  assert.equal(rLen.principal.valor, 0.14309568);
  assert.equal(reforcarReliquia(s, rLen.id).jaMaximo, true);

  // Recalibrar bloqueado abaixo do nível 100; liberado em nível 100
  assert.equal(recalibrarReliquia(s, rLen.id, 0, 'w0').ok, false);
  const antAttr = rLen.secundarios[0].attr;
  const rec = recalibrarReliquia(s, rLen.id, 0, 'f0');
  assert.equal(rec.ok, true);
  assert.notEqual(rec.novo.attr, antAttr);

  // Trancar impede desmonte; destrancar permite desmontar por ouro
  assert.equal(trancarReliquia(s, rCom.id, true).trancada, true);
  assert.equal(desmontarReliquia(s, rCom.id).ok, false);
  trancarReliquia(s, rCom.id, false);
  const ouroAntes = s.recompensas.gold;
  const des = desmontarReliquia(s, rCom.id);
  assert.equal(des.ok, true);
  assert.equal(s.recompensas.gold, ouroAntes + des.ouroGanho);
  assert.equal(des.removida.id, rCom.id);
  assert.deepEqual(reliquiasDe(s).bolsa.map((r) => r.id), [rLen.id]);
});

test('Relíquias: só equipa no mesmo elemento, bolsa 200 vagas, filtros, predefinições e combina equipamento sem teto geral', () => {
  const s = novoSave();
  // Enche 4 relíquias de fogo lendárias +15 conjunto Fúria (pior caso máximo)
  s.recompensas.gold = 500_000;
  reliquiasDe(s).poReforco = 50_000;
  armasUnicasDe(s);

  const pSlots = [
    ['coroa', 'vida_flat'],
    ['amuleto', 'ataque_flat'],
    ['anel', 'ataque_pct'],
    ['talisma', 'velocidade'],
  ];
  for (const [parte, principalAttr] of pSlots) {
    const rel = concederReliquia(s, { parte, elemento: 'fogo', raridade: 'lendaria', conjunto: 'furia', principalAttr, rng: () => 0.99 }).reliquia;
    for (let i = 0; i < 15; i++) reforcarReliquia(s, rel.id, { rng: () => 0.99 });
    // Recusa equipar em água ('w0'); aceita em fogo ('f0')
    assert.equal(equiparReliquia(s, 'w0', rel.id).elementoIncompativel, true);
    assert.equal(equiparReliquia(s, 'f0', rel.id).ok, true);
  }

  // Salva e reaplica predefinição
  assert.equal(salvarPredefinicaoReliquias(s, 'f0', 'chefes').ok, true);
  assert.equal(aplicarPredefinicaoReliquias(s, 'f0', 'chefes').equipadas.length, 4);
  assert.equal(filtrarReliquias(s, { elemento: 'fogo', raridade: 'lendaria' }).length, 4);

  // Arma única das 10 linhagens iniciais/Halloween + desbloqueio/criação e reforço +5
  for (const slug of ['noctarn', 'ignavor', 'vaelith', 'brotavel', 'solarin', 'abobrisco', 'velalume', 'mortalio', 'vitrarco', 'abyssar']) {
    assert.ok(CATALOGO_ARMAS_UNICAS[slug], `Faltando arma única de ${slug}`);
  }
  s.idle.armasUnicas.fragmentos.ignavor = 20;
  // f0 está em nível 100 -> cria grátis pelo marco de nível 100 e depois reforça até +5
  const cr = criarArmaUnica(s, 'Brasinha');
  assert.equal(cr.ok, true);
  assert.equal(cr.estado.viaNivel100, true);
  for (let i = 0; i < 5; i++) assert.equal(reforcarArmaUnica(s, 'Ignavor').ok, true);
  assert.equal(equiparArmaUnica(s, 'f0').ok, true);
  assert.equal(equiparArmaUnica(s, 'w0', 'Ignavor').ok, false);

  // O equipamento tem sua força integral, incluindo o conjunto e a arma única.
  const bonusMax = calcularBonusEquipamentoOnirico(s, 'f0');
  assert.equal(bonusMax.ganhoPoderFinal, bonusMax.ganhoPoderBruto);
  assert.equal(bonusMax.fatorTeto, 1);
  assert.equal(bonusMax.fatorTetoAplicado, false);
  assert.equal(bonusMax.conjuntosAtivos[0].pecas, 4);
  assert.equal(bonusMax.armaUnica.reforco, 5);

  // Bolsa tem teto de 200 vagas
  while (s.idle.reliquias.bolsa.length < 200) {
    assert.equal(concederReliquia(s, { parte: 'coroa', elemento: 'agua', raridade: 'comum' }).ok, true);
  }
  assert.equal(concederReliquia(s, { parte: 'coroa', elemento: 'agua', raridade: 'comum' }).lotada, true);
  assert.equal(equiparReliquiasRecomendadas(s, 'w0').equipadas.length > 0, true);

  // Round-trip em save e nuvem com 200 relíquias
  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(rec.idle.reliquias.bolsa.length, 200);
  assert.equal(rec.idle.armasUnicas.possuidas.ignavor.reforco, 5);
  const val = validateSave({ game: 'confusion-waves', regiao1: JSON.parse(serializarEstado(rec)), conta: rec.conta });
  assert.equal(val.ok, true);
});

test('Relíquias: flats escalam pelo nível/statsBase e crítico entra no ganhoPoder', () => {
  const s = novoSave();
  s.recompensas.gold = 200_000;
  reliquiasDe(s).poReforco = 10_000;

  const coroa = concederReliquia(s, { parte: 'coroa', elemento: 'agua', raridade: 'lendaria', conjunto: 'vigor', principalAttr: 'vida_flat', rng: () => 0.1 }).reliquia;
  const amuleto = concederReliquia(s, { parte: 'amuleto', elemento: 'agua', raridade: 'lendaria', conjunto: 'furia', principalAttr: 'ataque_flat', rng: () => 0.1 }).reliquia;
  for (let i = 0; i < 15; i++) {
    reforcarReliquia(s, coroa.id, { rng: () => 0.1 });
    reforcarReliquia(s, amuleto.id, { rng: () => 0.1 });
  }
  equiparReliquia(s, 'w0', coroa.id);
  equiparReliquia(s, 'w0', amuleto.id);

  // w0 é Nv.40: flats precisam ficar bem abaixo do valor bruto de Nv.100 (260 HP / 60 ATQ)
  const bNv40 = calcularBonusEquipamentoOnirico(s, 'w0');
  assert.ok(bNv40.atributos.vida_flat < 140 && bNv40.atributos.ataque_flat < 35);

  const bNv100 = calcularBonusEquipamentoOnirico(s, { uid: 'w0', especie: 'Gotalume', nivel: 100 });
  assert.ok(bNv100.atributos.vida_flat > bNv40.atributos.vida_flat);
  assert.ok(bNv100.atributos.ataque_flat > bNv40.atributos.ataque_flat);

  // Crítico aumenta ganhoPoderBruto mesmo sem mexer em ataque_pct
  const bSemCrit = calcularBonusEquipamentoOnirico(s, { uid: 'sem_crit', especie: 'Gotalume', nivel: 100 });
  const rCrit = concederReliquia(s, { parte: 'anel', elemento: 'agua', raridade: 'lendaria', conjunto: 'precisao', principalAttr: 'critico', rng: () => 0.9 }).reliquia;
  for (let i = 0; i < 15; i++) reforcarReliquia(s, rCrit.id, { rng: () => 0.9 });
  s.idle.equipe.push({ uid: 'c1', especie: 'Gotalume', nivel: 100, xp: 0, tier: 4, estrelas: 2 });
  equiparReliquia(s, 'c1', rCrit.id);
  const bComCrit = calcularBonusEquipamentoOnirico(s, 'c1');
  assert.ok(bComCrit.ganhoPoderBruto > bSemCrit.ganhoPoderBruto);
});

test('Relíquias, Essências e Fragmentos: guia 4 espaços + Arma Única e mapa "Onde conseguir"', async () => {
  const { GUIA_SISTEMA_RELIQUIAS, ONDE_CONSEGUIR_RELIQUIAS, fontesDeReliquia } = await import('./regiao1-reliquias-regras.js');
  const { ONDE_CONSEGUIR_ESSENCIAS, ONDE_CONSEGUIR_FRAGMENTOS } = await import('./regiao1-regras-sonho.js');
  assert.equal(GUIA_SISTEMA_RELIQUIAS.espacosReliquias, 4);
  assert.equal(GUIA_SISTEMA_RELIQUIAS.espacosArmaUnica, 1);
  assert.equal(Object.keys(ONDE_CONSEGUIR_RELIQUIAS.conjuntos).length, 14);
  assert.ok(ONDE_CONSEGUIR_RELIQUIAS.conjuntos['zenith-fairy-queen']);
  assert.equal(Object.keys(ONDE_CONSEGUIR_RELIQUIAS.partes).length, 4);
  assert.ok(fontesDeReliquia('furia').length >= 2);
  assert.ok(fontesDeReliquia('armaUnica').length >= 2);
  assert.equal(Object.keys(ONDE_CONSEGUIR_ESSENCIAS).length, 9);
  assert.equal(Object.keys(ONDE_CONSEGUIR_FRAGMENTOS).length, 19);
});

test('Raridades acumulam 20/30/40/50/60% e primeiros 5 reforços usam ouro, sem pó', () => {
  const raridades = ['comum', 'incomum', 'rara', 'epica', 'lendaria', 'mitica'];
  const fatores = [1.2, 1.3, 1.4, 1.5, 1.6];
  assert.equal(custoReforcoReliquia(0, 'comum').ouro, 500);
  assert.equal(custoReforcoReliquia(1, 'comum').ouro, 550);
  assert.equal(custoReforcoReliquia(2, 'incomum').ouro, 726);
  for (const attr of ['vida_flat', 'ataque_pct', 'velocidade']) {
    for (let i = 0; i < fatores.length; i++) {
      const baixo = valorPrincipalNoNivel(attr, raridades[i]);
      const alto = valorPrincipalNoNivel(attr, raridades[i + 1]);
      assert.ok(Math.abs(alto / baixo - fatores[i]) < 0.00001);
    }
  }
  const s = novoSave();
  s.recompensas.gold = 5000;
  const rel = concederReliquia(s, { parte: 'coroa', raridade: 'incomum', rng: () => 0.5 }).reliquia;
  const inicial = rel.principal.valor;
  const secundario = rel.secundarios[0].valor;
  for (let i = 1; i <= 5; i++) {
    assert.equal(reforcarReliquia(s, rel.id, { rng: () => 0.5 }).ok, true);
    assert.ok(Math.abs(rel.principal.valor - inicial * (1 + 0.02 * i)) < 1e-7);
    assert.ok(Math.abs(rel.secundarios[0].valor - secundario * (1 + 0.02 * i)) < 1e-7);
  }

  assert.equal(rel.reforco, 5);
  assert.equal(s.recompensas.gold, 1337);
  assert.equal(reliquiasDe(desserializarEstado(serializarEstado(s))).bolsa[0].principal.valor, rel.principal.valor);
});

test('Mítica chega a +200, guarda o nível ao recarregar e paga 200% a mais que Lendária', () => {
  const s = novoSave();
  s.recompensas.gold = 1e12;
  reliquiasDe(s).poReforco = 10000;
  const m = concederReliquia(s, { raridade: 'mitica', parte: 'coroa' }).reliquia;
  assert.equal(custoReforcoReliquia(0, 'mitica').ouro, 3110);
  assert.ok(Math.abs(custoReforcoReliquia(50, 'mitica').ouro - 3 * custoReforcoReliquia(50, 'lendaria').ouro) <= 2);
  m.reforco = 199;
  assert.equal(reforcarReliquia(s, m.id).ok, true);
  assert.equal(m.reforco, 200);
  assert.equal(reforcarReliquia(s, m.id).jaMaximo, true);
  assert.equal(reliquiasDe(desserializarEstado(serializarEstado(s))).bolsa[0].reforco, 200);
});

test('Cada raridade tem seus slots; os dez tipos de bônus podem sair em qualquer slot', () => {
  const s = novoSave();
  assert.equal(POOL_SECUNDARIOS.length, 10);
  for (const [raridade, slots] of Object.entries({ comum: 2, incomum: 3, rara: 4, epica: 6, lendaria: 8, mitica: 10 })) {
    for (const [idx, attr] of POOL_SECUNDARIOS.entries()) {
      const p = concederReliquia(s, { parte: 'coroa', raridade, rng: () => (idx + 0.5) / 10 }).reliquia;
      assert.equal(p.secundarios.length, slots);
      const [min,max] = FAIXAS_SECUNDARIOS[raridade][attr === 'dano_critico' ? 'danoCritico' : 'geral'];
      for (const sec of p.secundarios) {
        assert.equal(sec.attr, attr);
        assert.ok(sec.valor >= min && sec.valor <= max);
      }
    }
  }
});
test('secundários não travam em 20% e dois slots de ataque acima de 20% somam seus valores', () => {
  const s = novoSave();
  s.recompensas.gold = 100000;
  const rel = concederReliquia(s, { parte: 'coroa', raridade: 'mitica', elemento: 'fogo', conjunto: 'furia', rng: () => 0 }).reliquia;
  rel.secundarios = rel.secundarios.map((o,i) => ({attr: i < 2 ? 'ataque_pct' : 'ganho_xp', valor: i < 2 ? 0.199 : 0.13}));
  assert.equal(reforcarReliquia(s, rel.id).ok,true);
  assert.deepEqual(rel.secundarios.slice(0,2).map(a => a.valor),[0.20298,0.20298]);
  assert.equal(equiparReliquia(s,'f0',rel.id).ok,true);
  assert.equal(calcularBonusEquipamentoOnirico(s,'f0').atributos.ataque_pct,0.40596);
});

test('Desequipar tudo limpa só o Onírico selecionado; mantém peças, reforços, trava e conjunto salvo', () => {
  const s = novoSave();
  s.recompensas.gold = 1_000;
  const fogo = ['coroa', 'amuleto', 'anel', 'talisma'].map((parte) =>
    concederReliquia(s, { parte, elemento: 'fogo', raridade: 'comum', conjunto: 'furia' }).reliquia);
  const agua = concederReliquia(s, { parte: 'coroa', elemento: 'agua', raridade: 'comum' }).reliquia;
  fogo.forEach((r) => assert.equal(equiparReliquia(s, 'f0', r.id).ok, true));
  assert.equal(equiparReliquia(s, 'w0', agua.id).ok, true);
  assert.equal(reforcarReliquia(s, fogo[0].id, { rng: () => 0 }).ok, true);
  assert.equal(trancarReliquia(s, fogo[0].id, true).ok, true);
  salvarPredefinicaoReliquias(s, 'f0', 'chefes');

  const bolsaAntes = structuredClone(reliquiasDe(s).bolsa);
  assert.equal(desequiparTodasReliquias(s, 'inexistente').ok, false);
  assert.deepEqual(desequiparTodasReliquias(s, 'f0'), { ok: true, uid: 'f0', quantidade: 4, armaUnica: null });
  assert.equal(desequiparTodasReliquias(s, 'f0').ok, false);
  assert.equal(reliquiasDe(s).equipadas.f0, undefined);
  assert.deepEqual(reliquiasDe(s).equipadas.w0, { coroa: agua.id });
  assert.deepEqual(reliquiasDe(s).bolsa, bolsaAntes);
  const reaberto = desserializarEstado(serializarEstado(s));
  assert.equal(reliquiasDe(reaberto).equipadas.f0, undefined);
  assert.deepEqual(aplicarPredefinicaoReliquias(reaberto, 'f0', 'chefes').equipadas, fogo.map((r) => r.id));
});

test('Arma Única: equipar noutra unidade da mesma linhagem des-equipa a anterior (N1)', () => {
  const s = novoSave();
  s.idle.equipe.push({ uid: 'f1', especie: 'Brasinha', nivel: 100, xp: 0, tier: 4, estrelas: 5 });
  // f0 está em nível 100 -> cria grátis pelo marco de nível 100
  assert.equal(criarArmaUnica(s, 'Brasinha').ok, true);
  assert.equal(equiparArmaUnica(s, 'f0').ok, true);
  assert.equal(armasUnicasDe(s).equipadas.f0, 'ignavor');
  assert.ok(calcularBonusEquipamentoOnirico(s, 'f0').armaUnica, 'f0 deveria ter o bônus da arma');
  // Equipar na segunda unidade da mesma linhagem des-equipa a primeira
  const r2 = equiparArmaUnica(s, 'f1');
  assert.equal(r2.ok, true);
  assert.equal(r2.desequipadaDe, 'f0');
  assert.equal(armasUnicasDe(s).equipadas.f0, undefined);
  assert.equal(armasUnicasDe(s).equipadas.f1, 'ignavor');
  assert.equal(calcularBonusEquipamentoOnirico(s, 'f0').armaUnica, null);
  assert.ok(calcularBonusEquipamentoOnirico(s, 'f1').armaUnica, 'f1 deveria ter o bônus da arma');
  // Voltar para f0 des-equipa f1
  assert.equal(equiparArmaUnica(s, 'f0').desequipadaDe, 'f1');
  assert.equal(armasUnicasDe(s).equipadas.f1, undefined);
  assert.equal(armasUnicasDe(s).equipadas.f0, 'ignavor');
});

test('Arma Única (N6): chave legada com nome da espécie ainda libera a forja grátis', () => {
  const s = novoSave();
  s.idle.armasUnicas.liberadasPorNivel100.Brasinha = true; // save antigo, pré-fix
  // Unidade Nv.100 fora de equipe/banco (consumida em subirEstrela/fusão).
  s.idle.equipe = s.idle.equipe.filter((u) => u.especie !== 'Brasinha');
  s.idle.banco = [];
  const cr = criarArmaUnica(s, 'Brasinha');
  assert.equal(cr.ok, true);
  assert.equal(cr.estado.viaNivel100, true);
  assert.equal(s.idle.armasUnicas.fragmentos.ignavor || 0, 0); // grátis: não gastou fragmentos
});

test('Predefinição de relíquias (N10): retorno verídico, salvar vazio não sobrescreve, desmontar limpa o preset', () => {
  const s = novoSave();
  s.recompensas.gold = 1_000;
  const fogo = ['coroa', 'amuleto', 'anel', 'talisma'].map((parte) =>
    concederReliquia(s, { parte, elemento: 'fogo', raridade: 'comum', conjunto: 'furia' }).reliquia);
  fogo.forEach((r) => assert.equal(equiparReliquia(s, 'f0', r.id).ok, true));

  // Salvar vazio não sobrescreve o preset bom nem cria preset novo.
  assert.equal(salvarPredefinicaoReliquias(s, 'f0', 'chefes').ok, true);
  assert.equal(desequiparTodasReliquias(s, 'f0').ok, true);
  assert.equal(salvarPredefinicaoReliquias(s, 'f0', 'chefes').ok, false);
  assert.deepEqual(Object.keys(reliquiasDe(s).predefinicoes.f0.chefes).sort(), ['amuleto', 'anel', 'coroa', 'talisma']);
  assert.equal(salvarPredefinicaoReliquias(s, 'w0', 'padrao').ok, false);
  assert.equal(reliquiasDe(s).predefinicoes.w0, undefined);

  // Aplicar preset vazio retorna ok:false sem equipar nada.
  reliquiasDe(s).predefinicoes.f0.vazia = {};
  const vazia = aplicarPredefinicaoReliquias(s, 'f0', 'vazia');
  assert.equal(vazia.ok, false);
  assert.deepEqual(vazia.equipadas, []);

  // Slot com relíquia inexistente falha com a lista de falhas; o resto equipa.
  reliquiasDe(s).predefinicoes.f0.chefes.anel = 'rel_inexistente';
  const parcial = aplicarPredefinicaoReliquias(s, 'f0', 'chefes');
  assert.equal(parcial.ok, false);
  assert.equal(parcial.equipadas.length, 3);
  assert.equal(parcial.falhas.length, 1);
  assert.equal(parcial.falhas[0].parte, 'anel');
  assert.equal(parcial.falhas[0].id, 'rel_inexistente');

  // Desmontar limpa a referência pendurada no preset; aplicar volta a dar ok:true.
  reliquiasDe(s).predefinicoes.f0.chefes.anel = fogo[2].id;
  assert.equal(desmontarReliquia(s, fogo[2].id).ok, true);
  assert.equal(reliquiasDe(s).predefinicoes.f0.chefes.anel, undefined);
  const reaplicada = aplicarPredefinicaoReliquias(s, 'f0', 'chefes');
  assert.equal(reaplicada.ok, true);
  assert.equal(reaplicada.equipadas.length, 3);
});

test('Lote Relíquias N9/N270/N387/N395/N418: farmBonus morto, preset des-equipa ausentes, transferência avisada, desequipar tudo inclui Arma Única, id único com seq dessincronizado', () => {
  // N9 — perfilCombateEquipamento não devolve mais o campo morto farmBonus
  const s9 = novoSave();
  assert.equal('farmBonus' in perfilCombateEquipamento(s9, 'f0'), false);

  // N418 — seq dessincronizado não cunha id duplicado (prova da rodada 114)
  const s418 = novoSave();
  const unica418 = concederReliquia(s418, { parte: 'coroa', elemento: 'fogo', raridade: 'comum' }).reliquia;
  assert.equal(unica418.id, 'rel_1');
  reliquiasDe(s418).bolsa[0].id = 'rel_2'; // bolsa=[rel_2], seq volta a 0
  reliquiasDe(s418).seq = 0;
  const segunda418 = concederReliquia(s418, { parte: 'amuleto', elemento: 'fogo', raridade: 'comum' });
  assert.equal(segunda418.ok, true);
  assert.notEqual(segunda418.reliquia.id, 'rel_2');
  assert.equal(new Set(reliquiasDe(s418).bolsa.map((x) => x.id)).size, reliquiasDe(s418).bolsa.length);
  // Caminho normal não muda: seq sincronizado cunha rel_{n+1}
  const terceira418 = concederReliquia(s418, { parte: 'anel', elemento: 'fogo', raridade: 'comum' });
  assert.equal(terceira418.reliquia.id, `rel_${reliquiasDe(s418).seq}`);

  // N270 + N387 — preset parcial des-equipa os ausentes e avisa a transferência
  const s270 = novoSave();
  s270.idle.equipe.push({ uid: 'f1', especie: 'Brasinha', nivel: 100, xp: 0, tier: 4, estrelas: 5 });
  const pecas270 = {};
  for (const parte of ['coroa', 'amuleto', 'anel', 'talisma']) {
    pecas270[parte] = concederReliquia(s270, { parte, elemento: 'fogo', raridade: 'lendaria', conjunto: 'furia' }).reliquia;
    assert.equal(equiparReliquia(s270, 'f0', pecas270[parte].id).ok, true);
  }
  assert.equal(salvarPredefinicaoReliquias(s270, 'f0', 'chefes').ok, true);
  // Preset parcial: só Coroa + Amuleto (Anel e Talismã ficam fora do preset)
  delete reliquiasDe(s270).predefinicoes.f0.chefes.anel;
  delete reliquiasDe(s270).predefinicoes.f0.chefes.talisma;
  const aplicada270 = aplicarPredefinicaoReliquias(s270, 'f0', 'chefes');
  assert.equal(aplicada270.ok, true);
  assert.deepEqual([...aplicada270.desequipadas].sort(), ['anel', 'talisma']);
  assert.deepEqual(Object.keys(reliquiasDe(s270).equipadas.f0).sort(), ['amuleto', 'coroa']);

  // N387 — transferência manual devolve quem era o dono; via preset também
  const manual387 = equiparReliquia(s270, 'f1', pecas270.coroa.id);
  assert.equal(manual387.ok, true);
  assert.equal(manual387.transferidaDe.uid, 'f0');
  assert.equal(manual387.transferidaDe.parte, 'coroa');
  assert.equal(manual387.transferidaDe.especie, 'Brasinha');
  assert.equal(reliquiasDe(s270).equipadas.f0.coroa, undefined);
  reliquiasDe(s270).predefinicoes.f0 = { padrao: { coroa: pecas270.coroa.id } };
  const viaPreset387 = aplicarPredefinicaoReliquias(s270, 'f0', 'padrao');
  assert.equal(viaPreset387.ok, true);
  assert.equal(viaPreset387.transferencias.length, 1);
  assert.equal(viaPreset387.transferencias[0].uid, 'f1');
  assert.equal(reliquiasDe(s270).equipadas.f1.coroa, undefined);
  // Sem transferência, o campo vem vazio (não undefined)
  const semTransferencia387 = equiparReliquia(s270, 'f0', pecas270.amuleto.id);
  assert.equal(semTransferencia387.transferidaDe, null);

  // N395 — "Desequipar tudo" inclui a Arma Única; desequiparArmaUnica existe
  const s395 = novoSave();
  const criada395 = criarArmaUnica(s395, 'Brasinha');
  assert.equal(criada395.ok, true);
  assert.equal(equiparArmaUnica(s395, 'f0').ok, true);
  const tudo395 = desequiparTodasReliquias(s395, 'f0');
  assert.equal(tudo395.ok, true);
  assert.equal(tudo395.quantidade, 0);
  assert.equal(tudo395.armaUnica, 'ignavor');
  assert.equal(armasUnicasDe(s395).equipadas.f0, undefined);
  // Caso misto: 2 relíquias + Arma Única
  const s395b = novoSave();
  for (const parte of ['coroa', 'amuleto']) {
    const rel = concederReliquia(s395b, { parte, elemento: 'fogo', raridade: 'lendaria', conjunto: 'furia' }).reliquia;
    assert.equal(equiparReliquia(s395b, 'f0', rel.id).ok, true);
  }
  assert.equal(criarArmaUnica(s395b, 'Brasinha').ok, true);
  assert.equal(equiparArmaUnica(s395b, 'f0').ok, true);
  const tudo395b = desequiparTodasReliquias(s395b, 'f0');
  assert.equal(tudo395b.ok, true);
  assert.equal(tudo395b.quantidade, 2);
  assert.equal(tudo395b.armaUnica, 'ignavor');
  assert.equal(armasUnicasDe(s395b).equipadas.f0, undefined);
  assert.equal(reliquiasDe(s395b).equipadas.f0, undefined);
  // desequiparArmaUnica direto
  assert.equal(equiparArmaUnica(s395b, 'f0').ok, true);
  const soArma395 = desequiparArmaUnica(s395b, 'f0');
  assert.equal(soArma395.ok, true);
  assert.equal(soArma395.linhagem, 'ignavor');
  assert.equal(desequiparArmaUnica(s395b, 'f0').ok, false);
});


test('Talismãs Raro e Épico preservam faixas iniciais, mas crescem além delas sem travar no antigo teto', async () => {
  const {planoReforco, reforcarReliquiaLote}=await import('./regiao1-reforco-lote.js');
  for (const raridade of ['rara','epica']) {
    const s=novoSave();
    s.recompensas.gold=1e12;
    const a=concederReliquia(s,{parte:'talisma',raridade,principalAttr:'velocidade',rng:()=>.599}).reliquia;
    const b=structuredClone(s);
    const inicial=a.secundarios[0].valor;
    const qtd=10, p=planoReforco(s,a.id,qtd);
    const novo=reforcarReliquiaLote(s,a.id,qtd);
    for(let i=0;i<qtd;i++) assert.equal(reforcarReliquia(b,a.id).ok,true);
    assert.ok(p.ok && novo.ok);
    assert.equal(novo.ouro,p.ouro);
    assert.equal(s.recompensas.gold,1e12-p.ouro);
    assert.equal(s.recompensas.gold,b.recompensas.gold);
    assert.equal(novo.depois.principal.valor,valorPrincipalNoNivel('velocidade',raridade,10));
    assert.deepEqual(novo.depois.secundarios,b.idle.reliquias.bolsa.at(-1).secundarios);
    assert.ok(novo.depois.secundarios[0].valor>FAIXAS_SECUNDARIOS[raridade].danoCritico[1]);
    assert.ok(Math.abs(novo.depois.secundarios[0].valor-inicial*1.2)<1e-7);
  }
});

test('Relíquia legada preserva secundário v2 acima do teto antigo ao carregar e reforçar', () => {
  const s=novoSave();s.recompensas.gold=1e12;
  const item=concederReliquia(s,{parte:'talisma',raridade:'mitica',rng:()=>.1}).reliquia;
  item.reforco=70;
  item.secundarios[0]={attr:'vida_pct',valor:.35};
  item.secundarios[1]={attr:'dano_critico',valor:1.28};
  const valores=item.secundarios.map(x=>x.valor);
  const recarregado=desserializarEstado(serializarEstado(s));
  const rec=reliquiasDe(recarregado).bolsa.at(-1);
  assert.deepEqual(rec.secundarios.map(x=>x.valor),valores);
  assert.ok(reforcarReliquia(recarregado,rec.id).ok);
  const fator=(1+.02*71)/(1+.02*70);
  for (let i=0;i<valores.length;i++) {
    assert.ok(rec.secundarios[i].valor>valores[i]);
    assert.ok(Math.abs(rec.secundarios[i].valor-valores[i]*fator)<1e-8);
  }
});

test('Mítica +200 mantém ganho de slot acima de 20% e dano crítico acima da faixa; limite do nível permanece', () => {
  const s=novoSave();s.recompensas.gold=1e14;
  const a=concederReliquia(s,{parte:'talisma',raridade:'mitica',rng:()=>.999}).reliquia;
  const b=concederReliquia(s,{parte:'coroa',raridade:'mitica',rng:()=>.599}).reliquia;
  const v0=a.secundarios[0].valor,d0=b.secundarios[0].valor;
  for(let i=0;i<200;i++) {
    assert.ok(reforcarReliquia(s,a.id).ok);
    assert.ok(reforcarReliquia(s,b.id).ok);
  }
  assert.equal(a.reforco,200);
  assert.equal(b.reforco,200);
  assert.ok(a.secundarios[0].valor>.20 && Math.abs(a.secundarios[0].valor-v0*5)<1e-6);
  assert.ok(b.secundarios[0].valor>1 && Math.abs(b.secundarios[0].valor-d0*5)<1e-6);
  const antes=s.recompensas.gold;
  assert.equal(reforcarReliquia(s,a.id).jaMaximo,true);
  assert.equal(s.recompensas.gold,antes);
});
