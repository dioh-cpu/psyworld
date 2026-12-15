import { renderizarPainelMissoes, tratarCliqueMissoes, estatisticasComArteMissao } from './regiao1-missoes-ui.js';
import { avisosAcoes } from './regiao1-avisos-acoes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MISSOES_PARALELAS_CATALOGO,
  missoesDe,
  CATALOGO_MARCOS,
  listarParalelasCapitulo,
  iniciarParalela, resgatarPremioParalela, registrarAvisosParalelas,
  avancarEtapaParalela, concluirBatalhaParalela,
  resgatarReliquiaMareNasRedes,
  registrarMarco,
  sincronizarMarcosDoSave,
  listarMarcosPorCategoria,
  temPremioMissaoPendente,
  coletarMarco,
} from './regiao1-missoes-regras.js';
import { concluirFaseCampanhaMini, concederDropsRepeticaoMini, FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle, registrarCodexEspecie } from './regiao1-idle.js';
import { expDe, invocarMultiplo, invocarPremioTutorial11, invocacoesGratisDe } from './regiao1-exp-regras.js';
import { concederReliquia, reliquiasDe, reforcarReliquia, criarArmaUnica } from './regiao1-reliquias-regras.js';
import { darPocao, usarPocao } from './regiao1-halloween-regras.js';
import { concluirAndarTorreElemental } from './regiao1-torres-regras.js';
import { concluirCalaboucoNivel } from './regiao1-calaboucos-regras.js';
import { validateSave } from '../../../api/_lib/confusion-save-lib.js';

const novoSave = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 10_000_000);
  s.idle.equipe = [
    { uid: 'u0', especie: 'Brasinha', nivel: 100, xp: 0, tier: 4, estrelas: 6 },
    { uid: 'u1', especie: 'Gotalume', nivel: 100, xp: 0, tier: 4, estrelas: 2 },
    { uid: 'u2', especie: 'Sementil', nivel: 100, xp: 0, tier: 4, estrelas: 1 },
  ];
  s.idle.formacao = ['u0', 'u1', 'u2', null];
  return s;
};

test('Missões paralelas: 20 por capítulo (240 total), diálogo + batalhas, relíquia rara + título + enfeite do Refúgio', () => {
  assert.equal(MISSOES_PARALELAS_CATALOGO.length, 240);
  const s = novoSave();
  assert.equal(iniciarParalela(s, 'par_2_1').ok, false);

  // Libera fase 2-3, 2-6 e 2-9
  const cm = s.idle.campanhaMini;
  cm.fases['1-10'] = { vencida: true, estrelas: 3 };
  cm.fases['2-2'] = { vencida: true, estrelas: 3 };
  cm.fases['2-3'] = { vencida: true, estrelas: 3 };
  cm.fases['2-6'] = { vencida: true, estrelas: 3 };
  cm.fases['2-9'] = { vencida: true, estrelas: 3 };

  const listaCap2 = listarParalelasCapitulo(s, 2);
  assert.equal(listaCap2.length, 20);
  assert.equal(listaCap2[0].titulo, 'O apicultor desaparecido');
  assert.equal(listaCap2[1].titulo, 'Resina nas Cristas');
  assert.equal(listaCap2[2].titulo, 'O sino de bronze');
  assert.equal(listaCap2.slice(0, 3).every((p) => p.estado === 'ativa' && p.etapaAtual.tipo === 'batalha'), true);
  assert.ok(listaCap2.every((p) => Boolean(p.titulo && p.objetivo && p.faseRequisitoId)));

  // Executa as 3 paralelas principais do Cap 2: derrota não avança, diálogo + vitórias avançam, paga uma única vez
  for (const p of listaCap2.slice(0, 3)) {
    const ini = iniciarParalela(s, p.id);
    assert.equal(ini.ok, true);
    assert.equal(ini.etapaAtual.tipo, 'batalha');
    assert.equal(resgatarPremioParalela(s, p.id).ok, false);
    assert.equal(avancarEtapaParalela(s, p.id, { fim: 'derrota' }).ok, false);
    for (let k = 1; k < p.etapas.length; k++) {
      const r = avancarEtapaParalela(s, p.id, { fim: 'vitoria' });
      assert.equal(r.ok, true);
      if (k === p.etapas.length - 1) {
        assert.equal(r.premioPronto, true);
        assert.equal(r.premios, undefined);
        const resgate = resgatarPremioParalela(s, p.id);
        assert.equal(resgate.concluida, true);
        assert.equal(resgate.premios.diamantes, 30);
        assert.equal(resgate.premios.reliquia.raridade, 'rara');
        assert.equal(resgatarPremioParalela(s, p.id).jaConcluida, true);
        assert.ok(s.idle.missoes.titulos[p.recompensa.tituloPerfil]);
        if (p.id === 'par_2_3') assert.ok(resgate.premios.enfeiteLiberado);
      }
    }
    assert.equal(avancarEtapaParalela(s, p.id, { fim: 'vitoria' }).ok, false);
  }
  assert.equal(s.recompensas.diamantes, 90);
  assert.equal(s.idle.missoes.enfeitesRefugio.enf_cap_2, true);
});

test('Missões de marco: ganchos, categorias, coleta única, selo pendente e persistência no save', () => {
  const s = novoSave();
  // Marco obrigatório: fase 1-5 do Capítulo 1 (disparado pela Campanha Mini via gancho)
  for (let n = 1; n <= 5; n++) {
    concluirFaseCampanhaMini(s, `1-${n}`, { fim: 'vitoria', todosVivos: true, classes: { guerreiro: 1, tanque: 1, mago: 1, assassino: 1, suporte: 1 }, elementos: { planta: 2 }, supremasUsadas: 1 }, { batalhaId: `m_${n}` });
  }
  assert.equal(temPremioMissaoPendente(s), true);
  assert.equal(coletarMarco(s, 'marco_cm_1_5').premio.diamantes, 30);
  assert.equal(coletarMarco(s, 'marco_cm_1_5').ok, false); // coleta única

  // Marcos de Calabouço (10x Forja Rubra + nv 10/13), Torre Elemental (5), Torre Única (10), Oníricos (3 nv100, 6★, evolução), Relíquia, Arma Única e Coleção
  for (let i = 0; i < 10; i++) registrarMarco(s, 'calabouco', { calabouco: 'forja-rubra', nivel: 13 });
  registrarMarco(s, 'torre_elemental', { andar: 50 });
  registrarMarco(s, 'torre_unica', { andar: 10 });
  registrarMarco(s, 'evolucao');
  registrarMarco(s, 'reliquia_conjunto4');
  registrarMarco(s, 'reliquia_reforco', { nivel: 15 });
  registrarMarco(s, 'arma_unica');
  for (let i = 0; i < 30; i += 1) registrarCodexEspecie(s.idle, 'Espécie de teste ' + i, { captura: true });

  assert.equal(coletarMarco(s, 'marco_cal_forja-rubra_10').ok, true);
  assert.equal(coletarMarco(s, 'marco_cal_nv10').premio.reliquia.raridade, 'lendaria');
  assert.equal(coletarMarco(s, 'marco_cal_nv13').premio.reliquia.raridade, 'lendaria');
  assert.equal(coletarMarco(s, 'marco_torre_el_50').premio.diamantes, 100);
  assert.equal(coletarMarco(s, 'marco_torre_unica_10').premio.fragmentoEscolha, 1);
  assert.equal(s.idle.armasUnicas.escolhasPendentes, 1);
  assert.equal(coletarMarco(s, 'marco_3_nv_100').premio.ticketsPermanentes, 1);
  assert.equal(coletarMarco(s, 'marco_6_estrelas').premio.ticketsPermanentes, 1);
  assert.equal(coletarMarco(s, 'marco_rel_conj_4').premio.diamantes, 50);
  assert.equal(coletarMarco(s, 'marco_rel_mais_15').premio.moedasCalabouco, 20);
  assert.equal(coletarMarco(s, 'marco_arma_unica_1').premio.diamantes, 100);
  assert.equal(coletarMarco(s, 'marco_col_30').premio.ticketsPermanentes, 3);
  assert.equal(expDe(s).ticketsSemanais || 0, 0);
  assert.ok(s.idle.armasUnicas.liberadasPorNivel100.ignavor);
  assert.equal(s.idle.armasUnicas.liberadasPorNivel100.Brasinha, undefined);

  const grupos = listarMarcosPorCategoria(s);
  assert.ok(grupos.Campanha && grupos.Calabouços && grupos.Torres && grupos.Oníricos && grupos.Relíquias);
  assert.ok(CATALOGO_MARCOS.length >= 35);

  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(rec.idle.missoes.marcosColetados.marco_cm_1_5, true);
  assert.equal(rec.idle.armasUnicas.escolhasPendentes, 1);
  assert.equal(validateSave({ game: 'confusion-waves', regiao1: JSON.parse(serializarEstado(rec)), conta: rec.conta }).ok, true);
});

