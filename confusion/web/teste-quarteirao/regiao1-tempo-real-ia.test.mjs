import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PASSO_MS, COOLDOWNS, CURA, ELEMENTO_BONUS,
  bonusDeLuz, bonusDeTrevas, chanceEfeitoNegativo, curaAplicada, escudoAplicado, ataqueComElemento,
  cooldownDe, podeUsar, avancarCooldowns, podeReviver, decidirReviver, entraNaProximaLuta,
  iniciarLuta, decidirAliado, decidirInimigo, liderAtingivel, decidirLider, alvoDeApoio,
} from './regiao1-tempo-real-ia.mjs';
import { ALCANCE, perseguicaoMaxima, u, TELA } from './regiao1-tempo-real-posicoes.mjs';

test('Passo fixo de 100 ms e cooldowns 3/5/10 s mais reviver de 90 s', () => {
  assert.equal(PASSO_MS, 100);
  assert.equal(COOLDOWNS.hab1, 3_000);
  assert.equal(COOLDOWNS.hab2, 5_000);
  assert.equal(COOLDOWNS.hab3, 10_000);
  assert.equal(COOLDOWNS.reviver, 90_000);
  assert.equal(cooldownDe('hab1'), 3000);
  assert.equal(cooldownDe('hab2'), 5000);
  assert.equal(cooldownDe('hab3'), 10000);
  assert.equal(cooldownDe('inexistente'), 0);
});

test('Cooldown respeita o tempo e trava enquanto não vence', () => {
  // Tudo derivado de COOLDOWNS: nada de número escrito à mão.
  const ultimo = 1000;
  const cd = { hab1: ultimo };
  const cdTotal = COOLDOWNS.hab1;
  const restanteEm = (t) => cdTotal - (t - ultimo);

  // Antes de vencer: travado, e o restante é exatamente o que falta para o total.
  assert.equal(podeUsar(cd, 'hab1', ultimo + 1).ok, false);
  assert.equal(podeUsar(cd, 'hab1', ultimo + 1).restanteMs, restanteEm(ultimo + 1));
  assert.equal(podeUsar(cd, 'hab1', ultimo + 500).ok, false);
  assert.equal(podeUsar(cd, 'hab1', ultimo + 500).restanteMs, restanteEm(ultimo + 500));

  // Na borda exata: o cooldown já venceu.
  assert.equal(podeUsar(cd, 'hab1', ultimo + cdTotal).ok, true);
  assert.equal(podeUsar(cd, 'hab1', ultimo + cdTotal).restanteMs, 0);
  // E depois da borda continua liberado.
  assert.equal(podeUsar(cd, 'hab1', ultimo + cdTotal + 1).ok, true);

  // Sem uso anterior, a habilidade está pronta.
  assert.equal(podeUsar({}, 'hab1', 0).ok, true);
  assert.equal(podeUsar({}, 'hab2', 0).ok, true);
  assert.equal(podeUsar({}, 'hab3', 0).ok, true);

  // Habilidade desconhecida não libera.
  assert.equal(podeUsar(cd, 'naoexiste', 0).ok, false);

  // Cada cooldown usa o próprio total, não um valor comum.
  assert.equal(podeUsar({ hab2: ultimo }, 'hab2', ultimo + COOLDOWNS.hab1).ok, false);
  assert.equal(podeUsar({ hab2: ultimo }, 'hab2', ultimo + COOLDOWNS.hab2).ok, true);
  assert.equal(podeUsar({ hab3: ultimo }, 'hab3', ultimo + COOLDOWNS.hab2).ok, false);
  assert.equal(podeUsar({ hab3: ultimo }, 'hab3', ultimo + COOLDOWNS.hab3).ok, true);
});

test('Aba em segundo plano congela os cooldowns', () => {
  const cd = { hab1: 5000 };
  const congelado = avancarCooldowns(cd, PASSO_MS, { abaVisivel: false });
  assert.equal(congelado.hab1, 5000);
  assert.equal(podeUsar({ hab1: 999_999 }, 'hab1', 1_000_000, { abaVisivel: false }).ok, false);
  assert.equal(podeUsar({ hab1: 999_999 }, 'hab1', 1_000_000, { abaVisivel: false }).congelado, true);
});

test('Avanço determinístico de 100 ms desconta exatamente um passo', () => {
  let cd = { hab1: COOLDOWNS.hab1, reviver: COOLDOWNS.reviver };
  for (let i = 0; i < 30; i++) cd = avancarCooldowns(cd, PASSO_MS);
  assert.equal(cd.hab1, 0);
  assert.equal(cd.reviver, 90_000 - 3_000);
  cd = avancarCooldowns(cd, PASSO_MS);
  assert.equal(cd.hab1, 0);
  assert.equal(cd.reviver, 86_900);
});

