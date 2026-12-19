import { registrarAbateXpFuga } from './regiao1-xp-fuga.js';
import { bonusCodex } from './regiao1-codex-bonus.js';
import { permiteHabilidadeAuto } from './regiao1-auto-habilidades.js';
import { melhorarKitPelaForma, resolverTecnicaEvoluida } from './regiao1-habilidades-formas.js';
import { adiantarSupremaMini, INDICE_SUPREMA_MINI, configurarSupremaMini, estadoSupremaMini, concluirTurnoSupremaMini } from './regiao1-mini-suprema.js';
import { SET_ZENITH_FAIRY_QUEEN } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { ID_VEU_DA_RAINHA, temVisualOriginalNebulimperatriz, visualNebulimperatriz } from './regiao1-nebulimperatriz-arena.js';
// Regras do modo Estratégia (sem DOM, testáveis em Node). Genérico: rotas, inimigos, obras e papéis vêm dos dados da região.
//  - Combate por turnos 6 contra 6, com papéis: ataque (dano), defesa (atrai golpes e resiste), suporte (cura aliados).
//  - Expedição: rota com fases progressivas; cada vitória paga material UMA vez e pode liberar um Onírico novo.
//  - Obras: custo em materiais, efeito visível e prosperidade, com a origem de cada ganho registrada.
import { ELEMENTO_DA_ESPECIE, ESPECIES, HABILIDADES_DA_ESPECIE } from '../species.js';
import { multElemento } from '../core.js';
import { ajustarKitInicialAliado, EFEITOS, kitDe, PAPEL_PADRAO } from './regiao1-batalha-habilidades.js';
import { dinossauroDoPasse } from './regiao1-dinossauros-dados.js';
import { CHEFE_POR_NOME, PAPEL_DA_CLASSE } from './regiao1-kits-reinos.js';
import { bonusCategoriaPoder } from './regiao1-revanche-regras.js';
import { bonusTier, bonusEstrelas, bonusForma, formaEfetiva, classeDaEspecie, tierDe, estrelasDe, ESTRELAS_CFG, TIER_CFG } from './regiao1-progressao.js';
import { arteVisualInicial, shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';
export { KITS, kitDe, EFEITOS, temKitProprio, MORTALIO_VIOLETA_CFG, habilidadeVioletaMortalio, kitMortalio } from './regiao1-batalha-habilidades.js';

const lcg = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
export const criarRng = (semente) => lcg((semente >>> 0) || 1);
const entre = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const sorteia = (r, lista) => lista[Math.min(lista.length - 1, Math.floor(r() * lista.length))];

// ---------- unidades ----------
// Teto da fórmula de combate da Mini por unidade, não é teto de nível ou XP.
export const NIVEL_MAX_CURVA_MINI_PILOTO = 600;
export function crescerAtributoNivelPiloto(inicial, passo, taxa, nivel) {
  const n = Math.min(NIVEL_MAX_CURVA_MINI_PILOTO, Math.max(1, Math.floor(Number(nivel) || 1)));
  // Primeiro avança linearmente até cobrar menos que a fração do nível anterior.
  // Depois aplica a fração composta, sem arredondar a cada incremento.
  const lineares = Math.min(n - 1, Math.max(0, Math.ceil((passo / taxa - inicial) / passo)));
  return (inicial + passo * lineares) * Math.pow(1 + taxa, n - 1 - lineares);
}
// Balanço da defesa (dez/2026). Na versão 1 (legada) cada classe tinha um atributo com juros
// de 4% por nível e os outros com 2%: no Nv.340 o ATQ do guerreiro ficava ~340x maior que a
// própria VIDA e DEF, relativo ao Nv.1, e nenhuma fórmula de defesa segurava. Na versão 2:
//  - VIDA, ATQ e DEF de todas as classes crescem no mesmo ritmo (o ritmo do ATQ do guerreiro,
//    então nenhum número cai); a identidade da classe fica nos multiplicadores fixos.
//  - A defesa é percentual com retorno decrescente: dano × K / (K + DEF). K acompanha a DEF de
//    referência do nível e do tier de quem ataca, então a mesma DEF relativa corta a mesma fração
//    em qualquer nível. DEF = K corta 50%; um Onírico de referência no mesmo nível e tier corta ~29%.
// `versao: 1` existe só para o simulador comparar antes e depois (scripts/simular_balanco_defesa.mjs).
export const BALANCO_DEFESA_CFG = {
  versao: 2,
  taxaNivelMini: 0.04,
  kPorDefesaReferencia: 2.5,
  multDefendendo: 2,
};
const taxaClasseLegada = (classe, alvo) => (classe === alvo ? 0.04 : 0.02);
export function atributosBaseNivelPiloto(nivel, classe) {
  const v2 = BALANCO_DEFESA_CFG.versao >= 2, t = BALANCO_DEFESA_CFG.taxaNivelMini;
  return {
    hp: crescerAtributoNivelPiloto(71, 13, v2 ? t : taxaClasseLegada(classe, 'suporte'), nivel),
    atk: crescerAtributoNivelPiloto(11.8, 2.8, v2 ? t : taxaClasseLegada(classe, 'guerreiro'), nivel),
    def: crescerAtributoNivelPiloto(5.4, 1.4, v2 ? t : taxaClasseLegada(classe, 'tanque'), nivel),
  };
}
// DEF de referência do nível (Onírico de ataque, F1, T1, sem equipamento) na curva usada pela unidade.
export function defesaReferenciaNivel(nivel, curvaMini = false) {
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  return curvaMini ? atributosBaseNivelPiloto(n).def : 4 + n * 1.4;
}
// K da fórmula percentual para quem ataca neste nível e tier.
export const kDefesaDoNivel = (nivel, curvaMini = false, fatorTier = 1) =>
  BALANCO_DEFESA_CFG.kPorDefesaReferencia * defesaReferenciaNivel(nivel, curvaMini) * Math.max(0.1, Number(fatorTier) || 1);
export function velocidadeNivelPiloto(nivel, classe, estrelas = 1) {
  const absoluto = { assassino: 120, suporte: 105, mago: 105, guerreiro: 100 }[classe] || 90;
  return crescerAtributoNivelPiloto(absoluto + 1.2, 1.2, classe === 'assassino' ? 0.04 : 0.02, nivel) + (estrelas - 1) * 1.5;
}
const FATORES_PAPEL_ATRIBUTO = Object.freeze({
  defesa: { hp: 1.30, atk: 0.75, def: 1.60 },
  suporte: { hp: 0.95, atk: 0.80, def: 1 },
  ataque: { hp: 1, atk: 1.15, def: 1 },
});
const FATORES_CLASSE_MINI = Object.freeze({
  tanque: { hp: 1.30, atk: 0.75, def: 1.60 },
  suporte: { hp: 1.10, atk: 0.85, def: 1.25 },
  guerreiro: { hp: 1, atk: 1.15, def: 1 },
});
export const statsDoNivel = (nivel, papel, classePiloto = null, classeBaseMini = null, especie = null) => {
  // N438 — nível string ('x', null, undefined) gerava stats NaN: coagir para
  // número com a mesma convenção do arquivo (crescerAtributoNivelPiloto,
  // crescimentoTierMini, escalarAtributosDomadorMini).
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  const base = classePiloto ? atributosBaseNivelPiloto(n, classePiloto) : { hp: 58 + n * 13, atk: 9 + n * 2.8, def: 4 + n * 1.4 };
  let f = Object.hasOwn(FATORES_PAPEL_ATRIBUTO, papel) ? FATORES_PAPEL_ATRIBUTO[papel] : FATORES_PAPEL_ATRIBUTO.ataque;
  if (classeBaseMini && !classePiloto) {
    // A classe substitui os fatores numéricos, sem alterar papel de IA, alvo ou kit.
    if (Object.hasOwn(FATORES_CLASSE_MINI, classeBaseMini)) f = FATORES_CLASSE_MINI[classeBaseMini];
    else if (especie === 'Trovoresta' && classeBaseMini === 'mago') f = { ...f, hp: 0.88, atk: f.atk + 0.12 };
    else if (especie === 'Melifalcão' && classeBaseMini === 'assassino') f = { ...f, atk: f.atk + 0.13 };
  }
  return { hp: Math.round(base.hp * f.hp), atk: Math.round(base.atk * f.atk), def: Math.round(base.def * f.def) };
};
// Taxa de classe por nível na Mini (mesma de atributosBaseNivelPiloto/velocidadeNivelPiloto).
export function taxasClasseMini(classe) {
  return {
    hp: classe === 'suporte' ? 0.04 : 0.02,
    atk: classe === 'guerreiro' ? 0.04 : 0.02,
    def: classe === 'tanque' ? 0.04 : 0.02,
    vel: classe === 'assassino' ? 0.04 : 0.02,
  };
}
// Os pontos do Domador também ganham a % de classe do Onírico, linear por nível (sem composição):
// valor × (1 + taxa × (nível − 1)). MEN (ATK Elemental) segue a taxa de ATK.
export function escalarAtributosDomadorMini(attrs, nivel, classe) {
  const n = Math.min(NIVEL_MAX_CURVA_MINI_PILOTO, Math.max(1, Math.floor(Number(nivel) || 1)));
  const t = taxasClasseMini(classe);
  const f = (v, taxa) => (v ? Math.round(v * (1 + taxa * (n - 1))) : 0);
  return { hp: f(attrs.hp, t.hp), def: f(attrs.def, t.def), atk: f(attrs.atk, t.atk), atkElemental: f(attrs.atkElemental, t.atk) };
}
// A Mini usa os pontos do protagonista, não os stats do Domador auxiliar.
export function bonusAtributosDomadorMini(save) {
  const a = save?.idle?.jogador?.atributos;
  const pontos = (k) => {
    const n = Number(a?.[k]);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  };
  const codex = bonusCodex(save?.idle);
  return { hp: 15 * pontos('vit'), def: pontos('vit'), atk: 3 * pontos('for'),
    atkElemental: 2 * pontos('men'), hpCodexPct: codex.hpPct, atkCodexPct: codex.atkPct };
}

// Evolução da unidade aliada na Mini: índices fixos da F1, não cumulativos.
const FATOR_FORMA_ALIADA_MINI = Object.freeze({ 1: 1, 2: 1.30, 3: 1.50 });
const PERFIL_ALIADO_MINI = Object.freeze({
  guerreiro: { hp: 1.05, atk: 1, def: 1.08 },
  mago: { hp: 0.97, atk: 1.06, def: 1 },
});
export function crescimentoTierMini(tier, nivel) {
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  const progresso = Math.min(1, (n - 1) / 99);
  return 1 + (tierDe({ tier }) - 1) * 0.03 * progresso;
}

export function criarUnidade({ id, especie, nivel, lado, papeis = {}, bonus = {}, tier, estrelas, formaFase = null, classe, cfgEstrelas = ESTRELAS_CFG, cfgTier = TIER_CFG, elemento = ELEMENTO_DA_ESPECIE[especie] || dinossauroDoPasse(especie)?.elemento || 'neutro', categoriaPoder = null, chefeRecrutado = false, exclusivoBanner = false, cadencia = null, equip = null, curvaNivelMiniPiloto = false, baseClasseMini = false, atributosDomadorMini = null }) {
  // N438 — coagir o nível aqui também, para o campo unidade.nivel não
  // guardar a string (statsDoNivel já coage o cálculo; o resto do corpo
  // usa nivel em velocidadeNivelPiloto/escalarAtributosDomadorMini).
  nivel = Math.max(1, Math.floor(Number(nivel) || 1));
  const dino = dinossauroDoPasse(especie);
  const papel = papeis[especie] || PAPEL_PADRAO[especie] || PAPEL_DA_CLASSE[dino?.classe] || 'ataque';
  const cls = classe || classeDaEspecie(especie);
  const temTierInformado = tier !== undefined || bonus._tier !== undefined;
  const tEfetivo = tier !== undefined ? tierDe({ tier }, cfgTier) : (bonus._tier ?? 1);
  const estEfetivas = estrelas !== undefined ? estrelasDe({ estrelas }, cfgEstrelas) : (bonus._estrelas ?? 1);
  const bt = bonus._jaTemTier || !temTierInformado ? { hp: 0, atk: 0, def: 0 } : bonusTier(tEfetivo, cfgTier);
  const be = bonus._jaTemEstrelas ? { hp: 0, atk: 0, def: 0 } : bonusEstrelas(estEfetivas, cfgEstrelas);
  const formaEfetivaUnidade = formaEfetiva(especie, formaFase ?? bonus._formaFase);
  const aliadoMini = lado === 'a' && curvaNivelMiniPiloto && baseClasseMini;
  // v2: o inimigo da Mini evolui pela mesma regra do aliado (F2 ×1,30, F3 ×1,50 sobre a F1).
  const formaComoAliadoMini = aliadoMini || (lado !== 'a' && curvaNivelMiniPiloto && BALANCO_DEFESA_CFG.versao >= 2);
  const bf = bonusForma(formaComoAliadoMini ? 1 : formaEfetivaUnidade);
  const fatorForma = formaComoAliadoMini ? FATOR_FORMA_ALIADA_MINI[formaEfetivaUnidade] : 1;
  const perfil = aliadoMini ? PERFIL_ALIADO_MINI[cls] : null;
  const fatorTier = aliadoMini ? crescimentoTierMini(tEfetivo, Math.max(1, Number(nivel) || 1)) : 1;
  const cadenciaEfetiva = cadencia || bonus._cadencia || null;
  const cat = bonusCategoriaPoder({ especie, categoriaPoder, chefeRecrutado, exclusivoBanner, cadencia: cadenciaEfetiva });
  const bTotal = {
    hp: (bonus.hp || 0) + bt.hp + be.hp + bf.hp + cat.hp,
    atk: (bonus.atk || 0) + bt.atk + be.atk + bf.atk + cat.atk,
    def: (bonus.def || 0) + bt.def + be.def + bf.def + cat.def,
  };
  const s = statsDoNivel(nivel, papel, curvaNivelMiniPiloto ? cls : null, baseClasseMini && lado === 'a' ? cls : null, especie);
  // K da defesa percentual: nível e tier de quem ataca (o tier entra como entra na própria DEF).
  const tierK = aliadoMini ? fatorTier : 1 + (temTierInformado || bonus._jaTemTier ? bonusTier(tEfetivo, cfgTier).def : 0);
  const kDef = kDefesaDoNivel(nivel, curvaNivelMiniPiloto, tierK);
  // Multiplica o resultado orgânico da F1; equipamento e pontos do Domador seguem depois.
  const org = (k) => s[k] * (perfil?.[k] ?? 1) * (1 + bTotal[k]) * fatorTier * fatorForma;
  const hpMax = Math.round(org('hp'));
  const nomesHabilidades = HABILIDADES_DA_ESPECIE[especie] || dino?.kit.map((h) => h.nome) || ['Golpe'];
  const kitBase = kitDe(especie, papel, elemento, nomesHabilidades);
  const forma = { forma: formaEfetivaUnidade, classe: cls };
  const kit = lado === 'a'
    ? melhorarKitPelaForma(resolverTecnicaEvoluida(ajustarKitInicialAliado(kitBase, especie), { ...forma, especie, elemento, tier: tEfetivo }), forma)
    : kitBase;
  const segundoElemento = ESPECIES[especie]?.elementoSecundario;
  const unidade = {
    id, especie, nivel, lado, papel, classe: cls, tier: tEfetivo, estrelas: estEfetivas, formaFase: formaEfetivaUnidade, elemento, cadencia: cat.cadencia || cadenciaEfetiva, categoriaPoder: cat.categoria,
    ...(segundoElemento && segundoElemento !== elemento ? { elementoSecundario: segundoElemento } : {}),
    habilidades: nomesHabilidades,
    kit, cd: [0, 0, 0], efeitos: {},
    hpMax, hp: hpMax, atk: Math.round(org('atk')), def: Math.round(org('def')),
    defendendo: false, recarga: 0, kDef,
    ...(curvaNivelMiniPiloto ? { velocidadeNivel: velocidadeNivelPiloto(nivel, cls, estEfetivas) * fatorForma } : {}),
    ...(equip ? aplicarEquip(equip) : {}),
  };
  // Mutação: Corrupção acelera a iniciativa; Bênção reforça curas e escudos (regiao1-mutacao-regras.js)
  if (bonus._mutacao?.vel) unidade.velMutacao = bonus._mutacao.vel;
  if (bonus._mutacao?.cura) unidade.curaMutacao = bonus._mutacao.cura;
  if (baseClasseMini && lado === 'a' && atributosDomadorMini) {
    // A coleção multiplica o HP/ATQ equipado do Onírico uma só vez.
    // Os pontos manuais e a ação do Domador auxiliar não recebem esse multiplicador.
    const hpCodex = Math.round(unidade.hpMax * (atributosDomadorMini.hpCodexPct || 0) / 100);
    const atkCodex = Math.round(unidade.atk * (atributosDomadorMini.atkCodexPct || 0) / 100);
    unidade.hpMax += hpCodex;
    unidade.atk += atkCodex;
    if (atkCodex) unidade.atkCodexMini = atkCodex;
    const { hp, def, atk, atkElemental } = escalarAtributosDomadorMini(atributosDomadorMini, nivel, cls);
    unidade.hpMax += hp; unidade.hp = unidade.hpMax;
    unidade.def += def; unidade.atk += atk;
    if (atk) unidade.atkForMini = atk;
    if (atkElemental) unidade.atkElementalMini = atkElemental;
  }
  return unidade;
  function aplicarEquip(q) {
    // Perfil de perfilCombateEquipamento (relíquias, conjuntos, Arma Única): soma sobre os stats já com tier/estrelas
    const hp = Math.round((hpMax + (q.vidaFlat || 0)) * (1 + (q.vidaPct || 0)));
    return {
      hpMax: hp, hp,
      atk: Math.round((org('atk') + (q.ataqueFlat || 0)) * (1 + (q.ataquePct || 0))),
      def: Math.round(org('def') * (1 + (q.defesaPct || 0))),
      velBonus: (q.velocidadePct || 0) + (q.velocidadeFlat || 0) / 100,
      // Conjuntos ativos vão na unidade para efeitos de início de batalha
      // (ex.: 3/3 do Zenith of the Fairy Queen — Suprema já pronta).
      conjuntosAtivos: q.conjuntosAtivos || [],
      equip: {
        critico: q.critico || 0, danoCritico: q.danoCritico || 0, rouboVida: q.rouboVida || 0,
        precisao: q.precisaoEfeito || 0, resistencia: q.resistenciaEfeito || 0, bonusCura: q.bonusCuraEscudo || 0,
        contraAtaque: q.contraAtaque || 0, ecoRecarga: q.ecoRecarga || 0, imunidadeTurnos: q.imunidadeTurnos || 0,
        panicoContido: q.panicoContido ? { ...q.panicoContido, usos: 0 } : null,
        arma: q.armaUnica?.efeitoHabilidade ? { ...q.armaUnica.efeitoHabilidade } : null,
        ...(q.armaUnica?.efeitoPassivo ? { passivaArma: { ...q.armaUnica.efeitoPassivo } } : {}),
      },
      turnosJogados: 0,
    };
  }
}
// Efeito da Arma Única se vale para esta habilidade (técnica = idx 1; suprema = idx 2
// fora da Mini, idx 3 na Mini — INDICE_SUPREMA_MINI; N247)
const armaDe = (u, idx, tipo) => { const a = u.equip?.arma; return a && a.tipo === tipo && ((a.alvo === 'tecnica' && idx === 1) || (a.alvo === 'suprema' && idx === (u.supremaMini ? INDICE_SUPREMA_MINI : 2))) ? a : null; };

// ---------- formação inimiga (variável, dentro de faixas previsíveis) ----------
export function gerarInimigos(fase, papeis, rng, extras = []) {
  const n = entre(rng, fase.inimigos[0], fase.inimigos[1]);
  const lista = [];
  const pool = [...fase.especies, ...extras]; // inimigos já avistados voltam a aparecer
  for (let i = 0; i < n; i++) lista.push(criarUnidade({ id: `i${i}`, especie: sorteia(rng, pool), nivel: entre(rng, fase.nivel[0], fase.nivel[1]), lado: 'i', papeis }));
  return lista;
}

// A troca de espécies/composição não pode reduzir a força bruta de uma
// onda. Distribui a meta crescente segundo os atributos relativos dos inimigos.
export function escalarOndaEndless(unidades, base, numero) {
  if (numero <= 1 || unidades.length === 0) return unidades;
  for (const chave of ['hpMax', 'atk', 'def']) {
    const pesos = unidades.map(u => Math.max(1, u[chave]));
    const total = pesos.reduce((a, b) => a + b, 0);
    const alvo = Math.max(unidades.length, Math.round(base[chave] * (1 + (numero - 1) * .08)));
    let acumulado = 0, entregue = 0;
    for (let i = 0; i < unidades.length; i++) {
      acumulado += pesos[i];
      const ate = Math.round((alvo - unidades.length) * acumulado / total);
      unidades[i][chave] = 1 + ate - entregue;
      entregue = ate;
    }
  }
  for (const u of unidades) u.hp = u.hpMax;
  return unidades;
}

// ---------- combate ----------
export const LIMITE_ALIADOS = 4;
export const LIMITE_RODADAS_BATALHA = 60;
// Até quatro combatentes de cada lado em campo, com dois reforços exclusivos dos inimigos.
// ondas: listas de inimigos das ondas SEGUINTES (a 1ª é `inimigos`). Ao limpar uma onda, a próxima entra; aliados mantêm vida.
export function criarBatalha(aliados, inimigos, { ativos = LIMITE_ALIADOS, domador = null, ondas = [], maxRodadas = LIMITE_RODADAS_BATALHA, campanhaMini = false, atributosDomadorMini = null, endless = null } = {}) {
  const vagas = Math.min(ativos, LIMITE_ALIADOS);
  const emCampoA = aliados.slice(0, vagas), emCampoI = inimigos.slice(0, vagas);
  for (const u of emCampoA) {
    if (campanhaMini) {
      configurarSupremaMini(u);
      // Set Zenith of the Fairy Queen 3/3: começa a batalha já com a Suprema sem recarga.
      if (u.conjuntosAtivos?.some((c) => c.conjunto === SET_ZENITH_FAIRY_QUEEN.id && c.pecas >= 3)) adiantarSupremaMini(u, 99);
    } else if (u.supremaMini) { u.kit = u.kit.slice(0, INDICE_SUPREMA_MINI); delete u.supremaMini; }
  }
  for (const u of [...inimigos, ...aliados]) if (u.chefe && CHEFE_POR_NOME[u.especie] && u.furia == null) u.furia = CHEFE_POR_NOME[u.especie].furia;
  const estatisticas = Object.fromEntries(emCampoA.map((u) => [u.id, { id: u.id, nome: u.especie, dano: 0, cura: 0, escudo: 0, danoHp: 0, hpRecuperado: 0, escudoAbsorvido: 0 }]));
  // N257 — o Domador também entra no placar: sem a chave dom_<id>, dano/cura/
  // escudo dele (e o DoT/regen com fonte dom_*) eram descartados em silêncio.
  if (domador && DOMADOR_BALANCO.ageNaBatalha) estatisticas[`dom_${domador.id}`] = { id: `dom_${domador.id}`, nome: domador.nome || 'Domador', domador: true, dano: 0, cura: 0, escudo: 0, danoHp: 0, hpRecuperado: 0, escudoAbsorvido: 0 };
  const shiniesReais = [...inimigos.slice(0, vagas + 2), ...ondas.flatMap((o) => o.slice(0, vagas))]
    .filter((u) => u.brilhanteReal === true && u.especieOvoBrilhante);
  return { aliados: emCampoA, inimigos: emCampoI, ...(campanhaMini ? { campanhaMini: true, ...(atributosDomadorMini?.atk ? { atkDomadorMini: atributosDomadorMini.atk } : {}) } : {}), esperaI: inimigos.slice(vagas, vagas + 2), rodada: 1, maxRodadas: Math.max(1, Math.floor(Number(maxRodadas) || LIMITE_RODADAS_BATALHA)), fila: [], log: [], shiniesReais, fim: null, motivoFim: null, ordem: [...emCampoA, ...emCampoI], turnos: 0, estatisticas, ...(domador ? { domador: prepararDomador(domador, emCampoA) } : {}), onda: endless?.inicio || 1, totalOndas: 1 + ondas.length, ...(endless ? { endless, ondasVencidas: 0 } : {}), ondasRestantes: ondas.map((o) => o.slice(0, vagas)) };
}
// Os inimigos ganham o mesmo placar dos aliados só para a tela de resultado.
// A chave junta onda e id porque ondas novas reaproveitam i0, i1...
const LIMITE_ESTATISTICAS_INIMIGAS = 40;
function estatisticaInimiga(b, fonteId) {
  if (fonteId == null) return null;
  const u = b.ordem?.find((x) => x.id === fonteId && x.lado === 'i');
  if (!u) return null;
  const chave = `${b.onda || 1}:${fonteId}`;
  b.estatisticasInimigos ||= {};
  if (b.estatisticasInimigos[chave]) return b.estatisticasInimigos[chave];
  if (Object.keys(b.estatisticasInimigos).length >= LIMITE_ESTATISTICAS_INIMIGAS) return null;
  // A arte do placar acompanha o campo: inicial F1 shiny mostra a arte shiny
  // própria (sem filtro por cima no resultado) e a forma do encontro vale
  // para os demais; sem isso o resultado caía na arte normal do catálogo.
  const arte = arteVisualInicial(u) || u.arte || null;
  return (b.estatisticasInimigos[chave] = { id: chave, unidade: u.id, nome: u.especie, onda: b.onda || 1, elemento: u.elemento,
    ...(u.elementoSecundario && u.elementoSecundario !== u.elemento ? { elementoSecundario: u.elementoSecundario } : {}),
    ...(u.chefe ? { chefe: true } : {}), ...(u.brilhante ? { brilhante: true } : {}),
    ...(arte ? { arte } : {}), ...(shinyInicialComArtePropria(u) ? { artePropriaShiny: true } : {}),
    nivel: u.nivel, dano: 0, cura: 0, escudo: 0, danoHp: 0, hpRecuperado: 0, escudoAbsorvido: 0 });
}
function registrarEstatistica(b, fonteId, chave, valor) {
  const stat = b.estatisticas?.[fonteId] || estatisticaInimiga(b, fonteId);
  if (!stat) return;
  stat[chave] = Math.max(0, Number(stat[chave]) || 0) + Math.max(0, Math.round(Number(valor) || 0));
}
function registrarDano(b, fonteId, resultado) {
  if (!resultado || resultado.invencivel) return;
  // Conta dano à vida e dano absorvido por escudo, sem contar excesso ou golpes anulados.
  registrarEstatistica(b, fonteId, 'dano', (resultado.efetivo ?? resultado.perdido ?? 0) + (resultado.abs || 0));
  registrarEstatistica(b, fonteId, 'danoHp', resultado.efetivo);
}
// Fúria do chefe (uma vez por batalha): abaixo do limiar, limpa os efeitos negativos, recupera 10% da vida, ganha ataque e
// defesa elevados por 3 turnos e o golpe especial volta pronto. O evento leva `fases` para o VFX anunciar.
function verificarFuria(b, evento = null) {
  for (const u of b.ordem) {
    if (!u.chefe || u.furia == null || u.emFuria || u.hp <= 0 || u.hp / u.hpMax > u.furia) continue;
    u.emFuria = true;
    for (const id of Object.keys(u.efeitos || {})) if (EFEITOS[id]?.debuff) delete u.efeitos[id];
    u.hp = Math.min(u.hpMax, u.hp + Math.round(u.hpMax * 0.1));
    u.efeitos = u.efeitos || {}; u.efeitos.ataque_alto = { turnos: 3 }; u.efeitos.defesa_alta = { turnos: 3 };
    if (Array.isArray(u.cd)) u.cd[u.cd.length - 1] = 0;
    b.log.push(`${u.especie} entra em fúria!`);
    const fase = { id: u.id, nome: u.especie };
    if (evento) (evento.fases ||= []).push(fase);
    else antes(b, { tipo: 'furia', alvo: u.id, ...fase });
  }
}
export const vivos = (l) => l.filter((u) => u.hp > 0);
const inimigosDe = (b, u) => (u.lado === 'a' ? b.inimigos : b.aliados);
const aliadosDe = (b, u) => (u.lado === 'a' ? b.aliados : b.inimigos);
export const temEfeito = (u, id) => Boolean(u.efeitos?.[id]);
// ataque e defesa efetivos, com buffs e debuffs
const NOMES_EF = { atk: ['ataque_alto', 'ataque_baixo'], def: ['defesa_alta', 'defesa_baixa'] };
const efetivo = (u, k) => { const [na, nb] = NOMES_EF[k] || [`${k}_alto`, `${k}_baixo`]; const buff = u.efeitos?.[na] || u.efeitos?.[`${k}_alto`]; const alto = buff ? (Number(buff.valor) > 0 ? Number(buff.valor) : 0.3) * (buff.fatorForma ?? 1) : 0, baixo = temEfeito(u, nb) || temEfeito(u, `${k}_baixo`) || temEfeito(u, `${k}_baixa`) ? 0.3 : 0; return Math.max(1, u[k] * (1 + alto - baixo)); };

// Monta a fila da rodada sem avançar contadores nem ticks (N339 — virada de
// onda no início da rodada: só remonta a fila da rodada atual).
function montarFila(b) {
  const vel = (u) => (u.velocidadeNivel ?? u.nivel + (u.papel === 'suporte' ? 1 : 0)) * (1 + (u.velMutacao || 0));
  b.fila = vivos(b.ordem).sort((x, y) => vel(y) - vel(x)).map((u) => u.id);
}
function iniciarRodada(b) {
  // A Mini usa iniciativa por velocidade de nível. Outros modos
  // preservam nível (+1 suporte); equipamentos e efeitos não passam por esta fila.
  montarFila(b);
  tickDomador(b);
  // N340 — a postura de defesa NÃO é apagada aqui: dura até o próximo turno de
  // quem defendeu (iniciarTurno) ou até ser atingido (receberDano).
  for (const u of b.ordem) { u.cd = (u.cd || [0, 0, 0]).map((c) => Math.max(0, c - 1)); u.recarga = Math.max(...u.cd); }
  tickCampos(b);
}
// Campos persistentes (Enxame Dourado): a cada rodada, dano em todos os vivos do lado e chance de veneno; some após N rodadas
function tickCampos(b) {
  if (!b.campos?.length) return;
  const rng = b.rngCampo || Math.random;
  for (const c of [...b.campos]) {
    // N260 — na virada de onda a fonte inimiga sai de b.ordem; o campo
    // colocado com ela viva continua picando (regra do N103) usando o
    // retrato da fonte guardado na criação, em vez de silenciar contando
    // turnos e mentir no log.
    const fonte = b.ordem.find((x) => x.id === c.fonte) || c.fonteDados, alvos = vivos(c.lado === 'a' ? b.aliados : b.inimigos);
    if (fonte) for (const a of alvos) {
      const r = receberDano(b, a, dano(b, fonte, a, c.mult, rng, { elemento: c.elemento })); registrarDano(b, fonte.id, r); posDano(b, a, r.perdido, null, null); const ok = r.perdido && a.hp > 0 ? aplicarEfeito(a, fonte, { id: 'veneno', turnos: 3, chance: c.chance }, rng) : null;
      antes(b, { tipo: 'dot', efeito: 'enxame', alvo: a.id, valor: r.perdido, veneno: Boolean(ok), morreu: a.hp <= 0 });
    }
    if (fonte && alvos.length) b.log.push(`${c.nome} pica ${alvos.length} alvo(s).`);
    c.turnos -= 1;
    if (c.turnos <= 0 || !alvos.length || !fonte) { b.campos = b.campos.filter((x) => x !== c); antes(b, { tipo: 'enxameFim', id: c.id }); }
  }
}
const antes = (b, e) => { (b.antes ||= []).push(e); };
function reviverUnidade(b, alvo, fonte, fracaoHp) {
  alvo.hp = Math.max(1, Math.round(alvo.hpMax * fracaoHp));
  alvo.efeitos = {}; alvo.cd = [0, 0, 0];
  // N262 — 'cura' e 'hpRecuperado', como a cura direta: só hpRecuperado sumia do gráfico genérico.
  registrarEstatistica(b, fonte.id, 'cura', alvo.hp);
  registrarEstatistica(b, fonte.id, 'hpRecuperado', alvo.hp);
  return alvo.hp;
}
function reviverPelaRegeneracaoFlorivel(b, alvo) {
  const regen = alvo.efeitos?.regeneracao;
  if (!regen || !(regen.turnos > 0) || alvo.substituido ||
      b.revividosRegeneracaoFlorivel?.includes(alvo.id)) return false;
  // Candidata: a Regeneração ativa precisa vir da própria Florivel F3
  // equipada. Não permite auto-ressurreição. O vínculo não exige que a
  // fonte ainda esteja viva quando um segundo aliado cai no mesmo golpe.
  const fonte = b.ordem.find(u => u.id === regen.fonte && u.id !== alvo.id && u.lado === alvo.lado &&
    u.especie === 'Florivel' && u.formaFase === 3);
  const regra = fonte?.equip?.arma?.reviverRegeneracaoFlorivel;
  if (!regra || !Number.isFinite(regra.vida) || !(regra.vida > 0 && regra.vida <= 1)) return false;
  (b.revividosRegeneracaoFlorivel ||= []).push(alvo.id);
  const hp = reviverUnidade(b, alvo, fonte, regra.vida);
  const valor = Math.round(alvo.hpMax * regra.escudo);
  if (valor > 0) {
    // Mesma duração padrão da Espora Verde. Preserva o turno restante
    // caso o alvo ainda esteja na fila desta rodada.
    alvo.efeitos.escudo = {
      valor, turnos: regra.escudoTurnos + (b.fila.includes(alvo.id) ? 1 : 0), fonte: fonte.id,
    };
    registrarEstatistica(b, fonte.id, 'escudo', valor);
  }
  b.log.push(`Égide do Bosque Vivo: ${alvo.especie} volta à luta (+${hp}).`);
  return true;
}
// Garras da Forja Solar: enfileira mortes reais e explode pela ordem de
// resolução; só transfere depois de terminar todo o lote de explosões.
function fonteGarrasSolares(u) {
  return u?.lado === 'a' && u.especie === 'Ignaraz' && u.formaFase === 3 &&
    u.equip?.arma?.tipo === 'espalhar_queimadura_abate' ? u.equip.arma : null;
}
function enfileirarExplosaoIgnaraz(b, derrotado) {
  const queimadura = derrotado.efeitos?.queimadura;
  if (!queimadura || !Number.isFinite(queimadura.valor) || queimadura.valor <= 0) return;
  const fonte = b.ordem.find(u => u.id === queimadura.fonte);
  const arma = fonteGarrasSolares(fonte);
  if (!arma || fonte.lado === derrotado.lado || !inimigosDe(b, fonte).includes(derrotado)) return;
  (b.explosoesIgnaraz ||= []).push({ fonte, derrotado, queimadura: { ...queimadura }, arma });
}
function liquidarExplosoesIgnaraz(b) {
  if (b.deferirExplosoesIgnaraz || !b.explosoesIgnaraz?.length) return;
  b.deferirExplosoesIgnaraz = true;
  const transferencias = [];
  try {
    while (b.explosoesIgnaraz.length) {
      const item = b.explosoesIgnaraz.shift();
      const { fonte, derrotado, arma } = item;
      if (!inimigosDe(b, fonte).includes(derrotado)) continue;
      const impactos = [];
      for (const alvo of vivos(inimigosDe(b, fonte))) {
        const r = receberDano(b, alvo, dano(b, fonte, alvo, arma.explosaoMult, () => 0.5, { elemento: 'fogo', semCritico: true }));
        registrarDano(b, fonte.id, r);
        posDano(b, alvo, r.perdido, null, null);
        impactos.push({ id: alvo.id, valor: r.perdido, absorvido: r.abs, morreu: alvo.hp <= 0 });
      }
      if (impactos.length) {
        antes(b, { tipo: 'explosaoIgnaraz', fonte: fonte.id, origem: derrotado.id, alvos: impactos });
        b.log.push(`A queimadura de ${derrotado.especie} explodiu sobre ${impactos.length} inimigo(s).`);
      }
      transferencias.push(item);
    }
    for (const { fonte, derrotado, queimadura } of transferencias) {
      const linha = inimigosDe(b, fonte);
      const i = linha.indexOf(derrotado);
      if (i < 0) continue;
      const alvo = [...linha.slice(i + 1), ...linha.slice(0, i)].find(u =>
        u.hp > 0 && (!u.efeitos?.queimadura || u.efeitos.queimadura.fonte === fonte.id) &&
        !u.efeitos?.invencivel && !(u.equip?.imunidadeTurnos && (u.turnosJogados || 0) < u.equip.imunidadeTurnos));
      if (!alvo) continue;
      const turnos = queimadura.duracaoOriginal || 3;
      // Transferir não é reaplicar um golpe: não acumula nem reduz uma queimadura mais longa.
      if ((alvo.efeitos?.queimadura?.turnos || 0) <= turnos) (alvo.efeitos ||= {}).queimadura = { ...queimadura, turnos };
      b.log.push(`A queimadura de ${fonte.especie} se espalhou para ${alvo.especie}.`);
    }
  } finally { b.deferirExplosoesIgnaraz = false; }
}
// Dano direto: o escudo absorve primeiro. Sono acaba ao apanhar.
const armaSolarDe = u => u.lado === 'a' && u.especie === 'Helíssio' && u.formaFase === 3 &&
  u.equip?.passivaArma?.tipo === 'escudo_e_renascimento_solar' ? u.equip.passivaArma : null;
function escudarGrupoHelissio(b, fonte, valor, turnos, emSeuAtaque = false) {
  const protegidos = [];
  if (valor <= 0) return protegidos;
  for (const alvo of vivos(aliadosDe(b, fonte))) {
    if ((alvo.efeitos?.escudo?.valor || 0) >= valor) continue;
    (alvo.efeitos ||= {}).escudo = { turnos: turnos + (emSeuAtaque && alvo === fonte ? 1 : 0), valor, fonte: fonte.id, habilidade: 'arma_alvorada' };
    registrarEstatistica(b, fonte.id, 'escudo', valor);
    protegidos.push(alvo.id);
  }
  return protegidos;
}
function renascerHelissio(b, alvo) {
  const arma = armaSolarDe(alvo);
  if (!arma || !arma.renascerPiloto || b.renascimentosHelissio?.has(alvo.id)) return false;
  (b.renascimentosHelissio ||= new Set()).add(alvo.id);
  alvo.hp = alvo.hpMax;
  registrarEstatistica(b, alvo.id, 'cura', alvo.hpMax);
  registrarEstatistica(b, alvo.id, 'hpRecuperado', alvo.hpMax);
  const protegidos = escudarGrupoHelissio(b, alvo, alvo.hpMax, arma.turnos);
  antes(b, { tipo: 'renascerHelissio', alvo: alvo.id, hp: alvo.hpMax, protegidos });
  b.log.push(`${alvo.especie} renasceu com vida cheia e protegeu ${protegidos.length} aliado(s).`);
  return true;
}
function receberDano(b, alvo, d) {
  if (alvo.efeitos?.invencivel) return { perdido: 0, abs: d, invencivel: true }; // invencibilidade anula o golpe e o dano por turno
  const hpAntes = alvo.hp;
  let abs = 0;
  const escudo = alvo.efeitos?.escudo;
  if (escudo) {
    abs = Math.min(escudo.valor, d);
    escudo.valor -= abs;
    if (escudo.fonte != null && abs > 0) registrarEstatistica(b, escudo.fonte, 'escudoAbsorvido', abs);
    if (escudo.valor <= 0) delete alvo.efeitos.escudo;
  }
  const perdido = d - abs; alvo.hp = Math.max(0, alvo.hp - perdido);
  // N340 — a postura de defesa dura até ser atingido: o golpe que a consome
  // ainda recebe o bônus (dano() já foi calculado antes, com a postura ativa).
  if (perdido > 0) alvo.defendendo = false;
  const renasceuHelissio = hpAntes > 0 && alvo.hp <= 0 && renascerHelissio(b, alvo);
  const revividoRegeneracao = !renasceuHelissio && hpAntes > 0 && alvo.hp <= 0 && reviverPelaRegeneracaoFlorivel(b, alvo);
  if (!revividoRegeneracao && hpAntes > 0 && alvo.hp <= 0) {
    enfileirarExplosaoIgnaraz(b, alvo);
    if (registrarAbateXpFuga(b, alvo)) b.endless?.aoAbater?.();
    liquidarExplosoesIgnaraz(b);
  }
// N169 — sono tem quebraAoDano no catálogo: golpe absorvido pelo escudo
  // também acorda (o dano chegou, só não entrou no HP).
  if ((perdido > 0 || abs > 0) && EFEITOS.sono.quebraAoDano && alvo.efeitos?.sono) delete alvo.efeitos.sono;
  return { perdido, abs, efetivo: Math.min(perdido, hpAntes), ...(revividoRegeneracao ? { revividoRegeneracao: true } : {}) };
}
// Véu Estelar: enquanto o escudo da própria Imperatriz absorve um golpe direto,
// quem a acertou tem 50% de chance de ser envenenado. Dano por turno não conta.
function venenoDoEscudo(b, alvo, atacante, escudoAntes, r, rng, ev, noTurnoDoAtacante = false) {
  const e = escudoAntes?.venenoAoAbsorver;
  if (!e || r?.invencivel || !(r?.abs > 0) || escudoAntes.fonte !== alvo.id || !atacante || atacante.hp <= 0 || atacante === alvo) return null;
  const ok = aplicarEfeito(atacante, alvo, e, rng);
  if (!ok) return null;
  // Aplicado no turno do atacante: o fim desse turno não deve consumir um dos turnos do veneno.
  if (noTurnoDoAtacante && atacante.efeitos?.[ok]) atacante.efeitos[ok].turnos += 1;
  (ev.venenoEscudo ||= []).push({ de: alvo.id, em: atacante.id, efeito: ok });
  b.log.push(`O Véu Estelar de ${alvo.especie} envenenou ${atacante.especie}.`);
  return ok;
}
// N170 — escudo novo menor não apaga um escudo maior já ativo (mesma regra
// do escudarGrupoHelissio): só substitui se o valor novo for maior.
function aplicarEscudo(alvo, escudo) {
  if ((alvo.efeitos?.escudo?.valor || 0) >= escudo.valor) return false;
  (alvo.efeitos ||= {}).escudo = escudo;
  return true;
}
// Aplica um efeito (com chance). Devolve o id aplicado, ou null.
// Sorteio provisório da perda de turno (paralisia/confusão): determinístico pelo estado da luta, sem mexer na semente principal.
function sorteioCC(b, u, id) {
  let h = 2166136261;
  for (const ch of `${b.rodada}|${u.id}|${id}|${b.log?.length || 0}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
function aplicarEfeito(alvo, fonte, e, rng, b = null) {
  if (alvo.hp <= 0) return null;
  const def = EFEITOS[e.id]; if (!def) return null;
  if (def.debuff && alvo !== fonte) {
    if (alvo.equip?.imunidadeTurnos && (alvo.turnosJogados || 0) < alvo.equip.imunidadeTurnos) return null;
    if (rng() > chanceEfeitoNegativo(e, fonte, alvo)) return null;
  } else if (rng() > (e.chance ?? 1)) return null;
  let valor = 0;
  if (e.id === 'sangramento') valor = Math.max(2, Math.round(fonte.atk * (e.valorMult || 0.45)));
  else if (e.id === 'queimadura' || e.id === 'paralisia' || e.id === 'confusao') valor = Math.max(3, Math.round(fonte.atk * 0.6));
  else if (e.id === 'veneno') valor = Math.max(3, Math.round(alvo.hpMax * 0.05));
  else if (e.id === 'regeneracao') valor = Math.max(2, Math.round(alvo.hpMax * 0.07 * (e.fatorForma ?? 1)));
  // N27 — escudo por efeito (S3 'Despertar Jurássico', pct 0.16): espelha o
  // cálculo canônico de hab.escudo — fração do hpMax do alvo, 1.5× se o
  // conjurador é de luz, mais o bônus de cura dele. Sem este ramo o escudo
  // nascia com valor 0 e ainda apagava um escudo real do alvo.
  else if (e.id === 'escudo') valor = Math.round(alvo.hpMax * (e.pct || 0.1) * (fonte.elemento === 'luz' ? 1.5 : 1) * (1 + ((fonte.equip?.bonusCura || 0) + (fonte.curaMutacao || 0))));
  if (e.id === 'escudo' && (alvo.efeitos?.escudo?.valor || 0) >= valor) return null; // N170
  const turnosBase = e.turnos || 2;
  const queimaAntiga = e.id === 'queimadura' && fonteGarrasSolares(fonte) ? alvo.efeitos?.queimadura : null;
  const extensao = queimaAntiga?.fonte === fonte.id ? Math.max(0, Number(queimaAntiga.turnos) || 0) : 0;
  // efeito em si mesmo ganha +1 porque o turno de quem usou termina logo em seguida
  (alvo.efeitos ||= {})[e.id] = { turnos: turnosBase + extensao + (alvo === fonte ? 1 : 0), valor, fonte: fonte.id, ...(e.id === 'queimadura' ? { duracaoOriginal: e.turnos || 2 } : {}), ...(e.fatorForma == null ? {} : { fatorForma: e.fatorForma }) };
  // Velocidade = redução de recarga na hora: a cada 50% tira 1 turno das habilidades em recarga do alvo (100% = 2 turnos).
  // A habilidade que está sendo usada agora não conta (senão o próprio buff se recarregaria).
  // N524 — escudo por efeito (Despertar Jurássico, efeitosSi de luz) também
  // entra nas estatísticas, como o hab.escudo direto; sem isso o gráfico de
  // resultado mostrava escudo 0 para quem só escudava por efeito.
  if (b && e.id === 'escudo' && valor > 0) registrarEstatistica(b, fonte.id, 'escudo', valor);
  const velocidade = e.velocidade ?? def.velocidade;
  if (e.id === 'panico') Object.assign(alvo.efeitos[e.id], { critico: e.critico, rouboVida: e.rouboVida });
  if (velocidade && alvo.cd) {
    const menos = Math.floor(velocidade / 0.5 + 1e-9);
    alvo.cd = alvo.cd.map((c, i) => (alvo === fonte && i === fonte.idxEmUso ? c : Math.max(0, c - menos)));
    alvo.recarga = Math.max(...alvo.cd);
  }
  return e.id;
}
export function chanceEfeitoNegativo(e, fonte, alvo) {
  if (e.chanceFixa) return e.chance; // Sorteio próprio da habilidade; imunidades continuam sendo verificadas.
  const chanceBase = Math.max(0.05, (e.chance ?? 1) + (fonte.equip?.precisao || 0) - (alvo.equip?.resistencia || 0));
  const multiplicadorTrevas = fonte.elemento === 'trevas' ? 1.5 : 1;
  return Math.min(1, chanceBase * multiplicadorTrevas);
}
const limpar = (alvo) => { const tirados = []; for (const id of Object.keys(alvo.efeitos || {})) if (EFEITOS[id]?.debuff) { delete alvo.efeitos[id]; tirados.push(id); } return tirados; };
// Início do turno: energia, dano e cura por turno. Quem está sob controle perde o turno.
function iniciarTurno(b, u) {
  // N340 — a postura de defesa dura até o próximo turno de quem defendeu.
  u.defendendo = false;
  for (const [id, e] of Object.entries(u.efeitos || {})) {
    if (u.hp <= 0) break; // Cura periódica não é ressurreição.
    if (EFEITOS[id]?.dot) { const r = receberDano(b, u, e.valor); registrarDano(b, e.fonte, r); posDano(b, u, r.perdido, null, null); antes(b, { tipo: 'dot', efeito: id, alvo: u.id, valor: r.perdido }); b.log.push(`${u.especie} sofre ${EFEITOS[id].nome.toLowerCase()} (−${r.perdido}).`); if (r.revividoRegeneracao) break; }
    else if (id === 'regeneracao') { const c = Math.min(e.valor, u.hpMax - u.hp); u.hp += c; registrarEstatistica(b, e.fonte, 'cura', c); registrarEstatistica(b, e.fonte, 'hpRecuperado', c); if (c) antes(b, { tipo: 'regen', alvo: u.id, valor: c }); }
  }
}
function fimDoTurno(u, acaoMini) {
  concluirTurnoSupremaMini(u, acaoMini);
  u.turnosJogados = (u.turnosJogados || 0) + 1;
  u.idxEmUso = null;
  for (const [id, e] of Object.entries(u.efeitos || {})) { e.turnos -= 1; if (e.turnos <= 0) delete u.efeitos[id]; }
}
const verificarFim = (b, evento = null) => {
  if (b.fim) return;
  if (!vivos(b.aliados).length) { b.fim = 'derrota'; return; }
  if (vivos(b.inimigos).length || b.esperaI.length) return;
  if (b.endless) {
    b.ondasVencidas++;
    // O chamador confirma se o XP desse ciclo já foi liquidado; checkpoints sem saque não apagam os abates.
    if (b.endless.aoVencer?.(b.onda, resumoBatalha(b)) === true) b.abatesFuga = null;
    proximaOnda(b, evento);
    return;
  }
  if (b.ondasRestantes?.length) { proximaOnda(b, evento); return; }
  b.fim = 'vitoria';
};
// Próxima onda: os inimigos novos entram pela direita; aliados vivos seguem com a vida atual. A tela recebe o evento
// { tipo: 'onda', de, para, total } para tocar a transição (andar para a direita + rolar o cenário).
function proximaOnda(b, evento) {
  const de = b.onda;
  const nova = b.endless ? b.endless.gerar(de + 1).slice(0, LIMITE_ALIADOS) : b.ondasRestantes.shift();
  if (b.endless) {
    // Só os encontros das últimas ondas precisam ficar em memória.
    const vividos = b.shiniesReais.filter(u => u.hp <= 0).slice(-50);
    b.shiniesReais = vividos.concat(nova.filter(u => u.brilhanteReal && u.especieOvoBrilhante));
    if (b.log.length > 150) b.log.splice(0, b.log.length - 150);
  }
  b.onda += 1; b.inimigos = nova; b.esperaI = [];
  for (const u of nova) if (u.chefe && CHEFE_POR_NOME[u.especie] && u.furia == null) u.furia = CHEFE_POR_NOME[u.especie].furia;
  b.ordem = [...b.aliados, ...nova]; b.fila = [];
  for (const u of b.aliados) {
    // N340 — a postura de defesa NÃO é apagada na troca de onda: dura até o
    // próximo turno de quem defendeu ou até ser atingido.
    u.idxEmUso = null;
    u.cd = (u.cd || [0, 0, 0]).map((c) => Math.max(0, Math.floor(Number(c) || 0)));
    u.recarga = Math.max(...u.cd);
  }
  if (b.domador?.recargas) {
    b.domador.recargas = b.domador.recargas.map((c) => Math.max(0, Math.floor(Number(c) || 0)));
    atualizarBarraDomador(b.domador);
  }
  const ev = { tipo: 'onda', de, para: b.onda, total: b.totalOndas, endless: Boolean(b.endless), entram: nova.map((u) => u.id) };
  if (evento) evento.onda = ev; else antes(b, ev);
  b.log.push(b.endless ? `Onda ${b.onda}!` : `Onda ${b.onda}/${b.totalOndas}!`);
}
// Resumo para as estrelas da Campanha Mini e para as missões: o time no fim (todos vivos vale mesmo após reviver), classes e
// elementos do time aliado, supremas usadas por lado e quantos aliados terminaram de pé. Puro: só lê a batalha.
export function resumoBatalha(b) {
  const time = [...b.aliados], conta = (campo) => time.reduce((m, u) => { const k = u[campo] || 'neutro'; m[k] = (m[k] || 0) + 1; return m; }, {});
  // N186 — a contagem de elemento inclui o secundário (uma vez por elemento),
  // com o mesmo critério de elementosCombatidosCapituloMini: cada unidade
  // conta para o primário e para o secundário.
  const contaElementos = (time) => time.reduce((m, u) => {
    for (const el of new Set([u.elemento || 'neutro', u.elementoSecundario])) {
      if (!el) continue;
      m[el] = (m[el] || 0) + 1;
    }
    return m;
  }, {});
  const vivosNoFim = time.filter((u) => u.hp > 0).length;
  return {
    ...(b.endless ? { ondaEndless: b.onda, ondasVencidas: b.ondasVencidas } : {}),
    venceu: b.fim === 'vitoria', derrota: b.fim === 'derrota', rodadas: b.rodada || 1, turnos: b.turnos || 0,
    todosVivos: b.fim === 'vitoria' && vivosNoFim === time.length, vivosNoFim, tamanhoTime: time.length,
    classes: conta('classe'), elementos: contaElementos(time), especies: time.map((u) => u.especie),
    estatisticas: time.map((u) => ({ ...(b.estatisticas?.[u.id] || { id: u.id, nome: u.especie, dano: 0, cura: 0, escudo: 0 }),
      classe: u.classe, elemento: u.elemento,
      ...(u.elementoSecundario && u.elementoSecundario !== u.elemento ? { elementoSecundario: u.elementoSecundario } : {}),
      brilhante: u.brilhante === true, derrotadoNoFim: u.hp <= 0,
    })).concat(b.domador && b.estatisticas?.[`dom_${b.domador.id}`]
      ? [{ ...b.estatisticas[`dom_${b.domador.id}`], elemento: b.domador.elemento || 'neutro', brilhante: false, derrotadoNoFim: false }]
      : []),
    estatisticasInimigos: Object.values(b.estatisticasInimigos || {}).map((s) => {
      const u = s.onda === (b.onda || 1) ? b.ordem?.find((x) => x.id === s.unidade && x.lado === 'i') : null;
      return { ...s, derrotadoNoFim: u ? u.hp <= 0 : true };
    }),
    shiniesDerrotados: (b.shiniesReais || []).filter((u) => u.hp <= 0)
      .map((u) => ({ id: u.id, especie: u.especieOvoBrilhante })),
    supremasUsadas: b.supremas?.a || 0, supremasInimigas: b.supremas?.i || 0,
  };
}
export function atorAtual(b, { pausarParaVisual = false } = {}) {
  if (!b.fim && !vivos(b.aliados).length) verificarFim(b);
  if (b.fim) return null;
  const maxRod = b.maxRodadas || LIMITE_RODADAS_BATALHA;
  for (let guarda = 0; guarda < 400; guarda++) {
    if (!b.fila.length) {
      // N339 — a virada de onda no início da rodada (campo limpou a onda) não
      // pode avançar a rodada nem repetir os ticks: só remonta a fila da
      // rodada atual, sem turno jogado entre as duas passadas.
      if (b.rodadaSemAvanco) {
        b.rodadaSemAvanco = false;
        montarFila(b);
      } else {
        if (b.jaIniciou) b.rodada++;
        if (!b.endless && b.rodada > maxRod) {
          b.fim = 'derrota';
          b.motivoFim = 'limite_rodadas';
          b.log.push(`Limite de ${maxRod} rodadas atingido — batalha encerrada.`);
          return null;
        }
        b.jaIniciou = true;
        iniciarRodada(b);
      }
      verificarFuria(b); reforcar(b); verificarFim(b);
      if (b.fim) return null;
      // A fila segue vazia só quando a onda foi limpa no início desta rodada
      // (proximaOnda zerou a fila); a próxima passada só remonta a fila.
      if (!b.fila.length) b.rodadaSemAvanco = true;
      if (pausarParaVisual && b.antes?.some(x => x.tipo === 'onda')) return null;
      if (!b.fila.length) continue; // Campo limpou a onda; a fila seguinte é nova.
    }
    const u = b.ordem.find((x) => x.id === b.fila[0] && x.hp > 0);
    if (!u) { b.fila.shift(); continue; }
    if (b.iniciado !== `${b.rodada}:${u.id}`) {
      b.iniciado = `${b.rodada}:${u.id}`; iniciarTurno(b, u); verificarFuria(b); reforcar(b); verificarFim(b);
      if (b.fim || (pausarParaVisual && b.antes?.some(x => x.tipo === 'onda'))) return null;
      if (u.hp <= 0) { b.fila.shift(); continue; }
      const cc = Object.keys(u.efeitos || {}).find((id) => EFEITOS[id]?.cc && (EFEITOS[id].chanceCC == null || sorteioCC(b, u, id) < EFEITOS[id].chanceCC));
      if (cc) { antes(b, { tipo: 'pular', alvo: u.id, efeito: cc }); b.log.push(`${u.especie} perde o turno (${EFEITOS[cc].nome.toLowerCase()}).`); fimDoTurno(u); b.fila.shift(); continue; }
    }
    return u;
  }
  return null;
}
const alvoProvocador = (u, alvos) => alvos.find(a => a.id === u.efeitos?.provocado?.fonte && a.hp > 0);
const alvosAtacaveis = (alvos) => {
  const vulneraveis = alvos.filter((a) => !temEfeito(a, 'invencivel'));
  return vulneraveis.length ? vulneraveis : alvos;
};
function escolherAlvo(b, u, rng) {
  const vivosInimigos = vivos(inimigosDe(b, u));
  const provocador = alvoProvocador(u, vivosInimigos); if (provocador) return provocador;
  const alvos = alvosAtacaveis(vivosInimigos);
  // provocação atrai com peso 8; defesa, 4; os demais, 1
  const pesos = alvos.map((a) => (temEfeito(a, 'provocacao') ? 8 : a.papel === 'defesa' ? 4 : 1));
  let t = rng() * pesos.reduce((x, y) => x + y, 0);
  for (let i = 0; i < alvos.length; i++) { t -= pesos[i]; if (t <= 0) return alvos[i]; }
  return alvos[alvos.length - 1];
}
// A Mini tem uma chance base por classe, somada uma vez ao equipamento.
export const chanceCriticoCampanhaMini = (classe, equipamento = 0) =>
  Math.max(0, Math.min(1, ((classe === 'assassino' ? 15 : 10) + (Number(equipamento) || 0) * 100) / 100));
// Golpes usam o tipo primário, ou o secundário quando a própria habilidade for daquele tipo.
// Kits legados com outro rótulo não mudam de elemento por causa desta regra.
const elementoDoGolpe = (u, elemento) =>
  elemento && elemento === u.elementoSecundario ? elemento : u.elemento;
export function multiplicadorElementalDeCombate(u, alvo, elementoDaHabilidade) {
  const ataque = elementoDoGolpe(u, elementoDaHabilidade);
  const secundario = alvo.elementoSecundario;
  const mult = multElemento(ataque, alvo.elemento);
  return secundario && secundario !== alvo.elemento ? mult * multElemento(ataque, secundario) : mult;
}
function dano(b, u, alvo, mult, rng, opc = {}) {
  const el = multiplicadorElementalDeCombate(u, alvo, opc.elemento);
  let base = (efetivo(u, 'atk') + (opc.atkElemental || 0)) * mult * el * (0.9 + rng() * 0.2);
  // O dano extra e a rolagem por impacto permanecem os mesmos.
  const bonusCritico = (u.equip?.critico || 0) + (u.efeitos?.panico?.critico || 0) + (u.criticoDomador || 0);
  const critico = b.campanhaMini ? chanceCriticoCampanhaMini(u.classe, bonusCritico) : Math.min(1, bonusCritico);
  if (!opc.semCritico && critico && rng() < critico) { base *= 1.5 + (u.equip?.danoCritico || 0); if (opc.info) opc.info.critico = true; }
  return Math.max(2, Math.round(aplicarDefesa(base, u, alvo, opc.ignorarDef || 0)));
}
// Dano depois da defesa do alvo. v2: percentual com retorno decrescente (nunca zera, nunca é
// atropelada por ATQ alto). v1: subtrativa legada (DEF × 0,55; × 1,1 defendendo).
export function aplicarDefesa(base, atacante, alvo, ignorarDef = 0) {
  const pen = 1 - Math.min(1, Math.max(0, Number(ignorarDef) || 0));
  if (BALANCO_DEFESA_CFG.versao < 2) return base - efetivo(alvo, 'def') * (alvo.defendendo ? 1.1 : 0.55) * pen;
  // DEF zerada não corta nada (efetivo() tem piso 1, pensado para a conta subtrativa).
  const defBase = Number(alvo?.def) > 0 ? efetivo(alvo, 'def') : 0;
  const def = defBase * (alvo.defendendo ? BALANCO_DEFESA_CFG.multDefendendo : 1) * pen;
  // Fontes sem nível próprio (golpe do Domador) usam o K do nível do alvo.
  const k = atacante?.kDef || alvo?.kDef || kDefesaDoNivel(atacante?.nivel || alvo?.nivel || 1);
  return base * k / (k + Math.max(0, def));
}
// Depois de perder vida: Pânico Contido (uma vez, abaixo do limiar ganha ataque) e barra do domador quando um aliado apanha
function posDano(b, a, perdido, rr, evento, proprioTurno = false) {
  if (perdido <= 0) return;
  const pc = a.equip?.panicoContido;
  if (pc && a.hp > 0 && a.hp / a.hpMax < pc.limiarHp && pc.usos < (pc.usosPorBatalha || 1)) {
    // N225 — dano sofrido no próprio turno (contra-ataque): o fimDoTurno logo
    // em seguida comeria 1 turno do buff; compensa +1, como aplicarEfeito.
    pc.usos += 1; (a.efeitos ||= {}).ataque_alto = { turnos: (pc.turnos || 2) + (proprioTurno ? 1 : 0), valor: Number(pc.ataque_pct) || 0.2, fonte: a.id };
    if (rr) rr.panicoContido = true; if (evento) (evento.panicos ||= []).push(a.id); b.log.push(`${a.especie} entra em Pânico Contido!`);
  }
}
// Domador: 5º aliado fora do campo (não ocupa vaga, não é alvo, não recebe dano). Sem barra: cada habilidade tem a própria
// recarga, que já começa contando na entrada da batalha e desce 1 por rodada. Age logo após um turno aliado quando alguma está
// pronta (prioridade Suprema → Técnica → Golpe). Gera b.eventoDomador para a tela tocar.
// ageNaBatalha: false (dez/2026, pedido do jogador) — o Domador fica fora da luta: só os pontos dele
// (atributosDomadorMini) e a passiva entram nos Oníricos. Sem comandos, sem dano e sem linha no resultado.
export const DOMADOR_BALANCO = { dano: 0.2, apoio: 0.4, ageNaBatalha: false };
function prepararDomador(d, aliados = []) {
  d.recargas = (d.habilidades || []).map((h) => Math.max(1, h.cd || 1));
  d.recargasMax = [...d.recargas]; atualizarBarraDomador(d);
  // N58: a passiva do Domador ativo (a ficha de batalha já a carrega) nunca era
  // aplicada — só aparecia na UI. Aplica aos aliados em campo na entrada da batalha.
  const p = d.passiva || {};
  if (p.vidaPct || p.ataquePct || p.defesaPct || p.critico) {
    for (const a of aliados) {
      if (!a || a.hp <= 0) continue;
      if (p.vidaPct) { a.hpMax = Math.round(a.hpMax * (1 + p.vidaPct)); a.hp = Math.min(a.hpMax, Math.round(a.hp * (1 + p.vidaPct))); }
      if (p.ataquePct) a.atk = Math.round(a.atk * (1 + p.ataquePct));
      if (p.defesaPct) a.def = Math.round(a.def * (1 + p.defesaPct));
      if (p.critico) a.criticoDomador = (a.criticoDomador || 0) + p.critico;
    }
    d.passivaAplicada = { vidaPct: p.vidaPct || 0, ataquePct: p.ataquePct || 0, defesaPct: p.defesaPct || 0, critico: p.critico || 0 };
  }
  return d;
}
function atualizarBarraDomador(d) { // HUD: progresso até a próxima habilidade ficar pronta
  const i = d.recargas.reduce((m, c, k) => (c < d.recargas[m] ? k : m), 0);
  d.barraMax = 100; d.barraEnergia = d.recargas.length ? Math.round(100 * (1 - d.recargas[i] / Math.max(1, d.recargasMax[i]))) : 0;
}
function tickDomador(b) { const d = b.domador; if (!d) return; d.recargas = d.recargas.map((c) => Math.max(0, c - 1)); atualizarBarraDomador(d); }
function agirDomador(b, rng) {
  if (b.fim || !vivos(b.aliados).length) return;
  const d = b.domador, idx = [2, 1, 0].find((i) => d.habilidades?.[i] && d.recargas[i] === 0); if (idx == null) return;
  const hab = d.habilidades[idx];
  // N154: não consumir a recarga se a habilidade de dano não teria alvo — na virada
  // de onda a onda anterior já acabou (sem inimigos vivos) e verificarFim ainda não
  // rodou; sem a guarda a recarga sumia e a nova onda começava com ela em recarga.
  if (hab.tipo === 'dano' && !vivos(b.inimigos).length) return;
  d.recargas[idx] = d.recargasMax[idx] = Math.max(1, hab.cd || 1); d.acoesFeitas = (d.acoesFeitas || 0) + 1; atualizarBarraDomador(d);
  const acao = { domadorId: d.id, nomeDomador: d.nome, indiceHabilidade: idx, habilidade: hab, atk: d.stats?.atk || 50, poderApoio: d.stats?.poderApoio || 1 };
  const h = acao.habilidade, poder = acao.poderApoio || 1, ev = { tipo: 'domador', domador: acao.domadorId, nome: acao.nomeDomador, hab: h, idx: acao.indiceHabilidade, alvos: [] };
  // Força relativa ao time (não a um valor fixo): o golpe usa a média de ataque dos aliados vivos × DOMADOR_BALANCO.dano
  const vivosA = vivos(b.aliados);
  // Cada ponto de FOR entra só uma vez no golpe auxiliar, não também via média da equipe.
  const atkTime = vivosA.reduce((t, x) => {
    const extrasAliado = b.campanhaMini ? (x.atkForMini || 0) + (x.atkCodexMini || 0) : 0;
    return t + efetivo(extrasAliado ? { ...x, atk: x.atk - extrasAliado } : x, 'atk');
  }, 0) / Math.max(1, vivosA.length);
  const fonte = { id: `dom_${acao.domadorId}`, atk: Math.max(1, Math.round(atkTime * DOMADOR_BALANCO.dano * (acao.poderApoio || 1))) + (b.atkDomadorMini || 0), elemento: h.elemento || b.domador.elemento || 'neutro', lado: 'a', efeitos: {} };
  if (h.tipo === 'dano') {
    const inim = vivos(b.inimigos); const alvos = h.alvo === 'todos' ? inim : [escolherAlvo(b, { ...fonte, lado: 'a' }, rng) || inim[0]].filter(Boolean);
    for (const a of alvos) {
      const r = receberDano(b, a, dano(b, fonte, a, h.mult || 1, rng)); const rr = { id: a.id, valor: r.perdido, morreu: a.hp <= 0, efeitos: [] };
      registrarDano(b, fonte.id, r); // N257
      posDano(b, a, r.perdido, rr, ev);
      // N318 — invencibilidade anula o golpe: sem efeitos no alvo.
      if (a.hp > 0 && !r.invencivel) for (const e of h.efeitos || []) { const ok = aplicarEfeito(a, fonte, e, rng, b); if (ok) rr.efeitos.push(ok); }
      ev.alvos.push(rr);
    }
  } else {
    // Buffs de atributo do domador vão só para o aliado de maior ataque (no time todo desequilibravam a luta)
    const focoBuff = [...vivos(b.aliados)].sort((x, y) => efetivo(y, 'atk') - efetivo(x, 'atk'))[0];
    for (const a of vivos(b.aliados)) {
      const rr = { id: a.id, valor: 0, efeitos: [] };
      if (h.cura) { const c = Math.min(a.hpMax - a.hp, Math.round(a.hpMax * h.cura * poder * DOMADOR_BALANCO.apoio)); a.hp += c; rr.valor = c; registrarEstatistica(b, fonte.id, 'cura', c); registrarEstatistica(b, fonte.id, 'hpRecuperado', c); }
      for (const e of h.efeitos || []) {
        // N386 — o escudo do Domador também perde 1 turno quando o aliado ainda vai agir
        // nesta rodada (agirDomador roda após o turno aliado, com a fila já sem o atuante).
        if (e.id === 'escudo') { const valorEscudo = Math.round(a.hpMax * (e.pct || 0.1) * poder * DOMADOR_BALANCO.apoio); if (aplicarEscudo(a, { turnos: (e.turnos || 2) + (b.fila.includes(a.id) ? 1 : 0), valor: valorEscudo, fonte: fonte.id })) { registrarEstatistica(b, fonte.id, 'escudo', valorEscudo); rr.efeitos.push('escudo'); } }
        else { const ok = aplicarEfeito(a, fonte, { ...e, chance: a === focoBuff ? e.chance : 0 }, rng, b); if (ok) rr.efeitos.push(ok); }
      }
      ev.alvos.push(rr);
    }
  }
  b.domador.ultimaHabilidade = h.nome; b.log.push(`${acao.nomeDomador} usou ${h.nome}.`);
  b.eventoDomador = ev; verificarFim(b, b.evento);
}
// acao: { tipo: 'atacar'|'habilidade'|'defender'|'esperar', idx?: 0..3, alvo?: id }. Cada ação gera b.evento (que a tela toca uma vez).
// Passiva separada: sem multiplicador aprovado não sorteia nem mexe na batalha.
function talvezBuracoNegro(b, fonte, ev, rng) {
  const arma = fonte.equip?.passivaArma;
  if (fonte.lado !== 'a' || fonte.hp <= 0 || fonte.especie !== 'Noctarion' ||
      fonte.formaFase !== 3 || arma?.tipo !== 'buraco_negro_ataque' ||
      !Number.isFinite(arma.multDano) || arma.multDano <= 0 || !ev.alvos.length) return;
  const alvos = vivos(inimigosDe(b, fonte));
  if (!alvos.length || rng() >= 0.10) return;
  const impactos = [];
  for (const alvo of alvos) {
    const r = receberDano(b, alvo, dano(b, fonte, alvo, arma.multDano, rng, { elemento: 'trevas' }));
    registrarDano(b, fonte.id, r);
    const rr = { id: alvo.id, valor: r.perdido, absorvido: r.abs, morreu: alvo.hp <= 0, efeitos: [] };
    if (!r.invencivel && alvo.hp > 0) {
      const turnosAntigos = alvo.efeitos?.atordoamento?.turnos || 0;
      const status = aplicarEfeito(alvo, fonte, { id: 'atordoamento', turnos: 1, chance: 0.5, chanceFixa: true }, rng);
      if (status) {
        alvo.efeitos.atordoamento.turnos = Math.max(turnosAntigos, 1);
        rr.efeitos.push(status);
      }
    }
    posDano(b, alvo, r.perdido, rr, ev);
    impactos.push(rr);
  }
  ev.buracoNegro = { ator: fonte.id, alvos: impactos };
  b.log.push(`${fonte.especie} abriu um Buraco Negro contra ${impactos.length} inimigo(s).`);
}
export function executar(b, acao, rng) {
  const u = atorAtual(b); if (!u) return b;
  const alvoPorId = (id, lista) => lista.find((x) => x.id === id && x.hp > 0);
  // N336 — ataque básico não é técnica nem suprema: sem idx, armaDe não casa
  // 'tecnica' (idx 1) nem 'suprema' (idx 2) num Atacar.
  let tipo = acao.tipo, idx = Number.isInteger(acao.idx) ? acao.idx : -1, hab = null;
  const tentouSupremaMini = tipo === 'habilidade' && idx === INDICE_SUPREMA_MINI;
  if (tentouSupremaMini && (!estadoSupremaMini(u)?.liberada || temEfeito(u, 'silencio'))) return b;
  // N336 — o fallback de habilidade em recarga/silenciada para Atacar também
  // zera o idx: senão o Atacar usaria o slot clicado (ex.: H3 em recarga
  // dispararia efeitos de alvo 'suprema').
  if (tipo === 'habilidade') { hab = u.kit[idx]; if (!hab || (u.cd?.[idx] || 0) > 0 || temEfeito(u, 'silencio')) { tipo = 'atacar'; hab = null; idx = -1; } }
  b.turnos = (b.turnos || 0) + 1;
  const ev = { tipo: 'atacar', hab, idx, ator: u.id, especieAtor: u.especie, alvos: [], antes: b.antes || [] }; b.antes = [];
  if (u.especie === 'Nebulimperatriz') ev.visualAtor = temVisualOriginalNebulimperatriz(u) ? visualNebulimperatriz(u) : null; // clipes das habilidades por visual
  u.idxEmUso = hab ? idx : null;
  if (hab) {
    const redVelEquip = Math.floor((u.velBonus || 0) / 0.5 + 1e-9);
    if (!hab.supremaMini) u.cd[idx] = hab.cd > 0 ? Math.max(1, hab.cd - redVelEquip) : 0;
    u.recarga = Math.max(...u.cd); if (hab.supremaMini || (hab.cd >= 5 && (!b.campanhaMini || u.lado === 'i'))) { b.supremas ||= { a: 0, i: 0 }; b.supremas[u.lado] += 1; }
    // Eco (4p): chance de -1 recarga em outra habilidade em recarga
    if (u.equip?.ecoRecarga && rng() < u.equip.ecoRecarga) { const outra = u.cd.findIndex((c, i) => i !== idx && c > 0); if (outra >= 0) { u.cd[outra] -= 1; ev.eco = outra; } }
  }
  const aliados = vivos(aliadosDe(b, u)), inimigos = vivos(inimigosDe(b, u));
  if (hab && (hab.tipo === 'cura' || hab.tipo === 'apoio')) {
    ev.tipo = hab.tipo;
    const bCura = (u.equip?.bonusCura || 0) + (u.curaMutacao || 0);
    // Armas únicas de suporte: +1 turno em regeneração (suprema), em efeitos de suporte (técnica) e na provocação (técnica)
    const extra = { regeneracao: armaDe(u, idx, 'regeneracao_extra'), provocacao: armaDe(u, idx, 'provocar_duracao') };
    const prolonga = armaDe(u, idx, 'prolongar_buff');
    const estender = (a, id) => { const e = a.efeitos?.[id]; if (e && !EFEITOS[id]?.debuff && (extra[id] || prolonga)) e.turnos += 1; };
    // Ressurreição: volta um aliado caído na vaga dele (se ninguém tomou o lugar), com vida parcial
    const caido = hab.reviver ? aliadosDe(b, u).find((x) => x.hp <= 0 && !x.substituido) : null;
    if (caido) {
      reviverUnidade(b, caido, u, hab.reviver);
      ev.tipo = 'reviver'; ev.alvos.push({ id: caido.id, valor: caido.hp, efeitos: [], limpos: [], revivido: true }); ev.alvo = caido.id; ev.valor = caido.hp;
      b.log.push(`${u.especie} usou ${hab.nome}: ${caido.especie} volta à luta (+${caido.hp}).`);
    }
    const quem = caido ? [] : hab.alvo === 'si' ? [u] : hab.alvo === 'aliados' ? aliados : [alvoPorId(acao.alvo, aliados) || [...aliados].sort((x, y) => x.hp / x.hpMax - y.hp / y.hpMax)[0]];
    for (const a of quem) {
      const r = { id: a.id, valor: 0, efeitos: [], limpos: [] };
      const pct = hab.tipo === 'cura' ? hab.mult : (hab.cura || 0);
      const multiplicadorCuraLuz = u.elemento === 'luz' && (hab.tipo === 'cura' || (hab.tipo === 'apoio' && hab.cura > 0)) ? 1.5 : 1;
      const curaBase = a.hpMax * pct + u.atk * 0.6;
      if (pct) { const c = Math.min(a.hpMax - a.hp, Math.round(curaBase * multiplicadorCuraLuz * (1 + bCura))); a.hp += c; r.valor = c; registrarEstatistica(b, u.id, 'cura', c); registrarEstatistica(b, u.id, 'hpRecuperado', c); }
      if (hab.limpa) r.limpos = limpar(a);
      else if (armaDe(u, idx, 'purificar_aliados')) { const id = Object.keys(a.efeitos || {}).find((k) => EFEITOS[k]?.debuff); if (id) { delete a.efeitos[id]; r.limpos.push(id); } }
      if (hab.escudo && (!hab.escudoSoConjurador || a === u)) { const multiplicadorEscudoLuz = u.elemento === 'luz' ? 1.5 : 1; const valorEscudo = hab.escudoAtk != null ? Math.round(a.hpMax * hab.escudo + efetivo(u, 'atk') * hab.escudoAtk) : Math.round(a.hpMax * hab.escudo * multiplicadorEscudoLuz * (1 + bCura)); if (aplicarEscudo(a, { turnos: (hab.escudoTurnos || 3) + (b.fila.includes(a.id) ? 1 : 0), valor: valorEscudo, fonte: u.id, ...((hab.escudoSoConjurador || (u.especie === 'Nebulimperatriz' && hab.id === ID_VEU_DA_RAINHA)) ? { habilidade: hab.id } : {}), ...(hab.venenoAoAbsorver && a === u ? { venenoAoAbsorver: hab.venenoAoAbsorver } : {}) })) { registrarEstatistica(b, u.id, 'escudo', valorEscudo); r.efeitos.push('escudo'); } }
      // N385 — efeito defensivo em aliado que ainda vai agir nesta rodada ganha +1 turno:
      // o fimDoTurno dele o decrementaria antes da primeira fase inimiga. O conjurador
      // já ganha +1 dentro de aplicarEfeito; DoT, regeneração e ataque_alto não entram.
      for (const e of hab.efeitos || []) { const ok = aplicarEfeito(a, u, e, rng, b); if (ok) { r.efeitos.push(ok); estender(a, ok); if (a !== u && (ok === 'defesa_alta' || ok === 'invencivel') && b.fila.includes(a.id)) a.efeitos[ok].turnos += 1; } }
      ev.alvos.push(r);
    }
    if (hab.provocaInimigos) {
      ev.provocados = inimigos.filter(a => aplicarEfeito(a, u, { id: 'provocado', turnos: hab.provocaInimigos }, rng)).map(a => a.id);
    }
    ev.alvo = ev.alvos[0]?.id; ev.valor = ev.alvos[0]?.valor || 0;
    if (!caido) b.log.push(`${u.especie} usou ${hab.nome}${hab.alvo === 'si' ? '' : hab.alvo === 'aliados' ? ' no grupo' : ''}${ev.valor ? ` (+${ev.valor})` : ''}.`);
  } else if (tipo === 'esperar') {
    ev.tipo = 'esperar';
    b.log.push(`${u.especie} esperou.`);
  } else if (tipo === 'defender') {
    u.defendendo = true; ev.tipo = 'defender'; ev.alvo = u.id; ev.alvos = [{ id: u.id, valor: 0, efeitos: [] }];
    b.log.push(`${u.especie} se defende.`);
  } else {
    const provocador = alvoProvocador(u, inimigos);
    const principal = provocador || alvoPorId(acao.alvo, inimigos) || escolherAlvo(b, u, rng);
    ev.tipo = hab ? 'habilidade' : 'atacar'; ev.distancia = Boolean(hab?.distancia); ev.roubo = 0;
    // Um golpe: dano, parte pela vida máxima (limitada em chefes), efeitos da habilidade e, no modo de pânico, roubo de vida e sangramento
    const armaAmp = armaDe(u, idx, 'amplificar_suprema'), armaPen = armaDe(u, idx, 'ignorar_defesa'), armaPerf = armaDe(u, idx, 'perfuracao');
    const armaArea = hab?.alvo === 'todos' || hab?.alvo === 'aleatorio' ? armaDe(u, idx, 'espalhar_dano') : null;
    const elementoHab = hab?.elemento || u.elemento;
    const atkElemental = b.campanhaMini && u.lado === 'a' && hab?.tipo === 'dano'
      && elementoHab && elementoHab !== 'neutro' ? u.atkElementalMini : 0;
    let danoEfetivoTotal = 0;
    b.deferirExplosoesIgnaraz = true;
    let primeiroHpAlvoEscudoSolar = null;
    const golpear = (a, mult, opcGolpe = {}) => {
      const info = {};
      mult *= (1 + (armaAmp?.valor || 0) + (armaArea?.valor || 0) + (armaPerf && a.efeitos?.escudo ? armaPerf.valor : 0));
      let d = dano(b, u, a, mult, rng, { info, ignorarDef: armaPen?.valor || 0, atkElemental, elemento: hab?.elemento });
      if (hab?.danoVidaMaxConjurador) d = Math.round(u.hpMax * hab.danoVidaMaxConjurador * (opcGolpe.fracao ?? 1) * (info.critico ? 1.5 : 1)); // dano fixo pela vida máxima do conjurador (fração no multi-hit)
      if (hab?.pctVidaMax) { let extra = Math.round(a.hpMax * hab.pctVidaMax); if (a.chefe) extra = Math.min(extra, Math.round(u.atk * (hab.limiteChefe || 4))); d += extra; }
      const escudoAntes = a.efeitos?.escudo;
      const r = receberDano(b, a, d);
      venenoDoEscudo(b, a, u, escudoAntes, r, rng, ev, true);
      registrarDano(b, u.id, r);
      danoEfetivoTotal += r.efetivo || 0;
      const rr = { id: a.id, ...(opcGolpe.acerto != null ? { acerto: opcGolpe.acerto } : {}), valor: r.perdido, absorvido: r.abs, morreu: a.hp <= 0, chefe: Boolean(a.chefe), efeitos: [], limpos: [], ...(r.revividoRegeneracao ? { revividoRegeneracao: true } : {}), ...(info.critico ? { critico: true } : {}) };
      // N318 — invencibilidade anula o golpe: sem efeitos no alvo, sem
      // contra-ataque e sem sangramento de pânico (o evento registra o golpe anulado).
      if (r.invencivel) { ev.alvos.push(rr); return rr; }
      primeiroHpAlvoEscudoSolar ??= a.hpMax;
      if (a.hp > 0 && !opcGolpe.semEfeitos) for (const e of hab?.efeitos || []) { const ok = aplicarEfeito(a, u, e, rng, b); if (ok) { rr.efeitos.push(ok); } }
      // Roubo de vida do equipamento
      if (u.equip?.rouboVida && r.perdido > 0) { const c = Math.min(u.hpMax - u.hp, Math.round(r.perdido * u.equip.rouboVida)); u.hp += c; ev.roubo += c; registrarEstatistica(b, u.id, 'cura', c); registrarEstatistica(b, u.id, 'hpRecuperado', c); }
      if (rr.morreu && armaDe(u, idx, 'recarga_abate')) u.cd[idx] = Math.max(0, u.cd[idx] - 1);
      posDano(b, a, r.perdido, rr, ev);
      // Contra-ataque (4p): golpe simples de volta, sem encadear
      if (a.hp > 0 && u.hp > 0 && a.equip?.contraAtaque && !ev.contraDe?.includes(a.id) && rng() < a.equip.contraAtaque) {
        const escudoAntesContra = u.efeitos?.escudo;
        const rc = receberDano(b, u, dano(b, a, u, 0.6, rng)); (ev.contraDe ||= []).push(a.id);
        venenoDoEscudo(b, u, a, escudoAntesContra, rc, rng, ev);
        // N258 — registrarDano grava 'dano' e 'danoHp'; só danoHp sumia do gráfico genérico.
        registrarDano(b, a.id, rc);
        (ev.contras ||= []).push({ de: a.id, em: u.id, valor: rc.perdido, morreu: u.hp <= 0 }); posDano(b, u, rc.perdido, null, ev, true);
        b.log.push(`${a.especie} contra-ataca (−${rc.perdido}).`);
      }
      const pan = u.hp > 0 && u.efeitos?.panico && EFEITOS.panico;
      if (pan) {
        const c = hab?.curaDanoEfetivo || u.efeitos.panico.rouboVida != null ? 0 : Math.min(u.hpMax - u.hp, Math.round(r.perdido * pan.rouboVida)); u.hp += c; ev.roubo += c; registrarEstatistica(b, u.id, 'cura', c); registrarEstatistica(b, u.id, 'hpRecuperado', c);
        if (a.hp > 0 && !hab?.efeitos?.some((e) => e.chanceFixa && e.id === 'sangramento')) { const ok = aplicarEfeito(a, u, { id: 'sangramento', ...pan.sangraNoGolpe }, rng); if (ok && !rr.efeitos.includes(ok)) rr.efeitos.push(ok); }
      }
      ev.alvos.push(rr); return rr;
    };
    const executarImpactos = (alvosDoUso, alvoPrincipal, provocador) => {
      if (hab?.alvo === 'aleatorio') {
        // Perseguição: N impactos em inimigos vivos sorteados; +X% por vaga inimiga vazia; ao derrotar alguém, reinicia com metade do dano
        // Sorteia o grupo uma vez, sem reposição; os reinícios não alcançam um quarto inimigo.
        const grupo = hab.maxAlvos ? [] : null;
        if (grupo) {
          const candidatos = provocador ? [provocador] : [...alvosDoUso];
          while (candidatos.length && grupo.length < hab.maxAlvos) {
            grupo.push(candidatos.splice(Math.floor(rng() * candidatos.length) % candidatos.length, 1)[0]);
          }
        }
        let fator = 1, rep = 0;
        do {
          let derrotou = false;
          for (let g = 0; g < (hab.golpes || 1) && u.hp > 0; g++) {
            const vivosI = vivos(alvosDoUso); if (!vivosI.length) break;
            const vazias = Math.min(3, Math.max(0, 4 - vivosI.length));
            const elegiveis = grupo ? vivos(grupo) : provocador?.hp > 0 ? [provocador] : vivosI;
            if (!elegiveis.length) break;
            const a = (grupo && !rep && grupo[g]?.hp > 0 ? grupo[g] : null)
              || elegiveis[Math.floor(rng() * elegiveis.length) % elegiveis.length];
            if (golpear(a, hab.mult * fator * (1 + (hab.bonusVagaVazia || 0) * vazias)).morreu) derrotou = true;
          }
          if (u.hp <= 0 || !derrotou || !hab.reinicia || rep >= hab.reinicia.max || !(grupo ? vivos(grupo) : vivos(alvosDoUso)).length) break;
          rep += 1; fator *= hab.reinicia.fator; b.log.push(`${u.especie} reinicia a ${hab.nome} (${Math.round(fator * 100)}% do dano).`);
        } while (true);
        ev.repeticoes = (ev.repeticoes || 0) + rep; ev.area = true;
      } else if (hab?.acertosArea?.length && hab.alvo === 'todos') {
        // Multi-hit em área (Enxame Venenoso): cada fração acerta todos os vivos;
        // as frações somam 100% do dano atual por alvo. Efeitos só na última fração.
        ev.area = true;
        hab.acertosArea.forEach((fracao, g) => {
          for (const a of vivos(alvosDoUso)) {
            if (u.hp <= 0) break;
            golpear(a, hab.mult * fracao, { fracao, acerto: g, semEfeitos: g < hab.acertosArea.length - 1 });
          }
        });
      } else if (hab?.acertos > 1 && hab.alvo === 'um') {
        // Acertos sequenciais (Pólen Errante): fração por acerto (ou divisão igual);
        // se o alvo cair, os restantes vão para o próximo vivo. Explosão final
        // opcional em área (explosaoArea) acerta todos os vivos no fim.
        let atual = alvoPrincipal;
        const fracao = hab.fracaoAcerto ?? 1 / hab.acertos;
        for (let g = 0; g < hab.acertos && u.hp > 0; g++) {
          if (!atual || atual.hp <= 0) atual = vivos(alvosDoUso)[0] || null;
          if (!atual) break;
          const ultimo = g === hab.acertos - 1;
          golpear(atual, hab.mult * fracao, { fracao, acerto: g, semEfeitos: Boolean(hab.explosaoArea) || !ultimo });
        }
        if (hab.explosaoArea && u.hp > 0) {
          const vivosExplosao = vivos(alvosDoUso);
          if (vivosExplosao.length > 1) ev.area = true;
          for (const a of vivosExplosao) {
            if (u.hp <= 0) break;
            golpear(a, hab.mult * hab.explosaoArea, { fracao: hab.explosaoArea, acerto: hab.acertos });
          }
        }
      } else {
        const alvos = hab && hab.alvo === 'todos' ? alvosDoUso : [alvoPrincipal];
        ev.area ||= alvos.length > 1;
        for (const a of alvos) {
          if (u.hp <= 0) break; // Contra-ataque letal encerra os próximos impactos.
          golpear(a, hab ? hab.mult : 1);
        }
      }
    };
    executarImpactos(inimigos, principal, provocador);
    // Cajado da Correnteza (Vaelirion F3): um único lançamento extra pelo
    // abate direto deste uso. Sem voltar a executar() ou avançar a onda.
    if (hab?.tipo === 'dano' && u.especie === 'Vaelirion' && u.formaFase === 3 &&
        u.equip?.arma?.repetirHabilidadeAoAbaterVaelirion === true && u.hp > 0 &&
        ev.alvos.some(x => x.morreu && !x.revividoRegeneracao)) {
      const vivosAinda = vivos(inimigosDe(b, u)).filter(x => !temEfeito(x, 'invencivel'));
      if (vivosAinda.length) {
        const provocadorNovo = alvoProvocador(u, vivosAinda);
        const alvoNovo = provocadorNovo || alvoPorId(principal?.id, vivosAinda) || vivosAinda[0];
        ev.recasteVaelirion = { idx, inicioAlvos: ev.alvos.length };
        executarImpactos(vivosAinda, alvoNovo, provocadorNovo);
        b.log.push(`${u.especie} volta a usar ${hab.nome} após o abate.`);
      }
    }
    const rouboFixo = hab?.curaDanoEfetivo ?? u.efeitos?.panico?.rouboVida ?? 0;
    if (rouboFixo && u.hp > 0) {
      const c = Math.min(u.hpMax - u.hp, Math.round(danoEfetivoTotal * rouboFixo));
      if (c > 0) {
        u.hp += c; ev.roubo += c;
        registrarEstatistica(b, u.id, 'cura', c); registrarEstatistica(b, u.id, 'hpRecuperado', c);
      }
    }
    for (const e of hab?.efeitosSi || []) aplicarEfeito(u, u, e, rng, b);
    // N225 — escudo próprio de 3 turnos nasce no próprio turno: +1 de
    // compensação, senão o fimDoTurno logo em seguida o deixa com 2.
    const esc = armaDe(u, idx, 'escudo_proprio'); if (esc && u.hp > 0) { const valorEscudo = Math.round(u.hpMax * esc.valor * (1 + (u.equip?.bonusCura || 0) + (u.curaMutacao || 0))); if (aplicarEscudo(u, { turnos: 4, valor: valorEscudo, fonte: u.id })) { registrarEstatistica(b, u.id, 'escudo', valorEscudo); ev.escudoProprio = true; } }
    // Enxame: fica sobre o time alvo e causa dano em todos no começo de cada rodada seguinte, com chance de veneno
    // N103: sem a guarda, um atacante derrubado no meio da habilidade (ex.: por contra-ataque) ainda deixava o campo.
    if (hab?.enxame && u.hp > 0) { const id = `enx${b.turnos}_${u.id}`; (b.campos ||= []).push({ id, lado: u.lado === 'a' ? 'i' : 'a', fonte: u.id, fonteDados: { id: u.id, atk: u.atk, kDef: u.kDef, nivel: u.nivel, elemento: u.elemento, classe: u.classe, equip: u.equip, efeitos: { ...(u.efeitos || {}) }, criticoDomador: u.criticoDomador }, turnos: hab.enxame.turnos, mult: hab.enxame.mult, elemento: hab.elemento, chance: hab.enxame.chance, nome: hab.nome }); ev.enxame = { id, lado: u.lado === 'a' ? 'i' : 'a' }; }
    ev.alvo = ev.alvos[0]?.id || principal.id; ev.valor = ev.alvos[0]?.valor || 0; ev.morreu = ev.alvos[0]?.morreu;
    b.log.push(`${u.especie} ${hab ? `usou ${hab.nome} em` : 'atacou'} ${ev.alvos.length > 1 ? `${ev.alvos.length} golpes` : principal.especie} (−${ev.alvos.map((x) => x.valor).join('/−')})${ev.alvos.some((x) => x.morreu) ? ' e derrotou' : ''}${ev.roubo ? `, roubando ${ev.roubo} de vida` : ''}.`);
    if (ev.alvos.some((x) => x.efeitos.length)) b.log.push(`Efeitos: ${ev.alvos.flatMap((x) => x.efeitos).map((id) => EFEITOS[id].nome).join(', ')}.`);
    const armaSolar = armaSolarDe(u);
    if (armaSolar && u.hp > 0 && primeiroHpAlvoEscudoSolar !== null) {
      const valor = Math.round(primeiroHpAlvoEscudoSolar * armaSolar.escudoPct);
      const protegidos = escudarGrupoHelissio(b, u, valor, armaSolar.turnos, true);
      if (protegidos.length) {
        ev.escudoAlvorada = { protegidos, valor, fonte: u.id };
        b.log.push(`${u.especie} protegeu ${protegidos.length} aliado(s) com a Alvorada.`);
      }
    }
    talvezBuracoNegro(b, u, ev, rng);
    b.deferirExplosoesIgnaraz = false;
    liquidarExplosoesIgnaraz(b);
  }
  b.evento = ev;
  fimDoTurno(u, { ataque: (ev.tipo === 'atacar' || ev.tipo === 'habilidade') && ev.alvos.length > 0, usou: Boolean(hab?.supremaMini) });
  if (hab?.adiantaSuprema) adiantarSupremaMini(u, hab.adiantaSuprema);
  b.fila.shift();
  if (b.domador && u.lado === 'a' && DOMADOR_BALANCO.ageNaBatalha) agirDomador(b, rng);
  verificarFuria(b, ev); reforcar(b, ev); verificarFim(b, ev);
  if (b.log.length > 40) b.log = b.log.slice(-40);
  return b;
}
// O reforço entra na vaga do derrotado, no mesmo ponto do campo
function reforcar(b, evento = null) {
  for (let i = 0; i < b.inimigos.length && b.esperaI.length; i++) {
    const caido = b.inimigos[i];
    if (caido.hp > 0) continue;
    const novo = b.esperaI.shift();
    b.inimigos[i] = novo;
    b.ordem.push(novo);
    // N376 — o reforço herda também a vaga do caído na fila da rodada: sem
    // isto, o id morto era pulado e o reforço só agia na rodada seguinte.
    // Se o caído já agiu (não está na fila), o reforço espera a próxima.
    const posFila = b.fila.indexOf(caido.id);
    if (posFila >= 0) b.fila[posFila] = novo.id;
    novo.entrouNaVaga = i;
    b.log.push(`Reforço: ${novo.especie} entra no lugar de ${caido.especie}.`);
    const reforco = { sai: caido.id, entra: novo.id, lado: 'inimigo', vaga: i };
    if (evento) evento.reforco = reforco;
    else antes(b, { tipo: 'reforco', ...reforco });
  }
}
// Só a decisão inimiga da Mini ganha foco tático; ataques em área continuam com seus alvos próprios.
function alvoTaticoMini(u, alvos, hab = null, idx = -1) {
  if (!alvos.length || hab?.alvo === 'todos' || hab?.alvo === 'aleatorio') return undefined;
  // Invulneráveis não são alvos úteis se houver outro.
  const candidatos = alvos.filter((a) => !temEfeito(a, 'invencivel'));
  if (!candidatos.length) return alvos[0].id;
  const fator = 1 + (armaDe(u, idx, 'amplificar_suprema')?.valor || 0);
  const pen = armaDe(u, idx, 'ignorar_defesa')?.valor || 0;
  const perf = armaDe(u, idx, 'perfuracao')?.valor || 0;
  const rank = candidatos.map((a) => {
    const elemento = multiplicadorElementalDeCombate(u, a, hab?.elemento);
    const base = efetivo(u, 'atk') * (hab?.mult ?? 1) * elemento * (fator + (a.efeitos?.escudo ? perf : 0));
    const extraMax = hab?.pctVidaMax ? Math.round(a.hpMax * hab.pctVidaMax) : 0;
    const extra = a.chefe ? Math.min(extraMax, Math.round(u.atk * (hab?.limiteChefe || 4))) : extraMax;
    const estimado = Math.max(2, Math.round(aplicarDefesa(base, u, a, pen))) + extra;
    const escudo = a.efeitos?.escudo?.valor || 0;
    // Usa o dano sem crítico próximo da média, não lê nem consome a rolagem futura.
    return { id: a.id, abate: estimado >= a.hp + escudo, elemento,
      impacto: Math.min(a.hp, Math.max(0, estimado - escudo)) / a.hp,
      defesa: a.papel === 'defesa' };
  });
  rank.sort((a, z) => Number(z.abate) - Number(a.abate) || z.elemento - a.elemento ||
    z.impacto - a.impacto || Number(z.defesa) - Number(a.defesa));
  return rank[0].id;
}
// Decisão automática (inimigos e "Atacar automaticamente"): usa a melhor habilidade disponível e acessível
export function decidir(b, u, rng) {
  if (!u) return { tipo: 'atacar' };
  const vivosA = vivos(aliadosDe(b, u)), inim = vivos(inimigosDe(b, u));
  // N348 — unidade provocada deve atacar quem a provocou; a IA não pode
  // escolher Defender/cura/apoio/invencível no lugar do ataque forçado.
  const provocador = alvoProvocador(u, inim);
  const taticoMini = b.campanhaMini && u.lado === 'i' && inim.length > 1 &&
    !provocador && !inim.some((a) => temEfeito(a, 'provocacao'));
  const chanceTatica = 0.1; // evitar foco perfeito de toda a onda e preservar o ritmo inicial.
  const autoAliadoMini = b.campanhaMini && u.lado === 'a';
  const pode = (h, i) => (!autoAliadoMini || permiteHabilidadeAuto(u, h)) && (h.supremaMini ? estadoSupremaMini(u)?.liberada : (u.cd?.[i] || 0) === 0) && !temEfeito(u, 'silencio');
  if (autoAliadoMini) {
    // N201 — Suprema de cura sem escudo não dispara com o time saudável:
    // curaria 0 e entraria em recarga. Mesmo limiar das curas comuns abaixo.
    const feridaSup = vivosA.reduce((m, a) => Math.min(m, a.hp / a.hpMax), 1);
    const idx = u.kit.findIndex((h, i) => h.supremaMini && pode(h, i) && (!provocador || h.tipo === 'dano')
      && !(h.tipo === 'cura' && !h.escudo && feridaSup >= 0.7));
    if (idx >= 0) {
      const h = u.kit[idx];
      const alvos = h.tipo === 'dano' ? alvosAtacaveis(inim) : vivosA;
      const alvo = [...alvos].sort((x, y) => x.hp / x.hpMax - y.hp / y.hpMax)[0];
      if (alvo) return { tipo: 'habilidade', idx, alvo: alvo.id };
    }
    if (u.kit.every(h => !permiteHabilidadeAuto(u, h))) return { tipo: 'atacar' };
  }
  const ferida = vivosA.reduce((m, a) => Math.min(m, a.hp / a.hpMax), 1), debuffs = vivosA.some((a) => Object.keys(a.efeitos || {}).some((id) => EFEITOS[id]?.debuff));
  let melhor = null;
  const temCaido = aliadosDe(b, u).some((x) => x.hp <= 0 && !x.substituido);
  u.kit.forEach((h, i) => {
    if (!pode(h, i)) return;
    if (provocador && h.tipo !== 'dano') return; // N348 — provocado só ataca
    let pts = 0;
    if (h.reviver && temCaido) pts = 5;
    else if (h.efeitos?.some((e) => e.id === 'invencivel')) pts = ferida < 0.5 ? 4 : 0;
    else
    if (h.tipo === 'dano') pts = h.mult * (h.pctVidaMax ? 1.6 : 1) * (h.alvo === 'todos' ? Math.min(inim.length, 4) * 0.8 : 1) * (1 + 0.15 * (h.efeitos?.length || 0)) + h.cd * 0.1;
    else if (h.tipo === 'cura') pts = ferida < 0.7 ? (1.2 - ferida) * 3 + (h.alvo === 'aliados' ? 0.5 : 0) + (h.limpa && debuffs ? 0.8 : 0) : 0;
    else pts = (h.limpa && debuffs ? 2.2 : 0) + (b.turnos < 3 || ferida < 0.8 ? 1.4 : 0.6);
    if (h.tipo === 'cura' && h.alvo === 'si' && u.hp / u.hpMax > 0.6 && !(h.limpa && Object.keys(u.efeitos || {}).some((id) => EFEITOS[id]?.debuff))) pts = 0;
    if (pts > 0 && (!melhor || pts > melhor.pts)) melhor = { pts, i, h };
  });
  if (melhor && (melhor.h.tipo !== 'dano' || rng() < 0.9)) {
    const fraco = [...alvosAtacaveis(inim)].sort((x, y) => x.hp - y.hp)[0], ferido = [...vivosA].sort((x, y) => x.hp / x.hpMax - y.hp / y.hpMax)[0];
    if (melhor.h.tipo !== 'dano') return { tipo: 'habilidade', idx: melhor.i, alvo: ferido?.id };
    const sorte = rng();
    const alvo = taticoMini && sorte < chanceTatica && !['todos', 'aleatorio'].includes(melhor.h.alvo)
      ? alvoTaticoMini(u, inim, melhor.h, melhor.i)
      : sorte < 0.5 ? fraco?.id : undefined;
    return { tipo: 'habilidade', idx: melhor.i, alvo };
  }
  if (u.papel === 'defesa' && !provocador && ferida < 0.4 && rng() < 0.5) return { tipo: 'defender' };
  if (taticoMini) {
    const sorte = rng(); // o ataque simples já usa um sorteio ponderado, agora reaproveitado.
    const alvo = sorte < chanceTatica ? alvoTaticoMini(u, inim)
      : escolherAlvo(b, u, () => (sorte - chanceTatica) / (1 - chanceTatica))?.id;
    return { tipo: 'atacar', alvo };
  }
  return { tipo: 'atacar' };
}
export function passoAuto(b, rng) {
  const u = atorAtual(b); if (!u) return b;
  return executar(b, decidir(b, u, rng), rng);
}

// ---------- expedição ----------
export const recompensaDaFase = (fase, rng) => ({
  [fase.material.tipo]: entre(rng, fase.material.faixa[0], fase.material.faixa[1]),
  ...(fase.secundario ? { [fase.secundario.tipo]: entre(rng, fase.secundario.faixa[0], fase.secundario.faixa[1]) } : {}),
});

// Estado da expedição: pagas = fases já pagas (nunca paga duas vezes), mesmo reabrindo o painel ou recarregando a página.
export function novaExpedicao(rotaId, equipeIds) {
  return { id: `${rotaId}-${Date.now()}`, rota: rotaId, fase: 0, equipe: equipeIds, estado: 'preparando', autoAtaque: true, autoAvancar: false, pagas: {}, ganhos: {}, liberados: [], semente: (Date.now() >>> 0) % 100000 };
}
// Paga a vitória da fase. Devolve null se já foi paga.
export function pagarFase(exp, rota, faseIdx, materiais, rng) {
  if (exp.pagas[faseIdx]) return null;
  exp.pagas[faseIdx] = true;
  const rec = recompensaDaFase(rota.fases[faseIdx], rng);
  for (const [k, v] of Object.entries(rec)) { materiais[k] = (materiais[k] || 0) + v; exp.ganhos[k] = (exp.ganhos[k] || 0) + v; }
  return rec;
}

// ---------- obras ----------
export const custoDoNivel = (estr, nivel) => Object.fromEntries(Object.entries(estr.custo).map(([k, v]) => [k, Math.round(v * (1 + (estr.crescimento ?? 0.6) * (nivel - 1)))]));
export const falta = (custo, materiais) => Object.fromEntries(Object.entries(custo).map(([k, v]) => [k, Math.max(0, v - (materiais[k] || 0))]).filter(([, v]) => v > 0));
export function construir(estado, estr, slot) {
  const atual = estado.estruturas[slot];
  if (atual && atual.tipo !== estr.id) return { ok: false, motivo: 'O local está ocupado por outra estrutura.' };
  const nivel = (atual?.nivel || 0) + 1;
  if (nivel > estr.niveis) return { ok: false, motivo: 'Nível máximo.' };
  const custo = custoDoNivel(estr, nivel), f = falta(custo, estado.materiais);
  if (Object.keys(f).length) return { ok: false, motivo: 'Faltam materiais.', falta: f };
  for (const [k, v] of Object.entries(custo)) estado.materiais[k] -= v;
  estado.estruturas[slot] = { tipo: estr.id, nivel };
  return { ok: true, nivel, custo, prosperidade: estr.prosperidade[nivel - 1] };
}
// Prosperidade e a origem de cada ganho
export function prosperidade(estado, regiao) {
  const itens = [];
  let total = regiao.prosperidadeBase;
  itens.push({ origem: 'Cidade em ruínas (base)', valor: regiao.prosperidadeBase });
  for (const [slot, e] of Object.entries(estado.estruturas)) {
    const def = regiao.estruturas.find((x) => x.id === e.tipo); if (!def) continue;
    for (let n = 1; n <= e.nivel; n++) { const v = def.prosperidade[n - 1] || 0; total += v; itens.push({ origem: `${def.nome} nv.${n}`, valor: v }); }
  }
  return { total: Math.min(100, total), itens };
}
// Bônus passivos das estruturas para as expedições
export function bonusDaCidade(estado, regiao) {
  const b = { atk: 0, def: 0, hp: 0, cura: 0 };
  for (const e of Object.values(estado.estruturas)) {
    const def = regiao.estruturas.find((x) => x.id === e.tipo);
    for (const [k, v] of Object.entries(def?.bonus || {})) b[k] = (b[k] || 0) + v * e.nivel;
  }
  return b;
}

// ---------- dificuldade mostrada antes de iniciar ----------
export const poderDaUnidade = (u) => u.hpMax * 0.25 + u.atk * 3 + u.def * 2;
export function dificuldadeDaFase(fase, equipe, papeis) {
  const me = equipe.reduce((s, m) => s + poderDaUnidade(criarUnidade({ id: 'x', especie: m.especie, nivel: m.nivel, lado: 'a', papeis, tier: m.tier ?? m.tierHW ?? m.raridade, estrelas: m.estrelas ?? m.stars ?? m.star, cadencia: m.cadencia, categoriaPoder: m.categoriaPoder, chefeRecrutado: m.chefeRecrutado, exclusivoBanner: m.exclusivoBanner })), 0);
  const nm = (fase.inimigos[0] + fase.inimigos[1]) / 2, lv = (fase.nivel[0] + fase.nivel[1]) / 2;
  const inim = nm * poderDaUnidade(criarUnidade({ id: 'y', especie: fase.especies[0], nivel: lv, lado: 'i', papeis }));
  const r = inim ? me / inim : 9;
  return r >= 1.35 ? { rotulo: 'Fácil', cor: '#4ade80' } : r >= 0.8 ? { rotulo: 'Equilibrada', cor: '#fbbf24' } : { rotulo: 'Difícil', cor: '#fb7185' };
}
