// Continuação serializável exclusiva das Idle Hunts. O motor de combate
// compartilhado continua processando cada ação/onda e seus pagamentos.
export const VERSAO_SESSAO_HUNT = 1;
export const PASSOS_HUNT_POR_LOTE = 120;

export function temSessaoHuntSalva(save) {
  const s = save?.idle?.huntSessao;
  return s?.versao === VERSAO_SESSAO_HUNT && s.contaUid === (save.conta?.uid ?? null)
    && typeof s.huntId === 'string' && s.huntId.startsWith('hunt:');
}

// Mesmo LCG de criarRng, expondo apenas o cursor para save/retomada.
export function criarRngHunt(sessao, campo, semente) {
  let estado = Number.isInteger(sessao[campo]) ? sessao[campo] >>> 0 : ((semente >>> 0) || 1);
  return () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    sessao[campo] = estado;
    return estado / 4294967296;
  };
}

export function fotografarCombateHunt(b) {
  const { endless: _endless, rngCampo: _rng, ordem, aliados, inimigos, esperaI, shiniesReais, log, evento: _evento, eventoDomador: _domadorFx, antes: _antes, ...resto } = b;
    // N382 — b.ordem acumula o caído substituído pelo reforço, mas ele já saiu
    // de inimigos/esperaI: fotografar o id órfão fazia restaurarCombateHunt
    // invalidar a sessão inteira (null) e a Hunt retomada era descartada.
    const presentes = new Set([...aliados, ...inimigos, ...esperaI].map(u => u.id));
  return JSON.parse(JSON.stringify({
    ...resto,
    ordem: ordem.filter(u => presentes.has(u.id)).map(u => u.id),
    aliados, inimigos, esperaI,
    shiniesReais,
    log: log.slice(-120),
  }, (k, v) => k === 'autoHabilidadesBloqueadas' && v instanceof Set ? [...v] : v));
}

export function restaurarCombateHunt(foto, endless) {
  if (!foto || !Array.isArray(foto.aliados) || !foto.aliados.length || foto.aliados.length > 4
    || !Array.isArray(foto.inimigos) || !Array.isArray(foto.esperaI) || !Array.isArray(foto.ordem)
    || !Array.isArray(foto.shiniesReais) || !Array.isArray(foto.fila)) return null;
// N326: elemento null/corrompido nos arrays lançava TypeError em u.id
  // (abaixo) em vez de invalidar o snapshot; quem chama já trata null.
  if ([...foto.aliados, ...foto.inimigos, ...foto.esperaI, ...foto.shiniesReais]
    .some(u => !u || typeof u !== 'object')) return null;
  const b = structuredClone(foto);
  const unidades = new Map([...b.aliados, ...b.inimigos, ...b.esperaI].map(u => [u.id, u]));
  if (unidades.size !== b.aliados.length + b.inimigos.length + b.esperaI.length
    || [...unidades.values()].some(u => !u.id || !Array.isArray(u.kit) || !Number.isFinite(u.hpMax))) return null;
    // N382 — snapshots antigos trazem o caído substituído em ordem; descartar
    // só o id órfão em vez de invalidar a sessão inteira.
  b.ordem = b.ordem.filter(id => unidades.has(id)).map(id => unidades.get(id));
  b.shiniesReais = b.shiniesReais.map(u => unidades.get(u.id) || u);
  for (const u of b.aliados) u.autoHabilidadesBloqueadas = new Set(u.autoHabilidadesBloqueadas || []);
  b.endless = endless;
  return b;
}

export function atualizarAtributosAliadoHunt(atual, novo) {
  if (!novo || novo.nivel === atual.nivel) return false;
  const hp = atual.hp, proporcao = Math.max(0, Math.min(1, hp / Math.max(1, atual.hpMax)));
  atual.nivel = novo.nivel;
  atual.hpMax = novo.hpMax;
  // Arredondar para baixo impede ganhar porcentagem de HP no level-up.
  atual.hp = hp > 0 ? Math.max(1, Math.floor(novo.hpMax * proporcao)) : 0;
  for (const k of ['atk', 'def', 'velocidadeNivel', 'velBonus', 'atkCodexMini', 'atkForMini', 'atkElementalMini']) {
    if (novo[k] == null) delete atual[k]; else atual[k] = novo[k];
  }
  return true;
}

export function avancarRelogioHunt(sessao, agora, processar, limite = PASSOS_HUNT_POR_LOTE) {
  const intervalo = 650 / ([1, 2, 3].includes(sessao.velocidade) ? sessao.velocidade : 1);
  let passos = 0, terminou = false;
  while (agora - sessao.marca >= intervalo && passos < limite) {
    sessao.marca += intervalo; // tempo da ação, não o instante em que o navegador voltou
    passos++;
    if (!processar()) { terminou = true; break; }
  }
  return { passos, pendente: !terminou && agora - sessao.marca >= intervalo };
}
