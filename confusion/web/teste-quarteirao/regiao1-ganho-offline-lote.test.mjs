import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, calcularGanhoOffline } from './regiao1-idle.js';
import { acumularAvisoAfk, textoAvisoAfk, devePularGanhoOffline } from './regiao1-ui-idle.js';

// Lote ganho offline: N22 (parcial — ouro), N47, N191, N248, N290.
// N198 foi excluído do lote (decisão de design: qual capítulo conta).

test('N22: SOR +3% Gold por ponto vale no ganho offline (igual ao idle ativo)', () => {
  const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);
  const ganhoComSor = (sor) => {
    const s = criarEstadoInicial();
    const idle = garantirEstadoIdle(s, t0);
    idle.jogador.atributos.sor = sor;
    idle.ultimoTickMs = t0 - 12 * 3600000; // 12h fora (teto)
    return calcularGanhoOffline(s, 6, t0, () => 0.5);
  };
  const g0 = ganhoComSor(0);
  const g10 = ganhoComSor(10);
  assert.ok(g0 && g10);
  assert.equal(g0.minutos, 720);
  assert.equal(g10.minutos, 720);
  assert.ok(g10.gold > g0.gold, `ouro offline com SOR 10 (${g10.gold}) deve ser maior que com SOR 0 (${g0.gold})`);
  assert.ok(Math.abs(g10.gold / g0.gold - 1.3) < 0.01, `ouro offline deve subir 30% com SOR 10 (razão ${g10.gold / g0.gold})`);
});

test('N47/N248/N290: decisão de pular o ganho offline (helper único)', () => {
  // Nada bloqueando: calcula/liquida normalmente.
  assert.equal(devePularGanhoOffline({}), false);
  assert.equal(devePularGanhoOffline({ temSessaoHunt: false, huntEmAndamento: false, endlessAtivo: false, ganhoPendente: false }), false);
  // N47: Hunt salva mas NÃO em andamento não pode apagar a janela offline.
  assert.equal(devePularGanhoOffline({ temSessaoHunt: true, huntEmAndamento: false }), false);
  // Hunt de fato em andamento continua bloqueando (a Hunt é dona do tempo).
  assert.equal(devePularGanhoOffline({ temSessaoHunt: true, huntEmAndamento: true }), true);
  assert.equal(devePularGanhoOffline({ temSessaoHunt: false, huntEmAndamento: true }), false);
  // N248: Endless aberta bloqueia a liquidação em 2º plano e o modal.
  assert.equal(devePularGanhoOffline({ endlessAtivo: true }), true);
  assert.equal(devePularGanhoOffline({ endlessAtivo: true, temSessaoHunt: false }), true);
  // N290: modal com ganho pendente é dono da janela; o 2º plano não paga por cima.
  assert.equal(devePularGanhoOffline({ ganhoPendente: true }), true);
});

function elementoFalso() {
  return {
    style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, addEventListener() {}, appendChild() {}, append() {},
    querySelector: () => null, querySelectorAll: () => [], remove() {}, focus() {},
    getContext: () => null,
  };
}

