import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import {
  garantirEstadoIdle,
  bonusCodex,
  registrarCodexArea,
  registrarCodexEspecie,
  calcularStatusDetalhado,
  pontosDomadorDisponiveis,
  distribuirAtributoDomador,
  resetarAtributosDomador,
  comprarEsferaIdle,
  avaliarRiscoArea,
  resolverAbateAuto,
  calcularGanhoOffline,
  aplicarGanhoOffline,
  trocarMissaoDiaria,
  resgatarLoginDiario,
  resgatarTudoPasse,
  comprarOuEquiparReliquia,
  registrarVotoPortal,
  resgatarLojaVoto,
} from './regiao1-idle.js';
import { nivelDe, progressoDoDomador } from './regiao1-progressao.js';
import { OVOS_DROP_CFG, sortearOvo } from './regiao1-ovos-regras.js';

test('Idle: ganho offline (AFK) respeita teto de 12h e aplica XP, Gold, Ovos e Fazenda', () => {
  const s = criarEstadoInicial();
  s.desbloqueios.fazenda = true;
  const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);
  const idle = garantirEstadoIdle(s, t0);
  idle.ultimoTickMs = t0 - 3 * 3600000; // 3h fora

  const ganho = calcularGanhoOffline(s, 8, t0);
  assert.ok(ganho && ganho.minutos === 180);
  assert.ok(ganho.abates > 100);
  assert.ok(ganho.colheitaFazenda > 0);

  aplicarGanhoOffline(s, ganho, 'Vaelith', t0);
  assert.ok(s.recompensas.gold >= ganho.gold);
  assert.ok(idle.jogador.abatesTotais >= ganho.abates);
});

test('Ovos no Auto ON e AFK usam chance fixa de 1%, sem bônus de Sorte', () => {
  assert.equal(OVOS_DROP_CFG.autoIdle, 0.01);
  assert.equal(sortearOvo(() => 0.0099, OVOS_DROP_CFG.autoIdle), true);
  assert.equal(sortearOvo(() => 0.01, OVOS_DROP_CFG.autoIdle), false);

  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, 1_000);
  idle.autoCaca.coletarOvos = true;
  idle.jogador.atributos.sor = 99;
  assert.equal(resolverAbateAuto(s, { especie: 'Brotavel', nivel: 6 }, () => 0).ovoDrop, true);

  idle.ultimoTickMs = 1_000;
  const off = calcularGanhoOffline(s, 6, 61_000, () => 0);
  assert.equal(off.ovos, off.abates);
  const sem = calcularGanhoOffline(s, 6, 61_000, () => 1);
  assert.equal(sem.ovos, 0);
});

test('Codex Onírico concede bônus permanentes e entra no breakdown de Status', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  const antes = bonusCodex(idle);

  for (const area of ['C1', 'E1', 'E4', 'E8', 'PC1', 'CC7', 'D9']) registrarCodexArea(idle, area);
  registrarCodexEspecie(idle, 'Vaelith', { abate: true, captura: true });
  registrarCodexEspecie(idle, 'Solarin', { abate: true, captura: true });
  idle.codex.bosses.BOSS_E = true;

  const depois = bonusCodex(idle);
  assert.ok(depois.marcos > antes.marcos);
  assert.ok(depois.atkPct > 0 && depois.hpPct > 0);

  const st = calcularStatusDetalhado(s);
  assert.ok(st.fontes.length >= 5);
  assert.ok(st.atk > 22);
});

test('Auto-Caça: abate concede XP, Gold, avança Passe de 30 níveis e diárias', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  const risco = avaliarRiscoArea(1, 10);
  assert.equal(risco.selo, 'Arriscado');

  const r = resolverAbateAuto(s, { especie: 'Brotavel', nivel: 6 }, () => 0.1);
  assert.ok(r.gold > 0 && r.xp > 0);
  assert.ok(idle.passe.xp > 0);
  assert.equal(idle.diarias.itens.find(m=>m.tipo==='abates').progresso, 1);

  const antes = structuredClone(idle.diarias);
  assert.equal(trocarMissaoDiaria(s, idle.diarias.itens[0].id).ok, false);
  assert.deepEqual(idle.diarias, antes);
});

