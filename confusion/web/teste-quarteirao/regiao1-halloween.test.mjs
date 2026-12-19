import test from 'node:test'; import assert from 'node:assert/strict';
import * as H from './regiao1-halloween-regras.js';
import * as P from './regiao1-progressao.js';
import * as M from './regiao1-estrategia-regras.js';
import { BANNER_HW, LINHAGENS_HW, EDICAO } from './regiao1-halloween-dados.js';
import { xpDoNivel } from '../core.js';
import { proximoAndarAutomatico, medirLiquidacaoPasseHalloween, renderResultadoInvocacaoHW, renderColecionadoHalloween, aliadoTorreHalloween, confirmacaoLojaHalloweenPronta } from './regiao1-halloween.js';
const novo = () => ({ quests: {}, recompensas: { gold: 0, diamantes: 5000 }, idle: { campanhaMini: { capitulosConcluidos: { 8: true } }, equipe: [{ especie: 'Noctarn', nivel: 5, xp: 0 }], jogador: { xp: 0 } } });
test('Torre de Halloween: vitória com avanço automático inicia o próximo andar imediatamente; derrota, pausa e andar 100 encerram a sequência', () => {
  assert.equal(proximoAndarAutomatico(true, true, 1), 2);
  assert.equal(proximoAndarAutomatico(true, false, 1), null);
  assert.equal(proximoAndarAutomatico(false, true, 1), null);
  assert.equal(proximoAndarAutomatico(true, true, 100), null);
});
test('Torre de Halloween: XP fica reservado à vitória', () => {
  assert.equal(H.xpAndarHalloween(5, false), 0);
  assert.equal(H.xpAndarHalloween(5, true), 100);
  assert.equal(H.xpAndarHalloween(5), 100);
});
test('capítulo 8 da Mini libera só o acesso da Torre, inclusive no save com vitória histórica no chefe', () => {
  const s = novo();
  s.quests = { r1_q4: 'concluida', 'O que a maré devolveu': 'concluida' };
  s.idle.hw = { torre: { liberada: 2, maior: { 1: 100 }, pagos: { '1:10': true } } };
  s.idle.campanhaMini = { capitulosConcluidos: { 7: true }, fases: { '8-19': { vencida: true }, '8-20': { vencida: false }, '8-21': { vencida: true } } };
  const antes = structuredClone(s);
  assert.equal(H.halloweenCapitulo8Concluido(), false);
  assert.equal(H.halloweenCapitulo8Concluido(s), false);
  assert.deepEqual(s, antes);
  s.idle.campanhaMini.fases['8-20'].vencida = true;
  assert.equal(H.halloweenCapitulo8Concluido(s), true);
  delete s.idle.campanhaMini.fases['8-20'];
  s.idle.campanhaMini.capitulosConcluidos[8] = true;
  assert.equal(H.halloweenCapitulo8Concluido(s), true);
  assert.deepEqual(s.idle.hw, antes.idle.hw);
});
test('N291: a entrada manual só libera a Torre após capítulo 8, inclusive pelo registro legado', () => {
  const s = novo();
  s.idle.campanhaMini = { capitulosConcluidos: { 7: true } };
  const antes = structuredClone(s);
  const entrada = H.iniciarAndarHW(s, 1, 1);
  assert.equal(entrada.ok, false);
  assert.match(entrada.motivo, /capítulo 8 da Campanha Mini/);
  assert.deepEqual(s, antes);
  s.idle.campanhaMini.fases = { '8-20': { vencida: true } };
  assert.equal(H.iniciarAndarHW(s, 1, 1).ok, true);
  assert.equal(H.vencerAndar(s, 1, 1, () => 0.99, new Date('2026-11-01T12:00:00Z')).ok, true);
});
test('Banner bloqueado não altera tickets, histórico, garantias ou diamantes nem pede confirmação', () => {
  const s = novo();
  delete s.idle.campanhaMini;
  const h = H.hwDe(s);
  h.tickets = 27; h.contador[EDICAO.id] = 149; h.historico.push('149: T1');
  const antes = structuredClone(s);
  const rng = () => { throw new Error('não deve sortear com o banner bloqueado'); };
  for (const r of [H.invocarHW(s, 1, rng), H.invocarHW(s, 10, rng), H.comprarPacote(s, false), H.comprarPacote(s, true)]) {
    assert.equal(r.ok, false); assert.equal(r.bloqueado, true); assert.equal(r.precisaConfirmar, undefined);
    assert.match(r.motivo, /capítulo 8 da Campanha Mini/);
  }
  assert.deepEqual(s, antes);
  s.idle.campanhaMini = { fases: { '8-20': { vencida: true } } };
  assert.equal(H.invocarHW(s, 1).resultados[0].garantia, 150);
  assert.ok(H.comprarPacote(s, true).ok);
  assert.equal(s.idle.hw.tickets, 36);
});
test('progressão sem teto: igual ao núcleo até 20, continua depois e preserva o excedente', () => {
  for (const n of [1, 2, 5, 12, 20]) assert.equal(P.xpTotal(n), xpDoNivel(n));
  assert.equal(P.nivelDe(P.xpTotal(301)), 301); assert.equal(P.nivelDe(P.xpTotal(301) - 1), 300);
  // Até o Nv.100 o XP entra direto na tabela.
  const baixo = { nivel: 50, xp: P.xpTotal(50) + 10 }; P.aplicarXp(baixo, 100000); assert.equal(baixo.xp, P.xpTotal(50) + 10 + 100000);
  // Acima do Nv.100 cada nível custa xpParaReal (ritmo v2) e o excedente fica guardado.
  const o = { nivel: 300, xp: P.xpTotal(300) };
  const r = P.aplicarXp(o, P.xpParaReal(300) + P.xpParaReal(301) + 5000);
  assert.equal(r.depois, 302); assert.equal(r.subiu, 2); assert.ok(r.sobra >= 4999 && r.sobra <= 5001 && r.sobra < P.xpParaReal(r.depois));
});
test('pacote de tickets pede confirmação e custa 2000💎; saldo separado dos tickets comuns', () => {
  const s = novo(); assert.equal(H.comprarPacote(s, false).precisaConfirmar, true);
  assert.ok(H.comprarPacote(s, true).ok); assert.equal(H.hwDe(s).tickets, 10); assert.equal(s.recompensas.diamantes, 2500); assert.equal(s.idle.exp, undefined);
});
test('Halloween: 150 garante Abyssar, 100 ainda é T4 e a chance normal de T5 é de 4% (T6 1% = Nebulimperatriz)', () => {
  for (const n of [50, 100]) assert.deepEqual(H.tierDaPosicao(n, () => 0.999), { tier: 4, garantia: 50 });
  assert.deepEqual(H.tierDaPosicao(150, () => 0), { tier: 5, garantia: 150 });
  assert.equal(H.tierDaPosicao(10, () => 0.5).tier, 3);
  assert.equal(H.tierDaPosicao(10, () => 0.95).tier, 4);
  assert.equal(H.tierDaPosicao(7, () => 0.989).tier, 5);
  assert.equal(H.tierDaPosicao(7, () => 0.991).tier, 6);
  assert.deepEqual(BANNER_HW.chances, { 1: 0.46, 2: 0.28, 3: 0.15, 4: 0.06, 5: 0.04, 6: 0.01 });
  const s = novo(); H.hwDe(s).tickets = 150; let t5 = 0, t4 = 0;
  for (let i = 0; i < 15; i++) {
    const r = H.invocarHW(s, 10, () => 0.01);
    t5 += r.resultados.filter((x) => x.tier === 5).length;
    t4 += r.resultados.filter((x) => x.tier === 4).length;
    if (i === 14) assert.equal(r.resultados.at(-1).especie, 'Abyssar');
  }
  assert.equal(H.hwDe(s).contador[EDICAO.id], 0); assert.equal(H.hwDe(s).total, 150);
  assert.equal(t5, 1); assert.equal(t4, 2);
  assert.deepEqual(H.proximosMarcos(0), { ate10: 10, ate50: 50, ateT5: 150 });
  assert.deepEqual(H.proximosMarcos(149), { ate10: null, ate50: null, ateT5: 1 });
  assert.equal(s.idle.equipe.length, 151);
  assert.equal(H.invocarHW(s, 1).ok, false);
});
test('Halloween: roll de T6 (1%) concede a Nebulimperatriz, sem tierHW e sem zerar o contador de T5; Códex 250💎 só na primeira', () => {
  const s = novo(); const h = H.hwDe(s);
  h.tickets = 2;
  const r1 = H.invocarHW(s, 1, () => 0.995);
  assert.equal(r1.ok, true);
  assert.equal(r1.resultados[0].tier, 6);
  assert.equal(r1.resultados[0].especie, 'Nebulimperatriz');
  const m = s.idle.equipe.at(-1);
  assert.equal(m.especie, 'Nebulimperatriz');
  assert.equal(m.tier, 6);
  assert.equal(m.raridade, 6);
  assert.equal(m.cadencia, 'sazonal');
  assert.equal(m.exclusivoBanner, true);
  assert.equal(m.tierHW, undefined);
  assert.equal(m.elementoSecundario, 'veneno');
  assert.equal(s.recompensas.diamantes, 5250);
  assert.equal(h.contador[EDICAO.id], 1);
  const r2 = H.invocarHW(s, 1, () => 0.995);
  assert.equal(r2.resultados[0].tier, 6);
  assert.equal(s.recompensas.diamantes, 5250);
  assert.equal(h.contador[EDICAO.id], 2);
});
test('Halloween: preserva saldo e contador antigo; repetidos não dão diamantes ou tickets extra', () => {
  const s = novo(); const h = H.hwDe(s);
  h.tickets = 3; h.contador[EDICAO.id] = 148;
  const carregado = JSON.parse(JSON.stringify(s));
  // rng 0,97 cai em T5 (0,95–0,99); 0,999 hoje cai em T6.
  const r = H.invocarHW(carregado, 3, () => 0.97);
  assert.deepEqual(r.resultados.map(({ pos, tier, garantia }) => [pos, tier, garantia]), [
    [149, 5, null], [1, 5, null], [1, 5, null],
  ]);
  assert.equal(carregado.recompensas.diamantes, 5000);
  assert.equal(H.hwDe(carregado).tickets, 0);
  assert.equal(H.hwDe(carregado).contador[EDICAO.id], 0);
});
test('Halloween da Lab reabre dezembro na mesma edição e encerra em janeiro', () => {
  assert.equal(EDICAO.id, 'halloween-2026');
  assert.equal(H.eventoAtivo(new Date('2026-09-30T23:59:59')), false);
  assert.equal(H.eventoAtivo(new Date('2026-12-01T12:00:00')), true);
  assert.equal(H.eventoAtivo(new Date('2026-12-31T23:59:59')), true);
  assert.equal(H.eventoAtivo(new Date('2027-01-01T00:00:00')), false);
});
test('Doces não mudam tier nem forma e o estoque permanece idêntico, inclusive em save legado', () => {
  const s = novo();
  s.idle.equipe.push({ especie: 'Abobrisco', nivel: 18, xp: 1200, tierHW: 1, tier: 1, estrelas: 3, uid: 'h1' });
  s.idle.equipe.push({ especie: 'Abyssar', nivel: 85, xp: 98765, tierHW: 5, tier: 5, estrelas: 7, uid: 'h5' });
  H.hwDe(s).doces = 111;
  const antes = structuredClone(s);
  for (const i of [s.idle.equipe.length - 2, s.idle.equipe.length - 1]) {
    assert.equal(H.infoEvolucao(s.idle.equipe[i]), null);
    assert.equal(H.evoluirHW(s, i).codigo, 'tier_fixo');
  }
  assert.deepEqual(s, antes);
});
test('torre: marco de 10 paga 3 tickets uma única vez; andar 100 libera a próxima; níveis por faixa', () => {
  const s = novo(); const h = H.hwDe(s);
  assert.equal(H.nivelDoAndar(1, 1), 5); assert.equal(H.nivelDoAndar(1, 100), 70); assert.equal(H.nivelDoAndar(4, 100), 300);
  assert.equal(H.vencerAndar(s, 1, 2).ok, false);
  for (let n = 1; n <= 10; n++) H.vencerAndar(s, 1, n, () => 0.5);
  assert.equal(h.tickets, 3); H.vencerAndar(s, 1, 10, () => 0.5); assert.equal(h.tickets, 3);
  h.torre.maior[1] = 99; const r = H.vencerAndar(s, 1, 100, () => 0.5); assert.equal(r.liberou, 2); assert.equal(h.torre.liberada, 2); assert.equal(h.tickets, 6);
  assert.ok(H.andar(1, 10).inimigos[0][3].chefe); assert.ok(H.andar(4, 100).inimigos.length >= 5);
});
test('torre: saldo string soma numericamente na vitória (diamantes, doces e tickets do marco)', () => {
  const s = novo(); s.recompensas.diamantes = '5';
  const h = H.hwDe(s); h.doces = '5'; h.tickets = '5'; h.torre.maior[1] = 9;
  const r = H.vencerAndar(s, 1, 10, () => 0.99, new Date('2026-11-01T12:00:00Z'));
  assert.equal(r.ok, true);
  assert.equal(s.recompensas.diamantes, 15);
  assert.equal(h.doces, 8);
  assert.equal(h.tickets, 8);
});
test('total da torre: 120 tickets (30 por dificuldade) ficam abaixo da garantia de Tier 5', () => {
  assert.equal(4 * 10 * 3, 120); assert.ok(4 * 30 < BANNER_HW.garantiaT5);
});
test('poção: alvo, XP e previsão; preserva excedente e mantém Nv.300+ lento', () => {
  const s = novo(); s.idle.equipe[0].nivel = 305; s.idle.equipe[0].xp = P.xpTotal(305); H.darPocao(s, 'pocao_xp_g', 1);
  const prev = H.previsaoPocao(s, 0, 'pocao_xp_g'); const r = H.usarPocao(s, 0, 'pocao_xp_g'); assert.ok(r.ok); assert.equal(r.depois, prev.depois); assert.equal(s.idle.equipe[0].nivel, r.depois);
});
test('habilidades exclusivas: ressurreição na vaga, invencibilidade e dano por vida máxima limitado em chefes', () => {
  const rng = M.criarRng(3), u = (id, esp, lado, nv = 30) => M.criarUnidade({ id, especie: esp, nivel: nv, lado, papeis: {} });
  const alm = u('a0', 'Mortálio', 'a'), cai = u('a1', 'Noctarn', 'a'), i0 = u('i0', 'Brotavel', 'i', 5);
  const b = M.criarBatalha([alm, cai], [i0]); cai.hp = 0; b.fila = [alm.id]; b.jaIniciou = true; b.iniciado = ''; M.atorAtual(b);
  M.executar(b, { tipo: 'habilidade', idx: 2 }, rng); assert.equal(b.evento.tipo, 'reviver'); assert.ok(cai.hp > 0 && cai.hp <= cai.hpMax * 0.5 + 1); assert.equal(b.aliados[1], cai);
  const sen = u('a0', 'Vitrarco', 'a'), al = u('a1', 'Noctarn', 'a'), ini = u('i0', 'Ignavor', 'i', 60);
  const b2 = M.criarBatalha([sen, al], [ini]); b2.fila = [sen.id]; b2.jaIniciou = true; b2.iniciado = ''; M.atorAtual(b2); M.executar(b2, { tipo: 'habilidade', idx: 2 }, rng);
  assert.ok(al.efeitos.invencivel); const hp = al.hp; b2.fila = [ini.id]; b2.iniciado = ''; M.atorAtual(b2); M.executar(b2, { tipo: 'atacar', alvo: al.id }, rng); assert.equal(al.hp, hp);
  const cf = u('a0', 'Abyssar', 'a', 30), boss = u('i0', 'Ignavor', 'i', 30), normal = u('i1', 'Ignavor', 'i', 30); boss.chefe = true; boss.hpMax = boss.hp = 20000; normal.hpMax = normal.hp = 20000;
  const b3 = M.criarBatalha([cf], [boss, normal]); const z = () => 0.5;
  b3.fila = [cf.id]; b3.jaIniciou = true; b3.iniciado = ''; M.atorAtual(b3); M.executar(b3, { tipo: 'habilidade', idx: 0, alvo: normal.id }, z); const dn = 20000 - normal.hp;
  cf.cd = [0, 0, 0]; b3.fila = [cf.id]; b3.iniciado = ''; M.atorAtual(b3); M.executar(b3, { tipo: 'habilidade', idx: 0, alvo: boss.id }, z); const db = 20000 - boss.hp;
  assert.ok(dn > 1800 && db < dn / 2, `${dn} ${db}`);
});
test('as cinco linhagens têm tier, papel e três habilidades', () => { assert.deepEqual(LINHAGENS_HW.map((l) => l.tier), [1, 2, 3, 4, 5]); for (const l of LINHAGENS_HW) assert.equal(M.kitDe(l.especie, l.papel, l.elemento).length, 3); assert.equal(Object.values(BANNER_HW.chances).reduce((a, b) => a + b, 0).toFixed(2), '1.00'); });

