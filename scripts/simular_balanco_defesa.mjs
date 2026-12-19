#!/usr/bin/env node
/**
 * Balanço da defesa — contas antes (v1, legado) e depois (v2) com o motor real.
 * Usa o mesmo caminho da Campanha Mini (curvaNivelMiniPiloto + baseClasseMini), que o
 * tools/simular_iniciais_cap1.mjs não usa.
 *
 *   node scripts/simular_balanco_defesa.mjs               # tabelas de atributos e dano
 *   node scripts/simular_balanco_defesa.mjs --capitulos 40 # + vitórias por capítulo (40 lutas/fase)
 *   node scripts/simular_balanco_defesa.mjs --json
 */
import * as M from '../confusion/web/teste-quarteirao/regiao1-estrategia-regras.js';
import * as P from '../confusion/web/teste-quarteirao/regiao1-progressao.js';
import * as CM from '../confusion/web/teste-quarteirao/regiao1-campanha-mini-regras.js';
import { criarEstadoDomadorBatalha } from '../confusion/web/teste-quarteirao/regiao1-domadores-regras.js';
import { PERFIS_CAPITULOS_2_12, FORMAS_INICIAIS, INICIAIS } from '../tools/simular_iniciais_cap1.mjs';

const CFG = M.BALANCO_DEFESA_CFG;
const FORMA_V2 = structuredClone(P.BONUS_FORMA_CFG);
const ESTRELAS_V2 = structuredClone(P.ESTRELAS_CFG.ganhoPorFaixa);
const FORMA_V1 = { 1: { hp: 0, atk: 0, def: 0 }, 2: { hp: 0.12, atk: 0.12, def: 0.10 }, 3: { hp: 0.28, atk: 0.28, def: 0.22 } };
const ESTRELAS_V1 = Object.fromEntries(Object.entries(ESTRELAS_V2).map(([k, g]) => [k, { ...g, def: Number((g.atk * 0.8).toFixed(3)) }]));
const XP_V2 = P.xpPara;

export function usarVersao(v) {
  CFG.versao = v;
  Object.assign(P.BONUS_FORMA_CFG, structuredClone(v >= 2 ? FORMA_V2 : FORMA_V1));
  Object.assign(P.ESTRELAS_CFG.ganhoPorFaixa, structuredClone(v >= 2 ? ESTRELAS_V2 : ESTRELAS_V1));
}

export const aliadoMini = (especie, nivel, { tier = 4, estrelas = 1, formaFase = 1, equip = null, id = 'a0' } = {}) =>
  M.criarUnidade({ id, especie, nivel, lado: 'a', tier, estrelas, formaFase, equip, curvaNivelMiniPiloto: true, baseClasseMini: true });
// Forma do encontro como a tela de batalha resolve (F3 só a partir do Nv.41).
export const inimigoMini = (especie, nivel, bonus = {}, id = 'i0', forma = null) =>
  M.criarUnidade({ id, especie, nivel, lado: 'i', bonus, curvaNivelMiniPiloto: true,
    ...(Number(forma) >= 1 ? { formaFase: Number(forma) === 3 && nivel < 41 ? 2 : Number(forma) } : {}) });

// Dano médio de um golpe mult 1 (sem crítico, rolagem 1,0), pelo motor.
function golpe(at, alvo) {
  const el = M.multiplicadorElementalDeCombate(at, alvo);
  return Math.max(2, Math.round(M.aplicarDefesa(at.atk * el, at, alvo, 0)));
}

export function tabelaAtributos(niveis) {
  const linhas = [];
  for (const nv of niveis) {
    const r = {};
    for (const v of [1, 2]) {
      usarVersao(v);
      const b = aliadoMini('Brasinha', nv), g = aliadoMini('Gotalume', nv), s = aliadoMini('Sementil', nv);
      const ini = inimigoMini('Tatuveludo', nv);
      r[v] = { brasinha: [b.atk, b.hpMax, b.def], gotalume: [g.atk, g.hpMax, g.def], sementil: [s.atk, s.hpMax, s.def], tatuveludoInimigo: [ini.atk, ini.hpMax, ini.def],
        danoBrasinhaNoInimigo: golpe(b, ini), golpesParaDerrubar: Number((ini.hpMax / golpe(b, ini)).toFixed(2)),
        danoInimigoNaBrasinha: golpe(ini, b), golpesParaCair: Number((b.hpMax / golpe(ini, b)).toFixed(2)),
        corteDefInimigo: Number((1 - golpe(b, ini) / (b.atk * M.multiplicadorElementalDeCombate(b, ini))).toFixed(4)) };
    }
    linhas.push({ nivel: nv, v1: r[1], v2: r[2] });
  }
  usarVersao(2);
  return linhas;
}

