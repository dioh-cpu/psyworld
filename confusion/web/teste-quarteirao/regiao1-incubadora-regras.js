// Incubadora da Fazenda (Breed Machine): regras puras, sem DOM.
// Decisão do usuário (02/12/2026): até 4 ovos chocando ao mesmo tempo, upgrades abrem mais vagas;
// ovos T1/T2/T3/T4/T5 chocam em 5/10/20/25/50 minutos. Ovos de banner e de eventos chocam na hora.
import { garantirEstadoIdle, chocarOvo } from './regiao1-idle.js';

export const INCUBADORA_CFG = Object.freeze({
  vagasBase: 4,
  // Upgrades em ouro (valores provisórios, a balancear): 5ª, 6ª, 7ª e 8ª vaga.
  custoUpgradeOuro: Object.freeze([50_000, 150_000, 400_000, 1_000_000]),
  minutosPorTier: Object.freeze({ 1: 5, 2: 10, 3: 20, 4: 25, 5: 50 }),
});

const MIN = 60_000;
export const tierDoOvo = (ovo) => Math.max(1, Math.min(5, Math.floor(Number(ovo?.tier) || 2)));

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
  return {
    vagas,
    livres: Math.max(0, vagas - inc.chocando.length),
    custoProximaVaga: proximo,
    chocando: inc.chocando.map((x) => ({ ...x, restanteMs: Math.max(0, x.fim - agoraMs), pronto: agoraMs >= x.fim })),
  };
}

// Coloca o ovo `idx` da mochila na Incubadora. Ovo de banner/evento choca na hora, sem ocupar vaga.
export function incubarOvo(save, idx = 0, agoraMs = Date.now(), rng = Math.random, cfg = INCUBADORA_CFG) {
  const idle = garantirEstadoIdle(save);
  const ovos = idle.mochila.ovos || [];
  if (!ovos[idx]) return { ok: false, motivo: 'Nenhum ovo na mochila.' };
  if (ovoChocaNaHora(ovos[idx])) {
    const [ovo] = ovos.splice(idx, 1);
    return { ...chocarOvo(save, ovo, rng), naHora: true };
  }
  const inc = incubadoraDe(save, cfg);
  if (inc.chocando.length >= vagasIncubadora(save, cfg)) return { ok: false, motivo: 'Todas as vagas da Incubadora estão ocupadas.' };
  const [ovo] = ovos.splice(idx, 1);
  const item = { ovo, inicio: agoraMs, fim: agoraMs + tempoChocarMs(ovo, cfg) };
  inc.chocando.push(item);
  return { ok: true, naHora: false, incubado: item };
}

// Choca todos os ovos cujo tempo acabou. Devolve a lista de resultados (mesmo formato de chocarOvo).
export function chocarProntos(save, agoraMs = Date.now(), rng = Math.random, cfg = INCUBADORA_CFG) {
  const inc = incubadoraDe(save, cfg);
  const prontos = inc.chocando.filter((x) => agoraMs >= x.fim);
  inc.chocando = inc.chocando.filter((x) => agoraMs < x.fim);
  return prontos.map((x) => chocarOvo(save, x.ovo, rng));
}

// Abre a próxima vaga pagando em ouro do jogo (nunca dinheiro real: monetização é só cosmética).
export function comprarVagaIncubadora(save, cfg = INCUBADORA_CFG) {
  const inc = incubadoraDe(save, cfg);
  if (inc.upgrades >= cfg.custoUpgradeOuro.length) return { ok: false, motivo: 'A Incubadora já tem o máximo de vagas.' };
  const custo = cfg.custoUpgradeOuro[inc.upgrades];
  const rec = save.recompensas || (save.recompensas = {});
  if ((Number(rec.gold) || 0) < custo) return { ok: false, motivo: `Precisa de ${custo.toLocaleString('pt-BR')} de ouro.`, custo };
  rec.gold -= custo;
  inc.upgrades += 1;
  return { ok: true, custo, vagas: vagasIncubadora(save, cfg) };
}
