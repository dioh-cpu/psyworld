#!/usr/bin/env node
// Procura, por capítulo e faixa, o bônus dos inimigos (CALIBRACAO_CAPITULOS_2_12) que deixa o perfil
// "atrasado" nas metas oficiais (fases 1–3 95%, 4–7 85%, 8–9 70%, chefe 70%) no motor real da Mini v2.
//   node scripts/calibrar_capitulos_mini_v2.mjs [--lutas 24]
import * as M from '../confusion/web/teste-quarteirao/regiao1-estrategia-regras.js';
import * as P from '../confusion/web/teste-quarteirao/regiao1-progressao.js';
import * as CM from '../confusion/web/teste-quarteirao/regiao1-campanha-mini-regras.js';
import { criarEstadoDomadorBatalha } from '../confusion/web/teste-quarteirao/regiao1-domadores-regras.js';
import { PERFIS_CAPITULOS_2_12, FORMAS_INICIAIS } from '../tools/simular_iniciais_cap1.mjs';
import { aliadoMini, inimigoMini, usarVersao } from './simular_balanco_defesa.mjs';

usarVersao(2);
const args = process.argv.slice(2);
const N = Number(args[args.indexOf('--lutas') + 1]) || 24;
const FAIXAS = { inicio: [[1, 2, 3], 95], meio: [[4, 5, 6, 7], 85], fim: [[8, 9], 70], chefe: [[10], 70] };
const COEF = { hp: 1, atk: 0.85, def: 0.5 };

function vitorias(cap, fases, bNovo, chave) {
  const pfBase = PERFIS_CAPITULOS_2_12[cap];
  const pf = { ...pfBase, forma: Math.max(1, pfBase.forma - 1), tierIni: pfBase.tierIni - 1, est: Math.max(1, pfBase.est - 1), eq: pfBase.eq / 2, aliados: pfBase.aliados.map(([e, t, s]) => [e, Math.max(1, t - 1), Math.max(1, s - 1)]) };
  const inis = FORMAS_INICIAIS[pf.forma];
  const [a, b] = P.REGIOES[cap - 1];
  const bVelho = CM.CALIBRACAO_CAPITULOS_2_12[cap][chave];
  let w = 0, t = 0;
  for (const idx of fases) {
    const f = CM.FASES_CAMPANHA_POR_ID[`${cap}-${idx}`];
    const nv = Math.round(a + 3 + ((b - a - 1) * (idx - 1)) / 9);
    const nvAz = Math.round(pf.az[0] + ((pf.az[1] - pf.az[0]) * (idx - 1)) / 9);
    const equip = { vidaPct: pf.eq, ataquePct: pf.eq, defesaPct: pf.eq * 0.6, critico: pf.eq * 0.25 };
    for (let j = 0; j < inis.length; j++) for (let seed = 1; seed <= N; seed++) {
      const rng = M.criarRng(seed * 7919 + cap * 101 + idx);
      const al = [aliadoMini(inis[j], nv, { tier: pf.tierIni, estrelas: pf.est, formaFase: pf.forma, equip }),
        ...pf.aliados.map(([e, tt, s], k) => aliadoMini(e === inis[j] ? 'Noctarion' : e, Math.max(1, nv - 1 - Math.floor(k / 2)), { tier: tt, estrelas: s, equip, id: `a${k + 1}` }))];
      const ondas = f.ondas.map((o, oi) => o.map(([e, nvi, , op], ei) => {
        const esc = op?.chefe ? 0.65 : 1, bo = { ...(op?.bonus || {}) };
        for (const k of ['hp', 'atk', 'def']) bo[k] = Math.max(-0.5, (bo[k] || 0) + (bNovo - bVelho) * COEF[k] * esc);
        return inimigoMini(e, nvi, bo, `i${oi}_${ei}`, op?.forma);
      }));
      const dom = criarEstadoDomadorBatalha({ idle: { domadores: { equipado: 'azazel', colecao: { azazel: { nivel: nvAz, xp: 0 } } } } });
      const bat = M.criarBatalha(al, ondas[0], { ondas: ondas.slice(1), domador: dom, campanhaMini: true });
      for (let s = 0; s < 800 && !bat.fim; s++) M.executar(bat, M.decidir(bat, M.atorAtual(bat), rng), rng);
      t++; if (bat.fim === 'vitoria') w++;
    }
  }
  return 100 * w / t;
}

const novo = {};
for (let cap = 2; cap <= 12; cap++) {
  novo[cap] = {};
  for (const [chave, [fases, meta]] of Object.entries(FAIXAS)) {
    let lo = -0.5, hi = 6;
    for (let it = 0; it < 8; it++) { const mid = (lo + hi) / 2; if (vitorias(cap, fases, mid, chave) >= meta) lo = mid; else hi = mid; }
    novo[cap][chave] = Number(lo.toFixed(2));
  }
  console.error(cap, JSON.stringify(novo[cap]), 'antes', JSON.stringify(CM.CALIBRACAO_CAPITULOS_2_12[cap]));
}
console.log(JSON.stringify(novo));
