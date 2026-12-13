// Regras puras de Fragmentos de Sonho elementais, evolução de forma (10 / 30) e iniciais que nascem T4 e preservam tier.
// Identificadores e saldos são estritamente separados de fragmentos de chefe, cópias para estrelas e itens de tier.
import { ELEMENTOS } from '../core.js';
import { LINHAS, linhaDaEspecie, ELEMENTO_DA_ESPECIE, ARTE_DA_ESPECIE } from '../species.js';
import { REINOS } from '../reinos.js';
import { capituloMiniConcluido } from './regiao1-mini-capitulos.js';
import { xpTotal, estrelasDe } from './regiao1-progressao.js';

let _ganchoMarcoEvolucao = null;
export function registrarGanchoMarcoEvolucao(fn) {
  _ganchoMarcoEvolucao = typeof fn === 'function' ? fn : null;
}

export const ESSENCIAS_PARES = {
  ignea: { id: 'ignea', nome: 'Essência Ígnea', torre: 'chama', calabouco: 'forja-rubra', elementos: ['fogo', 'eletrico'] },
  mares: { id: 'mares', nome: 'Essência das Marés', torre: 'mare', calabouco: 'gruta-mares', elementos: ['agua', 'voador'] },
  verde: { id: 'verde', nome: 'Essência Verde', torre: 'raiz', calabouco: 'bosque-cativo', elementos: ['planta', 'inseto'] },
  mineral: { id: 'mineral', nome: 'Essência Mineral', torre: 'rocha', calabouco: 'mina-profunda', elementos: ['terra', 'pedra', 'aco'] },
  solar: { id: 'solar', nome: 'Essência Solar', torre: 'aurora', calabouco: 'templo-alvorecer', elementos: ['luz', 'neutro'] },
  sombria: { id: 'sombria', nome: 'Essência Sombria', torre: 'umbra', calabouco: 'cripta-velada', elementos: ['trevas', 'fantasma'] },
  glacial: { id: 'glacial', nome: 'Essência Glacial', torre: 'geada', calabouco: 'pico-glacial', elementos: ['gelo', 'veneno'] },
  draconica: { id: 'draconica', nome: 'Essência Dracônica', torre: 'draco', calabouco: 'arena-draconica', elementos: ['lutador', 'dragao'] },
  arcana: { id: 'arcana', nome: 'Essência Arcana', torre: 'eterea', calabouco: 'santuario-arcano', elementos: ['psiquico', 'fada'] },
};

export const ELEMENTOS_TORRES_CALABOUCOS = [
  'fogo', 'agua', 'planta', 'terra', 'luz', 'trevas', 'lutador', 'voador', 'veneno',
  'psiquico', 'inseto', 'pedra', 'fantasma', 'eletrico', 'gelo', 'dragao', 'aco', 'fada',
];

const PAR_POR_ELEMENTO = {};
for (const def of Object.values(ESSENCIAS_PARES)) {
  for (const el of def.elementos) PAR_POR_ELEMENTO[el] = def.id;
}
PAR_POR_ELEMENTO.sombra = 'sombria';

// Onde cada um dos 19 Fragmentos de Sonho (#149) dropa (1% por inimigo derrotado do elemento + modos temáticos)
export const MAPA_DROP_FRAGMENTOS_SONHO = Object.fromEntries(
  ['neutro', ...ELEMENTOS_TORRES_CALABOUCOS].map((el) => {
    const parId = PAR_POR_ELEMENTO[el] || 'solar';
    const par = ESSENCIAS_PARES[parId];
    return [el, {
      elemento: el,
      parEssencia: parId,
      torreElemental: el === 'neutro' ? null : par.torre,
      calabouco: el === 'neutro' ? null : par.calabouco,
      dropCampanhaIdle: `1% por inimigo ${el} derrotado em batalhas manuais, Auto-Caça, Idle offline e Campanha Mini`,
    }];
  }),
);

const NOME_TORRE_POR_ID = {
  chama: 'Torre da Chama',
  mare: 'Torre da Maré',
  raiz: 'Torre da Raiz',
  rocha: 'Torre da Rocha',
  aurora: 'Torre da Aurora',
  umbra: 'Torre da Umbra',
  geada: 'Torre da Geada',
  draco: 'Torre Dracônica',
  eterea: 'Torre Etérea',
};

const NOME_FRAGMENTO_POR_ELEMENTO = {
  luz: 'Fragmento Diurno',
  trevas: 'Fragmento Noturno',
};

