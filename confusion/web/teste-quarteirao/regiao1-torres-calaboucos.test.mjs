import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TORRES_CFG,
  TORRES_ELEMENTAIS_CATALOGO,
  TORRES_UNICAS_CATALOGO,
  nivelAndarTorreElemental,
  nivelAndarTorreUnica,
  energiaDe,
  saldoEssencia,
  iniciarAndarTorreElemental,
  concluirAndarTorreElemental,
  concluirAndarTorreSazonal,
  iniciarAndarTorreSazonal,
  comprarTicketTorre,
  podeFazerTorreUnicaHoje,
  saldoTicketTorre,
  concluirTreinoDiarioTorre,
  usosRestantesTreinoTorre,
  iniciarAndarTorreUnica,
  concluirAndarTorreUnica,
  trocarPoUnicoPorFragmento,
  resgatarEscolhaFragmentoUnico,
} from './regiao1-torres-regras.js';
import {
  CALABOUCOS_CATALOGO,
  pesosRaridadePorNivel,
  energiaCalabouco,
  iniciarCalaboucoNivel,
  concluirCalaboucoNivel,
  batalhaRapidaCalabouco,
  calaboucosDe,
  invocarReliquiaCalabouco,
} from './regiao1-calaboucos-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { validateSave } from '../../../api/_lib/confusion-save-lib.js';

const novoSave = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 20_000_000);
  s.idle.equipe = [
    { uid: 'u0', especie: 'Brasinha', nivel: 50, xp: 0, tier: 4, estrelas: 2 },
    { uid: 'u1', especie: 'Mortalio', nivel: 50, xp: 0, tier: 4, estrelas: 2 },
  ];
  return s;
};

test('Torres Elementais: 9 torres × 100 andares cobrindo os 18 elementos (sem Normal), níveis, 1ª vitória única e treino 3×/dia só Essências', async () => {
  const { ELEMENTOS_TORRES_CALABOUCOS, MAPA_DROP_FRAGMENTOS_SONHO } = await import('./regiao1-regras-sonho.js');
  assert.equal(TORRES_ELEMENTAIS_CATALOGO.length, 9);
  assert.equal(CALABOUCOS_CATALOGO.length, 9);
  const cobTorres = new Set(TORRES_ELEMENTAIS_CATALOGO.flatMap((t) => t.elementos));
  const cobCal = new Set(CALABOUCOS_CATALOGO.flatMap((c) => c.elementos));
  for (const el of ELEMENTOS_TORRES_CALABOUCOS) {
    assert.ok(cobTorres.has(el), `Falta elemento ${el} nas Torres Elementais`);
    assert.ok(cobCal.has(el), `Falta elemento ${el} nos Calabouços`);
  }
  assert.equal(cobTorres.has('neutro'), false);
  assert.equal(cobCal.has('neutro'), false);
  assert.equal(Object.keys(MAPA_DROP_FRAGMENTOS_SONHO).length, 19);
  for (const t of TORRES_ELEMENTAIS_CATALOGO) {
    assert.equal(t.andares.length, 100);
    assert.equal(t.andares[9].chefe, true);
    assert.equal(t.andares[99].chefe, true);
  }
  assert.equal(nivelAndarTorreElemental(1), 5);
  assert.equal(nivelAndarTorreElemental(100), Math.round(5 + 99 * 1.95));

  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 4: true } };
  const t0 = 86_400_000 * 50;
  // Bloqueio em fila
  assert.equal(iniciarAndarTorreElemental(s, 'chama', 2, { agoraMs: t0 }).ok, false);

  const ini1 = iniciarAndarTorreElemental(s, 'chama', 1, { agoraMs: t0, batalhaId: 'te_1' });
  assert.equal(ini1.ok, true);
  const fim1 = concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te_1', agoraMs: t0 });
  assert.equal(fim1.ok, true);
  assert.equal(fim1.primeiraVitoria, true);
  assert.equal(fim1.premios.diamantes, 10);
  assert.equal(fim1.premios.ouro, 360);
  assert.equal(saldoEssencia(s, 'fogo', 'menor'), 3);

  // Mesma batalhaId não paga novamente
  assert.equal(concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te_1' }).jaPago, true);

  // Repetição paga só ouro base (sem diamantes/essência de 1ª vitória)
  const rep = concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te_1_rep' });
  assert.equal(rep.primeiraVitoria, false);
  assert.equal(rep.premios.diamantes, 0);

  // Treino diário: máximo 3×/dia e dá apenas Essências
  const diamAntes = s.recompensas.diamantes;
  const goldAntes = s.recompensas.gold;
  for (let k = 1; k <= 3; k++) {
    const tr = concluirTreinoDiarioTorre(s, 'chama', 1, { agoraMs: t0 + k * 1000, batalhaId: `tr_${k}` });
    assert.equal(tr.ok, true);
    assert.equal(tr.premios.essencia.qtd, 3);
  }
  assert.equal(usosRestantesTreinoTorre(s, t0 + 5000), 0);
  assert.equal(concluirTreinoDiarioTorre(s, 'chama', 1, { agoraMs: t0 + 6000 }).limiteAtingido, true);
  assert.equal(s.recompensas.diamantes, diamAntes);
  assert.equal(s.recompensas.gold, goldAntes);
  assert.equal(saldoEssencia(s, 'fogo', 'menor'), 12); // 3 da 1ª + 3*3 treino
});

