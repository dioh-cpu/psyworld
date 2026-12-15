import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { adicionarEssencia } from './regiao1-regras-sonho.js';
import {
  ESTRELAS_CFG, TIER_CFG, REPRODUCAO_CFG, EVOLUCAO_CFG,
  custoCopiasEstrela, normalizarUnidade, preverSubirEstrela, subirEstrela, subirTierUnidade,
  podeReproduzir, tentarReproduzir, adicionarFragmentoSonho, arvoreEvolucaoDe, evoluirFormaOnirico, fichaOnirico, criarTravaAcaoRepetida,
} from './regiao1-criacao-regras.js';
import { INICIAIS, prepararContaNova } from './regiao1-conta.js';
import { aberto, expDe, invocarMultiplo, membrosFormacao, iniciarCalabouco, prepararLutaCalabouco } from './regiao1-exp-regras.js';
import { LINHAS } from '../species.js';
import { FRAGMENTOS_SONHO_CFG as __CFG_SONHO } from './regiao1-regras-sonho.js';
// Estes testes são anteriores à trava de nível 40 para a forma final dos iniciais (coberta em regiao1-banner-iniciais.test.mjs)
__CFG_SONHO.nivelIniciaisPorFase = {};

test('Estrelas: 1 cópia desde 1★→2★, curva 1,1,1,1,1,2,4,8,10,15,20 até 12★, além em aberto, preview de cópias e preservação da principal', () => {
  assert.deepEqual(ESTRELAS_CFG.custosCopias, [1, 1, 1, 1, 1, 2, 4, 8, 10, 15, 20]);
  // Regressão (14/12/2026): nenhuma subida é grátis, nem antes de 5★.
  assert.equal(custoCopiasEstrela(1), 1);
  assert.equal(custoCopiasEstrela(2), 1);
  assert.equal(custoCopiasEstrela(3), 1);
  assert.equal(custoCopiasEstrela(4), 1);
  assert.equal(custoCopiasEstrela(5), 1);
  assert.equal(custoCopiasEstrela(6), 2);
  assert.equal(custoCopiasEstrela(7), 4);
  assert.equal(custoCopiasEstrela(8), 8);
  assert.equal(custoCopiasEstrela(9), 10);
  assert.equal(custoCopiasEstrela(10), 15);
  assert.equal(custoCopiasEstrela(11), 20);
  assert.equal(custoCopiasEstrela(12), null); // além de 12★ em aberto

  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  idle.equipe = [
    { uid: 'main', especie: 'Noctarn', nivel: 32, xp: 4500, tier: 4, raridade: 4, estrelas: 5, forma: 'abencoada' },
    { uid: 'c1', especie: 'Noctarn', nivel: 1, xp: 0, tier: 1, raridade: 1, estrelas: 1 },
    { uid: 'c2', especie: 'Noctarn', nivel: 5, xp: 80, tier: 2, raridade: 2, estrelas: 1 },
    { uid: 'outro', especie: 'Ignavor', nivel: 1, xp: 0, tier: 1, raridade: 1, estrelas: 1 },
  ];

  // Preview mostra exatamente qual cópia será consumida (a menos evoluída)
  const prev = preverSubirEstrela(idle.equipe, 0);
  assert.equal(prev.ok, true);
  assert.equal(prev.de, 5);
  assert.equal(prev.para, 6);
  assert.equal(prev.custo, 1);
  assert.equal(prev.copias.length, 1);
  assert.equal(prev.copias[0].uid, 'c1');

  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.equal(r.unidade.uid, 'main');
  assert.equal(r.unidade.estrelas, 6);
  // Preserva integralmente a progressão da unidade principal e não altera o tier
  assert.equal(r.unidade.nivel, 32);
  assert.equal(r.unidade.xp, 4500);
  assert.equal(r.unidade.tier, 4);
  assert.equal(r.unidade.forma, 'abencoada');
  assert.equal(idle.equipe.length, 3);

  // Sem cópias suficientes para 6★→7★ (precisa 2, só resta 1 Noctarn)
  assert.equal(subirEstrela(s, 0).ok, false);

  // Além de 12★ (12★→13★) fica em aberto
  idle.equipe[0].estrelas = 12;
  const aberto = subirEstrela(s, 0);
  assert.equal(aberto.ok, false);
  assert.match(aberto.motivo, /em aberto/);
});