// Fontes estruturadas ("Onde conseguir") para Essências (9 pares) e Fragmentos de Sonho (19 elementos)
export const ONDE_CONSEGUIR_ESSENCIAS = Object.fromEntries(
  Object.values(ESSENCIAS_PARES).map((par) => {
    const torreNome = NOME_TORRE_POR_ID[par.torre] || `Torre ${par.torre}`;
    return [
      par.id,
      {
        id: par.id,
        nome: par.nome,
        torreId: par.torre,
        torreNome,
        elementos: [...par.elementos],
        taxasTorre: {
          menor: { andares: '1–30', chance: 1.0, qtd: 3 },
          media: { andares: '31–70', chance: 1.0, qtd: 2 },
          maior: { andares: '71–100', chance: 1.0, qtd: 1 },
        },
        fontes: [
          { modo: 'Torre Elemental', local: `${torreNome} (Andares 1–100)`, detalhe: '100% garantida na primeira vitória de cada andar: Menor ×3 (andares 1–30), Média ×2 (31–70) e Maior ×1 (71–100). Sem Essência nas repetições; livre de energia.' },
          { modo: 'Campanha Mini', local: 'Chefes de Capítulo, Baús 3★ e Batalha Rápida', detalhe: 'Drop de Essências do par do capítulo.' },
          { modo: 'Missões e Passe', local: 'Marcos, Semanais e Passe Premium', detalhe: 'Pacotes extras de Essências na progressão.' },
        ],
      },
    ];
  }),
);

export const ONDE_CONSEGUIR_FRAGMENTOS = Object.fromEntries(
  Object.entries(MAPA_DROP_FRAGMENTOS_SONHO).map(([el, info]) => {
    const torreNome = info.torreElemental ? (NOME_TORRE_POR_ID[info.torreElemental] || `Torre ${info.torreElemental}`) : null;
    return [
      el,
      {
        elemento: el,
        nome: NOME_FRAGMENTO_POR_ELEMENTO[el] || `Fragmento de Sonho (${el})`,
        parEssencia: info.parEssencia,
        torreId: info.torreElemental || null,
        torreNome,
        fontes: [
          { modo: 'Combate e Idle', local: 'Batalhas manuais, Auto-Caça, Idle offline e Campanha Mini', detalhe: info.dropCampanhaIdle },
          ...(torreNome ? [{ modo: 'Torre Elemental', local: torreNome, detalhe: `Inimigos do elemento ${el} na ${torreNome} (1% por abate) + Essência ${ESSENCIAS_PARES[info.parEssencia]?.nome || info.parEssencia} garantida na primeira vitória de cada andar.` }] : []),
          { modo: 'Login e Passe', local: 'Login 7 Dias (Dia 3) e Passe Premium', detalhe: 'Entrega direta de Fragmentos de Sonho.' },
        ],
      },
    ];
  }),
);

export function parEssenciaDoElemento(elOuPar = 'neutro') {
  const k = String(elOuPar || 'neutro').toLowerCase();
  if (ESSENCIAS_PARES[k]) return k;
  return PAR_POR_ELEMENTO[k] || 'solar';
}

export function essenciasDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.essencias || typeof idle.essencias !== 'object') idle.essencias = {};
  for (const par of Object.keys(ESSENCIAS_PARES)) {
    const cur = idle.essencias[par];
    idle.essencias[par] = {
      menor: Math.max(0, Math.floor(Number(cur?.menor) || 0)),
      media: Math.max(0, Math.floor(Number(cur?.media) || 0)),
      maior: Math.max(0, Math.floor(Number(cur?.maior) || 0)),
    };
  }
  return idle.essencias;
}

export function saldoEssencia(save, elOuPar, tamanho = null) {
  const par = parEssenciaDoElemento(elOuPar);
  const s = essenciasDe(save)[par];
  return tamanho ? (s[tamanho] || 0) : { ...s };
}

export function adicionarEssencia(save, elOuPar, tamanho = 'menor', qtd = 1) {
  const par = parEssenciaDoElemento(elOuPar);
  const tam = ['menor', 'media', 'maior'].includes(tamanho) ? tamanho : 'menor';
  const n = Math.max(0, Math.floor(Number(qtd) || 0));
  const e = essenciasDe(save);
  e[par][tam] += n;
  return e[par][tam];
}