test('Torres Únicas: 3×100 andares (60..200), 1 vitória grátis/dia/andar, Pó Único para espécie não possuída e troca 5:1', () => {
  assert.equal(TORRES_UNICAS_CATALOGO.length, 3);
  assert.equal(nivelAndarTorreUnica(1), 60);
  assert.equal(nivelAndarTorreUnica(100), 200);

  const s = novoSave();
  const t0 = 86_400_000 * 100;
  const pool = TORRES_UNICAS_CATALOGO[0].poolLinhagens;
  const idxNaoPossuida = pool.findIndex((slug) => slug !== 'ignavor' && slug !== 'mortalio');
  assert.ok(idxNaoPossuida >= 0);
  const rngNaoPossuida = () => (idxNaoPossuida + 0.1) / pool.length;

  // Sorteia espécie não possuída -> vira Pó Único
  s.idle.campanhaMini = { capitulosConcluidos: { 10: true } };
  const ini = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0, batalhaId: 'tu_1' });
  assert.equal(ini.ok, true);
  const res1 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0, batalhaId: 'tu_1', rng: rngNaoPossuida });
  assert.equal(res1.ok, true);
  assert.equal(res1.premios.virouPoUnico, true);
  assert.equal(s.idle.armasUnicas.poUnico, 1);

  // A próxima entrada no mesmo dia depende de ingresso pago
  assert.equal(iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0 + 3600_000 }).limiteDiario, true);

  // O ticket autoriza esta repetição e mantém livre a vitória grátis depois da virada.
  s.idle.torres.tickets.ascensao = 3;
  const pagoNoDia = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0 + 5000 });
  assert.equal(pagoNoDia.gastouTicket, true);
  const voltaNoDia = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0 + 6000, batalhaId: pagoNoDia.batalhaId, rng: rngNaoPossuida });
  assert.equal(voltaNoDia.venceu, true);
  assert.ok(voltaNoDia.premios.ouro > 0);
  assert.equal(voltaNoDia.premios.doces, 0);

  const pago = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0 + 86_399_999, batalhaId: 'tu_pago' });
  assert.equal(pago.gastouTicket, true);
  assert.equal(saldoTicketTorre(s, 'ascensao'), 1);
  const fimPago = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0 + 86_400_000, batalhaId: pago.batalhaId, rng: rngNaoPossuida });
  assert.equal(fimPago.venceu, true);
  assert.ok(fimPago.premios.ouro > 0);
  assert.equal(concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0 + 86_400_000, batalhaId: pago.batalhaId }).jaPago, true);
  assert.equal(podeFazerTorreUnicaHoje(s, 'ascensao', 1, t0 + 86_400_000), true);

  // No novo dia, a inédita vitória diária não desconta ticket.
  const idxIgnavor = pool.indexOf('ignavor');
  const rngIgnavor = () => (idxIgnavor + 0.1) / pool.length;
  const gratis = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0 + 86_400_000, batalhaId: 'tu_2' });
  assert.equal(gratis.ok, true);
  assert.equal(gratis.gastouTicket, false);
  assert.equal(saldoTicketTorre(s, 'ascensao'), 1);
  const res2 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0 + 86_400_000, batalhaId: 'tu_2', rng: rngIgnavor });
  assert.equal(res2.premios.virouPoUnico, false);
  assert.equal(s.idle.armasUnicas.fragmentos.ignavor, 1);

  // Troca 5 Pós Únicos por 1 fragmento à escolha + escolha pendente
  s.idle.armasUnicas.poUnico += 5;
  const troc = trocarPoUnicoPorFragmento(s, 'Mortalio', 1);
  assert.equal(troc.ok, true);
  assert.equal(troc.linhagem, 'mortalio');
  assert.equal(s.idle.armasUnicas.fragmentos.mortalio, 1);

  s.idle.armasUnicas.escolhasPendentes = 1;
  assert.equal(resgatarEscolhaFragmentoUnico(s, 'Vaelith').linhagem, 'vaelith');
  assert.equal(s.idle.armasUnicas.fragmentos.vaelith, 1);
});

