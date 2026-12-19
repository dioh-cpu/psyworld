import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from './regiao1-estrategia-regras.js';
import { criarEstadoDomadorBatalha } from './regiao1-domadores-regras.js';
// O Domador fica fora da batalha no jogo (DOMADOR_BALANCO.ageNaBatalha = false); aqui o mecanismo dormente segue testado.
M.DOMADOR_BALANCO.ageNaBatalha = true;
// Lote Motor de Batalha / Estratégia (N207, N247, N385, N386) — regiao1-estrategia-regras.js.
// N368 foi RETIRADO do lote (ver log fix-lote-estrategia-*.md): derivar o papel da
// classe quebraria as 8 técnicas de evolução. Cada teste falha no HEAD antes do fix
// e passa depois; os controles fixam o comportamento que NÃO muda.
const rng0 = () => 0;
const un = (id, lado, especie = 'Ignavor', nivel = 20, equip = null) =>
  M.criarUnidade({ id, especie, nivel, lado, equip });
const PANICO = { limiarHp: 0.3, ataque_pct: 0.2, turnos: 2, usosPorBatalha: 1 };
// hp logo acima do limiar: qualquer dano >= 2 cruza para baixo sem matar.
const hpAcimaDoLimiar = (u) => { u.hp = Math.floor(u.hpMax * 0.3) + 1; return u.hp; };
const ateAtor = (b, id) => { let g = 0; while (M.atorAtual(b)?.id !== id && g++ < 50) M.executar(b, { tipo: 'defender' }, rng0); };

// ---------- N207: Pânico Contido dispara por dano de DoT, de campo ou do Domador ----------
test('N207 DoT (veneno no início do turno) dispara Pânico Contido', () => {
  const a = un('a', 'a', 'Ignavor', 20, { panicoContido: PANICO });
  const i = un('i', 'i', 'Ignavor', 1);
  hpAcimaDoLimiar(a);
  a.efeitos.veneno = { turnos: 3, valor: Math.max(3, Math.round(a.hpMax * 0.05)), fonte: 'i' };
  const b = M.criarBatalha([a], [i]);
  M.atorAtual(b); // iniciarTurno do aliado: o veneno dispara aqui
  assert.ok(a.efeitos.ataque_alto);
  assert.equal(a.equip.panicoContido.usos, 1);
});
test('N207 dano de campo (Enxame) dispara Pânico Contido', () => {
  const a = un('a', 'a', 'Ignavor', 20, { panicoContido: PANICO });
  const i = un('i', 'i', 'Ignavor', 1);
  hpAcimaDoLimiar(a);
  i.atk = 1; // dano de campo mínimo (2) basta para cruzar o limiar
  const b = M.criarBatalha([a], [i]);
  b.campos = [{ id: 'enx1', lado: 'a', fonte: 'i', turnos: 2, mult: 0.1, elemento: 'fogo', chance: 0, nome: 'Enxame' }];
  M.atorAtual(b); // iniciarRodada -> tickCampos
  assert.ok(a.efeitos.ataque_alto);
  assert.equal(a.equip.panicoContido.usos, 1);
});
test('N207 dano do Domador dispara Pânico Contido', () => {
  const a = un('a', 'a', 'Ignavor', 20);
  const i = un('i', 'i', 'Ignavor', 1, { panicoContido: PANICO });
  hpAcimaDoLimiar(i);
  const dom = criarEstadoDomadorBatalha({});
  const b = M.criarBatalha([a], [i], { domador: dom });
  b.domador.habilidades[2] = { nome: 'Golpe Domador', tipo: 'dano', alvo: 'um', mult: 1, cd: 1, efeitos: [] };
  b.domador.recargas = [9, 9, 0];
  ateAtor(b, 'a');
  M.executar(b, { tipo: 'defender' }, rng0); // agirDomador dispara no fim do turno aliado
  assert.ok(i.efeitos.ataque_alto);
  assert.equal(i.equip.panicoContido.usos, 1);
});
test('N207 controle: golpe direto continua disparando Pânico Contido uma só vez', () => {
  const a = un('a', 'a', 'Ignavor', 1); // atacante fraco: o golpe cruza o limiar sem matar
  const i = un('i', 'i', 'Ignavor', 20, { panicoContido: PANICO });
  hpAcimaDoLimiar(i);
  const b = M.criarBatalha([a], [i]);
  ateAtor(b, 'a');
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng0);
  assert.ok(i.efeitos.ataque_alto);
  assert.equal(i.equip.panicoContido.usos, 1);
});