export function consumirEssencia(save, elOuPar, custos = {}) {
  const par = parEssenciaDoElemento(elOuPar);
  const e = essenciasDe(save);
  for (const tam of ['menor', 'media', 'maior']) {
    const nec = Math.max(0, Math.floor(Number(custos[tam]) || 0));
    if ((e[par][tam] || 0) < nec) return { ok: false, par, motivo: `Faltam essências (${ESSENCIAS_PARES[par].nome}).` };
  }
  for (const tam of ['menor', 'media', 'maior']) {
    const nec = Math.max(0, Math.floor(Number(custos[tam]) || 0));
    e[par][tam] -= nec;
  }
  return { ok: true, par, saldo: { ...e[par] } };
}

export const FRAGMENTOS_SONHO_CFG = {
  chanceDrop: 0.01, // 1% de chance por Onírico inimigo derrotado
  custoBaseParaSegunda: 10,
  custoSegundaParaTerceira: 30,
  essenciasPorFase: {
    2: { menor: 20, media: 5, maior: 0 },
    3: { menor: 0, media: 30, maior: 10 },
  },
  tierIniciaisPorFase: { 1: 4 }, // tier na obtenção das linhagens iniciais
  nivelPorFase: { 2: 41, 3: 81 }, // 2ª forma a partir do Nv.41; 3ª forma a partir do Nv.81
  nivelIniciaisPorFase: { 2: 41, 3: 81 }, // alias compatível com callers antigos
  maxDerrotasHistorico: 500,
};

export const IDENTIFICADORES_RECURSOS = {
  fragmentoSonho: { pastaSave: 'fragmentosSonho', prefixo: 'frag_sonho:' },
  fragmentoChefe: { pastaSave: 'fragmentosChefe', prefixo: 'frag_chefe:' },
  copiasEstrelas: { pastaSave: 'equipe', prefixo: 'copia_estrela:' },
  itensTier: { pastaSave: 'itensTier', prefixo: 'item_tier:' },
};

export const idFragmentoSonho = (elemento) => `${IDENTIFICADORES_RECURSOS.fragmentoSonho.prefixo}${elemento || 'neutro'}`;
export const LINHAGENS_INICIAIS_IDS = new Set(LINHAS.map((l) => l.id));
export const ehLinhagemInicial = (especie) => Boolean(linhaDaEspecie(especie));

// Um fragmento por elemento do jogo (os 7 da Região 1 primeiro, depois os demais na ordem de core.js)
const ELEMENTOS_BASE = Object.fromEntries([...new Set(['trevas', 'fogo', 'agua', 'planta', 'luz', 'fantasma', 'neutro', ...ELEMENTOS])].map((k) => [k, 0]));

function garantirMochila(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  return idle.mochila || (idle.mochila = {});
}

// Garante save.idle.mochila.fragmentosSonho sem apagar saldos existentes nem misturar com outros recursos.
export function fragmentosSonhoDe(save) {
  const moch = garantirMochila(save);
  if (!moch.fragmentosSonho || typeof moch.fragmentosSonho !== 'object') {
    moch.fragmentosSonho = { ...ELEMENTOS_BASE };
  } else {
    for (const k of Object.keys(ELEMENTOS_BASE)) {
      if (moch.fragmentosSonho[k] == null) moch.fragmentosSonho[k] = 0;
    }
  }
  return moch.fragmentosSonho;
}

export function saldoFragmentoSonho(save, elemento) {
  const el = elemento || 'neutro';
  const br = Number(fragmentosSonhoDe(save)[el]);
  return Number.isFinite(br) && br > 0 ? Math.floor(br) : 0;
}

export function adicionarFragmentoSonho(save, elemento, qtd = 1) {
  const frags = fragmentosSonhoDe(save);
  const el = elemento || 'neutro';
  const delta = Math.max(0, Math.floor(Number(qtd) || 0));
  frags[el] = saldoFragmentoSonho(save, el) + delta;
  return frags[el];
}

// Registro compacto de derrotas/lotes pagos para garantir pagamento único (ativo e Idle offline).
export function derrotasPagasDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.derrotasPagas || typeof idle.derrotasPagas !== 'object') {
    idle.derrotasPagas = { ids: {}, ordem: [] };
  }
  idle.derrotasPagas.ids ||= {};
  idle.derrotasPagas.ordem ||= [];
  return idle.derrotasPagas;
}