// A conta exata do usuário: Brasinha Nv.340 T4 F1 com ATQ 54.980.386, VIDA 568.309, DEF 49.117.
export function contaDoUsuario() {
  const out = {};
  for (const v of [1, 2]) {
    usarVersao(v);
    const base = aliadoMini('Brasinha', 340);
    const eu = { ...base, atk: 54980386, hpMax: 568309, hp: 568309, def: 49117 };
    if (v === 2) { // equipamento e pontos sobre a nova base, nas mesmas proporções medidas no save
      eu.atk = Math.round(base.atk * 54980386 / out.baseV1[0]);
      eu.hpMax = eu.hp = Math.round(base.hpMax * 568309 / out.baseV1[1]);
      eu.def = Math.round(base.def * 49117 / out.baseV1[2]);
    }
    const espelho = inimigoMini('Brasinha', 340);
    out[`v${v}`] = { brasinha: [eu.atk, eu.hpMax, eu.def], inimigoBrasinhaNv340: [espelho.atk, espelho.hpMax, espelho.def],
      danoDado: golpe(eu, espelho), golpesParaDerrubar: Number((espelho.hpMax / golpe(eu, espelho)).toFixed(3)),
      danoRecebido: golpe(espelho, eu), golpesParaCair: Number((eu.hpMax / golpe(espelho, eu)).toFixed(3)),
      corteDaDefesaDoInimigo: Number((1 - golpe(eu, espelho) / (eu.atk * M.multiplicadorElementalDeCombate(eu, espelho))).toFixed(5)) };
    if (v === 1) out.baseV1 = [base.atk, base.hpMax, base.def];
  }
  usarVersao(2);
  return out;
}

// Vitórias por capítulo da Campanha Mini com o time realista dos perfis oficiais, no motor real da Mini.
export function capitulosMini(N = 40, caps = [1, 2, 3, 4, 6, 8, 10, 12], { fraco = false } = {}) {
  const res = [];
  for (const cap of caps) {
    const [a, b] = P.REGIOES[cap - 1];
    const pfBase = cap === 1 ? null : PERFIS_CAPITULOS_2_12[cap];
    // Perfil atrasado: uma forma a menos, tier e estrelas um degrau abaixo e metade das relíquias.
    const pf = pfBase && fraco ? { ...pfBase, forma: Math.max(1, pfBase.forma - 1), tierIni: pfBase.tierIni - 1, est: Math.max(1, pfBase.est - 1), eq: pfBase.eq / 2, aliados: pfBase.aliados.map(([e, t, s]) => [e, Math.max(1, t - 1), Math.max(1, s - 1)]) } : pfBase;
    const inis = cap === 1 ? INICIAIS : FORMAS_INICIAIS[pf.forma];
    const r = { capitulo: cap };
    for (const v of [1, 2]) {
      usarVersao(v);
      const faixas = { '1-3': [0, 0], '4-7': [0, 0], '8-10': [0, 0] };
      for (const idx of [1, 3, 5, 7, 8, 10]) {
        const f = CM.FASES_CAMPANHA_POR_ID[`${cap}-${idx}`];
        const nv = cap === 1 ? Math.max(5, Math.round(f.nivel + 1)) : Math.round(a + 3 + ((b - a - 1) * (idx - 1)) / 9);
        const nvAz = cap === 1 ? Math.ceil(idx / 2) : Math.round(pf.az[0] + ((pf.az[1] - pf.az[0]) * (idx - 1)) / 9);
        const faixa = idx <= 3 ? '1-3' : idx <= 7 ? '4-7' : '8-10';
        for (let j = 0; j < inis.length; j++) {
          for (let seed = 1; seed <= N; seed++) {
            const rng = M.criarRng(seed * 7919 + cap * 101 + idx);
            const equip = pf ? { vidaPct: pf.eq, ataquePct: pf.eq, defesaPct: pf.eq * 0.6, critico: pf.eq * 0.25 } : null;
            const al = cap === 1
              ? [aliadoMini(inis[j], nv), aliadoMini('Cervomusgo', Math.max(3, nv - 1), { tier: 3, id: 'a1' }), aliadoMini('Tatuveludo', Math.max(2, nv - 2), { tier: 2, id: 'a2' }), aliadoMini('Fanalino', Math.max(2, nv - 2), { tier: 2, id: 'a3' })]
              : [aliadoMini(inis[j], nv, { tier: pf.tierIni, estrelas: pf.est, formaFase: pf.forma, equip }),
                ...pf.aliados.map(([e, t, s], k) => aliadoMini(e === inis[j] ? 'Noctarion' : e, Math.max(1, nv - 1 - Math.floor(k / 2)), { tier: t, estrelas: s, equip, id: `a${k + 1}` }))];
            const ondas = f.ondas.map((o, oi) => o.map(([e, nvi, , op], ei) => inimigoMini(e, nvi, op?.bonus || {}, `i${oi}_${ei}`, op?.forma)));
            const dom = criarEstadoDomadorBatalha({ idle: { domadores: { equipado: 'azazel', colecao: { azazel: { nivel: nvAz, xp: 0 } } } } });
            const bat = M.criarBatalha(al, ondas[0], { ondas: ondas.slice(1), domador: dom, campanhaMini: true });
            for (let s = 0; s < 800 && !bat.fim; s++) M.executar(bat, M.decidir(bat, M.atorAtual(bat), rng), rng);
            faixas[faixa][1]++; if (bat.fim === 'vitoria') faixas[faixa][0]++;
          }
        }
      }
      r[`v${v}`] = Object.fromEntries(Object.entries(faixas).map(([k, [w, t]]) => [k, Number((100 * w / t).toFixed(1))]));
    }
    res.push(r);
  }
  usarVersao(2);
  return res;
}