test('Estrelas: primeira subida 1★→2★ custa 1 cópia — sem cópia falha, com cópia consome', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  idle.equipe = [
    { uid: 'main', especie: 'Noctarn', nivel: 10, xp: 0, tier: 4, raridade: 4, estrelas: 1 },
  ];
  const semCopia = subirEstrela(s, 0);
  assert.equal(semCopia.ok, false);
  assert.match(semCopia.motivo, /Faltam cópias/);
  assert.equal(idle.equipe[0].estrelas, 1);
  idle.equipe.push({ uid: 'c1', especie: 'Noctarn', nivel: 1, xp: 0, tier: 1, raridade: 1, estrelas: 1 });
  const comCopia = subirEstrela(s, 0);
  assert.equal(comCopia.ok, true);
  assert.equal(comCopia.para, 2);
  assert.equal(idle.equipe.length, 1); // cópia consumida
});

test('Tier fixo: item legado não é usado; estrelas avançam, persistem e não rebaixam T5 antigo', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  idle.equipe = [
    { uid: 'antigo', especie: 'Vaelith', nivel: 18, xp: 1200, raridade: 3, estrelas: 4 },
    { uid: 'legadoT5', especie: 'Vaelirion', nivel: 85, xp: 99999, tier: 5, estrelas: 7 },
    { uid: 'copia', especie: 'Vaelith', nivel: 1, xp: 0, tier: 1, raridade: 1, estrelas: 1 }, // 4★→5★ custa 1 cópia
  ];
  const itens = { [TIER_CFG.itensPorTier[3].id]: 3, [TIER_CFG.itensPorTier[4].id]: 2 };
  idle.mochila.itensTier = { ...itens };
  const snap = structuredClone(s);
  assert.equal(subirTierUnidade(s, 0).codigo, 'tier_fixo');
  assert.equal(subirTierUnidade(s, 1).codigo, 'tier_fixo');
  assert.deepEqual(s, snap);
  assert.equal(subirEstrela(s, 0).para, 5);
  const rec = desserializarEstado(serializarEstado(s));
  const [u, legado] = garantirEstadoIdle(rec).equipe;
  assert.deepEqual([u.tier, u.estrelas, u.nivel, u.xp], [3, 5, 18, 1200]);
  assert.deepEqual([legado.tier, legado.estrelas, legado.nivel, legado.xp], [5, 7, 85, 99999]);
  assert.deepEqual(rec.idle.mochila.itensTier, itens);
});

test('Reprodução: mesma espécie (inclusive evento), pais permanecem e não há espera entre tentativas', () => {
  // Breeding sem limite (02/12/2026): o limite é o tempo de chocar e as vagas da Incubadora.
  for (const t of [1, 2, 3, 4, 5]) assert.equal(REPRODUCAO_CFG.intervaloMsPorTier[t], 0);

  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  idle.equipe = [
    { uid: 'ev1', especie: 'Mortalio', nivel: 20, tier: 1, raridade: 1, estrelas: 3, evento: 'hw-2026' },
    { uid: 'ev2', especie: 'Mortalio', nivel: 15, tier: 1, raridade: 1, estrelas: 2, evento: 'hw-2026' },
    { uid: 't5a', especie: 'Tiranox', nivel: 10, tier: 5, raridade: 5, estrelas: 1 },
    { uid: 't5b', especie: 'Tiranox', nivel: 12, tier: 5, raridade: 5, estrelas: 1 },
  ];

  // Espécies diferentes não cruzam
  assert.equal(tentarReproduzir(s, 0, 2, () => 0.1, 1000).ok, false);

  // T1 falha (rng = 0.99 >= 0.75): pais permanecem e o casal pode tentar de novo na hora
  const t0 = 1_000_000;
  const falha = tentarReproduzir(s, 0, 1, () => 0.99, t0);
  assert.equal(falha.ok, true);
  assert.equal(falha.sucesso, false);
  assert.equal(idle.equipe.length, 4);
  assert.equal(podeReproduzir(s, 0, 1, t0).ok, true);

  // Sucesso gera ovo da mesma espécie (inclusive evento) e pais continuam na coleção
  const suc = tentarReproduzir(s, 0, 1, () => 0.1, t0);
  assert.equal(suc.ok, true);
  assert.equal(suc.sucesso, true);
  assert.equal(suc.ovo.especie, 'Mortalio');
  assert.equal(suc.ovo.evento, 'hw-2026');
  assert.equal(idle.equipe.length, 4);

  // T5 também sem espera
  const fT5 = tentarReproduzir(s, 2, 3, () => 0.99, t0);
  assert.equal(fT5.sucesso, false);
  assert.equal(podeReproduzir(s, 2, 3, t0).ok, true);
});