test('Tier 5 por sorte (4%) reinicia a contagem; T3/T4 não', () => {
  const s = novo(); const h = H.hwDe(s); h.tickets = 3; h.contador[EDICAO.id] = 36;
  H.invocarHW(s, 1, () => 0.5); assert.equal(h.contador[EDICAO.id], 37);
  const r = H.invocarHW(s, 1, () => 0.97); assert.equal(r.resultados[0].tier, 5); assert.equal(r.resultados[0].garantia, null); assert.equal(h.contador[EDICAO.id], 0);
  H.invocarHW(s, 1, () => 0.9); assert.equal(h.contador[EDICAO.id], 1);
});
test('exclusivos são mais fortes que um Onírico comum do mesmo nível e papel', () => {
  const a = M.criarUnidade({ id: 'a', especie: 'Abyssar', nivel: 30, lado: 'a', papeis: {} }), b = M.criarUnidade({ id: 'b', especie: 'Noctarn', nivel: 30, lado: 'a', papeis: {} });
  assert.ok(a.hpMax > b.hpMax * 1.15 && a.atk > b.atk * 1.15);
});

test('Abyssar: Facada sangra com 200% do ataque; Perseguição dá 5 golpes e reinicia ao derrotar; Hora do Terror rouba vida e sangra', () => {
  const mk = (id, esp, lado, nv = 30) => M.criarUnidade({ id, especie: esp, nivel: nv, lado, papeis: {} });
  const ab = mk('a0', 'Abyssar', 'a'), alvo = mk('i0', 'Brotavel', 'i', 30); alvo.hpMax = alvo.hp = 50000;
  const b = M.criarBatalha([ab], [alvo]); b.fila = [ab.id]; b.jaIniciou = true; b.iniciado = ''; M.atorAtual(b);
  M.executar(b, { tipo: 'habilidade', idx: 0 }, () => 0.1); assert.equal(alvo.efeitos.sangramento.valor, Math.round(ab.atk * 2)); assert.equal(alvo.efeitos.sangramento.turnos, 3);
  const ab2 = mk('a0', 'Abyssar', 'a', 60), inim = [0, 1, 2, 3].map((i) => mk(`i${i}`, 'Brotavel', 'i', 5)); inim[2].hpMax = inim[2].hp = 99999; inim[3].hpMax = inim[3].hp = 99999;
  const b2 = M.criarBatalha([ab2], inim); b2.fila = [ab2.id]; b2.jaIniciou = true; b2.iniciado = ''; M.atorAtual(b2);
  M.executar(b2, { tipo: 'habilidade', idx: 1 }, M.criarRng(5)); assert.ok(b2.evento.alvos.length >= 5); assert.ok(b2.evento.repeticoes >= 1 && b2.evento.repeticoes <= 3); assert.ok(ab2.efeitos.veloz);
  const ab3 = mk('a0', 'Abyssar', 'a'), saco = mk('i0', 'Brotavel', 'i', 30); saco.hpMax = saco.hp = 99999; const b3 = M.criarBatalha([ab3], [saco]);
  b3.fila = [ab3.id]; b3.jaIniciou = true; b3.iniciado = ''; M.atorAtual(b3); M.executar(b3, { tipo: 'habilidade', idx: 2 }, () => 0.1); assert.ok(ab3.efeitos.panico);
  ab3.hp = Math.round(ab3.hpMax / 2); const hp0 = ab3.hp; b3.fila = [ab3.id]; b3.iniciado = ''; M.atorAtual(b3); M.executar(b3, { tipo: 'atacar' }, () => 0.1);
  assert.ok(ab3.hp > hp0 && b3.evento.roubo > 0); assert.ok(saco.efeitos.sangramento);
  assert.deepEqual(M.kitDe('Abyssar').map((h) => h.cd), [1, 4, 6]);
});
import * as X from './regiao1-exp-regras.js';
import * as C from './regiao1-conta.js';
test('equipes: vagas por id estável; vaga vazia conserva as outras; trocar e substituir', () => {
  const idle = { equipe: ['A', 'B', 'C', 'D', 'E'].map((e, i) => ({ especie: e, nivel: 5, uid: `u${i}` })) };
  assert.deepEqual(X.formacaoDe(idle), ['u0', 'u1', 'u2', 'u3']);
  X.tirarDaVaga(idle, 1); assert.deepEqual(X.membrosFormacao(idle).map((x) => [x.m.especie, x.vaga]), [['A', 0], ['C', 2], ['D', 3]]);
  X.colocarNaVaga(idle, 'u4', 1); X.trocarVagas(idle, 0, 3); assert.deepEqual(idle.formacao, ['u3', 'u4', 'u2', 'u0']);
  X.colocarNaVaga(idle, 'u2', 0); assert.deepEqual(idle.formacao, ['u2', 'u4', 'u3', 'u0']);
});
test('conta nova e antiga: 20.000💎 e 10 dias de VIP uma única vez para todos', () => {
  const s = { recompensas: { gold: 0, diamantes: 0 }, idle: { campanhaMini: { capitulosConcluidos: { 8: true } }, equipe: [{ especie: 'Noctarn', nivel: 5, uid: 'o0' }] } };
  C.prepararContaNova(s, { userId: 'u1', inicial: 'Brasinha', agora: 1000 });
  assert.equal(s.idle.equipe[0].especie, 'Brasinha'); assert.equal(s.idle.equipe[0].nivel, 5); assert.equal(s.idle.equipe[0].tierHW, undefined); assert.deepEqual(C.INICIAIS.map((x) => x.linha), ['Ignavor', 'Vaelith', 'Brotavel']); assert.equal(s.idle.formacao[0], 'ini0');
  assert.equal(s.recompensas.diamantes, 20000); assert.equal(s.conta.vipAte, 1000 + 10 * 86400000);
  C.prepararContaNova(s, { userId: 'u1', inicial: 'Brasinha', agora: 5000 }); assert.equal(s.recompensas.diamantes, 20000); assert.equal(s.idle.equipe.filter((m) => m.inicial).length, 1);
  assert.equal(C.diasVip(s, 1000), 10); assert.equal(C.vipAtivo(s, 1000 + 11 * 86400000), false);
  const antiga = { recompensas: { gold: 0, diamantes: 7 }, idle: { equipe: [] } }; C.prepararContaNova(antiga, { userId: 'u2', inicial: 'Gotalume', novo: false }); assert.equal(antiga.recompensas.diamantes, 20007);
});