export function marcarDerrotaPaga(save, id, cfg = FRAGMENTOS_SONHO_CFG) {
  if (!id) return;
  const reg = derrotasPagasDe(save);
  if (reg.ids[id]) return;
  reg.ids[id] = true;
  reg.ordem.push(id);
  const limite = cfg.maxDerrotasHistorico || 500;
  while (reg.ordem.length > limite) {
    const antigo = reg.ordem.shift();
    delete reg.ids[antigo];
  }
}

function elementoDaEspecieResolvido(especie, elemento) {
  return elemento || ELEMENTO_DA_ESPECIE[especie] || linhagemReinoDe(especie)?.elemento || 'neutro';
}

// Sorteia drop de 1% do elemento do inimigo derrotado. Cada derrotaId paga no máximo uma vez.
export function sortearDropFragmentoSonho(
  save,
  { derrotaId = null, especie = null, elemento = null, rng = Math.random } = {},
  cfg = FRAGMENTOS_SONHO_CFG,
) {
  const el = elementoDaEspecieResolvido(especie, elemento);
  const itemId = idFragmentoSonho(el);
  if (derrotaId && derrotasPagasDe(save).ids[derrotaId]) {
    return { ok: true, jaPago: true, dropou: false, qtd: 0, elemento: el, itemId, saldo: saldoFragmentoSonho(save, el) };
  }
  const dropou = rng() < cfg.chanceDrop;
  if (dropou) adicionarFragmentoSonho(save, el, 1);
  if (derrotaId) marcarDerrotaPaga(save, derrotaId, cfg);
  return {
    ok: true,
    jaPago: false,
    dropou,
    qtd: dropou ? 1 : 0,
    elemento: el,
    itemId,
    saldo: saldoFragmentoSonho(save, el),
  };
}

// Liquidação em lote (Idle offline): cada abate sorteia 1% do seu elemento; loteId garante idempotência.
export function aplicarDropsOfflineFragmentos(
  save,
  { loteId = null, abates = 0, especie = null, elemento = null, encontros = null, rng = Math.random, loteJaMarcado = false } = {},
  cfg = FRAGMENTOS_SONHO_CFG,
) {
  // N345: quando o chamador já marcou o lote antes de creditar (aplicarGanhoOffline),
  // o drop desta primeira passagem ainda precisa acontecer — o retry é barrado
  // pelo early-return do próprio aplicarGanhoOffline, não por este check.
  if (loteId && !loteJaMarcado && derrotasPagasDe(save).ids[loteId]) {
    return { ok: true, jaPago: true, totalDropado: 0, porElemento: {}, saldo: { ...fragmentosSonhoDe(save) } };
  }
  const total = Math.max(0, Math.floor(Number(abates) || 0));
  const porElemento = {};
  let totalDropado = 0;
  for (let i = 0; i < total; i++) {
    const enc = Array.isArray(encontros) && encontros.length ? encontros[i % encontros.length] : null;
    const espEnc = typeof enc === 'string' ? enc : enc?.especie || especie;
    const elEnc = typeof enc === 'string' ? ELEMENTO_DA_ESPECIE[enc] || null : enc?.elementoDrop || enc?.elemento;
    const el = elementoDaEspecieResolvido(espEnc, elEnc || elemento);
    if (rng() < cfg.chanceDrop) {
      adicionarFragmentoSonho(save, el, 1);
      porElemento[el] = (porElemento[el] || 0) + 1;
      totalDropado += 1;
    }
  }
  if (loteId) marcarDerrotaPaga(save, loteId, cfg);
  return { ok: true, jaPago: false, totalDropado, porElemento, saldo: { ...fragmentosSonhoDe(save) } };
}

// Batalha manual: 1% por inimigo derrotado (1 vez por inimigo/batalhaId); derrota/recuo não paga nem consome.
export function aplicarDropsBatalhaManual(
  save,
  { batalhaId = null, inimigos = [], vitoria = true, rng = Math.random } = {},
  cfg = FRAGMENTOS_SONHO_CFG,
) {
  if (!vitoria || !Array.isArray(inimigos) || !inimigos.length) {
    return { ok: true, jaPago: false, totalDropado: 0, porElemento: {}, resultados: [], saldo: { ...fragmentosSonhoDe(save) } };
  }
  const porElemento = {};
  const resultados = [];
  let totalDropado = 0;
  inimigos.forEach((ini, idx) => {
    const ehTupla = Array.isArray(ini);
    const especie = ehTupla ? ini[0] : ini?.especie || null;
    const elExplicito = ehTupla ? ini[2] || null : ini?.elementoDrop || ini?.elemento || null;
    const derrotaId = (!ehTupla && ini?.derrotaId) || (batalhaId ? `manual:${batalhaId}:i${idx}` : null);
    const res = sortearDropFragmentoSonho(save, { derrotaId, especie, elemento: elExplicito, rng }, cfg);
    resultados.push(res);
    if (res.dropou) {
      porElemento[res.elemento] = (porElemento[res.elemento] || 0) + 1;
      totalDropado += 1;
    }
  });
  const jaPago = resultados.length > 0 && resultados.every((r) => r.jaPago);
  return { ok: true, jaPago, totalDropado, porElemento, resultados, saldo: { ...fragmentosSonhoDe(save) } };
}