test('Marcos (N6): sincronizarMarcosDoSave grava liberadasPorNivel100 com o slug da linhagem; forja grátis funciona sem a unidade Nv.100 em equipe/banco', () => {
  const s = novoSave(); // Brasinha Nv.100 em equipe
  sincronizarMarcosDoSave(s);
  assert.ok(s.idle.armasUnicas.liberadasPorNivel100.ignavor);
  assert.equal(s.idle.armasUnicas.liberadasPorNivel100.Brasinha, undefined);
  // Unidade consumida (subirEstrela/fusão): sai de equipe/banco.
  s.idle.equipe = s.idle.equipe.filter((u) => u.especie !== 'Brasinha');
  s.idle.banco = [];
  const cr = criarArmaUnica(s, 'Brasinha');
  assert.equal(cr.ok, true);
  assert.equal(cr.estado.viaNivel100, true);
  assert.equal(s.idle.armasUnicas.fragmentos.ignavor || 0, 0); // grátis: não gastou fragmentos
});

test('Treino conta uma subida real de Onírico por poção e vitória, nunca reconta o mesmo combate', () => {
  const s = novoSave(), equipe = s.idle.equipe;
  const acao = () => missoesDe(s).acoesParalelas.subir_nivel_onirico || 0;
  s.idle.campanhaMini.fases['1-2'] = { vencida: true, estrelas: 3 };
  iniciarParalela(s, 'par_1_5');
  darPocao(s, 'pocao_xp_p', 3);
  equipe[0].nivel = 5; // +80 sobe um nível.
  assert.equal(usarPocao(s,'alvo-invalido','pocao_xp_p').ok,false);
  assert.equal(usarPocao(s,'domador','pocao_xp_p').ok,false); // Poção de Onírico não é aceita pelo Domador.
  assert.equal(acao(),0);
  assert.ok(usarPocao(s,'u2','pocao_xp_p').ok); // nível alto: XP sem subir.
  assert.equal(acao(),0);
  assert.ok(usarPocao(s,'u0','pocao_xp_p').subiu > 0);
  assert.equal(acao(),1);
  assert.equal(avancarEtapaParalela(s,'par_1_5').progresso,1);
  for (const u of equipe.slice(1)) { u.nivel = 1; u.xp = 0; }
  const op = { batalhaId: 'treino-eqp-1', rng: () => 0.99 };
  const win = { fim: 'vitoria', aliados: [{ hp: 10, classe: 'guerreiro', elemento: 'fogo' }] };
  assert.ok(concluirFaseCampanhaMini(s,'1-1',win,op).venceu);
  assert.equal(acao(),3);
  assert.ok(concluirFaseCampanhaMini(s,'1-1',win,op).jaPago);
  assert.equal(acao(),3);
  const antes = structuredClone(s.recompensas);
  assert.equal(listarParalelasCapitulo(s,1).find(p => p.id === 'par_1_5').etapaAtual.tipo,'batalha');
  assert.deepEqual(s.recompensas,antes);
});

test('Chamado conta pelo resultado real no Permanente, inclui grátis/tutorial sem repetição', () => {
  const s = novoSave();
  const acao = () => missoesDe(s).acoesParalelas.invocar_banner || 0;
  assert.equal(invocarPremioTutorial11(s).ok,false);
  assert.equal(acao(),0);
  invocacoesGratisDe(s);
  expDe(s).gratis.saldo = 0;
  expDe(s).tickets = 0;
  assert.equal(invocarMultiplo(s,1).ok,false);
  assert.equal(acao(),0);
  s.idle.campanhaMini.fases['1-1'] = { vencida: true, estrelas: 3 };
  s.idle.exp.tut.trilha_interativa = 'invocacao_11';
  assert.equal(invocarPremioTutorial11(s,() => 0.24).qtd,10);
  assert.equal(acao(),10);
  assert.equal(invocarPremioTutorial11(s).ok,false);
  assert.equal(acao(),10);
  assert.equal(expDe(s).tickets,0);
  assert.equal(expDe(s).gratis.saldo,0);
  s.idle.campanhaMini.fases['1-4'] = { vencida: true };
  const chamado = iniciarParalela(s, 'par_1_9');
  assert.equal(chamado.progressoAcao, 0); // as 10 invocações do tutorial ocorreram antes da missão
  assert.equal(avancarEtapaParalela(s, 'par_1_9').acaoPendente, true);
  expDe(s).gratis.saldo = 1;
  assert.equal(invocarMultiplo(s,1,() => 0.24).qtd,1);
  assert.equal(acao(),11);
  const antes = structuredClone(s.recompensas);
  assert.equal(listarParalelasCapitulo(s,1).find(p => p.id === 'par_1_9').etapaAtual.tipo,'batalha');
  assert.deepEqual(s.recompensas,antes);
  s.idle.missoes.paralelasConcluidas.par_1_9 = true;
  assert.equal(avancarEtapaParalela(s,'par_1_9').jaConcluida,true);
  assert.deepEqual(s.recompensas,antes);
});

