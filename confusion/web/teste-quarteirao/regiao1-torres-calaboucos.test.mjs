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
  ouroPorVitoriaCalabouco,
  energiaCalabouco,
  iniciarCalaboucoNivel,
  concluirCalaboucoNivel,
  batalhaRapidaCalabouco,
  calaboucosDe,
  invocarReliquiaCalabouco,
} from './regiao1-calaboucos-regras.js';
import { andarAposResultadoCalabouco, focarRetornoResultadoCalabouco, acoesResultadoCalabouco, renderizarPainelCalaboucos } from './regiao1-calaboucos-ui.js';
import { renderizarPainelTorres } from './regiao1-torres-ui.js';
import { iniciarAndarTorreEstrelas } from './regiao1-torre-estrelas-regras.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { hwDe } from './regiao1-halloween-regras.js';
import { reliquiasDe } from './regiao1-reliquias-regras.js';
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
  s.idle.torres.tickets.chama = 1;
  assert.equal(iniciarAndarTorreElemental(s, 'chama', 1, { batalhaId: 'te_1_rep' }).ok, true);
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
  assert.equal(pagoNoDia.usaTicket, true);
  const voltaNoDia = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0 + 6000, batalhaId: pagoNoDia.batalhaId, rng: rngNaoPossuida });
  assert.equal(voltaNoDia.venceu, true);
  assert.ok(voltaNoDia.premios.ouro > 0);
  assert.equal(voltaNoDia.premios.doces, 0);

  const pago = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0 + 86_399_999, batalhaId: 'tu_pago' });
  assert.equal(pago.usaTicket, true);
  assert.equal(saldoTicketTorre(s, 'ascensao'), 2);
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
  assert.equal(gratis.usaTicket, false);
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
      assert.equal(entrada.usaTicket, false);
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
    assert.equal(iniciar(s, id, 1, { agoraMs, batalhaId }).usaTicket, false);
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
  assert.equal(ini.usaTicket, false);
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

test('Torres Únicas: vitória já paga volta com venceu:true e sem prêmios (N215)', () => {
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 10: true } };
  const t0 = 86_400_000 * 50;
  const ini = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0, batalhaId: 'tu_n215' });
  assert.equal(ini.ok, true);
  const fim1 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { batalhaId: 'tu_n215', agoraMs: t0, rng: () => 0.99 });
  assert.equal(fim1.ok, true);
  assert.equal(fim1.venceu, true);
  assert.equal(fim1.jaPago, false);
  // 2ª conclusão da mesma batalhaId com vitória: já paga, sem prêmios novos,
  // mas o resultado real (vitória) não pode voltar como derrota (espelho do N214).
  const fim2 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { batalhaId: 'tu_n215', agoraMs: t0, rng: () => 0.99 });
  assert.equal(fim2.jaPago, true);
  assert.equal(fim2.venceu, true);
  assert.deepEqual(fim2.premios, {});
  // Derrota já paga segue como derrota.
  const fim3 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: false }, { batalhaId: 'tu_n215', agoraMs: t0 });
  assert.equal(fim3.jaPago, true);
  assert.equal(fim3.venceu, false);
});

