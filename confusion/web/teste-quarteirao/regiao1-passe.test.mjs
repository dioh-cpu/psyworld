import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import {
  PASSE_CFG, cotaDia, edicaoDe, cotaLiberada, nivelPasse, premioNivel,
  passeDe, ganharXpPasse, resgatarPasse, comprarNivelPasse, comprarPassePremium, infoPasse, trilhaPasse, infoLogin7Dias,
} from './regiao1-passe-regras.js';
import { garantirEstadoIdle, resolverAbateAuto, calcularGanhoOffline, aplicarGanhoOffline, liquidarPeriodoIdle, resgatarMarcoDiario, resgatarLoginDiario, chocarPrimeiroOvo } from './regiao1-idle.js';
import { darXpCampanha, iniciarCalabouco, avancarSala, resolverLutaCalabouco, aceitarContrato, entregarContrato, fabEstado, concluirMissaoHV, acaoCrise } from './regiao1-exp-regras.js';
import { vencerAndar } from './regiao1-halloween-regras.js';

const dia = (ano, mes1, d) => new Date(ano, mes1 - 1, d, 12, 0, 0);

test('Passe: primeira edição Dinossauros, 100 níveis de 1.000 XP e cota ajustada ao tamanho do mês', () => {
  const nov = edicaoDe(dia(2026, 11, 1)); // 30 dias (antes de 2026-12 usa a 1ª edição)
  const dez = edicaoDe(dia(2026, 12, 1)); // 31 dias
  const fev = edicaoDe(dia(2027, 2, 1));  // 28 dias
  const bis = edicaoDe(dia(2028, 2, 1));  // 29 dias
  assert.equal(nov.tema.nome, 'Dinossauros');
  assert.equal(dez.tema.nome, 'Dinossauros');
  assert.equal(cotaDia(30), 3600);
  assert.equal(cotaDia(31), 3500);
  assert.equal(cotaDia(28), 3900);
  assert.equal(cotaDia(29), 3800);
  // Todos concluem nos últimos dias (diasNoMes - 2)
  assert.equal(nivelPasse(cotaLiberada(edicaoDe(dia(2026, 11, 27)))), 97);
  assert.equal(nivelPasse(cotaLiberada(edicaoDe(dia(2026, 11, 28)))), 100);
  assert.equal(nivelPasse(cotaLiberada(edicaoDe(dia(2026, 12, 29)))), 100);
  assert.equal(nivelPasse(cotaLiberada(edicaoDe(dia(2027, 2, 26)))), 100);
  assert.equal(nivelPasse(cotaLiberada(edicaoDe(dia(2028, 2, 27)))), 100);
});

test('Passe: prêmios em todos os 100 níveis (ovos T1–T4, tickets, diamantes, molduras, acessórios, Casa, montarias e T5 no 100)', () => {
  const tipos = new Set();
  const tiersOvo = new Set();
  for (let n = 1; n <= 100; n++) {
    const p = premioNivel(n);
    assert.ok(p && p.texto, `nível ${n} sem prêmio`);
    tipos.add(p.tipo);
    if (p.tipo === 'ovo') tiersOvo.add(p.tier);
  }
  for (const esperado of ['ovo', 'tickets', 'diamantes', 'moldura', 'acessorio', 'casa', 'montaria', 'ovoT5']) {
    assert.ok(tipos.has(esperado), `faltou tipo ${esperado}`);
  }
  assert.deepEqual([...tiersOvo].sort(), [1, 2, 3, 4]);
  assert.equal(premioNivel(100).tier, 5);
});

test('Passe: compra por 150 diamantes respeita o teto do calendário e infoPasse expõe prêmio, preço e abertura', () => {
  const s = criarEstadoInicial();
  const d1 = dia(2026, 11, 1); // cota liberada no dia 1 = 3.600 XP (até Nv.3; Nv.4 pede 4.000 XP -> abre dia 2)
  garantirEstadoIdle(s, d1.getTime());
  s.recompensas.diamantes = 1000;

  assert.equal(comprarNivelPasse(s, d1).nivel, 1);
  assert.equal(comprarNivelPasse(s, d1).nivel, 2);
  assert.equal(comprarNivelPasse(s, d1).nivel, 3);
  assert.equal(s.recompensas.diamantes, 1000 - 3 * 150);

  const bloq = comprarNivelPasse(s, d1);
  assert.equal(bloq.ok, false);
  assert.match(bloq.motivo, /dia 2/);

  const inf = infoPasse(s, d1);
  assert.equal(inf.proximo.nivel, 4);
  assert.equal(inf.proximo.preco, 150);
  assert.equal(inf.proximo.liberado, false);
  assert.equal(inf.proximo.dia, 2);
  assert.ok(inf.proximo.premio.texto.length > 0);
  assert.equal(inf.proximaFaixa.ate, 25);
  assert.equal(inf.proximaFaixa.dia, 7);
});