test('Poção de XP de Onírico recusa protagonista sem debitar estoque, e continua válida no Onírico', () => {
  const s = novo();
  s.idle.jogador.xp = 20;
  H.darPocao(s, 'pocao_xp_p', 1);
  assert.equal(H.previsaoPocao(s, 'domador', 'pocao_xp_p'), null);
  assert.equal(H.podeUsarPocao(s, 'domador', 'pocao_xp_p').ok, false);
  const r = H.usarPocao(s, 'domador', 'pocao_xp_p');
  assert.equal(r.ok, false);
  assert.match(r.motivo, /Onírico/);
  assert.equal(s.idle.jogador.xp, 20);
  assert.equal(H.hwDe(s).pocoes.pocao_xp_p, 1);
  assert.ok(H.usarPocao(s, 0, 'pocao_xp_p').ok);
  assert.equal(s.idle.jogador.xp, 20);
  assert.equal(H.hwDe(s).pocoes.pocao_xp_p, 0);
});

// Regra do usuário (02/12/2026): a Hora do Terror é a suprema exclusiva do Abyssar, com clipe próprio.
test('Hora do Terror (e o Pânico dela) só existe no kit do Abyssar', async () => {
  const HB = await import('./regiao1-batalha-habilidades.js');
  const { ESPECIES } = await import('../species.js');
  const { CATALOGO_DINOSSAUROS } = await import('./regiao1-dinossauros-dados.js');
  const nomes = new Set([...Object.keys(ESPECIES), ...Object.keys(HB.KITS), ...Object.keys(HB.KITS_REINOS), ...Object.keys(HB.KITS_CHEFES),
    ...Object.keys(HB.LINHA_DO_KIT), ...LINHAGENS_HW.map((l) => l.especie), ...CATALOGO_DINOSSAUROS.map((d) => d.nome)]);
  const comTerror = new Set();
  for (const e of nomes) for (const papel of ['ataque', 'defesa', 'suporte']) {
    const kit = HB.kitDe(e, papel, ESPECIES[e]?.elemento || 'trevas', []) || [];
    if (kit.some((h) => h.id === 'hora_terror' || /Hora do Terror/i.test(h.nome || '') || (h.efeitos || []).some((x) => x.id === 'panico'))) comTerror.add(e);
  }
  assert.deepEqual([...comTerror], ['Abyssar']);
  assert.equal(Object.values(HB.LINHA_DO_KIT).includes('Abyssar'), false, 'nenhuma espécie herda o kit do Abyssar');
});

