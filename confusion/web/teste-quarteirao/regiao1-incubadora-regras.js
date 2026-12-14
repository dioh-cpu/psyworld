// Incubadora da Fazenda (Breed Machine): regras puras, sem DOM.
// Decisão do usuário (02/12/2026): até 4 ovos chocando ao mesmo tempo, upgrades abrem mais vagas;
// ovos T1/T2/T3/T4/T5 chocam em 5/10/20/25/50 minutos. Ovos de banner e de eventos chocam na hora.
import { avancarDiaria, garantirEstadoIdle, chocarOvo, mochilaOvosIdle } from './regiao1-idle.js';
import { tierDoOvo } from './regiao1-ovos-regras.js';
import { tierDe } from './regiao1-progressao.js';
import { fabEstado } from './regiao1-exp-regras.js';

export const INCUBADORA_CFG = Object.freeze({
  vagasBase: 4,
  // Upgrades em ouro (valores provisórios, a balancear): 5ª, 6ª, 7ª e 8ª vaga.
  custoUpgradeOuro: Object.freeze([50_000, 150_000, 400_000, 1_000_000]),
  // Alternativa à escolha do jogador: materiais da Fazenda (cabem na capacidade do estoque, 100–120).
  custoUpgradeMateriais: Object.freeze([
    Object.freeze({ fibra: 40, cristal: 40 }),
    Object.freeze({ fibra: 80, cristal: 80, mel: 40 }),
    Object.freeze({ fibra: 100, cristal: 100, mel: 80, leite: 80 }),
    Object.freeze({ fibra: 120, cristal: 120, mel: 100, leite: 100, ovos: 100 }),
  ]),
  minutosPorTier: Object.freeze({ 1: 5, 2: 10, 3: 20, 4: 25, 5: 50 }),
});

const MIN = 60_000;
export const LIMITE_HISTORICO_INCUBADORA = 100;

function ordenarHistorico(historico) {
  return historico.sort((a, b) => (Number(b?.quando) || 0) - (Number(a?.quando) || 0))
    .slice(0, LIMITE_HISTORICO_INCUBADORA);
}

function registrarNascimento(inc, resultado, quando) {
  const on = resultado?.onirico;
  if (!resultado?.ok || !on?.especie) return resultado;
  const registro = {
    especie: on.especie, tier: tierDe(on), nivel: on.nivel || 1, quando,
    brilhante: on.brilhante === true || on.shiny === true,
  };
  inc.historico = ordenarHistorico([registro, ...(Array.isArray(inc.historico) ? inc.historico : [])]);
  return resultado;
}
export { tierDoOvo };

// Ovos de banner e de eventos (Passe, temporada, Halloween e outros eventos) não passam pela Incubadora.
export function ovoChocaNaHora(ovo) {
  if (!ovo) return false;
  const tipo = String(ovo.tipo || ''), origem = String(ovo.origem || '');
  return Boolean(ovo.evento || ovo.temporada || ovo.banner) || tipo.startsWith('ovoT5')
    || origem.startsWith('passe') || origem.startsWith('banner') || origem.includes('halloween') || origem.startsWith('evento');
}

export const tempoChocarMs = (ovo, cfg = INCUBADORA_CFG) => (ovoChocaNaHora(ovo) ? 0 : (cfg.minutosPorTier[tierDoOvo(ovo)] ?? 10) * MIN);

export function incubadoraDe(save, cfg = INCUBADORA_CFG) {
  const idle = garantirEstadoIdle(save);
  const inc = idle.incubadora && typeof idle.incubadora === 'object' ? idle.incubadora : (idle.incubadora = {});
  inc.upgrades = Math.max(0, Math.min(cfg.custoUpgradeOuro.length, Math.floor(Number(inc.upgrades) || 0)));
  inc.chocando = Array.isArray(inc.chocando) ? inc.chocando.filter((x) => x && x.ovo) : [];
  return inc;
}

export const vagasIncubadora = (save, cfg = INCUBADORA_CFG) => cfg.vagasBase + incubadoraDe(save, cfg).upgrades;