test('Reviver: derrotado só volta na mesma batalha com a habilidade de reviver', () => {
  const aliados = [{ uid: 'a0', hp: 0, hpMax: 100 }, { uid: 'a1', hp: 50, hpMax: 100 }];
  const semReviver = decidirReviver({}, 10_000_000, aliados);
  assert.equal(semReviver.acao, 'reviver');
  assert.equal(semReviver.cooldownMs, 90_000);
  assert.equal(entraNaProximaLuta(semReviver), false);

  const comReviverEmCd = decidirReviver({ reviver: 10_000_000 }, 10_000_500, aliados);
  assert.equal(comReviverEmCd.acao, 'nenhuma');
  assert.equal(entraNaProximaLuta(comReviverEmCd), true);

  const ninguemCaido = decidirReviver({}, 10_000_000, [{ uid: 'a1', hp: 80, hpMax: 100 }]);
  assert.equal(ninguemCaido.acao, 'nenhuma');

  assert.equal(podeReviver({}, 0).ok, true);
  assert.equal(podeReviver({ reviver: 500_000 }, 500_100).ok, false);
  assert.equal(podeReviver({ reviver: 500_000 }, 590_000).ok, true);
});

test('Luz dá +50% de cura e de escudo, e nada fora de luz', () => {
  assert.equal(ELEMENTO_BONUS.luz.curaMult, 1.5);
  assert.equal(ELEMENTO_BONUS.luz.escudoMult, 1.5);
  assert.equal(curaAplicada(200, 'luz'), 300);
  assert.equal(escudoAplicado(100, 'luz'), 150);
  assert.equal(curaAplicada(200, 'fogo'), 200);
  assert.equal(bonusDeLuz('planta').curaMult, 1);
  assert.equal(bonusDeLuz('LUZ').curaMult, 1.5);
});

test('Trevas dá +30% de ATK e +50% relativo na chance de efeito negativo', () => {
  assert.equal(ELEMENTO_BONUS.trevas.atkMult, 1.3);
  assert.equal(ataqueComElemento(100, 'trevas'), 130);
  assert.equal(ataqueComElemento(100, 'agua'), 100);
  assert.equal(chanceEfeitoNegativo(0.2, 'trevas'), 0.3);
  assert.equal(chanceEfeitoNegativo(0.2, 'luz'), 0.2);
  assert.equal(chanceEfeitoNegativo(0.5, 'trevas'), 0.75);
  assert.equal(chanceEfeitoNegativo(0.9, 'trevas'), 1);
  assert.equal(chanceEfeitoNegativo(0, 'trevas'), 0);
});

test('Aggro começa pela visão e pelo gatilho do aliado, sem toque', () => {
  const origem = { x: 0, z: 0 };
  assert.equal(iniciarLuta({ x: 5, z: 0 }, [], origem).luta, true);
  assert.equal(iniciarLuta({ x: 5, z: 0 }, [], origem).motivo, 'aggro-por-visao');
  const fora = { x: u(TELA.largura) / 2 + 1, z: 0 };
  assert.equal(iniciarLuta(fora, [], origem).luta, false);
  const aliado = { uid: 'a0', x: u(TELA.largura) / 2 + 1, z: 0, hp: 100, hpMax: 100 };
  const perto = { x: aliado.x + ALCANCE.alcanceAtaqueAliado * 0.4, z: 0 };
  assert.equal(iniciarLuta(perto, [aliado], origem).luta, true);
  assert.equal(iniciarLuta(perto, [aliado], origem).motivo, 'aliado-correu');
});

test('Aliado cura em apuros, ataca no alcance e persegue no gatilho de 50%', () => {
  const aliado = { uid: 'a0', x: 0, z: 0, hp: 30, hpMax: 100 };
  assert.equal(decidirAliado(aliado, []).acao, 'curar');
  assert.equal(decidirAliado(aliado, []).prioridade, 'normal');
  assert.equal(decidirAliado({ ...aliado, hp: 15 }, []).prioridade, 'critica');
  assert.equal(decidirAliado({ ...aliado, hp: 90 }, []).acao, 'esperar');

  // Faixas derivadas das constantes: atacar até o alcance, perseguir do alcance até o gatilho, esperar acima do gatilho.
  // O gatilho é 50% do alcance, então ele fica ABAIXO do alcance de ataque; por isso o alcance manda quando as duas valem.
  const alcance = ALCANCE.alcanceAtaqueAliado;
  const gatilho = alcance * ALCANCE.gatilhoAliado;
  assert.equal(gatilho < alcance, true);

  const em = (x) => ({ uid: 'i0', x, z: 0, hp: 100 });
  const decisao = (x) => decidirAliado({ ...aliado, hp: 90 }, [em(x)]).acao;

  assert.equal(decisao(0), 'atacar');
  assert.equal(decisao(alcance - 0.01), 'atacar');
  assert.equal(decisao(alcance), 'atacar');
  assert.equal(decisao(alcance + 0.01), 'esperar');
  assert.equal(decisao(gatilho - 0.01), 'atacar');
  assert.equal(decisao(gatilho), 'atacar');
  assert.equal(decisao(gatilho + 0.01), 'atacar');
  assert.equal(decisao(alcance * 2), 'esperar');
  assert.equal(decidirAliado({ ...aliado, hp: 0 }, []).acao, 'caido');
});