function linhagemReinoDe(especie) {
  for (const r of Object.values(REINOS)) {
    const lin = r.linhagens?.find((l) => l.nome === especie);
    if (lin) return lin;
  }
  return null;
}

// Contrato para UI (dioh293): consulta saldo, custo e resultado previsto da evolução de forma.
export function consultarEvolucaoForma(save, unidadeOuIdx, cfg = FRAGMENTOS_SONHO_CFG) {
  const u = typeof unidadeOuIdx === 'number' ? save?.idle?.equipe?.[unidadeOuIdx] : unidadeOuIdx;
  if (!u) {
    return {
      podeEvoluir: false,
      motivo: 'Onírico não encontrado.',
      faseAtual: null,
      proximaFase: null,
      de: null,
      para: null,
      linhagemInicial: false,
      elemento: 'neutro',
      itemId: idFragmentoSonho('neutro'),
      custo: null,
      saldo: 0,
      faltam: 0,
      nivel: 1,
      tierAtual: 1,
      tierResultante: 1,
      estrelas: 1,
    };
  }
  const tierAtual = Math.max(1, Math.min(5, Math.floor(Number(u.tier ?? u.tierHW ?? u.raridade ?? 1) || 1)));
  const estrelas = Math.max(1, Math.floor(Number(u.estrelas ?? 1) || 1));
  const nivel = Math.max(1, Math.floor(Number(u.nivel ?? 1) || 1));
  const lin = linhaDaEspecie(u.especie);
  const reinoLin = lin ? null : linhagemReinoDe(u.especie);

  let faseAtual = 1;
  let proximaFase = null;
  let de = u.especie;
  let para = null;
  let arteNova = null;
  let linhagemInicial = false;
  let capituloNecessario = null;
  let elemento = ELEMENTO_DA_ESPECIE[u.especie] || u.elemento || 'neutro';

  if (lin) {
    const formas = [lin.inicial, lin.atual, lin.evolucao];
    const idx = formas.indexOf(u.especie);
    faseAtual = idx >= 0 ? idx + 1 : 1;
    elemento = ELEMENTO_DA_ESPECIE[lin.inicial] || elemento;
    linhagemInicial = true;
    if (faseAtual < 3) {
      const alvoPara = formas[faseAtual];
      proximaFase = faseAtual + 1;
      para = alvoPara;
      arteNova = ARTE_DA_ESPECIE[para] || null;
      if (lin.id === 'noctarn' || lin.id === 'solarin') capituloNecessario = proximaFase === 2 ? 4 : 8;
    }
  } else if (reinoLin) {
    faseAtual = Math.max(1, Math.min(3, Math.floor(Number(u.formaFase ?? 1) || 1)));
    elemento = reinoLin.elemento || elemento;
    if (faseAtual < 3) {
      proximaFase = faseAtual + 1;
      para = u.especie;
      arteNova = reinoLin.formas?.[proximaFase - 1] || null;
    }
  }

  const custo = proximaFase === 2 ? cfg.custoBaseParaSegunda : proximaFase === 3 ? cfg.custoSegundaParaTerceira : null;
  const saldo = saldoFragmentoSonho(save, elemento);
  const faltam = custo != null ? Math.max(0, custo - saldo) : 0;
  const parEssencia = parEssenciaDoElemento(elemento);
  const essenciaNome = ESSENCIAS_PARES[parEssencia]?.nome || parEssencia;
  const custoEssencias = proximaFase
    ? { menor: 0, media: 0, maior: 0, ...(cfg.essenciasPorFase?.[proximaFase] || (proximaFase === 2 ? { menor: 20, media: 5 } : { media: 30, maior: 10 })) }
    : null;
  const saldoEssencias = save ? saldoEssencia(save, parEssencia) : { menor: 0, media: 0, maior: 0 };
  const faltamEssencias = custoEssencias
    ? {
        menor: Math.max(0, (custoEssencias.menor || 0) - (saldoEssencias.menor || 0)),
        media: Math.max(0, (custoEssencias.media || 0) - (saldoEssencias.media || 0)),
        maior: Math.max(0, (custoEssencias.maior || 0) - (saldoEssencias.maior || 0)),
      }
    : null;
  const temEssencias = Boolean(
    custoEssencias && faltamEssencias.menor === 0 && faltamEssencias.media === 0 && faltamEssencias.maior === 0,
  );
  const nivelMinimo = proximaFase ? (cfg.nivelPorFase?.[proximaFase] ?? cfg.nivelIniciaisPorFase?.[proximaFase] ?? 0) : 0;
  const nivelAtual = Math.max(1, Math.floor(Number(u?.nivel) || 1)), faltaNivel = Math.max(0, nivelMinimo - nivelAtual);
  const bloqueada = Boolean(capituloNecessario && !capituloMiniConcluido(save, capituloNecessario));
  const podeEvoluir = Boolean(!bloqueada && custo != null && saldo >= custo && temEssencias && !faltaNivel);
  const motivo = bloqueada
    ? `Conclua o capítulo ${capituloNecessario} da Campanha Mini para liberar a ${proximaFase}ª forma.`
    : !proximaFase
      ? (lin || reinoLin ? 'Este Onírico já está na 3ª forma.' : 'Esta espécie não possui evolução de forma.')
      : faltaNivel > 0
        ? (proximaFase === 2 ? `A 2ª forma exige nível ${nivelMinimo}.` : `A 3ª forma exige nível ${nivelMinimo}.`)
      : faltam > 0
        ? `Faltam ${faltam} Fragmento(s) de Sonho (${elemento}): precisa de ${custo}, saldo ${saldo}.`
        : !temEssencias
          ? `Faltam essências elementais (${essenciaNome}).`
          : null;

  return {
    podeEvoluir,
    nivelMinimo,
    faltaNivel,
    bloqueada,
    motivo,
    faseAtual,
    proximaFase,
    de,
    para,
    ...(arteNova ? { arteNova } : {}),
    linhagemInicial,
    elemento,
    itemId: idFragmentoSonho(elemento),
    custo,
    saldo,
    faltam,
    parEssencia,
    essenciaNome,
    custoEssencias,
    saldoEssencias,
    faltamEssencias,
    temEssencias,
    nivel,
    tierAtual,
    tierResultante: tierAtual,
    estrelas,
  };
}