test('Iniciais mantêm T4 em todas as formas, evolução por 10/30 Fragmentos de Sonho, ficha completa, Equipe separada e Invocação ×1/×10', () => {
  // 1) Criação de conta apresenta os 5 iniciais na forma base T4 com moldura aprovada
  assert.equal(INICIAIS.length, 3);
  assert.ok(INICIAIS.every((i) => i.tier === 4 && i.moldura.endsWith('moldura-4.png')));

  const s = criarEstadoInicial();
  garantirEstadoIdle(s);
  prepararContaNova(s, { userId: 'u-test', inicial: 'Brasinha', novo: true });
  assert.equal(s.idle.equipe.length, 1);
  const ini = s.idle.equipe[0];
  assert.equal(ini.especie, 'Brasinha');
  assert.equal(ini.tier, 4);
  assert.equal(ini.raridade, 4);

  // 2) Ficha completa do Onírico selecionado (stats, classe, elemento, tier, raridade, estrelas, 3 habilidades e árvore de 3 formas)
  const f0 = fichaOnirico(ini, s);
  assert.ok(f0.hp > 0 && f0.ataque > 0 && f0.defesa > 0 && f0.velocidade > 0);
  assert.equal(f0.tier, 4);
  assert.equal(f0.raridade, 'epica');
  assert.equal(f0.estrelas, 1);
  assert.equal(f0.habilidades.length, 3);
  assert.equal(f0.arvore.formas.length, 3);
  assert.equal(f0.arvore.proxima.custo, 10);
  assert.equal(f0.arvore.proxima.saldo, 0);

  // 3) Evolução Base → 2ª (Nv.41+) custa 10 Fragmentos + 20 Essências menores + 5 médias (T4); 2ª → 3ª (Nv.81+) custa 30 + 30 médias + 10 maiores (mantém T4)
  ini.nivel = 41;
  assert.equal(evoluirFormaOnirico(s, 0).ok, false);
  adicionarFragmentoSonho(s, 'fogo', 40);
  // Sem Essências elementais ainda bloqueia sem consumir fragmentos
  assert.equal(evoluirFormaOnirico(s, 0).ok, false);
  adicionarEssencia(s, 'fogo', 'menor', 20);
  adicionarEssencia(s, 'fogo', 'media', 35);
  adicionarEssencia(s, 'fogo', 'maior', 10);
  const e1 = evoluirFormaOnirico(s, 0);
  assert.equal(e1.ok, true);
  assert.equal(e1.para, 'Ignavor');
  assert.equal(ini.tier, 4);
  assert.equal(e1.saldoRestante, 30);

  ini.nivel = 81;
  const e2 = evoluirFormaOnirico(s, 0);
  assert.equal(e2.ok, true);
  assert.equal(e2.para, 'Ignaraz');
  assert.equal(ini.tier, 4);
  assert.equal(e2.saldoRestante, 0);
  assert.equal(arvoreEvolucaoDe(ini, s).proxima, null);

  // Penumbrio → Noctarn permanece bloqueada antes do capítulo 4
  s.idle.equipe.push({ uid: 'pen1', especie: 'Penumbrio', nivel: 5, tier: 4, raridade: 4, estrelas: 1 });
  adicionarFragmentoSonho(s, 'trevas', 40);
  adicionarEssencia(s, 'trevas', 'menor', 20);
  adicionarEssencia(s, 'trevas', 'media', 5);
  const bPen = evoluirFormaOnirico(s, 1);
  assert.equal(bPen.ok, false);
  assert.equal(bPen.bloqueada, true);

  // 4) Restante do catálogo não deriva tier pela posição na árvore
  const outro = { uid: 'cat1', especie: 'Mortalio', nivel: 10, tier: 2, raridade: 2, estrelas: 1 };
  assert.equal(fichaOnirico(outro, s).tier, 2);
  assert.equal(fichaOnirico(outro, s).arvore.linhagemInicial, false);

  // 5) Equipe é menu próprio sempre aberto e Invocação suporta apenas ×1 e ×10
  assert.equal(aberto(s, 'equipe'), true);
  const e = expDe(s);
  e.tickets = 11; e.gratis = { saldo: 0, dia: 1e9 }; // sem as grátis diárias: testa só os tickets
  const r1 = invocarMultiplo(s, 1, () => 0.5);
  assert.equal(r1.ok, true);
  assert.equal(r1.qtd, 1);
  const r10 = invocarMultiplo(s, 10, () => 0.5);
  assert.equal(r10.ok, true);
  assert.equal(r10.qtd, 10);
  assert.equal(e.tickets, 0);

  // 6) Noctarn permanece como aliado se está na formação salva (cópia de banner); nenhum dos cinco iniciais aparece como inimigo na Região 1 (Calabouço)
  const sAliado = criarEstadoInicial();
  sAliado.idle = {
    equipe: [{ uid: 'bn_noc', especie: 'Noctarn', nivel: 10, xp: 300, tier: 4, estrelas: 2, origem: 'banner', fonteBanner: 'sombra' }],
    formacao: ['bn_noc', null, null, null],
  };
  garantirEstadoIdle(sAliado);
  assert.equal(membrosFormacao(sAliado.idle)[0].m.especie, 'Noctarn');
  sAliado.quests = { q_boss_e: 'concluida' };
  const nomesIniciais = new Set(LINHAS.flatMap((l) => [l.inicial, l.atual, l.evolucao]));
  for (let k = 0; k < 20; k++) {
    iniciarCalabouco(sAliado);
    const luta = prepararLutaCalabouco(sAliado, () => (k % 10) / 10);
    assert.equal(luta.ok, true);
    for (const [esp] of luta.luta.inimigos) {
      assert.equal(nomesIniciais.has(esp), false, `Inicial ${esp} não pode aparecer como inimigo na Região 1`);
    }
  }
});