// ---------- N247: Arma Única com alvo suprema alcança a Suprema da Mini ----------
test('N247 amplificar_suprema alcança a Suprema da Mini (idx 3)', () => {
  const arma = { armaUnica: { efeitoHabilidade: { alvo: 'suprema', tipo: 'amplificar_suprema', valor: 0.15 } } };
  const roda = (equip) => {
    const a = un('a', 'a', 'Brasinha', 20, equip);
    const i = un('i', 'i', 'Ignavor', 1);
    const b = M.criarBatalha([a], [i], { campanhaMini: true });
    a.supremaMini = { ataques: 2, recarga: 0 }; // Suprema liberada
    ateAtor(b, 'a');
    M.executar(b, { tipo: 'habilidade', idx: 3, alvo: 'i' }, rng0);
    return b.evento.alvos[0]?.valor;
  };
  const semArma = roda(null), comArma = roda(arma);
  assert.ok(comArma > semArma, `dano sem arma=${semArma}, com arma=${comArma}`);
});
test('N247 controle: fora da Mini, alvo suprema continua na S3 (idx 2)', () => {
  const arma = { armaUnica: { efeitoHabilidade: { alvo: 'suprema', tipo: 'amplificar_suprema', valor: 0.15 } } };
  const roda = (equip) => {
    const a = un('a', 'a', 'Vaelith', 20, equip); // S3 da Vaelith (Fenda Estelar) é dano
    const i = un('i', 'i', 'Ignavor', 1);
    const b = M.criarBatalha([a], [i]);
    ateAtor(b, 'a');
    M.executar(b, { tipo: 'habilidade', idx: 2, alvo: 'i' }, rng0);
    return b.evento.alvos[0]?.valor;
  };
  const semArma = roda(null), comArma = roda(arma);
  assert.ok(comArma > semArma, `dano sem arma=${semArma}, com arma=${comArma}`);
});
test('N247 controle: alvo tecnica continua no idx 1 na Mini', () => {
  const arma = { armaUnica: { efeitoHabilidade: { alvo: 'tecnica', tipo: 'amplificar_suprema', valor: 0.15 } } };
  const roda = (equip, idx) => {
    const a = un('a', 'a', 'Brasinha', 20, equip);
    const i = un('i', 'i', 'Ignavor', 1);
    const b = M.criarBatalha([a], [i], { campanhaMini: true });
    ateAtor(b, 'a');
    M.executar(b, { tipo: 'habilidade', idx, alvo: 'i' }, rng0);
    return b.evento.alvos[0]?.valor;
  };
  assert.ok(roda(arma, 1) > roda(null, 1));
  assert.equal(roda(arma, 2), roda(null, 2)); // S3 não é técnica
});

// ---------- N368 RETIRADO do lote (ver log fix-lote-estrategia-*.md) ----------
// Derivar o papel da classe quebraria o desenho deliberado das 8 técnicas de
// evolução (resolverTecnicaEvoluida, regiao1-habilidades-formas.js): o kit-base F1
// é o kit de ataque por desenho ("a base canônica permanece intocada para a IA
// inimiga") e a técnica de classe só desbloqueia nas formas evoluídas aliadas.
// Os controles abaixo fixam o comportamento preservado (PAPEL_PADRAO e override).
test('N368 controle: PAPEL_PADRAO vence (Vaelith/Gotalume continuam suporte)', () => {
  assert.equal(M.criarUnidade({ id: 'v', especie: 'Vaelith', nivel: 10, lado: 'a' }).papel, 'suporte');
  assert.equal(M.criarUnidade({ id: 'g', especie: 'Gotalume', nivel: 10, lado: 'a' }).papel, 'suporte');
  assert.equal(M.criarUnidade({ id: 'b', especie: 'Brasinha', nivel: 10, lado: 'a' }).papel, 'ataque');
});
test('N368 controle: override explícito de papeis vence; sem classe declarada, fallback ataque', () => {
  const o = M.criarUnidade({ id: 'o', especie: 'Cervomusgo', nivel: 10, lado: 'i', papeis: { Cervomusgo: 'ataque' } });
  assert.equal(o.papel, 'ataque');
  const g = M.criarUnidade({ id: 'g', especie: 'Genérico', nivel: 10, lado: 'i' });
  assert.equal(g.papel, 'ataque');
});