test('Calabouços: 9×13 níveis cobrindo os 18 elementos, sem custo de energia, pesos de raridade, batalha rápida com todos vivos, loja e save', () => {
  assert.equal(CALABOUCOS_CATALOGO.length, 9);
  assert.equal(energiaCalabouco(1), 0);
  assert.equal(energiaCalabouco(6), 0);
  assert.equal(energiaCalabouco(11), 0);
  assert.deepEqual(pesosRaridadePorNivel(1), { comum: 60, incomum: 35, rara: 5, epica: 0 });
  assert.deepEqual(pesosRaridadePorNivel(5), { comum: 20, incomum: 45, rara: 30, epica: 5 });
  assert.deepEqual(pesosRaridadePorNivel(9), { comum: 0, incomum: 25, rara: 45, epica: 25 });
  assert.deepEqual(pesosRaridadePorNivel(13), { comum: 0, incomum: 0, rara: 40, epica: 45 });

  const s = novoSave();
  const t0 = 50_000_000;
  assert.equal(iniciarCalaboucoNivel(s, 'forja-rubra', 1, { agoraMs: t0, batalhaId: 'c1' }).energiaRestante, 120);
  // Vitória com baixa -> não libera batalha rápida
  const vBaixa = concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true, todosVivos: false }, { batalhaId: 'c1', rng: () => 0.1 });
  assert.equal(vBaixa.ok, true);
  assert.equal(vBaixa.batalhaRapidaLiberada, false);
  assert.equal(vBaixa.premios.reliquias.length, 2); // 0.1 < 0.30 -> 2ª relíquia!
  assert.equal(batalhaRapidaCalabouco(s, 'forja-rubra', 1, { agoraMs: t0 }).ok, false);

  // Vitória com todos vivos libera batalha rápida
  const vFull = concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true, todosVivos: true }, { batalhaId: 'c2', rng: () => 0.8 });
  assert.equal(vFull.batalhaRapidaLiberada, true);
  assert.equal(vFull.premios.reliquias.length, 1);

  const rap = batalhaRapidaCalabouco(s, 'forja-rubra', 1, { agoraMs: t0 + 1000, rng: () => 0.5 });
  assert.equal(rap.ok, true);

  // Loja do calabouço escolhendo conjunto
  s.idle.calaboucos.moedas = 1000;
  const loja = invocarReliquiaCalabouco(s, 'forja-rubra', 'destruicao', { rng: () => 0.1 });
  assert.equal(loja.ok, true);
  assert.equal(loja.reliquia.conjunto, 'destruicao');
  assert.equal(s.idle.calaboucos.moedas, 0);

  // Persistência em save e nuvem (inclui torres + calabouços)
  s.idle.campanhaMini = { capitulosConcluidos: { 4: true } };
  concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te_save', agoraMs: t0 + 1000 });
  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(rec.idle.torres.elementais.chama.maiorAndar, 1);
  assert.equal(rec.idle.calaboucos.maiorNivel['forja-rubra'], 1);
  assert.equal(energiaDe(rec, t0 + 1000).atual >= 0, true);
  const val = validateSave({ game: 'confusion-waves', regiao1: JSON.parse(serializarEstado(rec)), conta: rec.conta });
  assert.equal(val.ok, true);
});