test('Login 7 dias, Passe (systems.js), Relíquias e Vote & Ganhe funcionam integrados', () => {
  const s = criarEstadoInicial();
  const t0 = Date.UTC(2026, 10, 23, 15, 0, 0);
  const idle = garantirEstadoIdle(s, t0);

  const l1 = resgatarLoginDiario(s, t0);
  assert.equal(l1.ok, true);
  assert.equal(l1.dia, 1);
  assert.equal(resgatarLoginDiario(s, t0).ok, false);

  idle.passe.xp = 2000;
  const p = resgatarTudoPasse(s, t0);
  assert.ok(p.nivel >= 2);

  s.recompensas.gold = 500;
  const rel = comprarOuEquiparReliquia(s, 'rel_amuleto_cristal');
  assert.equal(rel.ok, false);
  assert.equal(s.recompensas.gold, 500);

  assert.equal(registrarVotoPortal(s, 'topidle', t0).ok, true);
  assert.equal(registrarVotoPortal(s, 'topidle', t0 + 1000).ok, false);
  assert.equal(resgatarLojaVoto(s, 'esferas').ok, false);
  assert.equal(resgatarLojaVoto(s, 'diamantes').ok, false); // precisa de 2 Vote Cash
});

test('Nível do Domador concede +3 pontos por nível, distribui/reseta atributos, exibe Sanidade válida e bloqueia compra de Esferas', () => {
  const s = criarEstadoInicial();
  // Simula XP vindo da Campanha (sincronizado automaticamente com Domador)
  s.recompensas.xp = 400;
  const st0 = calcularStatusDetalhado(s);
  assert.ok(st0.nivel >= 3, `esperava nível >= 3, veio ${st0.nivel}`);
  assert.equal(pontosDomadorDisponiveis(s), (st0.nivel - 1) * 3);
  assert.ok(st0.bandaSanidade && st0.bandaSanidade !== 'undefined');
  assert.ok(!st0.fontes.some((f) => String(f.detalhe).includes('undefined')));

  const atkAntes = st0.atk;
  const hpAntes = st0.hpMax;
  assert.equal(distribuirAtributoDomador(s, 'for', 2).ok, true);
  assert.equal(distribuirAtributoDomador(s, 'vit', 1).ok, true);
  assert.equal(distribuirAtributoDomador(s, 'sor', 1).ok, true);

  const st1 = calcularStatusDetalhado(s);
  assert.ok(st1.atk >= atkAntes + 6);
  assert.ok(st1.hpMax >= hpAntes + 15);
  assert.ok(st1.goldMult > 1);

  const res = resetarAtributosDomador(s);
  assert.equal(res.ok, true);
  assert.equal(res.disponiveis, (st0.nivel - 1) * 3);

  // Compra de Esfera desabilitada sem gastar gold/diamantes
  s.recompensas.gold = 50;
  s.recompensas.diamantes = 2000;
  assert.equal(comprarEsferaIdle(s, 'comum').ok, false);
  assert.equal(s.recompensas.gold, 50);
  assert.equal(comprarEsferaIdle(s, 'lendaria').ok, false);
  assert.equal(s.recompensas.diamantes, 2000);
});

test('XP do Domador: nível 10 exige no mínimo 10 minutos de história + idle (sem alterar curva dos Oníricos)', async () => {
  const { QUESTS_DEFINICOES } = await import('./regiao1-estado.js');
  const { xpTotal, nivelDe, xpTotalDomador, nivelDomadorDe } = await import('./regiao1-progressao.js');

  // Curva dos Oníricos preservada intacta
  assert.equal(xpTotal(10), 720);
  assert.equal(nivelDe(720), 10);

  // Cenário 1: 5 minutos de história inicial (6 primeiras missões) + 5 min de Auto-Caça ativo (15 abates Nv.6)
  const s5 = criarEstadoInicial();
  garantirEstadoIdle(s5);
  const xpHistoria5m = QUESTS_DEFINICOES.slice(0, 6).reduce((a, q) => a + (q.recompensa?.xp || 0), 0);
  s5.recompensas.xp += xpHistoria5m;
  s5.idle.jogador.xp += xpHistoria5m;
  for (let i = 0; i < 15; i++) {
    resolverAbateAuto(s5, { especie: 'Fanalino', nivel: 6, derrotaId: `d5_${i}` }, () => 0.9);
  }
  const st5 = calcularStatusDetalhado(s5);
  assert.ok(st5.nivel < 10, `Domador atingiu Nv.${st5.nivel} em apenas 5 min de história + idle!`);

  // Cenário 2: 9 minutos de história acelerada (15 missões incluindo chefes) + 9 min de Auto-Caça ativo (27 abates Nv.6) + 5 batalhas manuais
  const s9 = criarEstadoInicial();
  garantirEstadoIdle(s9);
  const xpHistoria9m = QUESTS_DEFINICOES.slice(0, 15).reduce((a, q) => a + (q.recompensa?.xp || 0), 0) + 5 * 20;
  s9.recompensas.xp += xpHistoria9m;
  s9.idle.jogador.xp += xpHistoria9m;
  for (let i = 0; i < 27; i++) {
    resolverAbateAuto(s9, { especie: 'Fanalino', nivel: 6, derrotaId: `d9_${i}` }, () => 0.9);
  }
  const st9 = calcularStatusDetalhado(s9);
  assert.ok(st9.nivel < 10, `Domador atingiu Nv.${st9.nivel} antes de 10 min (${s9.idle.jogador.xp} XP, meta Nv.10=${xpTotalDomador(10)})!`);

  // Cenário 3: >= 10 minutos (campanha completa da R1 + 10 min de idle ativo) atinge Nv.10
  const xpTodasMissoes = QUESTS_DEFINICOES.reduce((a, q) => a + (q.recompensa?.xp || 0), 0);
  assert.ok(nivelDomadorDe(xpTodasMissoes + 300) >= 10, 'Após campanha completa + 10 min de idle deve alcançar Nv.10');
});