// ---------- N385: escudo / defesa_alta / invencível em aliado ----------
test('N385 escudo e defesa_alta em aliado cobrem 3 fases inimigas mesmo agindo na rodada', () => {
  const s = un('s', 'a', 'Ignavor', 20);
  s.kit[1] = { id: 'h', nome: 'H', tipo: 'apoio', alvo: 'aliados', cd: 1, escudo: 0.12, escudoTurnos: 3, efeitos: [{ id: 'defesa_alta', turnos: 3, chance: 1 }] };
  const a0 = un('a0', 'a', 'Ignavor', 30); // já agiu antes do conjurador
  const a2 = un('a2', 'a', 'Ignavor', 1); // age depois do conjurador
  const i = un('i', 'i', 'Ignavor', 1);
  const b = M.criarBatalha([a0, s, a2], [i]);
  ateAtor(b, 'a0');
  M.executar(b, { tipo: 'defender' }, rng0); // a0 age
  ateAtor(b, 's');
  M.executar(b, { tipo: 'habilidade', idx: 1 }, rng0); // s dá escudo + defesa_alta ao grupo
  assert.equal(a0.efeitos.escudo.turnos, 3); // já agiu: sem +1
  assert.equal(a2.efeitos.escudo.turnos, 4); // ainda vai agir: +1 compensa o fimDoTurno
  assert.equal(a2.efeitos.defesa_alta.turnos, 4);
  ateAtor(b, 'a2');
  M.executar(b, { tipo: 'esperar' }, rng0); // a2 age
  assert.equal(a2.efeitos.escudo.turnos, 3);
  assert.equal(a2.efeitos.defesa_alta.turnos, 3);
});
test('N385 Égide Noturna (invencível de 1 turno) protege o aliado mesmo agindo na rodada', () => {
  const v = un('v', 'a', 'Vitrarco', 20);
  const a2 = un('a2', 'a', 'Ignavor', 1);
  const i = un('i', 'i', 'Ignavor', 1);
  const b = M.criarBatalha([v, a2], [i]);
  ateAtor(b, 'v');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'a2' }, rng0); // Égide Noturna em a2
  assert.equal(a2.efeitos.invencivel.turnos, 2);
  ateAtor(b, 'a2');
  M.executar(b, { tipo: 'esperar' }, rng0); // a2 age
  assert.equal(a2.efeitos.invencivel.turnos, 1);
});
test('N385 controle: escudo no próprio conjurador continua com +1 e dura 3 fases', () => {
  const s = un('s', 'a', 'Ignavor', 20);
  s.kit[1] = { id: 'h', nome: 'H', tipo: 'apoio', alvo: 'si', cd: 1, escudo: 0.12, escudoTurnos: 3, efeitos: [] };
  const i = un('i', 'i', 'Ignavor', 1);
  const b = M.criarBatalha([s], [i]);
  ateAtor(b, 's');
  M.executar(b, { tipo: 'habilidade', idx: 1 }, rng0);
  assert.equal(s.efeitos.escudo.turnos, 3); // 4 ao conjurar, 3 após o próprio fimDoTurno
});

// ---------- N386: escudo do Domador ----------
test('N386 escudo do Domador cobre 2 fases mesmo o aliado agindo na rodada', () => {
  const a1 = un('a1', 'a', 'Ignavor', 30);
  const a2 = un('a2', 'a', 'Ignavor', 1);
  const i = un('i', 'i', 'Ignavor', 1);
  const dom = criarEstadoDomadorBatalha({});
  const b = M.criarBatalha([a1, a2], [i], { domador: dom });
  b.domador.habilidades[2] = { nome: 'Égide do Domador', tipo: 'apoio', cd: 1, efeitos: [{ id: 'escudo', turnos: 2, pct: 0.5 }] };
  b.domador.recargas = [9, 9, 0];
  ateAtor(b, 'a1');
  M.executar(b, { tipo: 'defender' }, rng0); // a1 age -> agirDomador dá escudo ao grupo
  assert.equal(a1.efeitos.escudo.turnos, 2); // já agiu: sem +1
  assert.equal(a2.efeitos.escudo.turnos, 3); // ainda vai agir: +1
  ateAtor(b, 'a2');
  M.executar(b, { tipo: 'esperar' }, rng0); // a2 age
  assert.equal(a2.efeitos.escudo.turnos, 2);
});