test('N263: subir estrela automático prefere consumir a F1 mesmo se a F3 tiver nível menor', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  const base = { especie: 'Sementil', nivel: 1, tier: 1, estrelas: 1 };
  idle.equipe = [
    { ...base, uid: 'main', estrelas: 5, formaFase: 1 },
    { ...base, uid: 'f3', formaFase: 3 },
    { ...base, uid: 'f1', formaFase: 1, nivel: 2 },
  ];
  assert.deepEqual(preverSubirEstrela(idle.equipe, 0).copias.map(u => u.uid), ['f1']);
  assert.equal(subirEstrela(s, 0).ok, true);
  assert.deepEqual(idle.equipe.map(u => u.uid), ['main', 'f3']);
});

test('N367: duplo clique em Evoluir/Star Up não consome duas vezes', () => {
  const pode = criarTravaAcaoRepetida(800);
  // 1º clique executa; o 2º do duplo clique (mesma ação+uid) é barrado.
  assert.equal(pode('star:main', 10_000), true);
  assert.equal(pode('star:main', 10_150), false);
  assert.equal(pode('star:main', 10_799), false);
  // Outra ação ou outro Onírico não é afetado; depois da janela, libera.
  assert.equal(pode('evo:main', 10_150), true);
  assert.equal(pode('star:outro', 10_150), true);
  assert.equal(pode('star:main', 10_800), true);
  // Fiação: os dois handlers da ficha passam pela trava antes de consumir.
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(fonte, /if \(d\.eqStarUp\) \{[\s\S]{0,400}?travaConsumoFicha\(`star:\$\{d\.eqStarUp\}`\)/);
  assert.match(fonte, /if \(d\.evoForma !== undefined\) \{[\s\S]{0,400}?travaConsumoFicha\(`evo:/);
});

test('N100: duplo clique no craft de chefe da Revanche não crafta duas vezes', () => {
  const pode = criarTravaAcaoRepetida(800);
  assert.equal(pode('revCraft:BOSS_E', 10_000), true);
  assert.equal(pode('revCraft:BOSS_E', 10_150), false);
  // Outro chefe não é afetado; depois da janela, craft intencional libera.
     assert.equal(pode('revCraft:BOSS_D', 10_150), true);
  assert.equal(pode('revCraft:BOSS_E', 10_800), true);
  // Fiação: o handler revCraft passa pela trava antes de craftar/cobrar.
     const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(fonte, /if \(d\.revCraft\) \{[\s\S]{0,400}?travaConsumoFicha\(`revCraft:\$\{d\.revCraft\}`\)[\s\S]{0,200}?craftarChefe/);
});

test('Poção de XP da ficha: duplo clique em Usar não consome duas vezes', () => {
  const pode = criarTravaAcaoRepetida(800);
  assert.equal(pode('pocao:u1:pocao_xp_p', 10_000), true);
  assert.equal(pode('pocao:u1:pocao_xp_p', 10_150), false);
  // Outra poção ou outro Onírico não é afetado; depois da janela, libera.
  assert.equal(pode('pocao:u1:pocao_xp_m', 10_150), true);
  assert.equal(pode('pocao:u2:pocao_xp_p', 10_150), true);
  assert.equal(pode('pocao:u1:pocao_xp_p', 10_800), true);
  // Fiação: o handler eqPocao passa pela trava antes de usarPocao. A chave
  // não leva a quantidade: o render recria o campo com value=1, então o 2º
  // clique chegaria com qtd diferente da escolhida no 1º.
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(fonte, /if \(d\.eqPocao\) \{[\s\S]{0,900}?travaConsumoFicha\(`pocao:\$\{alvo\}:\$\{d\.eqPocao\}`\)[\s\S]{0,200}?usarPocao/);
});