test('Passe: Premium libera a trilha, mas só nível ganho e não resgatado fica disponível', () => {
  const s = criarEstadoInicial();
  const d1 = dia(2026, 11, 1); // Calendário permite até Nv.3, sem XP não há nível ganho.
  garantirEstadoIdle(s, d1.getTime());
  s.recompensas.diamantes = 5000;

  const compra = comprarPassePremium(s, d1);
  assert.equal(compra.ok, true);
  assert.equal(s.idle.passe.xp, 0, 'ativar Premium não concede XP');
  let trilha = trilhaPasse(s, d1);
  assert.equal(trilha[0].estado, 'liberado');
  assert.equal(trilha[0].estadoPremium, 'liberado');
  assert.equal(trilha[3].estado, 'bloqueado');
  assert.equal(trilha[3].estadoPremium, 'bloqueado');

  ganharXpPasse(s, 'manual', 1000, d1);
  trilha = trilhaPasse(s, d1);
  assert.equal(trilha[0].estado, 'pronto');
  assert.equal(trilha[0].estadoPremium, 'pronto');
  assert.equal(trilha[1].estado, 'liberado');
  assert.equal(trilha[1].estadoPremium, 'liberado');

  const resgate = resgatarPasse(s, d1);
  assert.equal(resgate.pagos.length, 1);
  assert.equal(resgate.pagosPremium.length, 1);
  trilha = trilhaPasse(s, d1);
  assert.equal(trilha[0].estado, 'coletado');
  assert.equal(trilha[0].estadoPremium, 'coletado');
  assert.equal(trilha[1].estado, 'liberado');
  assert.equal(trilha[1].estadoPremium, 'liberado');
});

test('Passe: ovo temático T5 do nível 100 é pago uma única vez, mesmo recarregando o save', () => {
  const s = criarEstadoInicial();
  const d28 = dia(2026, 11, 28);
  garantirEstadoIdle(s, d28.getTime());
  ganharXpPasse(s, 'manual', 100000, d28);
  assert.equal(nivelPasse(s.idle.passe.xp), 100);

  const r1 = resgatarPasse(s, d28);
  const ovosT5 = () => s.idle.mochila.ovos.filter((o) => o.tier === 5);
  assert.equal(r1.pagos.filter((p) => p.tipo === 'ovoT5').length, 1);
  assert.equal(ovosT5().length, 1);

  // Segundo clique não duplica
  assert.equal(resgatarPasse(s, d28).pagos.length, 0);
  assert.equal(ovosT5().length, 1);

  // Recarregando via serializar/desserializar e até forçando resgatado < 100: t5Pagos impede novo T5
  const s2 = desserializarEstado(serializarEstado(s));
  s2.idle.passe.resgatado = 99;
  const r2 = resgatarPasse(s2, d28);
  assert.equal(r2.pagos.filter((p) => p.tipo === 'ovoT5').length, 0);
  assert.equal(s2.idle.mochila.ovos.filter((o) => o.tier === 5).length, 1);

  // Mesmo depois que o Passe de Dinossauros termina (mês seguinte), o ovo guarda a temporada e nasce T5 Nv.1 do elenco jurássico
  const mesSeguinte = dia(2027, 1, 5);
  garantirEstadoIdle(s2, mesSeguinte.getTime()); // vira a edição do Passe
  s2.idle.mochila.ovos = s2.idle.mochila.ovos.filter((o) => o.tier === 5);
  assert.equal(s2.idle.mochila.ovos[0].nome, 'Ovo de Dinossauro T5');
  assert.equal(s2.idle.mochila.ovos[0].temporada, '2026-11');
  const chocado = chocarPrimeiroOvo(s2, () => 0.3);
  assert.equal(chocado.ok, true);
  const nascido = s2.idle.equipe.at(-1);
  assert.ok(PASSE_CFG.temas[0].elencoT5.includes(nascido.especie));
  assert.equal(nascido.tier, 5);
  assert.equal(nascido.raridade, 5);
  assert.equal(nascido.nivel, 1);
  assert.equal(nascido.temporada, '2026-11');
  assert.equal(nascido.tema, 'dinossauros');
});