test('Torres: Ticket de Torre pode ser comprado pela UI (N90)', () => {
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
  s.recompensas.diamantes = 5000;
  const t0 = 86_400_000 * 100;
  // Contrato já declarado no código: 100💎 por ticket, limite 10/dia.
  const compra = comprarTicketTorre(s, 'ascensao', 1, { agoraMs: t0 });
  assert.equal(compra.ok, true);
  assert.equal(compra.custoDiamantes, TORRES_CFG.precoTicketDiamantes);
  assert.equal(compra.custoDiamantes, 100);
  assert.equal(compra.saldo, 1);
  assert.equal(s.recompensas.diamantes, 4900);
  assert.equal(compra.restantesHoje, TORRES_CFG.ticketsDiariosLimite - 1);
  assert.equal(saldoTicketTorre(s, 'ascensao'), 1);
  // Limite diário: mais 9 compras ok, a 11ª é recusada.
  for (let i = 0; i < 9; i++) assert.equal(comprarTicketTorre(s, 'ascensao', 1, { agoraMs: t0 }).ok, true);
  const limite = comprarTicketTorre(s, 'ascensao', 1, { agoraMs: t0 });
  assert.equal(limite.ok, false);
  assert.equal(limite.limiteDiario, true);
  assert.equal(saldoTicketTorre(s, 'ascensao'), 10);
  // Sem diamantes, não compra.
  const sPobre = novoSave();
  sPobre.recompensas.diamantes = 50;
  assert.equal(comprarTicketTorre(sPobre, 'ascensao', 1, { agoraMs: t0 }).ok, false);
  assert.equal(saldoTicketTorre(sPobre, 'ascensao'), 0);
  // A UI precisa expor a compra nos dois painéis (o bug: zero chamadores).
  const htmlEl = renderizarPainelTorres(s, 0, { torreElId: 'chama', andarEl: 1 });
  assert.ok(htmlEl.includes('data-tor-comprar-ticket="el:chama"'), 'painel Elemental sem botão de compra de ticket (N90)');
  const htmlUn = renderizarPainelTorres(s, 1, { subTorre: 'unicas', torreUnId: 'ascensao', andarUn: 1 });
  assert.ok(htmlUn.includes('data-tor-comprar-ticket="un:ascensao"'), 'painel Única sem botão de compra de ticket (N90)');
});

test('Torres Únicas: troca de Pó e Escolha Livre usam a linhagem selecionada (N115)', () => {
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
  s.idle.armasUnicas = { fragmentos: {}, poUnico: 5, escolhasPendentes: 1 };
  const pool = TORRES_UNICAS_CATALOGO[0].poolLinhagens;
  assert.ok(pool.length > 1);
  assert.ok(pool.includes('vaelith'));
  const html = renderizarPainelTorres(s, 1, { subTorre: 'unicas', torreUnId: 'ascensao', andarUn: 1, linhagemTroca: 'vaelith' });
  assert.ok(html.includes('data-tor-linhagem-troca="vaelith"'), 'sem seletor de linhagem (N115)');
  assert.ok(html.includes('data-tor-trocar-po="vaelith"'), 'troca de Pó ignora a linhagem selecionada (N115)');
  assert.ok(html.includes('data-tor-resgatar-escolha="vaelith"'), 'Escolha Livre ignora a linhagem selecionada (N115)');
  // Sem seleção, o padrão continua sendo a 1ª linhagem do pool.
  const htmlPadrao = renderizarPainelTorres(s, 1, { subTorre: 'unicas', torreUnId: 'ascensao', andarUn: 1 });
  assert.ok(htmlPadrao.includes(`data-tor-trocar-po="${pool[0]}"`));
});

test('Torres Únicas: tela de resultado exibe a recompensa própria (N177)', () => {
  // A vitória credita a recompensa própria em premios.recompensaTorre.
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 10: true } };
  const t0 = Date.UTC(2026, 11, 7);
  assert.equal(iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: t0, batalhaId: 'tu_n177' }).ok, true);
  const res = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: t0, batalhaId: 'tu_n177', rng: () => 0.99 });
  assert.deepEqual(res.premios.recompensaTorre, { id: 'brasa_ascensao', nome: 'Brasa da Ascensão', qtd: 1 });
  // ...mas a tela de resultado precisa mostrá-la (o bug: nenhum addLoot).
  const docAnterior = globalThis.document;
  const winAnterior = globalThis.window;
  class FakeEl {
    constructor() { this.dataset = {}; this.style = {}; this.children = []; this.classList = { toggle() {}, add() {}, remove() {}, contains: () => false }; }
    set innerHTML(v) { this._html = v; } get innerHTML() { return this._html || ''; }
    set textContent(v) { this._text = v; } get textContent() { return this._text || ''; }
    appendChild(c) { this.children.push(c); return c; }
    addEventListener() {} remove() {} focus() {} querySelector() { return null; } querySelectorAll() { return []; }
    get isConnected() { return false; } getClientRects() { return []; }
  }
  globalThis.window = globalThis;
  globalThis.document = {
    getElementById: () => null,
    createElement: () => new FakeEl(),
    head: { appendChild() {} },
    body: { appendChild() {} },
    activeElement: null,
  };
  try {
    const el = mostrarResultadoBatalha({ venceu: true, titulo: 'Torre da Ascensão · Andar 1', premios: res.premios, save: s });
    assert.ok(el.innerHTML.includes('Brasa da Ascensão'), 'tela de resultado não exibe a recompensa própria da Torre Única (N177)');
  } finally {
    if (docAnterior === undefined) delete globalThis.document; else globalThis.document = docAnterior;
    if (winAnterior === undefined) delete globalThis.window; else globalThis.window = winAnterior;
  }
});