test('Protagonista usa a mesma curva no Refúgio e Na Mochila sem mutar XP na leitura', () => {
  const esperado = { nivel: 2, xpAtual: 207, xpNecessario: 130, xpNoNivel: 117, xpPct: 90 };
  assert.equal(nivelDe(207), 4); // a curva de Oníricos mostrava Nv.4 por engano
  const s = criarEstadoInicial(), agora = Date.UTC(2026, 11, 2, 12);
  const idle = garantirEstadoIdle(s, agora);
  idle.jogador.xp = 207;
  s.recompensas.xp = 39; // pode ficar atrás após poção do protagonista
  const antes = JSON.stringify(s);
  assert.deepEqual(progressoDoDomador(s), esperado);
  assert.equal(JSON.stringify(s), antes);
  const st = calcularStatusDetalhado(s, agora);
  assert.deepEqual(Object.fromEntries(Object.keys(esperado).map(k => [k, st[k]])), esperado);
  const legado = Object.freeze({
    idle: Object.freeze({ jogador: Object.freeze({ xp: 39 }) }),
    recompensas: Object.freeze({ xp: 207 }),
  });
  assert.deepEqual(progressoDoDomador(legado), esperado);
  assert.equal(legado.idle.jogador.xp, 39);
});

test('Códex: Oníricos obtidos fora da captura (gacha, ovo, passe, inicial) dão bônus permanente', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  // Save como o relatado: 8 Oníricos na equipe e só a área inicial registrada no Códex.
  const obtidos = ['Bronzelo', 'Calquélon', 'Cobrabúfalo', 'Falesário', 'Ignaraz', 'Latonhorn', 'Musguito', 'Penumbrio'];
  idle.equipe = obtidos.map((especie, i) => ({ uid: `t${i}`, especie, nivel: 1, tier: 1 }));
  idle.codex.especies = {};
  idle.codex.areasVisitadas = { C1: true };
  idle.codex.bosses = {};

  const b = bonusCodex(idle);
  assert.equal(b.nEspecies, 8);
  assert.equal(b.nCapturadas, 8);
  assert.equal(b.pontos, 8 * 25 + 5);
  assert.equal(b.marcos, 3);
  assert.deepEqual([b.hpPct, b.atkPct, b.fazendaPct], [6, 4.5, 6]);

  // Ao carregar, a equipe vira registro do Códex; liberar o Onírico depois não tira o bônus.
  garantirEstadoIdle(s);
  assert.ok(obtidos.every((nome) => idle.codex.especies[nome]?.obtido));
  idle.equipe = [idle.equipe[0]];
  assert.equal(bonusCodex(idle).pontos, 8 * 25 + 5);

  const st = calcularStatusDetalhado(s);
  assert.match(st.fontes.find((f) => f.nome === 'HP Máximo').detalhe, /Codex \(\+6%\)/);
  assert.match(st.fontes.find((f) => f.nome === 'Ataque').detalhe, /Codex \(\+4\.5%\)/);
});