test('Maré nas Redes guarda só a relíquia com bolsa cheia, persiste e permite resgate único', () => {
  const s = novoSave();
  const rel = reliquiasDe(s);
  for (let i = 0; i < 200; i++) assert.ok(concederReliquia(s, { elemento: 'agua' }).ok);
  assert.equal(rel.bolsa.length, 200);
  s.idle.campanhaMini.fases['1-3'] = { vencida: true };
  const p = listarParalelasCapitulo(s, 1).find(x => x.id === 'par_1_1');
  iniciarParalela(s, p.id);
  for (const etapa of p.etapas.filter(e => e.tipo === 'batalha')) assert.ok(avancarEtapaParalela(s,p.id,{venceu:true},{etapaEsperada:etapa.id}).ok);
  assert.equal(s.recompensas.diamantes, 0);
  const r = resgatarPremioParalela(s,p.id);
  assert.equal(r.premios.reliquiaPendente,true);
  assert.equal(r.premios.reliquia,null);
  assert.equal(s.recompensas.diamantes,30);
  assert.ok(s.idle.missoes.titulos[p.recompensa.tituloPerfil]);
  assert.equal(resgatarReliquiaMareNasRedes(s).lotada,true);
  assert.equal(avancarEtapaParalela(s,p.id,{venceu:true}).jaConcluida,true);
  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(validateSave({ game:'confusion-waves', regiao1: JSON.parse(serializarEstado(rec)), conta: rec.conta }).ok,true);
  assert.ok(listarParalelasCapitulo(rec,1).find(x => x.id === p.id).reliquiaPendente);
  const painel = filtro => renderizarPainelMissoes(rec, 1, { capParalela: 1, st: { filtro, selId: p.id } });
  assert.match(painel('disponiveis'), /data-mis-resgatar-reliquia-mare/);
  assert.match(painel('concluidas'), /data-mis-resgatar-reliquia-mare/);
  assert.equal(resgatarReliquiaMareNasRedes(rec).lotada,true);
  rec.idle.reliquias.bolsa.pop();
  const r2 = resgatarReliquiaMareNasRedes(rec);
  assert.ok(r2.ok);
  assert.equal(r2.reliquia.fonte,'par:par_1_1');
  assert.doesNotMatch(painel('disponiveis'), /data-mis-resgatar-reliquia-mare|data-mis-par-sel="par_1_1"/);
  assert.match(painel('concluidas'), /data-mis-par-sel="par_1_1"/);
  assert.equal(r2.reliquia.elemento,p.recompensa.reliquiaElemento);
  assert.equal(r2.reliquia.raridade,'rara');
  assert.equal(rec.recompensas.diamantes,30);
  assert.ok(rec.idle.missoes.titulos[p.recompensa.tituloPerfil]);
  assert.equal(resgatarReliquiaMareNasRedes(rec).ok,false);
  const depois = desserializarEstado(serializarEstado(rec));
  assert.equal(resgatarReliquiaMareNasRedes(depois).ok,false);
  assert.equal(depois.idle.reliquias.bolsa.filter(it=>it.fonte==='par:par_1_1').length,1);
  const antigo = novoSave();
  missoesDe(antigo).paralelasConcluidas[p.id] = true;
  assert.equal(resgatarReliquiaMareNasRedes(antigo).ok,false);
});

test('N33: paralela com relíquia e bolsa cheia não consome a missão; retry após liberar espaço paga tudo uma vez', () => {
  const s = novoSave();
  const rel = reliquiasDe(s);
  for (let i = 0; i < 200; i++) assert.ok(concederReliquia(s, { elemento: 'agua' }).ok);
  s.idle.campanhaMini.fases['1-6'] = { vencida: true };
  const p = listarParalelasCapitulo(s, 1).find(x => x.id === 'par_1_2');
  iniciarParalela(s, p.id);
  for (const etapa of p.etapas.filter(e => e.tipo === 'batalha')) assert.ok(avancarEtapaParalela(s,p.id,{venceu:true},{etapaEsperada:etapa.id}).ok);
  const r = resgatarPremioParalela(s,p.id);
  assert.equal(r.ok,false);
  assert.equal(r.lotada,true);
  assert.equal(s.recompensas.diamantes,0);
  assert.equal(s.idle.missoes.paralelasConcluidas[p.id],undefined);
  assert.equal(rel.bolsa.length,200);
  rel.bolsa.pop();
  const r2 = resgatarPremioParalela(s,p.id);
  assert.equal(r2.ok,true);
  assert.equal(r2.premios.diamantes,30);
  assert.equal(r2.premios.reliquia.raridade,'rara');
  assert.equal(r2.premios.reliquia.fonte,'par:par_1_2');
  assert.equal(s.recompensas.diamantes,30);
  assert.equal(resgatarPremioParalela(s,p.id).jaConcluida,true);
  assert.equal(rel.bolsa.filter(it=>it.fonte==='par:par_1_2').length,1);
});

test('Marco de 30★ em um capítulo paga cinco tickets permanentes uma vez e não reabre resgates antigos', () => {
  const s = novoSave();
  const id = 'marco_est_30_1';
  const e = expDe(s);
  const tickets = e.tickets || 0;
  const semanais = e.ticketsSemanais || 0;
  const fases = s.idle.campanhaMini.fases;
  for (let n = 1; n <= 10; n++) fases['1-' + n] = { vencida: true, estrelas: n === 10 ? 2 : 3 };
  assert.equal(coletarMarco(s, id).ok, false);
  fases['1-10'].estrelas = 3;
  const marco = listarMarcosPorCategoria(s).Campanha.find(item => item.id === id);
  assert.equal(marco.pronto, true);
  assert.deepEqual(marco.premio, { ticketsPermanentes: 5 });
  const antigo = desserializarEstado(serializarEstado(s));
  missoesDe(antigo).marcosColetados[id] = true; // já recebeu um ticket antes do ajuste
  expDe(antigo).tickets = tickets + 1;
  const relido = desserializarEstado(serializarEstado(antigo));
  assert.equal(coletarMarco(relido, id).jaColetado, true);
  assert.equal(expDe(relido).tickets, tickets + 1);
  assert.deepEqual(coletarMarco(s, id).premio, { ticketsPermanentes: 5 });
  assert.equal(coletarMarco(s, id).jaColetado, true);
  assert.equal(e.tickets, tickets + 5);
  assert.equal(e.ticketsSemanais || 0, semanais);

});

test('Marcos de 30★ avançam em 1, 3, 5, 8 e 12 capítulos, sempre com resgate único', () => {
  const s = novoSave();
  const lista = [ [1,5], [3,5], [5,6], [8,6], [12,7] ];
  const marcos = CATALOGO_MARCOS.filter(x => x.chave === 'capitulos30Estrelas');
  assert.deepEqual(marcos.map(x => [x.meta, x.premio.ticketsPermanentes]), lista);
  const fase = s.idle.campanhaMini.fases;
  const r0 = structuredClone(s.recompensas);
  let acumulado = expDe(s).tickets || 0;
  for (let c = 1; c <= 12; c++) {
    for (let n = 1; n <= 10; n++) fase[`${c}-${n}`] = { vencida:true, estrelas:n === 10 ? 2 : 3 };
    const limiar = lista.find(([meta]) => meta === c);
    if (!limiar) { fase[`${c}-10`].estrelas = 3; continue; }
    const id = `marco_est_30_${c}`;
    assert.equal(coletarMarco(s,id).ok,false);
    fase[`${c}-10`].estrelas = 3;
    const marco = listarMarcosPorCategoria(s).Campanha.find(x => x.id === id);
    assert.equal(marco.pronto,true);
    assert.deepEqual(coletarMarco(s,id).premio,{ ticketsPermanentes:limiar[1] });
    assert.equal(coletarMarco(s,id).jaColetado,true);
    acumulado += limiar[1];
    assert.equal(expDe(s).tickets,acumulado);
  }
  assert.deepEqual(s.recompensas,r0);
});