test('Torres: 1ª vitória fora da edição de Halloween não paga doces nem Tickets de evento (N378)', () => {
  const fora = Date.UTC(2027, 1, 1); // 2027-02-01, após o fim da edição (2026-12-31)
  const dentro = Date.UTC(2026, 11, 7); // 2026-12-07, dentro da edição
  // Elemental andar 10 (marco) fora do evento: sem doces, sem tickets de marco.
  {
    const s = novoSave();
    s.idle.campanhaMini = { capitulosConcluidos: { 4: true } };
    s.idle.torres = s.idle.torres || {};
    s.idle.torres.elementais = { chama: { maiorAndar: 9, pagas: {} } };
    assert.equal(iniciarAndarTorreElemental(s, 'chama', 10, { agoraMs: fora, batalhaId: 'te_n378' }).ok, true);
    const fim = concluirAndarTorreElemental(s, 'chama', 10, { venceu: true }, { agoraMs: fora, batalhaId: 'te_n378', rng: () => 0.99 });
    assert.equal(fim.premios.doces, 0);
    assert.equal(fim.premios.ticketsEvento, 0);
    assert.equal(hwDe(s).doces, 0);
    assert.equal(hwDe(s).tickets, 0);
    // Diamantes/ouro/essência da 1ª vitória não mudam.
    assert.equal(fim.premios.diamantes, TORRES_CFG.diamantesPorAndar);
    assert.ok(fim.premios.ouro > 0);
    assert.ok(fim.premios.essencia);
  }
  // Única andar 1 fora do evento: sem doces.
  {
    const s = novoSave();
    s.idle.campanhaMini = { capitulosConcluidos: { 10: true } };
    assert.equal(iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: fora, batalhaId: 'tu_n378' }).ok, true);
    const fim = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: fora, batalhaId: 'tu_n378', rng: () => 0.99 });
    assert.equal(fim.premios.doces, 0);
    assert.equal(fim.premios.ticketsEvento, 0);
    assert.equal(hwDe(s).doces, 0);
  }
  // Dentro da edição, as mesmas vitórias continuam pagando doces e tickets.
  {
    const s = novoSave();
    s.idle.campanhaMini = { capitulosConcluidos: { 4: true } };
    s.idle.torres = s.idle.torres || {};
    s.idle.torres.elementais = { chama: { maiorAndar: 9, pagas: {} } };
    assert.equal(iniciarAndarTorreElemental(s, 'chama', 10, { agoraMs: dentro, batalhaId: 'te_n378b' }).ok, true);
    const fim = concluirAndarTorreElemental(s, 'chama', 10, { venceu: true }, { agoraMs: dentro, batalhaId: 'te_n378b', rng: () => 0.99 });
    assert.ok(fim.premios.doces > 0);
    assert.equal(fim.premios.ticketsEvento, TORRES_CFG.marcoTicketsEvento);
    assert.ok(hwDe(s).doces > 0);
    assert.equal(hwDe(s).tickets, TORRES_CFG.marcoTicketsEvento);
  }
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