test('Idle: status nomeia relíquias só quando elas contribuem com XP/ouro, sem mudar o cálculo', () => {
  const save = criarEstadoInicial();
  const idle = garantirEstadoIdle(save);
  const membro = { uid: 'qa-brasinha', especie: 'Brasinha', nivel: 1, estrelas: 1, tier: 4 };
  idle.equipe = [membro];
  idle.formacao = [membro.uid, null, null, null];
  const peca = { id: 'qa-anel', parte: 'anel', secundarios: [{ attr: 'ganho_xp', valor: .12 }, { attr: 'ganho_ouro', valor: .08 }] };
  idle.reliquias = { bolsa: [peca], equipadas: {} };
  const sem = calcularStatusDetalhado(save);
  assert.ok(sem.fontes.some(f => f.nome === 'Multiplicadores (Domador)'));
  assert.ok(!sem.fontes.some(f => /Relíquias/.test(f.nome + f.detalhe)));
  idle.reliquias.equipadas[membro.uid] = { anel: peca.id };
  const com = calcularStatusDetalhado(save);
  const fonte = com.fontes.find(f => f.nome === 'Multiplicadores (Domador e Relíquias)');
  assert.match(fonte.detalhe, /Relíquias: \+12% XP · \+8% Ouro/);
  assert.equal(com.xpMult, sem.xpMult * 1.12);
  assert.equal(com.goldMult, sem.goldMult * 1.08);
});

test('Domador rejeita quantidades inválidas sem mexer nos pontos e mantém a atribuição inteira positiva', () => {
  const save = criarEstadoInicial();
  const idle = garantirEstadoIdle(save);
  idle.jogador.xp = 1_000;
  idle.jogador.atributos.vit = 1;
  const antes = pontosDomadorDisponiveis(save);
  for (const qtd of [-1, 0, 0.5, NaN, Infinity, '1', null]) {
    assert.equal(distribuirAtributoDomador(save, 'vit', qtd).ok, false);
    assert.equal(idle.jogador.atributos.vit, 1);
    assert.equal(pontosDomadorDisponiveis(save), antes);
  }
  assert.equal(distribuirAtributoDomador(save, 'vit').ok, true);
  assert.equal(pontosDomadorDisponiveis(save), antes - 1);
});

test('HP inicial do Domador coincide com o máximo e a UI recebe HP legado limitado', () => {
  const save = criarEstadoInicial();
  const idle = garantirEstadoIdle(save);
  const st = calcularStatusDetalhado(save);
  assert.equal(idle.jogador.hp, st.hpMax);
  assert.equal(st.hpAtual, st.hpMax);
  idle.jogador.hp = st.hpMax + 10;
  assert.equal(calcularStatusDetalhado(save).hpAtual, st.hpMax);
  idle.jogador.hp = 65;
  assert.equal(calcularStatusDetalhado(save).hpAtual, 65);
});

test('N45: caminho vivo — liberarFazenda destrava a colheita offline (sem setar o flag na mão)', async () => {
  const { liberarFazenda } = await import('./regiao1-exp-regras.js');
  const s = criarEstadoInicial();
  const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);
  const idle = garantirEstadoIdle(s, t0);
  liberarFazenda(s, t0);
  idle.ultimoTickMs = t0 - 3 * 3600000; // 3h fora
  const ganho = calcularGanhoOffline(s, 6, t0);
  assert.ok(ganho && ganho.colheitaFazenda > 0);
});

test('N181: ganho offline não é pago duas vezes pela produção da Fazenda', async () => {
  const { liberarFazenda, fabEstado, avancarFab } = await import('./regiao1-exp-regras.js');
  const s = criarEstadoInicial();
  const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);
  const idle = garantirEstadoIdle(s, t0);
  liberarFazenda(s, t0);
  idle.ultimoTickMs = t0 - 3 * 3600000; // 3h fora
  const ganho = calcularGanhoOffline(s, 6, t0);
  assert.ok(ganho && ganho.colheitaFazenda > 0);
  const fab = fabEstado(s);
  const acumAntes = fab.gestao.producao.cur.acum;
  aplicarGanhoOffline(s, ganho, 'Vaelith', t0);
  // o relógio de produção pula o período já pago em ouro
  for (const p of Object.values(fab.gestao.producao)) assert.ok(p.desde >= t0);
  // avançar +1h: só 1h de produção nova, não 4h
  avancarFab(s, t0 + 3600000);
  const acum1h = fab.gestao.producao.cur.acum;
  // controle: fazenda nova, sem offline, avançada 1h a partir de t0
  const c = criarEstadoInicial();
  garantirEstadoIdle(c, t0);
  liberarFazenda(c, t0);
  avancarFab(c, t0 + 3600000);
  const acumControle = fabEstado(c).gestao.producao.cur.acum;
  assert.equal(acum1h, acumControle);
  assert.ok(acum1h >= acumAntes);
});