// Evolui forma consumindo Fragmentos de Sonho (10/30) + Essências elementais (20 menor+5 média / 30 média+10 maior).
// Preserva nível, XP, estrelas e (para não-iniciais) tier. Iniciais: base/2ª = T4, 3ª = T5.
export function evoluirFormaPorFragmentos(
  save,
  idxUnidade,
  { operacaoId = null } = {},
  cfg = FRAGMENTOS_SONHO_CFG,
) {
  if (operacaoId && derrotasPagasDe(save).ids[operacaoId]) {
    const atual = consultarEvolucaoForma(save, idxUnidade, cfg);
    return { ok: true, jaAplicado: true, ...atual };
  }
  const consulta = consultarEvolucaoForma(save, idxUnidade, cfg);
  if (!consulta.podeEvoluir) {
    return { ok: false, jaAplicado: false, ...consulta };
  }
  const consEss = consumirEssencia(save, consulta.parEssencia, consulta.custoEssencias);
  if (!consEss.ok) {
    return { ok: false, jaAplicado: false, ...consulta, motivo: consEss.motivo };
  }
  const u = save.idle.equipe[idxUnidade];
  const frags = fragmentosSonhoDe(save);
  const saldoAntes = saldoFragmentoSonho(save, consulta.elemento);
  frags[consulta.elemento] = saldoAntes - consulta.custo;
  const saldoDepois = frags[consulta.elemento];

  if (consulta.de === 'Penumbrio' && consulta.para === 'Noctarn') u.evoluiuDePenumbrio = true;
  if (consulta.linhagemInicial) u.especie = consulta.para;
  u.formaFase = consulta.proximaFase;
  if (consulta.arteNova) u.arteForma = consulta.arteNova;
  u.nivel = consulta.nivel;
  u.estrelas = consulta.estrelas;
  // A forma não reescreve tier, raridade ou nenhum alias legado.

  if (operacaoId) marcarDerrotaPaga(save, operacaoId, cfg);
  if (_ganchoMarcoEvolucao) _ganchoMarcoEvolucao(save, 'evolucao', { especie: consulta.para, faseNova: consulta.proximaFase, qtd: 1 });
  return {
    ok: true,
    jaAplicado: false,
    de: consulta.de,
    para: consulta.para,
    faseAnterior: consulta.faseAtual,
    faseNova: consulta.proximaFase,
    elemento: consulta.elemento,
    itemId: consulta.itemId,
    custo: consulta.custo,
    saldoAntes,
    saldoDepois,
    parEssencia: consulta.parEssencia,
    custoEssencias: consulta.custoEssencias,
    saldoEssenciasDepois: consEss.saldo,
    nivel: u.nivel,
    tier: consulta.tierAtual,
    estrelas: u.estrelas,
    unidade: u,
  };
}