test('Mini, Torres Elementais/Únicas/Estrelas: 5 vagas livres é o mínimo antes de iniciar', () => {
  const s = novoSave();
  s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
  const bolsa = reliquiasDe(s);
  bolsa.bolsa = Array.from({ length: 196 }, (_, i) => ({ id: `gate-torre-${i}` }));
  for (const iniciar of [
    () => iniciarAndarTorreElemental(s, 'chama', 1),
    () => iniciarAndarTorreUnica(s, 'ascensao', 1),
    () => iniciarAndarTorreEstrelas(s, 1, 1),
  ]) {
    const bloqueada = iniciar();
    assert.equal(bloqueada.ok, false);
    assert.equal(bloqueada.lotada, true);
    assert.match(bloqueada.motivo, /5 vagas livres/);
  }
  bolsa.bolsa.length = 195;
  for (const iniciar of [
    () => iniciarAndarTorreElemental(s, 'chama', 1),
    () => iniciarAndarTorreUnica(s, 'ascensao', 1),
    () => iniciarAndarTorreEstrelas(s, 1, 1),
  ]) assert.notEqual(iniciar().lotada, true, '5 vagas passam pelo gate sem alterar desbloqueios');

  bolsa.bolsa.length = 196;
  const htmlEl = renderizarPainelTorres(s, 0, { torreElId: 'chama', andarEl: 1 });
  const htmlUn = renderizarPainelTorres(s, 1, { subTorre: 'unicas', torreUnId: 'ascensao', andarUn: 1 });
  const htmlEst = renderizarPainelTorres(s, 2, { tesTier: 1, tesAndar: 1 });
  for (const html of [htmlEl, htmlUn, htmlEst]) {
    assert.match(html, /data-tor-liberar-vagas|data-tes-liberar-vagas/);
    assert.match(html, /5 livres/);
    assert.match(html, /disabled/);
  }
});

test('Calabouços: lutar exige 5 vagas livres na bolsa (N200)', () => {
  const s = novoSave();
  const t0 = 50_000_000;
  const bolsa = reliquiasDe(s);
  assert.equal(bolsa.capacidade, 200);
  // Cinco vagas mínimas preservam espaço para recompensas de batalha.
  bolsa.bolsa = Array.from({ length: 200 }, (_, i) => ({ id: `n200-${i}` }));
  const cheia = iniciarCalaboucoNivel(s, 'forja-rubra', 1, { agoraMs: t0, batalhaId: 'n200-cheia' });
  assert.equal(cheia.ok, false);
  assert.equal(cheia.lotada, true);
  for (const livres of [1, 2, 3, 4]) {
    bolsa.bolsa.length = 200 - livres;
    const bloqueada = iniciarCalaboucoNivel(s, 'forja-rubra', 1, { agoraMs: t0, batalhaId: `n200-${livres}vagas` });
    assert.equal(bloqueada.ok, false);
    assert.equal(bloqueada.lotada, true);
    assert.match(bloqueada.motivo, /5 vagas livres/);
  }
  bolsa.bolsa.length = 195;
  const cincoVagas = iniciarCalaboucoNivel(s, 'forja-rubra', 1, { agoraMs: t0, batalhaId: 'n200-5vagas' });
  assert.equal(cincoVagas.ok, true);
});

test('Calabouços: batalha rápida exige 5 vagas livres na bolsa (N203)', () => {
  const s = novoSave();
  const t0 = 50_000_000;
  const bolsa = reliquiasDe(s);
  calaboucosDe(s).todosVivos['forja-rubra:1'] = true;
  bolsa.bolsa = Array.from({ length: 196 }, (_, i) => ({ id: `n203-${i}` }));
  // 4 vagas livres: bloqueia sem sortear.
  const quatroVagas = batalhaRapidaCalabouco(s, 'forja-rubra', 1, { agoraMs: t0, rng: () => assert.fail('Rápida bloqueada não sorteia') });
  assert.equal(quatroVagas.ok, false);
  assert.equal(quatroVagas.lotada, true);
  assert.equal(bolsa.bolsa.length, 196);
  // 5 vagas livres: executa e os espólios continuam cabendo.
  bolsa.bolsa.length = 195;
  const cincoVagas = batalhaRapidaCalabouco(s, 'forja-rubra', 1, { agoraMs: t0, rng: () => 0.1 });
  assert.equal(cincoVagas.ok, true);
  assert.equal(cincoVagas.premios.reliquias.length, 2);
  assert.equal(cincoVagas.premios.reliquiasSemVaga, undefined);
});

