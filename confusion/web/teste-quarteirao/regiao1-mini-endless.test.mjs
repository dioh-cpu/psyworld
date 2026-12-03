import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import {
  CAPITULOS_CAMPANHA_MINI, campanhaMiniDe, iniciarFaseCampanhaMini, concluirFaseCampanhaMini,
  statusCapitulo, batalhaRapidaCampanhaMini,
} from './regiao1-campanha-mini-regras.js';

const sec = '1-escondida';
const vitoria = { fim:'vitoria', todosVivos:true };
const rng = () => .99;
function novo() { return criarEstadoInicial(); }
function abrirPortal(s) {
  const cm = campanhaMiniDe(s);
  for (const f of CAPITULOS_CAMPANHA_MINI[0].fases) cm.fases[f.id] = { vencida:true, estrelas:3, concluidas:1 };
  return cm;
}

test('portal mantém bloqueio por estrelas; só vitória avança, com recompensas únicas uma vez', () => {
  const s = novo();
  assert.equal(iniciarFaseCampanhaMini(s, sec).ok, false);
  const cm = abrirPortal(s);
  const a = iniciarFaseCampanhaMini(s, sec, { batalhaId:'a' });
  assert.equal(a.fase.andarEndless,1);
  assert.equal(batalhaRapidaCampanhaMini(s, sec).ok,false);
  const tenta = (id, andar, resumo) => concluirFaseCampanhaMini(s, sec, resumo, { batalhaId:id, andarEndless:andar, rng });
  assert.equal(tenta('perdeu',1,{fim:'derrota'}).venceu,false);
  assert.equal(tenta('fugiu',1,{motivoFim:'fuga'}).fugiu,true);
  assert.equal(statusCapitulo(s,1).escondidaStatus.andarEndless,1);
  const w = tenta('a',1,vitoria);
  assert.equal(w.proximoAndarEndless,2);
  assert.equal(w.premios.diamantes,30);
  assert.equal(w.premios.reliquias.filter(r=>r.raridade==='rara').length,1);
  assert.equal(tenta('a',1,vitoria).jaPago,true);
  assert.equal(tenta('atrasado',1,vitoria).ok,false);
  const b = iniciarFaseCampanhaMini(s, sec, { batalhaId:'b' });
  assert.equal(b.fase.andarEndless,2);
  assert.ok(b.fase.nivel>a.fase.nivel);
  assert.notDeepEqual(b.fase.ondas,a.fase.ondas);
  const w2 = tenta('b',2,vitoria);
  assert.equal(w2.proximoAndarEndless,3);
  assert.equal(w2.premios.diamantes,0);
  assert.equal(w2.premios.reliquias.length,0);
  assert.equal(cm.fases[sec].recordeEndless,2);
  assert.equal(statusCapitulo(s,1).estrelas,30);
  assert.equal(cm.capitulosConcluidos[1],undefined);
  const restaurado = desserializarEstado(serializarEstado(s));
  assert.equal(statusCapitulo(restaurado,1).escondidaStatus.andarEndless,3);
});

test('saves antigos aproveitam uma vitória; andares distantes são gerados sem novos itens no mapa', () => {
  const s = novo(), cm = abrirPortal(s);
  cm.fases[sec] = { vencida:true, estrelas:3, concluidas:35 };
  assert.equal(statusCapitulo(s,1).escondidaStatus.andarEndless,2);
  for (const cap of CAPITULOS_CAMPANHA_MINI) {
    for (const f of cap.fases) cm.fases[f.id] = { vencida:true, estrelas:3, concluidas:1 };
    cm.fases[cap.faseEscondida.id] = { vencida:true, estrelas:3, concluidas:35, recordeEndless:10000 };
    const st = statusCapitulo(s,cap.capitulo);
    assert.equal(st.fasesStatus.length,cap.fases.length);
    assert.equal(st.escondidaStatus.andarEndless,10001);
    assert.equal(st.escondidaStatus.ondas.length,3);
    assert.ok(st.escondidaStatus.ondas.every(onda=>onda.length>0&&onda.length<=4&&onda.every(i=>i[0]&&Number.isFinite(i[1]))));
  }
  const ultimo = desserializarEstado(serializarEstado(s));
  assert.equal(statusCapitulo(ultimo,12).escondidaAberta,true);
  assert.equal(statusCapitulo(ultimo,12).escondidaStatus.andarEndless,10001);
});