// Criação de unidade inicial (regra pura): sempre nasce na forma base T4, sem alterar saves antigos.
export function criarUnidadeInicial(especieOuLinha, { nivel = 5, uid = 'ini0', estrelas = 1, origem = 'inicial' } = {}) {
  const lin = LINHAS.find((l) => l.id === especieOuLinha || l.inicial === especieOuLinha || l.atual === especieOuLinha || l.evolucao === especieOuLinha) || LINHAS[0];
  const nv = Math.max(1, Math.floor(Number(nivel) || 5));
  const est = Math.max(1, Math.floor(Number(estrelas) || 1));
  return {
    especie: lin.inicial,
    nivel: nv,
    xp: xpTotal(nv),
    tier: FRAGMENTOS_SONHO_CFG.tierIniciaisPorFase[1],
    raridade: FRAGMENTOS_SONHO_CFG.tierIniciaisPorFase[1],
    estrelas: est,
    forma: 'natural',
    formaFase: 1,
    inicial: true,
    origem,
    uid,
    arte: ARTE_DA_ESPECIE[lin.inicial] || null,
  };
}

// ---- Regra do Noctarn, exclusão de Sombra no banner permanente e migração segura de saves ----
export const ELEMENTOS_FORA_BANNER_PERMANENTE = new Set(['trevas', 'sombra']);
export const ehElementoForaBannerPermanente = (elemento) => ELEMENTOS_FORA_BANNER_PERMANENTE.has(String(elemento || '').toLowerCase());

export const NOCTARN_REGRA = {
  especie: 'Noctarn',
  formaBaseInicial: 'Penumbrio',
  elemento: 'trevas',
  tier: 4,
  noBannerPermanente: false,
  elementosForaPermanente: ['trevas', 'sombra'],
  bannersPermitidos: ['sombra', 'tematico', 'evento'],
};

export const ehCopiaDeBanner = (m) => Boolean(m && (m.origem === 'banner' || m.fonteBanner || m.evento || m.tierHW));

// T4 só é o fallback dos Noctarn legados de origem conhecida sem valor salvo.
const tierLegadoNoctarn = (m, fallback) =>
  [m.tier, m.tierHW, m.raridade].map(Number).find((t) => Number.isInteger(t) && t >= 1 && t <= 5) ?? fallback;