test('Passe: todos os modos avançam o Passe e o teto sazonal não trava ouro/XP/farm normal', () => {
  const s = criarEstadoInicial();
  const hoje = new Date();
  const d10 = new Date(hoje.getFullYear(), hoje.getMonth(), Math.max(10, hoje.getDate()), 12, 0, 0);
  const idle = garantirEstadoIdle(s, d10.getTime());

  // Auto-Caça, Campanha, Offline, Diária, Torre, Calabouço, Contrato, Crise, HV
  let antes = idle.passe.xp;
  resolverAbateAuto(s, { especie: 'Brotavel', nivel: 5 }, () => 0.9, d10.getTime());
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  darXpCampanha(idle, { nivel: 5, chefe: false, vitoria: true }, d10);
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  idle.ultimoTickMs = d10.getTime() - 60 * 60000;
  aplicarGanhoOffline(s, calcularGanhoOffline(s, 6, d10.getTime()), 'Noctarn', d10.getTime());
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  idle.diarias.itens[0].progresso = idle.diarias.itens[0].meta;
  resgatarMarcoDiario(s, 20, d10.getTime());
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  (idle.campanhaMini ||= {}).capitulosConcluidos = { ...idle.campanhaMini.capitulosConcluidos, 8: true };
  assert.equal(vencerAndar(s, 1, 1, () => 0.9, d10).ok, true);
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  s.quests = { q_boss_e: 'concluida' };
  iniciarCalabouco(s);
  avancarSala(s); resolverLutaCalabouco(s, { vitoria: true, hpFinal: 0.9 });
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  const fab = fabEstado(s); fab.materiais.fibra = 20; fab.materiais.cristal = 20;
  aceitarContrato(s, 'g1', d10); entregarContrato(s, 'g1', d10);
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  fab.gestao = { itens: { tonico: 5 } };
  acaoCrise(s, 'surto', Math.random, d10.getTime());
  acaoCrise(s, 'conter', Math.random, d10.getTime());
  assert.ok(idle.passe.xp > antes); antes = idle.passe.xp;

  concluirMissaoHV(s, 'cap1', 1);
  assert.ok(idle.passe.xp > antes);

  // Ao bater na cota do dia 1, o ouro e o XP normal continuam subindo normalmente
  const sTeto = criarEstadoInicial();
  const d1 = dia(2026, 11, 1);
  garantirEstadoIdle(sTeto, d1.getTime());
  ganharXpPasse(sTeto, 'manual', 5000, d1);
  assert.equal(sTeto.idle.passe.xp, 3600);
  const goldAntes = sTeto.recompensas.gold, xpAntes = sTeto.idle.jogador.xp;
  resolverAbateAuto(sTeto, { especie: 'Brotavel', nivel: 6 }, () => 0.9, d1.getTime());
  assert.equal(sTeto.idle.passe.xp, 3600); // XP excedente de Passe descartado
  assert.ok(sTeto.recompensas.gold > goldAntes && sTeto.idle.jogador.xp > xpAntes); // farm normal intacto
});