test('Saves antigos conservam os tickets e não reabrem marcos de 30★ já coletados', () => {
  const s = novoSave();
  const m = missoesDe(s);
  m.progresso.capitulos30Estrelas = 12;
  for (const id of [1,5,12]) m.marcosColetados[`marco_est_30_${id}`] = true;
  expDe(s).tickets = 13;
  const r = desserializarEstado(serializarEstado(s));
  for (const id of [1,5,12]) assert.equal(coletarMarco(r,`marco_est_30_${id}`).jaColetado,true);
  assert.equal(expDe(r).tickets,13);
  for (const [meta,qtd] of [[3,5],[8,6]]) {
    const id = `marco_est_30_${meta}`;
    assert.deepEqual(coletarMarco(r,id).premio,{ ticketsPermanentes:qtd });
    assert.equal(coletarMarco(r,id).jaColetado,true);
  }
  assert.equal(expDe(r).tickets,24);
});

test('Forja usa só reforços reais após desbloqueio; preserva etapa legada e prêmio único', () => {
  const s = novoSave(), id = 'par_1_4';
  const abrir = save => listarParalelasCapitulo(save, 1).find(p => p.id === id);
  assert.equal(iniciarParalela(s, id).ok, false);
  const rel = concederReliquia(s, { elemento: 'fogo', raridade: 'rara', rng: () => 0.1 }).reliquia;
  s.recompensas.gold = 100_000;
  reliquiasDe(s).poReforco = 100_000;
  for (let n = 0; n < 5; n++) assert.equal(reforcarReliquia(s, rel.id).ok, true);
  s.idle.campanhaMini.fases['1-1'] = { vencida: true, estrelas: 3 };
  registrarMarco(s, 'campanha_fase', { faseId:'1-1', capitulo:1 });
  assert.equal(abrir(s).progressoAcao, 0);
  assert.equal(abrir(s).etapaAtual.texto, 'Fortalecer relíquias 5 vezes');
  assert.equal(abrir(s).acaoPronta, false);
  assert.equal(abrir(s).acaoHistoricoLegado, false);
  assert.equal(avancarEtapaParalela(s, id, { venceu: true }).progresso, 0); // não passa mesmo com flag de vitória
  assert.equal(reforcarReliquia(s, 'nao-e-reliquia').ok, false);
  assert.equal(abrir(s).progressoAcao, 0);
  assert.equal(reforcarReliquia(s, rel.id).ok, true);
  let rest = desserializarEstado(serializarEstado(s));
  assert.equal(abrir(rest).progressoAcao, 1);
  assert.equal(iniciarParalela(rest, id).progressoAcao, 1); // reabrir não redefine início
  for (let n = 0; n < 4; n++) assert.equal(reforcarReliquia(rest, rel.id).ok, true);
  assert.equal(abrir(rest).etapaAtual.tipo, 'batalha');
  assert.equal(avancarEtapaParalela(rest, id).ok, false);
  assert.equal(avancarEtapaParalela(rest, id, { venceu: true }).premioPronto, true);
  assert.equal(resgatarPremioParalela(rest, id).concluida, true);
  assert.equal(avancarEtapaParalela(rest, id, { venceu: true }).jaConcluida, true);
  delete missoesDe(s).paralelasInicioAcao[id]; // save anterior ao snapshot por missão
  rest = desserializarEstado(serializarEstado(s));
  assert.equal(abrir(rest).etapaAtual.tipo, 'batalha'); // save legado mantém contagem acumulada
  assert.equal(abrir(rest).premioPronto, false);
});

test('Marcha usa só vitórias jogadas no próprio capítulo após desbloquear, com derrota/repetição idêntica excluídas', () => {
  let s = novoSave();
  const id = 'par_1_6';
  s.idle.campanhaMini.fases['1-2'] = { vencida: true };
  assert.equal(iniciarParalela(s, id).progressoAcao, 0);
  s = desserializarEstado(serializarEstado(s));
  assert.equal(listarParalelasCapitulo(s, 1).find(p => p.id === id).acaoHistoricoLegado, false); // snapshot zero persiste
  const win = { fim: 'vitoria', aliados: [{ hp: 10, classe: 'guerreiro', elemento: 'fogo' }] };
  concluirFaseCampanhaMini(s, '1-1', { ...win, fim: 'derrota' }, { batalhaId: 'lose' });
  registrarMarco(s, 'campanha_fase', { faseId: '2-1', capitulo: 2 });
  assert.equal(avancarEtapaParalela(s, id).progresso, 0);
  const op = { batalhaId: 'win1' };
  assert.ok(concluirFaseCampanhaMini(s, '1-1', win, op).venceu);
  assert.ok(concluirFaseCampanhaMini(s, '1-1', win, op).jaPago);
  assert.equal(avancarEtapaParalela(s, id).progresso, 1);
  assert.ok(concluirFaseCampanhaMini(s, '1-1', win, { batalhaId: 'win2' }).venceu);
  assert.equal(listarParalelasCapitulo(s, 1).find(p=>p.id === id).etapaAtual.tipo, 'batalha');
});

test('Vitórias reais na Torre e no Calabouço cumprem Ascensão e Caça, sem contar derrota nem duplicata', () => {
  const s = novoSave();
  const torre = 'par_1_7', caca = 'par_1_8';
  s.idle.campanhaMini.capitulosConcluidos[4] = true;
  for (const n of [3, 4]) s.idle.campanhaMini.fases['1-' + n] = { vencida: true };
  assert.ok(iniciarParalela(s, torre).ok);
  assert.ok(iniciarParalela(s, caca).ok);
  assert.equal(avancarEtapaParalela(s, torre).progresso, 0);
  assert.equal(avancarEtapaParalela(s, caca).progresso, 0);
  concluirAndarTorreElemental(s, 'chama', 1, { venceu: false }, { batalhaId: 'torre-perdeu' });
  concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: false }, { batalhaId: 'calabouco-perdeu' });
  assert.equal(avancarEtapaParalela(s, torre).progresso, 0);
  assert.equal(avancarEtapaParalela(s, caca).progresso, 0);
  for (const n of [1, 2]) {
    const op = { batalhaId: 'torre-' + n, rng: () => 0.99 };
    assert.ok(concluirAndarTorreElemental(s, 'chama', n, { venceu: true }, op).venceu);
    assert.ok(concluirAndarTorreElemental(s, 'chama', n, { venceu: true }, op).jaPago);
    if (n === 1) assert.equal(avancarEtapaParalela(s, torre).progresso, 1);
  }
  assert.equal(listarParalelasCapitulo(s, 1).find(p=>p.id === torre).etapaAtual.tipo, 'batalha');
  assert.ok(concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true }, { batalhaId: 'calabouco-1' }).venceu);
  assert.equal(listarParalelasCapitulo(s, 1).find(p=>p.id === caca).etapaAtual.tipo, 'batalha');
});