test('Calabouços: falha no meio do crédito não permite pagar a vitória 2x (N494)', () => {
  const s = novoSave();
  const t0 = Date.UTC(2026, 11, 7);
  s.idle.hw = 'x'; // hw corrompido: talvezDoce lança TypeError em hwDe
  const ouroAntes = s.recompensas.gold;
  assert.throws(
    () => concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true, todosVivos: true }, { batalhaId: 'n494', rng: () => 0, agoraMs: t0 }),
    /Cannot create property 'tickets' on string/,
  );
  // O crédito parcial da 1ª tentativa (325 ouro) aconteceu, mas a batalha já
  // está marcada como paga — o retry não pode creditar de novo.
  assert.equal(calaboucosDe(s).batalhasPagas.n494, true);
  assert.equal(s.recompensas.gold - ouroAntes, 325);
  s.idle.hw = undefined;
  const retry = concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true, todosVivos: true }, { batalhaId: 'n494', rng: () => 0, agoraMs: t0 });
  assert.equal(retry.ok, true);
  assert.equal(retry.jaPago, true);
  assert.equal(retry.venceu, true);
  assert.deepEqual(retry.premios, {});
  assert.equal(s.recompensas.gold - ouroAntes, 325);
});

test('Calabouços: vitória já paga volta com venceu:true e sem prêmios (N26)', () => {
  const s = novoSave();
  const t0 = 50_000_000;
  const ini = iniciarCalaboucoNivel(s, 'forja-rubra', 1, { agoraMs: t0, batalhaId: 'n26' });
  assert.equal(ini.ok, true);
  const fim1 = concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true, todosVivos: true }, { batalhaId: 'n26', agoraMs: t0, rng: () => 0.9 });
  assert.equal(fim1.ok, true);
  assert.equal(fim1.venceu, true);
  assert.equal(fim1.jaPago, false);
  // 2ª conclusão da mesma batalhaId com vitória: já paga, sem prêmios novos,
  // mas o resultado real (vitória) não pode voltar como derrota (espelho do N215).
  const fim2 = concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true, todosVivos: true }, { batalhaId: 'n26', agoraMs: t0, rng: () => 0.9 });
  assert.equal(fim2.jaPago, true);
  assert.equal(fim2.venceu, true);
  assert.deepEqual(fim2.premios, {});
  // Derrota já paga segue como derrota.
  const fim3 = concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: false }, { batalhaId: 'n26', agoraMs: t0 });
  assert.equal(fim3.jaPago, true);
  assert.equal(fim3.venceu, false);
});

test('tickets das Torres só são debitados na vitória da repetição', () => {
  for (const [torre, iniciar, concluir] of [
    ['chama', iniciarAndarTorreElemental, concluirAndarTorreElemental],
    ['ascensao', iniciarAndarTorreUnica, concluirAndarTorreUnica],
  ]) {
    let s = novoSave();
    s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
    const agoraMs = 86_400_000 * 50;
    const op = batalhaId => ({ agoraMs, batalhaId, rng: () => 0.99 });
    assert.equal(iniciar(s, torre, 1, op('primeira')).ok, true);
    assert.equal(concluir(s, torre, 1, { venceu: true }, op('primeira')).ok, true);
    s.idle.torres.tickets[torre] = 1;
    for (const motivoFim of ['derrota', 'fuga']) {
      assert.equal(iniciar(s, torre, 1, op(motivoFim)).usaTicket, true);
      assert.equal(saldoTicketTorre(s, torre), 1);
      assert.equal(concluir(s, torre, 1, { venceu: false, motivoFim }, op(motivoFim)).venceu, false);
      assert.equal(saldoTicketTorre(s, torre), 1);
    }
    assert.equal(iniciar(s, torre, 1, op('interrompida')).usaTicket, true);
    s = JSON.parse(JSON.stringify(s));
    assert.equal(saldoTicketTorre(s, torre), 1);
    assert.equal(concluir(s, torre, 1, { venceu: true }, op('interrompida')).ok, false);
    assert.equal(iniciar(s, torre, 1, op('vitoria')).usaTicket, true);
    assert.equal(concluir(s, torre, 1, { venceu: true }, op('vitoria')).venceu, true);
    assert.equal(concluir(s, torre, 1, { venceu: true }, op('vitoria')).jaPago, true);
    assert.equal(saldoTicketTorre(s, torre), 0);
  }
});