// Migra apenas o Noctarn antigo cuja origem inicial possa ser identificada.
// Os demais preservam identidade, origem, tier e estrelas, inclusive T1–T3.
export function migrarInicialNoctarn(save) {
  const idle = save?.idle;
  if (!idle || !Array.isArray(idle.equipe)) return { migrou: false, migradoUid: null, copiasPreservadas: 0 };
  const eq = idle.equipe;
  const ehNoctarnLegado = (m) => m?.especie === 'Noctarn' && m.evoluiuDePenumbrio !== true && !ehCopiaDeBanner(m);
  const idxMarcado = eq.findIndex((m) => ehNoctarnLegado(m) && (m.inicial === true || m.uid === 'ini0'));
  const idxConta = save.conta?.inicial === 'Noctarn'
    ? eq.findIndex(ehNoctarnLegado)
    : -1;
  const codexNoctarn = idle.codex?.especies?.Noctarn;
  const idxDefault = eq.findIndex((m, i) => i === 0 && ehNoctarnLegado(m)
    && (m.uid === 'o0' || !m.uid) && (Number(m.nivel) || 0) >= 5
    && (codexNoctarn?.capturas || 0) > 0 && !(codexNoctarn?.abates > 0));
  const idx = idxMarcado >= 0 ? idxMarcado : idxConta >= 0 ? idxConta : idxDefault;

  let migrou = false;
  let migradoUid = null;
  if (idx >= 0) {
    const membro = eq[idx];
    const t = tierLegadoNoctarn(membro, FRAGMENTOS_SONHO_CFG.tierIniciaisPorFase[1]);
    membro.especie = NOCTARN_REGRA.formaBaseInicial;
    membro.inicial = true;
    membro.origem = idx === idxDefault ? 'inicial-padrao' : 'inicial';
    membro.formaFase = 1;
    membro.tier = t;
    membro.raridade = t;
    membro.estrelas = estrelasDe(membro);
    if (save.conta?.inicial === 'Noctarn') save.conta.inicial = NOCTARN_REGRA.formaBaseInicial;
    const especies = idle.codex?.especies;
    if (especies) {
      especies.Penumbrio = { ...(especies.Penumbrio || {}), visto: true, capturas: Math.max(1, especies.Penumbrio?.capturas || 0) };
      if (especies.Noctarn) {
        especies.Noctarn = { ...especies.Noctarn, capturas: eq.some((m) => m?.especie === 'Noctarn') ? Math.max(1, especies.Noctarn.capturas || 0) : 0 };
      }
    }
    migrou = true;
    migradoUid = membro.uid || null;
  }

  let copiasPreservadas = 0;
  for (const m of eq) {
    if (m?.especie !== 'Noctarn') continue;
    const t = tierLegadoNoctarn(m, ehCopiaDeBanner(m) ? NOCTARN_REGRA.tier : 1);
    m.tier = t;
    m.raridade = t;
    m.estrelas = estrelasDe(m);
    copiasPreservadas += 1;
  }
  return { migrou, migradoUid, copiasPreservadas };
}

// A escolha retirada só comprova a linhagem; a posse exige um membro persistido no save.
export const linhagemInicialLegada = (escolha) => LINHAS.find((l) =>
  (l.id === 'noctarn' || l.id === 'solarin') && [l.id, l.inicial, l.atual, l.evolucao].includes(escolha));

// Regra pura para conta nova: substitui o inicial provisório (Penumbrio) pelo escolhido,
// preserva integralmente o save se vier de convidado já iniciado, e aplica T4 + bônus único (20.000💎 + 10d VIP).
export function aplicarInicialContaNova(save, { userId, inicial, agora = Date.now(), novo = true } = {}) {
  const DIA = 86400000;
  save.conta = save.conta || {};
  save.idle = save.idle || {};
  const idle = save.idle;
  idle.equipe = idle.equipe || [];
  migrarInicialNoctarn(save);

  const inicialExistente = idle.equipe.find((m) => m?.inicial && m.origem !== 'inicial-padrao');
  const unidade = criarUnidadeInicial(inicial || save.conta.inicial || inicialExistente?.especie, {
    nivel: 5,
    uid: 'ini0',
    estrelas: 1,
    origem: 'inicial',
  });
  save.conta.uid = userId;
  save.conta.inicial = inicialExistente ? (save.conta.inicial || inicialExistente.especie) : unidade.especie;

  const padrao = idle.equipe.findIndex((m) => m?.origem === 'inicial-padrao');
  // N372 — o provisório sai mesmo com novo=false (bônus já creditado):
  // a escolha do jogador entra na equipe; só o bônus segue gated por novo.
  if (!inicialExistente && padrao >= 0) {
    const uid = idle.equipe[padrao].uid || 'ini0';
    unidade.uid = uid;
    idle.equipe[padrao] = unidade;
    const resto = (idle.formacao?.length ? idle.formacao : idle.equipe.map((m) => m.uid)).filter((x) => x && x !== uid);
    idle.formacao = [uid, ...resto].slice(0, 4);
    while (idle.formacao.length < 4) idle.formacao.push(null);
  } else if (!idle.equipe.some((m) => m?.inicial)) {
    idle.equipe.unshift(unidade);
    const resto = (idle.formacao?.length ? idle.formacao : idle.equipe.map((m) => m.uid)).filter((x) => x && x !== unidade.uid);
    idle.formacao = [unidade.uid, ...resto].slice(0, 4);
    while (idle.formacao.length < 4) idle.formacao.push(null);
  }

  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  if (novo && !save.conta.bonusEm) {
    save.conta.bonusEm = agora;
    save.conta.vipAte = agora + 10 * DIA;
    save.recompensas.diamantes = (save.recompensas.diamantes || 0) + 20000;
  }
  return save;
}