export function estadoIncubadora(save, agoraMs = Date.now(), cfg = INCUBADORA_CFG) {
  const inc = incubadoraDe(save, cfg);
  const vagas = vagasIncubadora(save, cfg);
  const proximo = inc.upgrades < cfg.custoUpgradeOuro.length ? cfg.custoUpgradeOuro[inc.upgrades] : null;
  const proximoMat = inc.upgrades < cfg.custoUpgradeMateriais.length ? cfg.custoUpgradeMateriais[inc.upgrades] : null;
  return {
    vagas,
    livres: Math.max(0, vagas - inc.chocando.length),
    historico: ordenarHistorico(Array.isArray(inc.historico) ? [...inc.historico] : []),
    custoProximaVaga: proximo,
    custoProximaVagaMateriais: proximoMat,
    chocando: inc.chocando.map((x) => ({ ...x, restanteMs: Math.max(0, x.fim - agoraMs), pronto: agoraMs >= x.fim })),
  };
}

// Coloca o ovo `idx` da mochila na Incubadora. Ovo de banner/evento choca na hora, sem ocupar vaga.
export function incubarOvo(save, idx = 0, agoraMs = Date.now(), rng = Math.random, cfg = INCUBADORA_CFG) {
  const idle = garantirEstadoIdle(save, agoraMs);
  // N522 — mochila.ovos precisa ser array antes do splice: string corrompida
  // sobrevive ao || e lança; mochila não-objeto também é reconstruída.
  // Mesmo padrão de mochilaOvosIdle (PR #628) / mochilaOvos (N508).
  const ovos = mochilaOvosIdle(idle);
  if (!ovos[idx]) return { ok: false, motivo: 'Nenhum ovo na mochila.' };
  if (ovoChocaNaHora(ovos[idx])) {
    const ovo = ovos[idx];
    const inc = incubadoraDe(save, cfg);
    let resultado;
    try {
      resultado = chocarOvo(save, ovo, rng);
    } catch (e) {
      return { ok: false, naHora: true, motivo: e?.message || 'Não foi possível chocar o ovo.' };
    }
    if (resultado.ok) {
      ovos.splice(idx, 1);
      registrarNascimento(inc, resultado, agoraMs);
      avancarDiaria(idle, 'nascimento');
    }
    return { ...resultado, naHora: true };
  }
  const inc = incubadoraDe(save, cfg);
  if (inc.chocando.length >= vagasIncubadora(save, cfg)) return { ok: false, motivo: 'Todas as vagas da Incubadora estão ocupadas.' };
  const [ovo] = ovos.splice(idx, 1);
  const item = { ovo, inicio: agoraMs, fim: agoraMs + tempoChocarMs(ovo, cfg) };
  inc.chocando.push(item);
  return { ok: true, naHora: false, incubado: item };
}

// Preenche somente vagas livres e ignora ovos que exigem revelação individual.
export function incubarOvosComuns(save, agoraMs = Date.now(), cfg = INCUBADORA_CFG) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const ovos = mochilaOvosIdle(idle);
  let livres = estadoIncubadora(save, agoraMs, cfg).livres;
  if (!livres) return { ok: false, quantidade: 0, motivo: 'Todas as vagas da Incubadora estão ocupadas.' };
  let quantidade = 0;
  for (let idx = 0; idx < ovos.length && livres;) {
    if (!ovos[idx] || ovoChocaNaHora(ovos[idx])) { idx++; continue; }
    const r = incubarOvo(save, idx, agoraMs, Math.random, cfg);
    if (!r.ok) return { ok: quantidade > 0, quantidade, motivo: r.motivo };
    quantidade++;
    livres--;
  }
  return quantidade ? { ok: true, quantidade }
    : { ok: false, quantidade: 0, motivo: 'Nenhum ovo comum na mochila.' };
}