test('Inimigo ataca, persegue e recua no limite de 1,5x', () => {
  const origem = { x: 0, z: 0 };
  const inimigo = { uid: 'i0', x: 0, z: 0, hp: 100 };
  const perto = [{ uid: 'a0', x: ALCANCE.alcanceAtaqueAliado - 0.01, z: 0, hp: 100 }];
  assert.equal(decidirInimigo(inimigo, perto, origem).acao, 'atacar');

  const meio = [{ uid: 'a0', x: perseguicaoMaxima() - 1, z: 0, hp: 100 }];
  assert.equal(decidirInimigo(inimigo, meio, origem).acao, 'perseguir');

  const longe = [{ uid: 'a0', x: perseguicaoMaxima() + 1, z: 0, hp: 100 }];
  const recuo = decidirInimigo(inimigo, longe, origem);
  assert.equal(recuo.acao, 'recuar');
  assert.equal(recuo.motivo, 'limite-de-perseguicao');
  assert.equal(recuo.limite, perseguicaoMaxima());

  assert.equal(decidirInimigo({ ...inimigo, hp: 0 }, perto, origem).acao, 'morto');
  assert.equal(decidirInimigo(inimigo, [], origem).acao, 'sem-alvo');
});

test('Líder só é atingível quando os 4 Oníricos caem', () => {
  const vivos = [{ uid: 'a0', hp: 10 }, { uid: 'a1', hp: 0 }, { uid: 'a2', hp: 0 }, { uid: 'a3', hp: 0 }];
  assert.equal(liderAtingivel(vivos).atingivel, false);
  assert.equal(liderAtingivel(vivos).aliadosVivos, 1);
  const todosCaidos = vivos.map((a) => ({ ...a, hp: 0 }));
  assert.equal(liderAtingivel(todosCaidos).atingivel, true);
  assert.equal(liderAtingivel(todosCaidos).motivo, 'todos-cairam');
  assert.equal(liderAtingivel([]).atingivel, true);
});

test('Líder anda e não ataca; usa só a habilidade de apoio', () => {
  const mover = decidirLider({ montaria: true }, [], {});
  assert.equal(mover.acao, 'mover');
  assert.equal(mover.ataca, false);
  assert.equal(mover.montaria, true);
  const semMontaria = decidirLider({ montaria: false }, [], {});
  assert.equal(semMontaria.montaria, false);
  const apoio = decidirLider({ montaria: true }, [{ uid: 'a0', hp: 20, hpMax: 100 }], { apoioPronto: true, alvoApoio: { uid: 'a0' } });
  assert.equal(apoio.acao, 'apoiar');
  assert.equal(apoio.ataca, false);
  assert.equal(apoio.alvoUid, 'a0');
});

test('Alvo de apoio é o aliado com menor fração de vida', () => {
  const alvos = [{ uid: 'a0', hp: 90, hpMax: 100 }, { uid: 'a1', hp: 20, hpMax: 100 }, { uid: 'a2', hp: 0, hpMax: 100 }];
  assert.equal(alvoDeApoio(alvos).uid, 'a1');
  assert.equal(alvoDeApoio([]), null);
  assert.equal(alvoDeApoio([{ uid: 'a0', hp: 0, hpMax: 100 }]), null);
});

test('Caso nulo não quebra nenhuma decisão', () => {
  assert.equal(decidirAliado(null, []).acao, 'caido');
  assert.equal(decidirInimigo(null, []).acao, 'morto');
  assert.equal(decidirReviver({}, 0, []).acao, 'nenhuma');
  assert.equal(curaAplicada(undefined, undefined), 0);
  assert.equal(escudoAplicado(null, 'luz'), 0);
  assert.equal(chanceEfeitoNegativo(null, 'trevas'), 0);
  assert.equal(CURA.hpPctApuros, 0.35);
});