test('Simulação de 30 dias com três perfis (~900 XP/h): 4h/dia, maratona no início e retorno após pausa', () => {
  const simular = (horasPorDia) => {
    const s = criarEstadoInicial();
    const snap = {};
    for (let d = 1; d <= 30; d++) {
      const data = dia(2026, 11, d);
      garantirEstadoIdle(s, data.getTime());
      const h = horasPorDia(d);
      if (h > 0) ganharXpPasse(s, 'sessao', Math.round(h * PASSE_CFG.xpHoraAlvo), data);
      snap[d] = { nv: nivelPasse(s.idle.passe.xp), xp: s.idle.passe.xp, desc: s.idle.passe.descartado, rec: infoPasse(s, data).recuperavel };
    }
    return snap;
  };

  // Perfil 1: 4h diárias regulares (3.600 XP/dia) -> referência 25 / 50 / 75 / 100 nos dias 7 / 14 / 21 / 28
  const regular = simular(() => 4);
  assert.equal(regular[7].nv, 25);
  assert.equal(regular[14].nv, 50);
  assert.equal(regular[21].nv, 75);
  assert.equal(regular[27].nv, 97);
  assert.equal(regular[28].nv, 100);
  assert.equal(regular[30].nv, 100);

  // Perfil 2: concentra 12h/dia nos dias 1–5 e 4h/dia depois -> travado pela cota diária no começo, fecha no dia 28
  const intensoInicio = simular((d) => (d <= 5 ? 12 : 4));
  assert.equal(intensoInicio[1].nv, 3); // 3.600 XP liberados no dia 1 (7.200 descartados)
  assert.equal(intensoInicio[5].nv, 18); // 18.000 XP liberados até o dia 5
  assert.ok(intensoInicio[5].desc > 30000);
  assert.equal(intensoInicio[7].nv, 25);
  assert.equal(intensoInicio[28].nv, 100);

  // Perfil 3: joga nos dias 1–3 (4h), fica fora 5 dias (dias 4–8 = 0h), volta fazendo 8h/dia nos dias 9–13 e depois 4h/dia
  const retorno = simular((d) => (d >= 4 && d <= 8 ? 0 : d >= 9 && d <= 13 ? 8 : 4));
  assert.equal(retorno[8].nv, 10);            // parado em 10.800 XP durante a ausência
  assert.equal(retorno[8].rec, 18000);        // 5 dias de cota guardados para recuperação (5 × 3.600)
  assert.equal(retorno[13].rec, 0);           // em 5 dias de 8h alcançou 100% do ritmo da temporada
  assert.equal(retorno[14].nv, 50);           // de volta à referência no dia 14
  assert.equal(retorno[21].nv, 75);
  assert.equal(retorno[28].nv, 100);
});

test('Rodada integrada: Idle 1 XP/abate (ao vivo e AFK liquidado), trilha 100 níveis, missões sem captura e Login 7d único', () => {
  const s = criarEstadoInicial();
  const d5 = dia(2026, 11, 5); // cota liberada = 5 * 3600 = 18.000
  const idle = garantirEstadoIdle(s, d5.getTime());

  // 1) Missões diárias não têm captura e todas têm ação clara
  assert.ok(idle.diarias.itens.length > 0);
  assert.ok(idle.diarias.itens.every((m) => m.tipo !== 'capturas' && !/captur/i.test(m.titulo)));
  assert.ok(idle.diarias.itens.every((m) => typeof m.acaoRotulo === 'string' && m.acaoRotulo.length > 0));

  // 2) Idle ao vivo: exatamente 1 XP de Passe por Onírico derrotado
  const xpAntes = idle.passe.xp;
  resolverAbateAuto(s, { especie: 'Brotavel', nivel: 5 }, () => 0.9, d5.getTime());
  assert.equal(idle.passe.xp - xpAntes, 1);

  // 3) Reabertura após página fechada/minimizada (2h fora): liquida abates e dá exatamente 1 XP de Passe por abate
  idle.ultimoTickMs = d5.getTime() - 2 * 3600000;
  const liq = liquidarPeriodoIdle(s, { nivelArea: 6, especiePadrao: 'Noctarn', agoraMs: d5.getTime() });
  assert.ok(liq && liq.minutos === 120);
  assert.equal(liq.xpPasseGanho, liq.abates);
  assert.equal(idle.passe.xp, 1 + liq.abates);

  // 4) Trilha navegável tem os 100 níveis com o Ovo de Dinossauro T5 no nível 100
  const trilha = trilhaPasse(s, d5);
  assert.equal(trilha.length, 100);
  assert.equal(trilha[99].nivel, 100);
  assert.equal(trilha[99].premio.texto, 'Ovo de Dinossauro T5');

  // 5) Login 7 dias paga uma vez por dia, destaca disponível/coletado/próximo e entrega recompensas úteis
  const lInfo0 = infoLogin7Dias(s, d5.getTime());
  assert.equal(lInfo0.diaDisponivel, 1);
  assert.equal(lInfo0.jaColetouHoje, false);
  const diamAntes = s.recompensas.diamantes;
  const rLogin1 = resgatarLoginDiario(s, d5.getTime());
  assert.equal(rLogin1.ok, true);
  assert.equal(rLogin1.dia, 1);
  assert.ok(s.recompensas.diamantes > diamAntes);
  // Segundo clique no mesmo dia não paga novamente
  assert.equal(resgatarLoginDiario(s, d5.getTime()).ok, false);
  const lInfo1 = infoLogin7Dias(s, d5.getTime());
  assert.equal(lInfo1.jaColetouHoje, true);
  assert.equal(lInfo1.coletados, 1);
  assert.equal(lInfo1.proximoDia, 2);

  // Dia seguinte (Dia 2): concede 2 Tickets de Invocação
  const d6 = dia(2026, 11, 6);
  const rLogin2 = resgatarLoginDiario(s, d6.getTime());
  assert.equal(rLogin2.ok, true);
  assert.equal(rLogin2.dia, 2);
  assert.equal(s.idle.exp.tickets, 2);
});