// N362: a loja pede confirmação antes de cobrar; sem confirmar, nada muda.
test('Loja pede confirmação antes de cobrar; sem confirmar nada muda', () => {
  const s = novo(); const h = H.hwDe(s); h.doces = 500;
  const previa = H.comprarLoja(s, 'moldura_evento', {}, { confirmado: false });
  assert.equal(previa.ok, false); assert.equal(previa.precisaConfirmar, true);
  assert.match(previa.motivo, /Moldura temática do evento/); assert.match(previa.motivo, /100/);
  assert.equal(h.doces, 500); assert.equal(h.cosmeticos, undefined); assert.equal(h.loja.moldura_evento, undefined);
  const r = H.comprarLoja(s, 'moldura_evento', {}, { confirmado: true });
  assert.equal(r.ok, true); assert.equal(h.doces, 400); assert.equal(h.cosmeticos.moldura_evento, true); assert.equal(h.loja.moldura_evento, 1);
});

// N362: cosmético é único por conta — comprar de novo não cobra nem entrega nada.
test('Cosmético comprado não compra de novo nem com confirmação; repetível continua comprável', () => {
  const s = novo(); const h = H.hwDe(s); h.doces = 500;
  assert.ok(H.comprarLoja(s, 'icone_evento', {}, { confirmado: true }).ok);
  const deNovo = H.comprarLoja(s, 'icone_evento', {}, { confirmado: true });
  assert.equal(deNovo.ok, false); assert.match(deNovo.motivo, /já possui/i);
  assert.equal(h.doces, 400); assert.equal(h.loja.icone_evento, 1);
  assert.ok(H.comprarLoja(s, 'buff_xp_20', {}, { confirmado: true }).ok);
  assert.ok(H.comprarLoja(s, 'buff_xp_20', {}, { confirmado: true }).ok);
  assert.equal(h.doces, 300); assert.equal(h.loja.buff_xp_20, 2);
});