test('Invocação do Calabouço: 1000 moedas por uma peça, sem débito se faltar saldo ou espaço', () => {
  const s = novoSave();
  calaboucosDe(s).moedas = 999;
  assert.equal(invocarReliquiaCalabouco(s, 'forja-rubra', 'destruicao').ok, false);
  assert.equal(calaboucosDe(s).moedas, 999);
  assert.equal(s.idle.reliquias?.bolsa?.length || 0, 0);
  calaboucosDe(s).moedas = 1000;
  const epica = invocarReliquiaCalabouco(s, 'forja-rubra', 'destruicao', { rng: () => 0.975 });
  assert.equal(epica.ok, true);
  assert.equal(epica.reliquia.raridade, 'epica');
  assert.equal(epica.moedasRestantes, 0);
  assert.equal(s.idle.reliquias.bolsa.length, 1);
  calaboucosDe(s).moedas = 1000;
  const rara = invocarReliquiaCalabouco(s, 'forja-rubra', 'destruicao', { rng: () => 0.94 });
  assert.equal(rara.ok, true);
  assert.equal(rara.reliquia.raridade, 'rara');
  assert.equal(rara.moedasRestantes, 0);
  const bolsa = s.idle.reliquias;
  while (bolsa.bolsa.length < bolsa.capacidade) bolsa.bolsa.push({ ...epica.reliquia });
  const tamanho = bolsa.bolsa.length;
  calaboucosDe(s).moedas = 1000;
  const cheia = invocarReliquiaCalabouco(s, 'forja-rubra', 'destruicao');
  assert.equal(cheia.ok, false);
  assert.match(cheia.motivo, /lotada|cheia/i);
  assert.equal(calaboucosDe(s).moedas, 1000);
  assert.equal(bolsa.bolsa.length, tamanho);
});

test('Derrota repetida nas Torres Elementais e Únicas não dá XP nem gasta vitória diária', () => {
  for (const [id, iniciar, concluir] of [
    ['chama', iniciarAndarTorreElemental, concluirAndarTorreElemental],
    ['ascensao', iniciarAndarTorreUnica, concluirAndarTorreUnica],
  ]) {
    const s = novoSave();
    s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
    s.idle.formacao = ['u0', 'u1', null, null];
    const antes = s.idle.equipe.map(m => m.xp);
    const recompensas = { ...s.recompensas };
    const agoraMs = 86_400_000 * 50;
    const naoSorteia = () => assert.fail('Derrota não sorteia');
    for (let i = 1; i <= 3; i++) {
      const batalhaId = `derrota-${i}`;
      const entrada = iniciar(s, id, 1, { agoraMs, batalhaId });
      assert.equal(entrada.ok, true);
      assert.equal(entrada.gastouTicket, false);
      const fim = concluir(s, id, 1, { fim: 'derrota' }, { agoraMs, batalhaId, rng: naoSorteia });
      assert.equal(fim.venceu, false);
      assert.equal(fim.premios.xpFormacao, 0);
      // Contrato N2 (decisão do João, 07/12 11:27): a derrota não marca a
      // batalha como paga — repetir a conclusão da derrota volta jaPago:false
      // e a mesma tentativa ainda pode ser concluída com vitória depois
      // (coberto pelo teste N2 abaixo); só a vitória marca como paga.
      const repetida = concluir(s, id, 1, { fim: 'derrota' }, { agoraMs, batalhaId, rng: naoSorteia });
      assert.equal(repetida.ok, true);
      assert.equal(repetida.venceu, false);
      assert.equal(repetida.jaPago, false);
      assert.equal(s.idle.torres.batalhasPagas[batalhaId], undefined);
    }
    assert.deepEqual(s.idle.equipe.map(m => m.xp), antes);
    assert.deepEqual(s.recompensas, recompensas);
    const batalhaId = 'vitoria';
    assert.equal(iniciar(s, id, 1, { agoraMs, batalhaId }).gastouTicket, false);
    const fim = concluir(s, id, 1, { fim: 'vitoria' }, { agoraMs, batalhaId, rng: () => 0.99 });
    assert.ok(fim.premios.xpFormacao > 0);
    assert.ok(s.idle.equipe.every(m => m.xp > 0));
  }
});