test('Maré vincula vitória aos Batedores ou à Guarda; replay, derrota e recarga não antecipam o saque', () => {
  let s = novoSave();
  s.idle.campanhaMini.fases['1-3'] = { vencida: true };
  const id = 'par_1_1', rels = () => reliquiasDe(s).bolsa.filter(x => x.fonte === `par:${id}`);
  assert.ok(iniciarParalela(s, id).ok);
  assert.equal(avancarEtapaParalela(s, id).ok, false);
  assert.equal(rels().length,0);
  assert.equal(resgatarReliquiaMareNasRedes(s).ok,false);
  assert.equal(avancarEtapaParalela(s,id,{venceu:false},{etapaEsperada:'b1'}).ok,false);
  assert.equal(missoesDe(s).paralelasAtivas[id],1);
  const r1 = avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b1'});
  assert.equal(r1.concluida,false);
  assert.equal(r1.premios,undefined);
  s = desserializarEstado(serializarEstado(s));
  assert.equal(avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b1'}).etapaAlterada,true);
  assert.equal(avancarEtapaParalela(s,id,{venceu:false},{etapaEsperada:'b2'}).ok,false);
  assert.equal(rels().length,0);
  assert.equal(s.recompensas.diamantes,0);
  const r2 = avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b2'});
  assert.equal(r2.premioPronto,true);
  assert.equal(rels().length,0);
  assert.equal(s.recompensas.diamantes,0);
  const aindaPronta = desserializarEstado(serializarEstado(s));
  assert.equal(listarParalelasCapitulo(aindaPronta,1).find(p=>p.id === id).premioPronto,true);
  const premio = resgatarPremioParalela(s,id).premios;
  assert.equal(premio.diamantes,30);
  assert.equal(premio.reliquia.raridade,'rara');
  assert.equal(rels().length,1);
  assert.equal(avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b2'}).jaConcluida,true);
  assert.equal(resgatarReliquiaMareNasRedes(s).ok,false);
  s = desserializarEstado(serializarEstado(s));
  assert.equal(rels().length,1);
  assert.equal(s.recompensas.diamantes,30);
});


test('Permanente conta invocações reais e paga 10 aos 50, 100 e assim por diante', () => {
  const s = novoSave(), e = expDe(s);
  e.tickets = 0;
  e.pulls = 49;
  s.idle.hw = { total: 200 };
  s.idle.calaboucos = { pulls: 400, invocacoes: 400 };
  const marco = (save) => listarMarcosPorCategoria(save).Invocações[0];
  assert.equal(marco(s).meta, 50);
  assert.equal(marco(s).atual, 49);
  assert.equal(marco(s).pronto, false);
  assert.equal(coletarMarco(s, marco(s).id).ok, false);
  assert.equal(invocarMultiplo(s, 1, () => 0.1).qtd, 1);
  assert.equal(marco(s).meta, 50);
  assert.equal(marco(s).pronto, true);
  assert.equal(coletarMarco(s, marco(s).id).premio.ticketsPermanentes, 10);
  const salvo = desserializarEstado(serializarEstado(s));
  const es = expDe(salvo);
  assert.equal(es.tickets, 10);
  assert.equal(coletarMarco(salvo, 'marco_invocacoes_permanentes_50').jaColetado, true);
  es.pulls = 99;
  assert.equal(marco(salvo).meta, 100);
  assert.equal(marco(salvo).pronto, false);
  assert.equal(invocarMultiplo(salvo, 1, () => 0.1).qtd, 1);
  assert.equal(marco(salvo).pronto, true);
  assert.equal(coletarMarco(salvo, marco(salvo).id).premio.ticketsPermanentes, 10);
  assert.equal(es.tickets, 20);
  assert.equal(marco(salvo).meta, 150);
  assert.equal(marco(salvo).pronto, false);
});

test('Marcos pendentes se acumulam a partir de 50 sem alterar a Coleção', () => {
  const s = novoSave(), e = expDe(s);
  e.pulls = 260;
  e.tickets = 0;
  const { Coleção: colecao, Invocações: [m] } = listarMarcosPorCategoria(s);
  assert.deepEqual(colecao.map(x => [x.meta, x.premio.ticketsPermanentes]), [[10,1],[30,3],[60,5]]);
  assert.equal(m.meta, 250);
  assert.equal(m.premio.ticketsPermanentes, 50);
  assert.equal(coletarMarco(s, m.id).premio.ticketsPermanentes, 50);
  assert.equal(coletarMarco(s, m.id).jaColetado, true);
  assert.equal(coletarMarco(s, 'marco_invocacoes_permanentes_150').jaColetado, true);
  assert.equal(coletarMarco(s, 'marco_invocacoes_permanentes_300').ok, false);
  assert.equal(e.tickets, 50);
});

test('Save antigo que resgatou aos 100 mantém saldo e só recebe o próximo marco', () => {
  const s = novoSave(), e = expDe(s);
  e.pulls = 150;
  e.tickets = 5;
  missoesDe(s).marcoInvocacoesPermanentesResgatado = 100;
  const salvo = desserializarEstado(serializarEstado(s));
  assert.equal(expDe(salvo).tickets, 5);
  for (const meta of [50, 100]) {
    assert.equal(coletarMarco(salvo, 'marco_invocacoes_permanentes_' + meta).jaColetado, true);
  }
  const [m] = listarMarcosPorCategoria(salvo).Invocações;
  assert.equal(m.meta, 150);
  assert.equal(m.premio.ticketsPermanentes, 10);
  assert.equal(coletarMarco(salvo, m.id).ok, true);
  assert.equal(expDe(salvo).tickets, 15);
});

test('Mini libera uma secundária e avisa cada etapa uma vez; painel e save mantêm o resgate manual', () => {
  const id = 'par_1_1';
  const s = novoSave();
  s.idle.campanhaMini.fases['1-2'] = { vencida:true };
  const eventos = [];
  registrarAvisosParalelas((dono, transicoes) => {
    assert.equal(dono,s);
    eventos.push(...transicoes.filter(x=>x.id===id).map(x=>x.tipo));
  });
  try {
    assert.equal(resgatarPremioParalela(s,id).ok,false);
    const opt = { batalhaId:'libera-secundaria' };
    const vitoria = { fim:'vitoria', aliados:[{ hp:10, classe:'guerreiro', elemento:'fogo' }] };
    concluirFaseCampanhaMini(s,'1-3',vitoria,opt);
    assert.deepEqual(eventos,['batalha']);
    assert.ok(concluirFaseCampanhaMini(s,'1-3',vitoria,opt).jaPago);
    let html = renderizarPainelMissoes(s,1,{ st:{ selId:id } });
    assert.match(html,/Batalha disponível/);
    assert.match(html,/data-mis-par-lutar="par_1_1"/);
    assert.doesNotMatch(html,/Validar objetivo|Aceitar todas|data-mis-par-iniciar|data-mis-par-avancar/);
    assert.equal(avisosAcoes(s).secundarias,true);

    const antes = structuredClone(s.recompensas);
    assert.ok(avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b1'}).ok);
    assert.ok(avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b1'}).etapaAlterada);
    assert.ok(avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b2'}).premioPronto);
    assert.equal(avancarEtapaParalela(s,id,{venceu:true},{etapaEsperada:'b2'}).ok,false);
    assert.deepEqual(eventos,['batalha','batalha','premio']);
    assert.deepEqual(s.recompensas,antes);

    const rec = desserializarEstado(serializarEstado(s));
    assert.equal(validateSave({ game:'confusion-waves', regiao1:JSON.parse(serializarEstado(rec)), conta:rec.conta }).ok,true);
    html = renderizarPainelMissoes(rec,1,{ st:{ selId:id } });
    assert.match(html,/data-mis-par-resgatar="par_1_1"/);
    assert.equal(avisosAcoes(rec).secundarias,true);
    assert.deepEqual(eventos,['batalha','batalha','premio']); // consultar ou recarregar não avisa de novo
    let salvos=0;
    const deps={save:rec,salvar:()=>salvos++,mostrarToast:()=>{},render:()=>{}};
    assert.ok(tratarCliqueMissoes({misParResgatar:id},deps));
    assert.ok(tratarCliqueMissoes({misParResgatar:id},deps));
    assert.equal(salvos,1);
    assert.equal(rec.recompensas.diamantes, antes.diamantes+30);
    assert.doesNotMatch(renderizarPainelMissoes(rec,1,{st:{selId:id}}),/data-mis-par-resgatar="par_1_1"/);
  } finally { registrarAvisosParalelas(null); }
});

function montarResultadoSecundaria(t, { outras = false, comDrops = false } = {}) {
  const nos = new Map();
  const rodape = [];
  const elemento = () => ({
    dataset: {}, classList: { contains: () => false },
    eventos: {},
    addEventListener(tipo, f) { this.eventos[tipo] = f; },
    remove() { nos.delete(this.id); },
    querySelector(sel) {
      if (sel === '.rb-bts') {
        rodape.length = 0;
        return { prepend: (botao) => rodape.unshift(botao) };
      }
      return { focus() {} };
    },
  });
  const inserir = (el) => nos.set(el.id, el);
  t.mock.method(globalThis, 'setInterval', () => { assert.fail('Resultado de missão não deve ativar batalha automática'); });
  const anteriores = { document: globalThis.document, localStorage: globalThis.localStorage, window: globalThis.window };
  globalThis.window = {};
  globalThis.document = { documentElement: { toggleAttribute() {} }, createElement: elemento, getElementById: (id) => nos.get(id), head: { appendChild: inserir, append: inserir }, body: { appendChild: inserir } };
  globalThis.localStorage = { getItem: () => '1' }; // preferência da Mini já ativa
  t.after(() => {
    for (const [chave, valor] of Object.entries(anteriores)) {
      if (valor === undefined) delete globalThis[chave]; else globalThis[chave] = valor;
    }
  });
  const save = novoSave();
  if (comDrops) save.idle.equipe.forEach(m => { m.nivel = 10; });
  t.mock.method(Math, 'random', () => comDrops ? 0 : 0.99);
  save.idle.campanhaMini.fases['1-3'] = { vencida: true };
  if (outras) save.idle.campanhaMini.fases['1-6'] = { vencida: true };
  const aberturas = [], avisos = [];
  const ctx = { save, salvar() {}, mostrarToast: texto => avisos.push(texto), render() {},
    tela: { abrir: (b) => aberturas.push(b) }, aliadosDoSave: () => comDrops ? save.idle.equipe : [], capParalela: 1, st: {} };
  tratarCliqueMissoes({ misParLutar: 'par_1_1' }, ctx);
  return { save, ctx, aberturas, avisos, rodape, nos };
}

test('Resultado secundário vencido oferece próximo combate manual da mesma missão, sem ativar o auto da Mini', t => {
  const { save, aberturas, rodape, nos } = montarResultadoSecundaria(t, { outras: true });
  const primeira = aberturas[0];
  primeira.onFim(true, 1, false, { venceu: true });
  assert.equal(aberturas.length, 1);
  assert.doesNotMatch(nos.get('res-batalha-overlay').innerHTML, /data-rb-toggle-auto/);
  assert.equal(rodape[0].textContent, 'Próxima missão secundária de batalha');
  rodape[0].eventos.click();
  assert.equal(aberturas.length, 2);
  assert.equal(aberturas[1].titulo, primeira.titulo);
  assert.deepEqual(aberturas[1].inimigos, listarParalelasCapitulo(save, 1)[0].etapaAtual.inimigos);
  assert.equal(nos.has('res-batalha-overlay'), false);
  aberturas[1].onFim(true, 1, false, { venceu: true });
  assert.equal(listarParalelasCapitulo(save, 1)[0].premioPronto, true);
  rodape[0].eventos.click();
  assert.notEqual(aberturas[2].titulo, primeira.titulo);
  assert.equal(listarParalelasCapitulo(save, 1)[0].premioPronto, true);
});

test('Resultado secundário em derrota oferece outra missão sem repetir a batalha perdida', t => {
  const { aberturas, rodape } = montarResultadoSecundaria(t, { outras: true });
  aberturas[0].onFim(false, 0, false, { venceu: false });
  assert.equal(aberturas.length, 1);
  rodape[0].eventos.click();
  assert.notEqual(aberturas[1].titulo, aberturas[0].titulo);
});

test('Resultado secundário sem outra batalha mantém Voltar e não oferece a missão apenas com prêmio', t => {
  const { save, aberturas, rodape, nos } = montarResultadoSecundaria(t);
  aberturas[0].onFim(true, 1, false, { venceu: true });
  rodape[0].eventos.click();
  aberturas[1].onFim(true, 1, false, { venceu: true });
  assert.equal(listarParalelasCapitulo(save, 1)[0].premioPronto, true);
  assert.deepEqual(rodape, []);
  assert.match(nos.get('res-batalha-overlay').innerHTML, /data-rb-voltar/);
});

test('Próxima secundária revalida a disponibilidade no clique e mantém o resultado se não houver destino', t => {
  const { save, aberturas, avisos, rodape, nos } = montarResultadoSecundaria(t);
  aberturas[0].onFim(true, 1, false, { venceu: true });
  assert.ok(avancarEtapaParalela(save, 'par_1_1', { venceu: true }, { etapaEsperada: 'b2' }).premioPronto);
  rodape[0].eventos.click();
  assert.equal(aberturas.length, 1);
  assert.equal(rodape[0].disabled, true);
  assert.match(avisos.at(-1), /Nenhuma outra batalha secundária disponível/);
  assert.ok(nos.has('res-batalha-overlay'));
});

test('vitória secundária paga a tabela normal de drops, com XP real e prêmio final independente', () => {
  const save = novoSave();
  save.idle.equipe.forEach(m => { m.nivel = 10; });
  save.idle.campanhaMini.fases['1-3'] = { vencida: true };
  const missao = listarParalelasCapitulo(save, 1)[0];
  const campanhaAntes = structuredClone(save.idle.campanhaMini.fases);
  const antes = { ...save.recompensas };
  const outroSave = structuredClone(save);
  const deterministico = { rng: () => 0, agoraMs: 10_001_000 };
  const esperado = concederDropsRepeticaoMini(outroSave, {
    ...FASES_CAMPANHA_POR_ID['1-3'], ondas: [missao.etapaAtual.inimigos],
  }, { venceu: true }, { ...deterministico, batalhaId: 'qa', fonte: 'qa' }).premios;
  const r = concluirBatalhaParalela(save, missao.id, 'b1', { venceu: true }, deterministico);
  assert.ok(r.ok);
  for (const chave of ['xpFormacao', 'xpDomador', 'xpPasse', 'ouro', 'ovoComum', 'ovos']) assert.equal(r.premios[chave], esperado[chave], chave);
  assert.deepEqual(r.premios.pocoes, { pocao_xp_p: 1 });
  assert.equal(r.premios.reliquias.length, 1);
  assert.equal(r.premios.reliquias[0].raridade, 'comum');
  assert.equal(r.premios.reliquias[0].elemento, missao.etapaAtual.inimigos[0][2]);
  assert.equal(save.idle.mochila.ovos.at(-1).especie, missao.etapaAtual.inimigos[0][0]);
  assert.equal(save.idle.mochila.ovos.at(-1).origem, 'missao-secundaria:par_1_1:b1');
  assert.equal(save.idle.equipe[0].xp, outroSave.idle.equipe[0].xp);
  assert.ok(save.idle.equipe[0].xp > 0);
  assert.equal(save.recompensas.gold, antes.gold + r.premios.ouro);
  assert.equal(save.recompensas.xp, antes.xp + r.premios.xpDomador);
  assert.equal(save.recompensas.diamantes, antes.diamantes);
  assert.deepEqual(save.idle.campanhaMini.fases, campanhaAntes);
  assert.equal(resgatarPremioParalela(save, missao.id).ok, false);

  const reaberto = desserializarEstado(serializarEstado(save));
  const saldosAntes = JSON.stringify(reaberto.recompensas);
  const ovosAntes = reaberto.idle.mochila.ovos.length;
  assert.equal(concluirBatalhaParalela(reaberto, missao.id, 'b1', { venceu: true }, deterministico).etapaAlterada, true);
  assert.equal(JSON.stringify(reaberto.recompensas), saldosAntes);
  assert.equal(reaberto.idle.mochila.ovos.length, ovosAntes);

  const etapa2 = concluirBatalhaParalela(reaberto, missao.id, 'b2', { venceu: true }, { ...deterministico, rng: () => 0.99 });
  assert.equal(etapa2.premioPronto, true);
  assert.ok(etapa2.premios.xpFormacao > 0);
  assert.equal(etapa2.premios.ovos, 0);
  assert.deepEqual(etapa2.premios.pocoes, {});
  assert.deepEqual(etapa2.premios.reliquias, []);
  assert.equal(resgatarPremioParalela(reaberto, missao.id).ok, true);
  assert.equal(reaberto.recompensas.diamantes, antes.diamantes + 30);
});

test('derrota, fuga e retorno obsoleto não pagam nem pulam a etapa de batalha secundária', () => {
  const save = novoSave();
  save.idle.campanhaMini.fases['1-3'] = { vencida: true };
  const missao = listarParalelasCapitulo(save, 1)[0];
  const antes = serializarEstado(save);
  const opts = { rng: () => assert.fail('não pode rolar drop'), agoraMs: 10_001_000 };
  for (const [etapa, resumo] of [
    ['b1', { venceu: false, derrota: true }], ['b1', { venceu: true, motivoFim: 'fuga' }], ['b2', { venceu: true }],
  ]) assert.equal(concluirBatalhaParalela(save, missao.id, etapa, resumo, opts).ok, false);
  assert.equal(serializarEstado(save), antes);
});

test('resultado da missão mostra XP ganho, poção e ovo reais e ignora segundo callback', t => {
  const { save, aberturas, nos } = montarResultadoSecundaria(t, { comDrops: true });
  aberturas[0].onFim(true, 1, false, { venceu: true });
  const html = nos.get('res-batalha-overlay').innerHTML;
  assert.match(html, /XP por Onírico.*\+\d+ XP/);
  assert.match(html, /XP do Domador.*\+\d+ XP/);
  assert.match(html, /rb-xp-membro/);
  assert.match(html, /Poção.*XP|Poção de Experiência/);
  assert.match(html, /Ovo de /);
  assert.match(html, /rb-rel-grid/);
  const saldo = { ...save.recompensas };
  const ovos = save.idle.mochila.ovos.length;
  aberturas[0].onFim(true, 1, false, { venceu: true });
  assert.deepEqual(save.recompensas, saldo);
  assert.equal(save.idle.mochila.ovos.length, ovos);
  assert.equal(listarParalelasCapitulo(save, 1)[0].etapaAtual.id, 'b2');
});

test('N195: painel de Marcos mostra o botão Diário Região 1 com a campanha desligada', () => {
  const s = novoSave();
  const html = renderizarPainelMissoes(s, 0);
  assert.match(html, /data-mis-abrir="diario"/);
});

test('N497: nove cabeçalhos dos Marcos acompanham as categorias do catálogo', () => {
  const html = renderizarPainelMissoes(novoSave(), 0);
  const titulos = [...html.matchAll(/<section class="mis-categoria"><h4>([^<]+)<\/h4>/gu)].map(m => m[1]);
  assert.deepEqual(titulos, ['🗺️ Campanha', '🏰 Calabouços', '🗼 Torres', '✨ Oníricos',
    '💎 Relíquias', '⚔️ Armas Únicas', '📚 Coleção', '🤝 Social', '🎟️ Invocações']);
});


test('N475: Marcos contam espécies obtidas na coleção e não as apenas vistas', () => {
  const s = novoSave();
  s.idle.equipe = [{ especie: 'Sementil' }];
  s.idle.codex.especies = {};
  s.idle.banco = [{ especie: 'Gotalume' }, { especie: 'Gotalume' }];
  registrarCodexEspecie(s.idle, 'Sementil', { captura: true });
  registrarCodexEspecie(s.idle, 'Brasinha', { abate: true });
  registrarCodexEspecie(s.idle, 'Vaelirion', { captura: true });
  missoesDe(s).progresso.especiesColecao = 99;
  missoesDe(s).marcosColetados.marco_col_10 = true;
  const progresso = sincronizarMarcosDoSave(s);
  assert.equal(progresso.especiesColecao, 3);
  assert.equal(missoesDe(s).marcosColetados.marco_col_10, true);
});

test('N254: Secundárias mostram títulos e enfeites já obtidos, sem entregar prêmios', () => {
  const s = novoSave();
  const c = MISSOES_PARALELAS_CATALOGO.find(m => m.recompensa?.tituloPerfil);
  const d = MISSOES_PARALELAS_CATALOGO.find(m => m.enfeiteCapitulo?.nome);
  const aba = () => renderizarPainelMissoes(s, 1, { capParalela: 2 })
    .match(/<details class="mis-par-cosmeticos"[\s\S]*?<\/details>/)?.[0];
  assert.match(aba(), /Títulos e enfeites obtidos \(0\)/);
  const m = missoesDe(s);
  m.titulos[c.recompensa.tituloPerfil] = true;
  m.enfeitesRefugio[d.enfeiteCapitulo.id] = true;
  m.titulos['Não deve aparecer'] = true;
  const antes = JSON.stringify(missoesDe(s));
  const html = aba();
  assert.match(html, /Títulos e enfeites obtidos \(2\)/);
  assert.ok(html.includes(c.recompensa.tituloPerfil));
  assert.ok(html.includes(d.enfeiteCapitulo.nome));
  assert.doesNotMatch(html,/Não deve aparecer/);
  assert.equal(JSON.stringify(missoesDe(s)), antes);
});

test('N226: Marcos de nível e estrelas contam o Banco, sem duplicar a mesma unidade', () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s);
  s.idle.equipe = [{ uid:'origem', especie:'Sementil', nivel:50, estrelas:1 }];
  s.idle.banco = [{ ...s.idle.equipe[0] }, { uid:'reserva', especie:'Gotalume', nivel:100, estrelas:6 }];
  const p = sincronizarMarcosDoSave(s);
  assert.equal(p.oniricosNv20, 2);
  assert.equal(p.oniricosNv50, 2);
  assert.equal(p.oniricosNv100, 1);
  assert.equal(p.estrelasMax, 6);
  assert.equal(s.idle.armasUnicas?.liberadasPorNivel100?.Gotalume, undefined);
});

test('Marcos informam o par, o tamanho e a quantidade das essências antes do resgate', () => {
  const s = novoSave();
  const painel = renderizarPainelMissoes(s, 0);
  assert.match(painel, /Essência Ígnea menor ×5/);
  assert.match(painel, /Essência das Marés média ×5/);
  assert.match(painel, /Essência Solar maior ×5/);
  assert.doesNotMatch(painel, /💠 Essência ×/);
});

test('sair de missão secundária não mostra card ou dicas de derrota', t => {
  const { save, aberturas, nos } = montarResultadoSecundaria(t);
  const antes = structuredClone(save.recompensas);
  aberturas[0].onFim(false, 0, false, { venceu: false, motivoFim: 'fuga' });
  const html = nos.get('res-batalha-overlay').innerHTML;
  assert.match(html, /Batalha abandonada/);
  assert.doesNotMatch(html, /rb-card derrota|Como ficar mais forte/);
  assert.deepEqual(save.recompensas, antes);
  assert.equal(listarParalelasCapitulo(save, 1)[0].etapaAtual.tipo, 'batalha');
});

test('resgatar últimas secundárias principais avisa título e enfeite realmente desbloqueados', () => {
  const save = novoSave(), avisos = [];
  save.idle.campanhaMini.capitulosConcluidos[1] = true;
  for (const id of ['2-3','2-6','2-9']) save.idle.campanhaMini.fases[id] = { vencida: true };
  const missoes = listarParalelasCapitulo(save, 2).slice(0, 3);
  for (const missao of missoes) {
    assert.ok(iniciarParalela(save, missao.id).ok);
    for (let i = 1; i < missao.etapas.length; i++) {
      assert.ok(avancarEtapaParalela(save, missao.id, { fim:'vitoria' }).ok);
    }
    assert.equal(tratarCliqueMissoes({ misParResgatar: missao.id }, {
      save, salvar() {}, render() {}, mostrarToast: texto => avisos.push(texto),
    }), true);
  }
  assert.ok(avisos[0].includes(missoes[0].recompensa.tituloPerfil));
  assert.doesNotMatch(avisos[0], /Enfeite/);
  assert.ok(avisos[2].includes(missoes[2].enfeiteCapitulo.nome));
  assert.match(avisos[2], /Enfeite do Refúgio/);
});

test('selecionar missão secundária conserva rolagem do painel e da lista antes de restaurar o foco', () => {
  const docAnterior = globalThis.document;
  const antesCorpo = { scrollTop: 284 }, antesLista = { scrollTop: 510 };
  const depoisCorpo = { scrollTop: 0 }, depoisLista = { scrollTop: 0 };
  let atualizou = false, focou = false;
  const botao = {
    dataset: { misParSel: 'par_1_20' },
    focus(opcoes) {
      focou = true;
      assert.equal(depoisCorpo.scrollTop, 284);
      assert.equal(depoisLista.scrollTop, 510);
      assert.deepEqual(opcoes, { preventScroll: true });
    },
  };
  depoisLista.querySelectorAll = () => [{ dataset: { misParSel: 'par_1_1' } }, botao];
  globalThis.document = { querySelector(seletor) {
    if (seletor === '#modal-exp #exp-corpo') return atualizou ? depoisCorpo : antesCorpo;
    if (seletor === '#modal-exp .mis-par-lista') return atualizou ? depoisLista : antesLista;
    return null;
  } };
  try {
    const st = {};
    assert.equal(tratarCliqueMissoes({ misParSel: 'par_1_20' }, { st, render(zerarScroll) {
      assert.notEqual(zerarScroll, true);
      assert.equal(st.selId, 'par_1_20');
      atualizou = true;
    } }), true);
    assert.ok(focou);
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Secundárias não anunciam missões de NPC da campanha desativada', () => {
  const html = renderizarPainelMissoes(novoSave(), 1, { capParalela: 2 });
  assert.match(html, /Missões Secundárias · Capítulo 2/);
  assert.match(html, /data-mis-cosmeticos/);
  assert.doesNotMatch(html, /Missões de NPC da Campanha|mis-par-npcs/);
});

test('Resgate secundário refoca o título preservado ou o filtro quando a missão sai da lista', t => {
  for (const filtro of ['todas', 'disponiveis']) {
    const save = novoSave();
    for (let i = 1; i <= 10; i++) save.idle.campanhaMini.fases[`1-${i}`] = { vencida: true, estrelas: 3, concluidas: 1 };
    iniciarParalela(save, 'par_1_1');
    assert.equal(concluirBatalhaParalela(save, 'par_1_1', 'b1', { fim: 'vitoria' }).ok, true);
    assert.equal(concluirBatalhaParalela(save, 'par_1_1', 'b2', { fim: 'vitoria' }).premioPronto, true);
    const passos = [];
    const no = (nome, dataset) => ({ dataset, scrollIntoView: () => passos.push(`rolar:${nome}`), focus: () => passos.push(`focar:${nome}`) });
    const titulo = no('titulo', { misParTitulo: filtro === 'todas' ? 'par_1_1' : 'par_1_2' });
    const disponiveis = no('filtro', { misFiltro: 'disponiveis' });
    const painel = { querySelector: () => titulo, querySelectorAll: () => [disponiveis] };
    const anterior = globalThis.document;
    globalThis.document = { querySelector: () => painel };
    t.after(() => { if (anterior === undefined) delete globalThis.document; else globalThis.document = anterior; });
    const ctx = { save, st: { filtro }, salvar: () => passos.push('salvar'), mostrarToast: () => {}, render: () => passos.push('render') };
    assert.equal(tratarCliqueMissoes({ misParResgatar: 'par_1_1' }, ctx), true);
    const esperado = filtro === 'todas' ? 'titulo' : 'filtro';
    assert.deepEqual(passos, ['salvar', 'render', `rolar:${esperado}`, `focar:${esperado}`]);
    assert.equal(listarParalelasCapitulo(save, 1)[0].concluida, true);
    if (anterior === undefined) delete globalThis.document; else globalThis.document = anterior;
  }
});

test('resultado da missão secundária: participante ganha arte (visual do inicial grátis/shiny própria)', () => {
  const resumo = { estatisticas: [
    { id: 'a0', nome: 'Gotalume', brilhante: true, danoHp: 10 },
    { id: 'a1', nome: 'Brasinha', danoHp: 5 },
    { id: 'a2', nome: 'Sementil', danoHp: 3 },
  ] };
  const aliados = [
    { arte: null, arteVisual: 'assets/confusion/interface/iniciais-novos/gotalume-shiny.webp', artePropriaShiny: true },
    { arte: null, arteVisual: 'assets/confusion/interface/iniciais-novos/brasinha-gratis.webp', artePropriaShiny: false },
    { arte: 'assets/monsters/sementil/sprite-front.png', arteVisual: null, artePropriaShiny: false },
  ];
  const stats = estatisticasComArteMissao(resumo, aliados);
  assert.match(stats[0].arte, /gotalume-shiny\.webp$/);
  assert.equal(stats[0].artePropriaShiny, true);
  assert.match(stats[1].arte, /brasinha-gratis\.webp$/);
  assert.equal(stats[1].artePropriaShiny, false);
  assert.match(stats[2].arte, /sementil\/sprite-front\.png$/);
});