// Aba "Chances" do sazonal (PR 2): a tabela fica atrás do botão e ganha a coluna T6.
// A tela do Halloween só renderiza com DOM, então o teste é sobre o fonte (mesmo
// padrão do teste da abertura em regiao1-abertura-banner.test.mjs).
test('aba Chances do sazonal: botão, estado e tabela com T6 1% e T5 4%', async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'regiao1-halloween.js'), 'utf8');
  assert.match(src, /verChancesHW = false/);
  assert.match(src, /data-hw-chances="1"/);
  assert.match(src, /d\.hwChances !== undefined/);
  assert.match(src, /else verChancesHW = !verChancesHW;\s*render\(\);/);
  assert.match(src, /if \(focado\) controle\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(src, /verChancesHW \? `<h4>Chances e regras<\/h4>/);
  assert.match(src, /data-hw-chances="1" aria-controls="hw-chances-painel"/);
  assert.match(src, /id="hw-chances-painel"\${verChancesHW \? '' : ' hidden'}/);
  assert.match(src, /verChancesHW \? modal\.querySelector\('#hw-chances-painel table'\) : controle;\s*revelar\?\.scrollIntoView\(\{ block: 'nearest' \}\)/);
  assert.ok(src.indexOf('id="hw-chances-painel"') < src.indexOf('Oníricos exclusivos da edição'));
  assert.match(src, /\[1, 2, 3, 4, 5, 6\]\.map\(\(t\) => `<th>T\$\{t\}<\/th>`\)/);
  assert.match(src, /Nebulimperatriz \(T6\): \$\{Math\.round\(BANNER_HW\.chances\[6\] \* 100\)\}% por invocação normal/);
  assert.equal(BANNER_HW.chances[6], 0.01);
  assert.equal(BANNER_HW.chances[5], 0.04);
});

// N67: o texto vivo da Torre promete o valor pago (3 tickets por marco).
test('N67: texto da Torre promete 3 tickets por marco (30/dificuldade, 120 total)', async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'regiao1-halloween.js'), 'utf8');
  assert.match(src, /3 Tickets de Halloween<\/b> \(30 por dificuldade, 120 no total\)/);
  assert.doesNotMatch(src, /5 Tickets de Halloween/);
});

// N91: buffs comprados têm leitor — XP da Torre e drop de doce respeitam o buff ativo.
test('N91: buff +20% XP vale na Torre (rápida e manual) e expira após 1h', () => {
  const s = novo(); const h = H.hwDe(s);
  assert.equal(H.bonusBuff(s, 'xp'), 0);
  assert.equal(H.xpTorreComBuff(s, 5), 100);
  assert.equal(H.xpTorreComBuff(s, 5, false), 0);
  h.doces = 500;
  assert.ok(H.comprarLoja(s, 'buff_xp_20', {}, { confirmado: true }).ok);
  assert.equal(H.bonusBuff(s, 'xp'), 20);
  assert.equal(H.xpTorreComBuff(s, 5), 120);
  // Expirado: volta ao base.
  h.buffsAtivos.xp.ateMs = Date.now() - 1000;
  assert.equal(H.bonusBuff(s, 'xp'), 0);
  assert.equal(H.xpTorreComBuff(s, 5), 100);
});
test('N91: Batalha Rápida aplica o buff de XP no xpFormacao exibido e ganho', () => {
  const s = novo(); const h = H.hwDe(s);
  h.torre.maior[1] = 10; h.torre.tickets = 5; h.doces = 500;
  const sem = H.batalhaRapidaHalloween(s, 1, 5, { rng: () => 0.5 });
  assert.ok(sem.ok); assert.equal(sem.premios.xpFormacao, 100);
  // aplicarXp soma ao XP acumulado do nível (xpTotal(5) + 100).
  assert.equal(s.idle.equipe[0].xp, P.xpTotal(5) + 100);
  assert.ok(H.comprarLoja(s, 'buff_xp_20', {}, { confirmado: true }).ok);
  const com = H.batalhaRapidaHalloween(s, 1, 5, { rng: () => 0.5 });
  assert.ok(com.ok); assert.equal(com.premios.xpFormacao, 120);
  assert.equal(s.idle.equipe[0].xp, P.xpTotal(5) + 220);
});
test('N91: buff +20% Drop aumenta a chance do doce (5% -> 6%) enquanto ativo', () => {
  const s = novo(); const h = H.hwDe(s);
  const agora = new Date('2026-11-15T12:00:00');
  const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
  assert.equal(H.talvezDoce(s, 'campanha', seq([0.055, 0.1]), agora), 0);
  h.buffsAtivos = { drop: { bonusPct: 20, ateMs: agora.getTime() + 3600000 } };
  assert.equal(H.talvezDoce(s, 'campanha', seq([0.055, 0.1]), agora), 1);
  assert.equal(h.doces, 1);
  h.buffsAtivos.drop.ateMs = agora.getTime() - 1;
  assert.equal(H.talvezDoce(s, 'campanha', seq([0.055, 0.1]), agora), 0);
});
test('N91: vitória manual da Torre usa o XP com buff (fonte)', async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'regiao1-halloween.js'), 'utf8');
  assert.match(src, /const xp = H\.xpTorreComBuff\(atual, a\.nivel, true, agora\);/);
  const manual = src.slice(src.indexOf('      onFim: (venceu, _frac, mini, resumo)'), src.indexOf('  // Revelação animada'));
  const liquidar = manual.indexOf('H.vencerAndar(');
  const validar = manual.slice(liquidar).match(/if \(!r\.ok\) \{[^}]+return;\s+\}/);
  assert.ok(liquidar >= 0 && validar, 'recusa termina antes dos prêmios complementares');
  const fimGuarda = liquidar + validar.index + validar[0].length;
  for (const efeito of ['aplicarXp(', 'H.talvezDoce(', 'premiarOvosBrilhantesDaVitoria(', 'proximoAndarAutomatico(']) {
    assert.ok(manual.indexOf(efeito) > fimGuarda, `${efeito} depende da conclusão aceita`);
  }
});

// N451: invocarHW com contador string não lança nem perde tickets (repro sem loader).
test('N451: contador string não trava o banner nem some com os tickets', () => {
  const s = novo();
  s.idle.hw = { tickets: 10, contador: 'x' };
  const r = H.invocarHW(s, 10, () => 0.5);
  assert.equal(r.ok, true);
  assert.equal(r.resultados.length, 10);
  assert.equal(H.hwDe(s).tickets, 0);
  assert.deepEqual(H.hwDe(s).contador, { [EDICAO.id]: 10 });
  assert.equal(s.idle.equipe.length, 11);
});
test('N451: variante x1 com contador string perde 0 tickets e devolve 1 prêmio', () => {
  const s = novo();
  s.idle.hw = { tickets: 1, contador: 'x' };
  const r = H.invocarHW(s, 1, () => 0.5);
  assert.equal(r.ok, true);
  assert.equal(r.resultados.length, 1);
  assert.equal(H.hwDe(s).tickets, 0);
});
test('N451/N398: hwDe valida contador como objeto e a garantia de 150 volta a valer', () => {
  const s = novo();
  s.idle.hw = { tickets: 2, contador: 'x' };
  assert.deepEqual(H.hwDe(s).contador, {});
  H.hwDe(s).contador[EDICAO.id] = 149;
  H.hwDe(s).tickets = 1;
  const r = H.invocarHW(s, 1, () => 0.5);
  assert.equal(r.resultados[0].garantia, 150);
  assert.equal(r.resultados[0].tier, 5);
});

test('N230/N238: resumo da Torre mede o XP realmente pago pelo Passe e preserva os diamantes só da primeira vitória', () => {
  const s = novo();
  const agora = new Date('2026-11-24T12:00:00Z');
  const manual = medirLiquidacaoPasseHalloween(s, () => H.vencerAndar(s, 1, 1, () => 0.9, agora), agora);
  assert.ok(manual.xpPasse > 0);
  assert.equal(manual.resultado.diamantes, 10);
  H.hwDe(s).torre.tickets = 1;
  const rapida = medirLiquidacaoPasseHalloween(s, () => H.batalhaRapidaHalloween(s, 1, 1, { rng: () => 0.9, agora }), agora);
  assert.equal(rapida.resultado.ok, true, rapida.resultado.motivo);
  assert.equal(rapida.resultado.premios.diamantes, 0);
  assert.ok(rapida.xpPasse > 0);
});

test('N379: a diária do Halloween progride apenas pelos Oníricos entregues', () => {
  const s = novo();
  s.idle.diarias = { itens:[null, { tipo:'invocacao', meta:1, progresso:0 },
    { tipo:'invocacao', meta:20, progresso:1 }, { tipo:'invocacao', meta:100, progresso:1, resgatada:true }] };
  const prog = () => s.idle.diarias.itens.slice(1).map(m => m.progresso);
  assert.equal(H.invocarHW(s, 1, () => .99, EDICAO, () => .99).ok, false);
  assert.deepEqual(prog(), [0,1,1]);
  H.hwDe(s).tickets = 11;
  assert.equal(H.invocarHW(s, 1, () => .99, EDICAO, () => .99).resultados.length, 1);
  assert.equal(H.invocarHW(s, 10, () => .99, EDICAO, () => .99).resultados.length, 10);
  assert.deepEqual(prog(), [1,12,1]);
});

test('Resultado do Halloween: shiny recebe o filtro brilhante na arte (cor não some no card)', () => {
  const html = renderResultadoInvocacaoHW([
    { pos: 1, especie: 'Abyssar', tier: 5, estrelas: 1, shiny: true },
    { pos: 2, especie: 'Abyssar', tier: 5, estrelas: 1 },
  ]);
  const imgs = [...html.matchAll(/<img class="sp"[^>]*>/g)].map((m) => m[0]);
  assert.equal(imgs.length, 2);
  assert.match(imgs[0], /data-brilhante=/); // shiny: arte normal + filtro, como na revelação
  assert.doesNotMatch(imgs[1], /data-brilhante=/); // normal sem filtro
  assert.match(html, /· Shiny/);
});

test('Coleção do Halloween: shiny recebe o filtro brilhante na arte (cor não some no card)', () => {
  const shiny = renderColecionadoHalloween({ especie: 'Nebulimperatriz', tier: 6, tierHW: 6, nivel: 1, estrelas: 1, shiny: true });
  const normal = renderColecionadoHalloween({ especie: 'Nebulimperatriz', tier: 6, tierHW: 6, nivel: 1, estrelas: 1 });
  assert.match(shiny, /<img class="ph"[^>]*data-brilhante=/);
  assert.doesNotMatch(normal, /data-brilhante=/);
});

test('Torre de Halloween: aliado carrega o visual do inicial (grátis/shiny própria) p/ o campo', () => {
  const gratis = aliadoTorreHalloween({ uid: 'a', especie: 'Gotalume', nivel: 10, visualInicial: 'gratis' }, 0);
  assert.equal(gratis.visualInicial, 'gratis');
  assert.match(gratis.arteVisual, /gotalume-gratis\.webp$/);
  assert.equal(gratis.artePropriaShiny, false);
  const shiny = aliadoTorreHalloween({ uid: 'b', especie: 'Sementil', nivel: 10, shiny: true }, 1);
  assert.equal(shiny.brilhante, true);
  assert.match(shiny.arteVisual, /sementil-shiny\.webp$/);
  assert.equal(shiny.artePropriaShiny, true);
  const nebula = aliadoTorreHalloween({ uid: 'c', especie: 'Nebulimperatriz', nivel: 10, brilhante: true }, 2);
  assert.equal(nebula.arteVisual, null);
  assert.equal(nebula.artePropriaShiny, false);
});

test('Loja de Halloween: duplo clique não confirma a compra em doces sem ver a confirmação', () => {
  // O 1º clique arma a confirmação e o botão "Confirmar" nasce na mesma
  // posição: o 2º clique do duplo clique (bem antes de 800 ms) é ignorado,
  // mantendo a confirmação armada; depois da janela, confirmar funciona.
  const armadaEm = 1_000_000;
  assert.equal(confirmacaoLojaHalloweenPronta(armadaEm, armadaEm + 120), false);
  assert.equal(confirmacaoLojaHalloweenPronta(armadaEm, armadaEm + 799), false);
  assert.equal(confirmacaoLojaHalloweenPronta(armadaEm, armadaEm + 800), true);
  assert.equal(confirmacaoLojaHalloweenPronta(0, armadaEm), false);
});