test('Torres: derrota não consome o ingresso nem marca a batalha como paga (N2)', () => {
  // Elemental: derrota não marca a batalha como paga — a mesma tentativa
  // pode ser concluída com vitória depois, sem jaPago.
  {
    const s = novoSave();
    s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
    s.idle.formacao = ['u0', 'u1', null, null];
    const agoraMs = 86_400_000 * 50;
    const batalhaId = 'te_n2';
    assert.equal(iniciarAndarTorreElemental(s, 'chama', 1, { agoraMs, batalhaId }).ok, true);
    const derrota = concluirAndarTorreElemental(s, 'chama', 1, { fim: 'derrota' }, { agoraMs, batalhaId, rng: () => assert.fail('Derrota não sorteia') });
    assert.equal(derrota.ok, true);
    assert.equal(derrota.venceu, false);
    assert.equal(derrota.jaPago, false);
    assert.equal(s.idle.torres.batalhasPagas[batalhaId], undefined);
    const vitoria = concluirAndarTorreElemental(s, 'chama', 1, { fim: 'vitoria' }, { agoraMs, batalhaId, rng: () => 0.99 });
    assert.equal(vitoria.venceu, true);
    assert.equal(vitoria.jaPago, false);
    assert.equal(vitoria.primeiraVitoria, true);
    assert.equal(concluirAndarTorreElemental(s, 'chama', 1, { fim: 'vitoria' }, { agoraMs, batalhaId, rng: () => 0.99 }).jaPago, true);
  }
  // Única: derrota não consome o ingresso nem marca a batalha como paga —
  // a mesma tentativa pode ser concluída com vitória depois; só a vitória
  // consome o ingresso e marca a batalha como paga.
  {
    const s = novoSave();
    s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
    s.idle.formacao = ['u0', 'u1', null, null];
    const agoraMs = 86_400_000 * 50;
    const batalhaId = 'tu_n2';
    assert.equal(iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs, batalhaId }).ok, true);
    const derrota = concluirAndarTorreUnica(s, 'ascensao', 1, { fim: 'derrota' }, { agoraMs, batalhaId, rng: () => assert.fail('Derrota não sorteia') });
    assert.equal(derrota.ok, true);
    assert.equal(derrota.venceu, false);
    assert.equal(derrota.jaPago, false);
    assert.equal(s.idle.torres.batalhasPagas[batalhaId], undefined);
    const vitoria = concluirAndarTorreUnica(s, 'ascensao', 1, { fim: 'vitoria' }, { agoraMs, batalhaId, rng: () => 0.99 });
    assert.equal(vitoria.venceu, true);
    assert.equal(vitoria.jaPago, false);
    assert.ok(vitoria.premios.ouro > 0);
    assert.equal(concluirAndarTorreUnica(s, 'ascensao', 1, { fim: 'vitoria' }, { agoraMs, batalhaId, rng: () => 0.99 }).jaPago, true);
  }
});

test('Fuga das Torres não credita XP, não sorteia e não muda prêmio existente', () => {
  for (const concluir of [concluirAndarTorreElemental, concluirAndarTorreUnica]) {
    const s = novoSave();
    s.recompensas.gold = 250;
    const antes = serializarEstado(s);
    const r = concluir(s, 'agua', 1, { venceu:false, derrota:false, motivoFim:'fuga' }, {
      batalhaId:'fuga', rng:()=>assert.fail('Fuga não sorteia'),
    });
    assert.deepEqual(r, { ok:true, fugiu:true, venceu:false, premios:{} });
    assert.equal(serializarEstado(s), antes);
  }
});