test('N146: prévia do calabouço mostra o ouro efetivamente pago por vitória', () => {
  const s = novoSave();
  const cal = CALABOUCOS_CATALOGO[0];
  const painel = renderizarPainelCalaboucos(s, { calId: cal.id, nivel: 1 });
  assert.match(painel, /data-cal-ouro-vitoria>\+325</);
  assert.equal(ouroPorVitoriaCalabouco(s, 1), 325);
  const inicio = iniciarCalaboucoNivel(s, cal.id, 1);
  assert.equal(inicio.ok, true);
  const res = concluirCalaboucoNivel(s, cal.id, 1, { venceu: true }, { rng: () => 0.9, batalhaId: inicio.batalhaId });
  assert.equal(res.premios.ouro, 325);
});


test('N414/N416/N417: resultado do calabouço bloqueia próximo andar e repetições se sobram menos de cinco vagas', () => {
  const s = novoSave();
  const { id } = CALABOUCOS_CATALOGO[0];
  const c = calaboucosDe(s);
  c.maiorNivel[id] = 1;
  c.todosVivos[`${id}:1`] = true;
  const inv = reliquiasDe(s);
  inv.bolsa = Array.from({ length: inv.capacidade - 4 }, (_, i) => ({ id: `r${i}` }));
  const manual = acoesResultadoCalabouco(s, id, 1, { venceu: true });
  const rapida = acoesResultadoCalabouco(s, id, 1, { venceu: true, rapida: true });
  assert.equal(manual.proxima, false);
  assert.equal(manual.repetir, false);
  assert.equal(rapida.repetir, false);
  assert.match(manual.aviso, /cinco|5/);
  assert.equal(andarAposResultadoCalabouco(s, 1, true), 1);
  inv.bolsa.pop();
  assert.equal(andarAposResultadoCalabouco(s, 1, true), 2);
  assert.equal(andarAposResultadoCalabouco(s, 1, false), 1);
  assert.equal(acoesResultadoCalabouco(s, id, 1, { venceu: true }).proxima, true);
  assert.equal(acoesResultadoCalabouco(s, id, 1, { venceu: true }).repetir, true);
  assert.equal(acoesResultadoCalabouco(s, id, 1, { venceu: true, rapida: true }).repetir, true);
});

test('N415: com menos de cinco vagas, painel de Calabouço oferece liberar espaço em vez de iniciar', () => {
  const s = novoSave();
  const { id } = CALABOUCOS_CATALOGO[0];
  calaboucosDe(s).maiorNivel[id] = 1;
  calaboucosDe(s).todosVivos[`${id}:1`] = true;
  const inv = reliquiasDe(s);
  inv.bolsa = Array.from({ length: inv.capacidade - 4 }, (_, i) => ({ id: `r${i}` }));
  const st = { calId: id, nivel: 1 };
  const bloqueado = renderizarPainelCalaboucos(s, st);
  assert.match(bloqueado, /data-cal-lutar="[^"]+" disabled/);
  assert.match(bloqueado, /data-cal-rapida="[^"]+" disabled/);
  assert.match(bloqueado, /data-cal-liberar-vagas/);
  inv.bolsa.pop();
  const liberado = renderizarPainelCalaboucos(s, st);
  assert.doesNotMatch(liberado, /data-cal-(?:lutar|rapida)="[^"]+" disabled/);
  assert.doesNotMatch(liberado, /data-cal-liberar-vagas/);
});

test('resultado do Calabouço foca a Bolsa se faltam vagas, ou o andar selecionado', () => {
  const anterior = globalThis.document;
  let escolhido;
  const andar = { focus() { escolhido = 'andar'; } };
  const bolsa = { focus() { escolhido = 'bolsa'; } };
  let temAlerta = true;
  globalThis.document = { querySelector: () => ({ querySelector: seletor =>
    seletor.startsWith('[data-cal-liberar-vagas]') ? (temAlerta ? bolsa : null) : andar,
  }) };
  try {
    focarRetornoResultadoCalabouco();
    assert.equal(escolhido, 'bolsa');
    temAlerta = false;
    focarRetornoResultadoCalabouco();
    assert.equal(escolhido, 'andar');
  } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
});