const ehCli = (process.argv[1] || '').endsWith('simular_balanco_defesa.mjs');
if (ehCli) {
  const args = process.argv.slice(2);
  const iCap = args.indexOf('--capitulos');
  const saida = { contaDoUsuario: contaDoUsuario(), atributos: tabelaAtributos([1, 10, 25, 45, 60, 100, 150, 200, 250, 300, 340]) };
  if (iCap >= 0) saida.capitulos = capitulosMini(Number(args[iCap + 1]) || 40);
  if (iCap >= 0 && args.includes('--fraco')) saida.capitulosPerfilAtrasado = capitulosMini(Number(args[iCap + 1]) || 40, undefined, { fraco: true });
  if (args.includes('--json')) console.log(JSON.stringify(saida, null, 2));
  else {
    const f = (n) => Number(n).toLocaleString('pt-BR');
    console.log('Conta do usuário (Brasinha Nv.340 T4 F1 x Brasinha inimigo Nv.340):');
    for (const v of ['v1', 'v2']) { const c = saida.contaDoUsuario[v]; console.log(` ${v}: ATQ ${f(c.brasinha[0])} VIDA ${f(c.brasinha[1])} DEF ${f(c.brasinha[2])} | inimigo ATQ ${f(c.inimigoBrasinhaNv340[0])} VIDA ${f(c.inimigoBrasinhaNv340[1])} DEF ${f(c.inimigoBrasinhaNv340[2])} | dano dado ${f(c.danoDado)} (${c.golpesParaDerrubar} golpes) | dano recebido ${f(c.danoRecebido)} (${c.golpesParaCair} golpes) | corte da DEF ${(c.corteDaDefesaDoInimigo * 100).toFixed(2)}%`); }
    console.log('\n| Nv | versão | Brasinha ATQ/VIDA/DEF | Tatuveludo inimigo ATQ/VIDA/DEF | dano Brasinha → inimigo | golpes p/ derrubar | dano inimigo → Brasinha | golpes p/ cair | corte DEF |');
    for (const l of saida.atributos) for (const v of ['v1', 'v2']) { const x = l[v]; console.log(`| ${l.nivel} | ${v} | ${x.brasinha.map(f).join(' / ')} | ${x.tatuveludoInimigo.map(f).join(' / ')} | ${f(x.danoBrasinhaNoInimigo)} | ${x.golpesParaDerrubar} | ${f(x.danoInimigoNaBrasinha)} | ${x.golpesParaCair} | ${(x.corteDefInimigo * 100).toFixed(1)}% |`); }
    if (saida.capitulos) { console.log('\n| Cap. | v1 fases 1-3 / 4-7 / 8-10 | v2 fases 1-3 / 4-7 / 8-10 |'); for (const r of saida.capitulos) console.log(`| ${r.capitulo} | ${Object.values(r.v1).join('% / ')}% | ${Object.values(r.v2).join('% / ')}% |`); }
  }
}