test('N28: login do dia 3 anuncia a quantidade real e os cinco elementos pagos', () => {
  const save = criarEstadoInicial();
  const t = dia(2026, 12, 3).getTime();
  const idle = garantirEstadoIdle(save, t);
  const hoje = infoLogin7Dias(save, t).hoje;
  idle.login = { streak:2, lastDay:hoje - 1 };
  const antes = { ...idle.mochila?.fragmentosSonho };
  const r = resgatarLoginDiario(save, t);
  assert.equal(r.dia, 3);
  assert.match(r.recompensa.texto, /50 no total: Trevas, Fogo, Água, Planta e Luz/);
  const pagos = Object.entries(idle.mochila.fragmentosSonho)
    .map(([nome, valor]) => [nome, valor - (antes[nome] || 0)])
    .filter(([,n]) => n > 0).sort();
  assert.deepEqual(pagos, [['agua',10],['fogo',10],['luz',10],['planta',10],['trevas',10]]);
});

test('N503: premium truthy não libera a trilha paga e resgatado tem teto de 100', () => {
  const t = dia(2026, 12, 13).getTime();
  const save = criarEstadoInicial();
  garantirEstadoIdle(save, t);
  save.idle.passe = { v: 2, edicao: edicaoDe(t).id, xp: 100000, resgatado: 999, resgatadoPremium: 999, premium: 'x' };
  const p = passeDe(save, t);
  assert.equal(p.premium, false, 'premium string não é compra');
  assert.equal(p.resgatado, 100);
  assert.equal(p.resgatadoPremium, 100);
  // Controle: premium booleano de verdade (compra) continua valendo.
  save.idle.passe.premium = true;
  assert.equal(passeDe(save, t).premium, true);
});

test('N473: lastDay string não burla o já-coletou-hoje e streak negativo não gera dia inválido', () => {
  const t = dia(2026, 12, 13).getTime();
  const save = criarEstadoInicial();
  const idle = garantirEstadoIdle(save, t);
  const hoje = infoLogin7Dias(save, t).hoje;
  // Coletou hoje (dia 3), mas o save gravou lastDay como string.
  idle.login = { streak: 3, lastDay: String(hoje) };
  const info = infoLogin7Dias(save, t);
  assert.equal(info.jaColetouHoje, true, 'lastDay string de hoje conta como coletado');
  assert.equal(info.diaDisponivel, null);
  assert.equal(info.coletados, 3, 'streak não reseta para o dia 1');
  assert.equal(resgatarLoginDiario(save, t).ok, false, 'não paga o dia 1 de novo');
  // Streak negativo com coleta ontem: dia disponível dentro do catálogo.
  idle.login = { streak: -5, lastDay: hoje - 1 };
  const diaDisp = infoLogin7Dias(save, t).diaDisponivel;
  assert.ok(diaDisp >= 1 && diaDisp <= 7, `diaDisponivel válido (veio ${diaDisp})`);
  // Controle: fluxo normal segue igual (ontem dia 2 -> hoje dia 3).
  idle.login = { streak: 2, lastDay: hoje - 1 };
  assert.equal(infoLogin7Dias(save, t).diaDisponivel, 3);
});