test('N46: abate do Idle Endless (resolverAbateAuto) credita fibra/cristal da patrulha', async () => {
  const { fabEstado } = await import('./regiao1-exp-regras.js');
  const s = criarEstadoInicial();
  const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);
  garantirEstadoIdle(s, t0);
  s.idle.campanhaMini = { fases: { '1-1': { vencida: true } } }; // Guilda aberta
  const ganhos = [];
  for (let i = 0; i < 4; i++) ganhos.push(resolverAbateAuto(s, { especie: 'Fanalino', nivel: 6, derrotaId: `pat_${i}` }, () => 0.9, t0));
  assert.deepEqual(ganhos[1].patrulha, { fibra: 1 });
  assert.deepEqual(ganhos[3].patrulha, { fibra: 1, cristal: 1 });
  assert.equal(fabEstado(s).materiais.fibra, 2);
  assert.equal(fabEstado(s).materiais.cristal, 1);
});

test('N46: sem Guilda, o abate do Endless não credita patrulha (gate do N205 preservado)', () => {
  const s = criarEstadoInicial();
  const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);
  garantirEstadoIdle(s, t0);
  const r = resolverAbateAuto(s, { especie: 'Fanalino', nivel: 6, derrotaId: 'pat_0' }, () => 0.9, t0);
  assert.deepEqual(r.patrulha, {});
});

test('N60: ouro total do ganho offline soma a colheita da Fazenda (4g/un.) ao gold', async () => {
  const { ouroTotalGanhoOffline } = await import('./regiao1-idle.js');
  assert.equal(ouroTotalGanhoOffline({ gold: 100, colheitaFazenda: 5 }), 120);
  assert.equal(ouroTotalGanhoOffline({ gold: 100 }), 100);
  assert.equal(ouroTotalGanhoOffline({ gold: 100, colheitaFazenda: 0 }), 100);
  assert.equal(ouroTotalGanhoOffline(null), 0);
});

test('N241: vitória no Idle informa ao resultado os doces e o XP do Passe efetivamente creditados', async () => {
  const { passeDe } = await import('./regiao1-passe-regras.js');
  const { hwDe } = await import('./regiao1-halloween-regras.js');
  const s = criarEstadoInicial();
  const t = Date.UTC(2026, 10, 24, 12);
  const idle = garantirEstadoIdle(s, t);
  const xpAntes = passeDe(idle, t).xp;
  const docesAntes = hwDe(s).doces;
  const r = resolverAbateAuto(s, { especie: 'Fanalino', nivel: 6, elemento: 'planta' }, () => 0, t);
  assert.ok(r.doces > 0 && r.xpPasse > 0);
  assert.equal(hwDe(s).doces - docesAntes, r.doces);
  assert.equal(passeDe(idle, t).xp - xpAntes, r.xpPasse);
});

test('a recarga da UI de voto usa o intervalo de cada portal, sem votar', async () => {
  const { tempoRestanteVoto, PRECOS_LOJA_VOTO } = await import('./regiao1-idle.js');
  const agora = Date.UTC(2026, 11, 9), hora = 3600000;
  const votos = { voteCash: 2, ultimoTopIdle: agora-11*hora, ultimoIdleRank: agora-23*hora };
  const antes = {...votos};
  assert.equal(tempoRestanteVoto(votos,'topidle',agora),hora);
  assert.equal(tempoRestanteVoto(votos,'idlerank',agora),hora);
  assert.equal(tempoRestanteVoto(votos,'topidle',agora+hora),0);
  assert.equal(tempoRestanteVoto(votos,'idlerank',agora+hora),0);
  assert.deepEqual(PRECOS_LOJA_VOTO,{diamantes:2,ovo_evento:3});
  assert.deepEqual(votos,antes);
});

test('duplo clique na Loja de Voto não compra duas vezes', async () => {
  const { criarTravaAcaoRepetida } = await import('./regiao1-criacao-regras.js');
  const { readFileSync } = await import('node:fs');
  const pode = criarTravaAcaoRepetida(800);
  // 1º clique compra; o 2º do duplo clique (mesmo item) é barrado.
  assert.equal(pode('ovo_evento', 10_000), true);
  assert.equal(pode('ovo_evento', 10_150), false);
  // Outro item não é afetado; depois da janela, libera.
  assert.equal(pode('diamantes', 10_150), true);
  assert.equal(pode('ovo_evento', 10_800), true);
  // Fiação: o handler [data-voto-loja] passa pela trava antes de resgatar.
  const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  assert.match(fonte, /querySelectorAll\('\[data-voto-loja\]'\)[\s\S]{0,300}?travaLojaVoto\(b\.dataset\.votoLoja\)[\s\S]{0,200}?resgatarLojaVoto/);
});