test('N191: sessão de Hunt corrompida NÃO apaga o ganho offline (retomar volta false)', async (t) => {
  const anteriores = { document: globalThis.document, window: globalThis.window };
  t.after(() => {
    for (const [chave, valor] of Object.entries(anteriores)) {
      if (valor === undefined) delete globalThis[chave]; else globalThis[chave] = valor;
    }
  });
  globalThis.window = {};
  globalThis.document = {
    getElementById: () => null,
    createElement: () => elementoFalso(),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    documentElement: { style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} } },
    head: { appendChild() {} }, body: { appendChild() {} },
  };
  const { iniciarIdleHunts } = await import('./regiao1-idle-hunts-ui.js');

  const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, t0);
  const ultimoTickAntes = t0 - 3600000; // 1h fora
  idle.ultimoTickMs = ultimoTickAntes;
  // Sessão recém-criada, sem snapshot de combate (caso N223): é inválida para
  // retomar, mas a janela offline anterior a ela continua devida.
  s.idle.huntSessao = {
    versao: 1, huntId: 'hunt:1-1:terra', contaUid: null,
    id: 'sessao-teste-corrompida', semente: 123, marca: t0 - 3600000,
    aliados: [{ uid: 'a1' }], inicio: 1, velocidade: 1, auto: true,
    ondasVencidas: 0, ciclosConcluidos: 0, ultimaOndaPaga: 0,
    premios: {}, antesXp: {}, combate: null,
  };
  let salvou = 0;
  const toasts = [];
  const hunts = iniciarIdleHunts({
    getSave: () => s,
    salvar: () => { salvou += 1; },
    mostrarToast: (msg) => { toasts.push(String(msg)); },
    abrirModal: () => {}, fecharModal: () => {},
    tela: {}, batalhaBloqueando: () => false, atualizarHud: () => {},
  });

  assert.equal(hunts.retomar(), false, 'sessão corrompida não retoma: o boot precisa mostrar o modal offline');
  assert.equal(s.idle.huntSessao, undefined, 'sessão inválida é descartada');
  assert.equal(idle.ultimoTickMs, ultimoTickAntes, 'a janela offline não é zerada');
  assert.ok(salvou >= 1, 'o descarte da sessão é persistido');
  assert.ok(toasts.some((m) => /inválida/i.test(m)), 'o descarte não acontece em silêncio');

  // Sem sessão salva, retomar é false e não toca em nada.
  const s2 = criarEstadoInicial();
  const idle2 = garantirEstadoIdle(s2, t0);
  idle2.ultimoTickMs = ultimoTickAntes;
  const hunts2 = iniciarIdleHunts({
    getSave: () => s2,
    salvar: () => {}, mostrarToast: () => {},
    abrirModal: () => {}, fecharModal: () => {},
    tela: {}, batalhaBloqueando: () => false, atualizarHud: () => {},
  });
  assert.equal(hunts2.retomar(), false);
  assert.equal(idle2.ultimoTickMs, ultimoTickAntes);
});

test('N242: aviso soma apenas os drops efetivamente coletados', () => {
  const res = { gold: 8, abates: 2, ovos: 1, doces: 3, fragmentosSonho: { totalDropado: 2 }, xpPasseGanho: 1 };
  const avisos = acumularAvisoAfk(acumularAvisoAfk(null, res), res);
  acumularAvisoAfk(avisos, { ...res, jaPago: true });
  assert.match(textoAvisoAfk(avisos), /\+2 ovos · \+6 doces · \+4 Fragmentos de Sonho · \+2 XP Passe/);
  assert.doesNotMatch(textoAvisoAfk(acumularAvisoAfk(null, { gold: 2, abates: 1 })), /ovos|doces|Fragmentos|XP Passe/);
});


test('o recibo AFK separa XP do Domador, dos Oníricos efetivamente pagos e do Passe', () => {
  const r1 = { gold: 8, abates: 2, xp: 10, xpOniricos: 20, oniricosXp: [{ uid: 'a' }, { uid: 'b' }], xpPasseGanho: 1 };
  const r2 = { gold: 4, abates: 1, xp: 3, xpOniricos: 15, oniricosXp: [{ uid: 'a' }] };
  const aviso = acumularAvisoAfk(acumularAvisoAfk(null, r1), r2);
  acumularAvisoAfk(aviso, { ...r2, jaPago: true });
  assert.match(textoAvisoAfk(aviso), /\+13 XP Domador · \+55 XP dos Oníricos \(total\) · \+1 XP Passe/);
  const semFormacao = acumularAvisoAfk(null, { gold: 2, abates: 1, xp: 4, xpOniricos: 10, oniricosXp: [] });
  assert.match(textoAvisoAfk(semFormacao), /\+4 XP Domador/);
  assert.doesNotMatch(textoAvisoAfk(semFormacao), /XP dos Oníricos/);
});