// Choca todos os ovos cujo tempo acabou. Devolve a lista de resultados (mesmo formato de chocarOvo).
export function chocarProntos(save, agoraMs = Date.now(), rng = Math.random, cfg = INCUBADORA_CFG) {
  const inc = incubadoraDe(save, cfg);
  const prontos = inc.chocando.filter((x) => agoraMs >= x.fim).sort((a, b) => a.fim - b.fim);
  const restantes = inc.chocando.filter((x) => agoraMs < x.fim);
  const resultados = [];
  // N452 — cada ovo só sai de `chocando` depois da sua eclosão retornar: se
  // uma eclosão lançar, ela volta para a fila (ainda pronta) e as demais seguem.
  for (const x of prontos) {
    try {
      resultados.push(registrarNascimento(inc, chocarOvo(save, x.ovo, rng), x.fim));
    } catch (e) {
      restantes.push(x);
      resultados.push({ ok: false, ovo: x.ovo, motivo: e?.message || String(e) });
    }
  }
  inc.chocando = restantes;
  const qtd = resultados.filter((r) => r.ok).length;
  if (qtd) avancarDiaria(garantirEstadoIdle(save, agoraMs), 'nascimento', qtd);
  return resultados;
}

// "Chocar todos" do menu de ovos: choca os prontos da Incubadora e os ovos
// que chocam na hora, e preenche as vagas livres com ovos comuns. Ovos com
// revelação individual (T5 do Passe/temporada) ficam na mochila para o toque
// um a um; ovo comum sem vaga também fica, sem perder nada.
export function chocarTodos(save, agoraMs = Date.now(), rng = Math.random, cfg = INCUBADORA_CFG) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const ovos = mochilaOvosIdle(idle);
  const chocados = chocarProntos(save, agoraMs, rng, cfg).filter((r) => r.ok);
  let pendentesRevelacao = 0;
  for (let idx = 0; idx < ovos.length;) {
    const ovo = ovos[idx];
    if (!ovo || !ovoChocaNaHora(ovo)) { idx++; continue; }
    if (ovo.tipo === 'ovoT5' || ovo.temporada) { pendentesRevelacao++; idx++; continue; }
    const r = incubarOvo(save, idx, agoraMs, rng, cfg);
    if (!r.ok) { idx++; continue; }
    chocados.push(r);
  }
  const lote = incubarOvosComuns(save, agoraMs, cfg);
  const incubados = lote.ok ? lote.quantidade : 0;
  const restantes = ovos.length;
  if (!chocados.length && !incubados) {
    const motivo = pendentesRevelacao
      ? 'Só há ovos de revelação individual: toque em cada um para chocar.'
      : restantes
        ? 'Incubadora cheia: aguarde uma vaga para chocar os ovos restantes.'
        : 'Nenhum ovo para chocar.';
    return { ok: false, chocados, incubados, restantes, pendentesRevelacao, motivo };
  }
  return { ok: true, chocados, incubados, restantes, pendentesRevelacao };
}

// Abre a próxima vaga pagando em ouro ou em materiais da Fazenda, à escolha do jogador.
// Nunca dinheiro real: monetização é só cosmética.
export function comprarVagaIncubadora(save, moeda = 'ouro', cfg = INCUBADORA_CFG) {
  const inc = incubadoraDe(save, cfg);
  if (inc.upgrades >= cfg.custoUpgradeOuro.length) return { ok: false, motivo: 'A Incubadora já tem o máximo de vagas.' };
  if (moeda === 'materiais') {
    const custo = cfg.custoUpgradeMateriais[inc.upgrades];
    const mats = fabEstado(save).materiais;
    const faltam = Object.entries(custo).filter(([k, q]) => (Number(mats[k]) || 0) < q);
    if (faltam.length) return { ok: false, motivo: `Faltam materiais: ${faltam.map(([k, q]) => `${q - (Number(mats[k]) || 0)} ${k}`).join(', ')}.`, custo, moeda };
    for (const [k, q] of Object.entries(custo)) mats[k] -= q;
    inc.upgrades += 1;
    return { ok: true, custo, moeda, vagas: vagasIncubadora(save, cfg) };
  }
  const custo = cfg.custoUpgradeOuro[inc.upgrades];
  const rec = save.recompensas || (save.recompensas = {});
  if ((Number(rec.gold) || 0) < custo) return { ok: false, motivo: `Precisa de ${custo.toLocaleString('pt-BR')} de ouro.`, custo, moeda: 'ouro' };
  rec.gold -= custo;
  inc.upgrades += 1;
  return { ok: true, custo, moeda: 'ouro', vagas: vagasIncubadora(save, cfg) };
}