test('Torres só liquidam após a liberação de capítulo, e legadas não abrem nem cobram', () => {
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: {} };
  const antes = {...s.recompensas};
  const naoSorteia = { rng: () => assert.fail('Andar bloqueado não concede prêmio') };
  assert.match(concluirAndarTorreElemental(s,'chama',1,{venceu:true},naoSorteia).motivo, /Capítulo 4/);
  assert.match(concluirTreinoDiarioTorre(s,'chama',1).motivo, /Capítulo 4/);
  assert.match(concluirAndarTorreUnica(s,'ascensao',1,{venceu:true},naoSorteia).motivo, /Capítulo 10/);
  assert.deepEqual(s.recompensas, antes);
  s.idle.campanhaMini.capitulosConcluidos[4] = true;
  const t = (s.idle.torres = { sazonais: { quinzenal: { ciclo: 52, maiorAndar: 4 } }, tickets: { quinzenal: 5 } });
  const dadosLegados = structuredClone(t);
  for (const id of ['quinzenal','mensal']) {
    assert.equal(iniciarAndarTorreSazonal(s,id,1).aposentada, true);
    assert.equal(concluirAndarTorreSazonal(s,id,1,{venceu:true},naoSorteia).aposentada, true);
    assert.equal(comprarTicketTorre(s,id,1).aposentada, true);
  }
  assert.equal(saldoTicketTorre(s,'quinzenal'), 5);
  assert.deepEqual(s.idle.torres, dadosLegados);
  assert.deepEqual(s.recompensas, antes);
});

test('Torres: xpMaxFracaoCampanha não existe mais em TORRES_CFG (N8)', () => {
  // Config órfã: nenhum leitor em todo o código (só a definição em
  // regiao1-torres-regras.js:57); xpAndarTorre só menciona "10%" num comentário.
  assert.equal('xpMaxFracaoCampanha' in TORRES_CFG, false);
});

test('Torres Únicas: vitória descartada pelo limite diário não queima o ingresso (N212)', () => {
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 10: true } };
  const t0 = 86_400_000 * 100;
  const dia = Math.floor(t0 / TORRES_CFG.diaMs);
  const ini = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0, batalhaId: 'tu_n212' });
  assert.equal(ini.ok, true);
  assert.equal(ini.gastouTicket, false);
  // O andar é concluído hoje por outro caminho entre iniciar e concluir.
  s.idle.torres.unicasDiarias.ascensao = { '1': dia };
  const fim1 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0, batalhaId: 'tu_n212', rng: () => 0.99 });
  assert.equal(fim1.ok, false);
  assert.equal(fim1.limiteDiario, true);
  // O ingresso sobrevive à validação: a mesma tentativa pode ser concluída
  // de novo e volta limiteDiario (não semIngresso).
  const fim2 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0, batalhaId: 'tu_n212', rng: () => 0.99 });
  assert.equal(fim2.ok, false);
  assert.equal(fim2.limiteDiario, true);
  assert.equal(fim2.semIngresso, undefined);
});

test('Torres Elementais: vitória já paga volta com venceu:true e sem prêmios (N214)', () => {
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 4: true } };
  const t0 = 86_400_000 * 50;
  const ini = iniciarAndarTorreElemental(s, 'chama', 1, { agoraMs: t0, batalhaId: 'te_n214' });
  assert.equal(ini.ok, true);
  const fim1 = concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te_n214', agoraMs: t0 });
  assert.equal(fim1.ok, true);
  assert.equal(fim1.venceu, true);
  assert.equal(fim1.jaPago, false);
  // 2ª conclusão da mesma batalhaId com vitória: já paga, sem prêmios novos,
  // mas o resultado real (vitória) não pode voltar como derrota.
  const fim2 = concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te_n214', agoraMs: t0 });
  assert.equal(fim2.jaPago, true);
  assert.equal(fim2.venceu, true);
  assert.deepEqual(fim2.premios, {});
  // Derrota já paga segue como derrota.
  const fim3 = concluirAndarTorreElemental(s, 'chama', 1, { venceu: false }, { batalhaId: 'te_n214', agoraMs: t0 });
  assert.equal(fim3.jaPago, true);
  assert.equal(fim3.venceu, false);
});
