// Telemetria de teste ao vivo do Confusion Waves (space "Testar Jogo").
// Liga SOMENTE com ?telemetria=1 na URL. Sem ele, este módulo não faz nada:
// nenhum listener, nenhuma escrita, nenhum envio. Não muda gameplay,
// balanceamento, arte ou save. Reversão: reverter o PR na lab.
// Método documentado na skill telemetria-jogo-ao-vivo.

export const ORIGEM = 'cw-telemetria';
export const CHAVE_BUFFER = 'cw-telemetria-buffer-v1';
export const MAX_EVENTOS = 500;
export const JANELA_DEDUP_MS = 60_000;

const RE_SISTEMA_ANTIGO = /campanha|npc|sanidade|reino|her[óo]i|vil[ãa]o|nebulimperatriz/i;
const RE_ESTADO_INVALIDO = /\bNaN\b|undefined/;

// Só liga com ?telemetria=1. ?testeLocal=1 sozinho NÃO liga.
export function deveAtivar(search) {
  try {
    return new URLSearchParams(search || '').get('telemetria') === '1';
  } catch (_) {
    return false;
  }
}

export function ehSistemaAntigo(texto) {
  return RE_SISTEMA_ANTIGO.test(String(texto || ''));
}

export function temEstadoInvalido(texto) {
  return RE_ESTADO_INVALIDO.test(String(texto || ''));
}

// Rótulo legível de um botão/elemento clicável, para o log.
export function rotuloBotao(el) {
  if (!el) return '';
  const texto = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
  const rotulo = texto || el.getAttribute?.('aria-label') || el.getAttribute?.('title') || '';
  const id = el.id ? `#${el.id}` : '';
  if (rotulo) return rotulo.slice(0, 80);
  return id;
}

// Escolhe a tela atual entre candidatos visíveis (primeiro da lista vence).
export function escolherTela(candidatos) {
  for (const c of candidatos || []) {
    if (c && c.visivel) return c.nome;
  }
  return 'jogo';
}

// Visibilidade real (offsetParent falha em position:fixed, como o canvas #cena).
export function elementoVisivel(el, estilo) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return false;
  const r = el.getBoundingClientRect();
  if (!r || (r.width === 0 && r.height === 0)) return false;
  const cs = estilo || {};
  return cs.display !== 'none' && cs.visibility !== 'hidden';
}

export function criarEvento(tipo, detalhe, tela, inicioMs, agoraMs) {
  const agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
  const texto = JSON.stringify(detalhe || {});
  return {
    origem: ORIGEM,
    tipo,
    ts: new Date(agora).toISOString(),
    t: agora - (inicioMs || agora),
    tela: tela || 'jogo',
    detalhe: detalhe || {},
    sistemaAntigo: ehSistemaAntigo(`${tela || ''} ${texto}`),
  };
}

// Buffer FIFO com teto (puro, sem DOM).
export function criarBuffer(max = MAX_EVENTOS) {
  const itens = [];
  return {
    push(ev) {
      itens.push(ev);
      while (itens.length > max) itens.shift();
      return itens.length;
    },
    todos() {
      return itens.slice();
    },
    tamanho() {
      return itens.length;
    },
    limpar() {
      itens.length = 0;
    },
  };
}

// Dedup por chave dentro de uma janela (puro).
export function criarDedup(janelaMs = JANELA_DEDUP_MS) {
  const vistos = new Map();
  return {
    jaVisto(chave, agoraMs) {
      const agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
      const ultimo = vistos.get(chave);
      if (ultimo !== undefined && agora - ultimo < janelaMs) return true;
      vistos.set(chave, agora);
      return false;
    },
  };
}

function criarIdSessao() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch (_) { /* cai para o fallback */ }
  return `sessao-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// Liga a telemetria no navegador. `win` e `doc` são injetáveis (testes).
export function iniciarTelemetria(win, doc) {
  const inicioMs = Date.now();
  const sessao = criarIdSessao();
  const buffer = criarBuffer();
  const dedup = criarDedup();
  let telaAtual = 'jogo';
  let totalEventos = 0;
  let salvarPendente = false;

  function persistir() {
    salvarPendente = false;
    try {
      win.localStorage?.setItem(CHAVE_BUFFER, JSON.stringify({ sessao, eventos: buffer.todos() }));
    } catch (_) { /* armazenamento cheio/bloqueado: o buffer em memória continua */ }
  }

  function agendarPersistir() {
    if (salvarPendente) return;
    salvarPendente = true;
    win.setTimeout(persistir, 1000);
  }

  function emitir(tipo, detalhe, chaveDedup) {
    if (chaveDedup && dedup.jaVisto(`${tipo}:${chaveDedup}`)) return null;
    const ev = criarEvento(tipo, detalhe, telaAtual, inicioMs);
    ev.sessao = sessao;
    buffer.push(ev);
    totalEventos += 1;
    agendarPersistir();
    try {
      win.parent?.postMessage(ev, '*');
    } catch (_) { /* sem pai (aba solta): o buffer local continua */ }
    return ev;
  }

  function detectarTela() {
    const cs = (el) => {
      try { return win.getComputedStyle(el); } catch (_) { return {}; }
    };
    const candidatos = [];
    const modal = doc.querySelector('#modal-exp');
    if (modal) {
      candidatos.push({
        nome: `modal:${modal.getAttribute?.('data-tela') || 'exp'}`,
        visivel: elementoVisivel(modal, cs(modal)),
      });
    }
    for (const el of doc.querySelectorAll('[id^="m-"]')) {
      candidatos.push({ nome: el.id, visivel: elementoVisivel(el, cs(el)) });
    }
    const bat = doc.querySelector('#bat-acoes') || doc.querySelector('#bat-log');
    if (bat) candidatos.push({ nome: 'batalha', visivel: elementoVisivel(bat, cs(bat)) });
    const cena = doc.querySelector('#cena');
    if (cena) candidatos.push({ nome: 'mapa', visivel: elementoVisivel(cena, cs(cena)) });
    const nova = escolherTela(candidatos);
    if (nova !== telaAtual) {
      telaAtual = nova;
      emitir('tela', { tela: nova });
    }
    return telaAtual;
  }

  let telaTimer = 0;
  function agendarDeteccaoTela() {
    if (telaTimer) return;
    telaTimer = win.setTimeout(() => {
      telaTimer = 0;
      detectarTela();
    }, 300);
  }

  // 1) Erros de console / exceções (instalar o quanto antes).
  const erroOriginal = win.console?.error?.bind(win.console);
  win.addEventListener('error', (e) => {
    const alvo = e?.target;
    if (alvo && alvo !== win && (alvo.tagName || alvo.src || alvo.href)) {
      emitir('asset404', {
        url: alvo.src || alvo.href || '',
        tag: String(alvo.tagName || '').toLowerCase(),
      }, `asset:${alvo.src || alvo.href || ''}`);
      return;
    }
    emitir('erro', {
      mensagem: String(e?.message || 'erro desconhecido').slice(0, 500),
      arquivo: e?.filename || '',
      linha: e?.lineno || 0,
      coluna: e?.colno || 0,
      stack: (e?.error?.stack || '').slice(0, 1000),
    }, `erro:${e?.filename || ''}:${e?.lineno || 0}:${e?.message || ''}`);
  }, true);

  win.addEventListener('unhandledrejection', (e) => {
    const razao = e?.reason;
    emitir('erro', {
      mensagem: String(razao?.message || razao || 'promise rejeitada').slice(0, 500),
      stack: (razao?.stack || '').slice(0, 1000),
      origem: 'unhandledrejection',
    }, `rejeicao:${String(razao?.message || razao || '').slice(0, 120)}`);
  });

  if (win.console && typeof win.console.error === 'function') {
    win.console.error = (...args) => {
      try {
        const texto = args.map((a) => (a instanceof Error ? `${a.message}\n${a.stack || ''}` : String(a))).join(' ').slice(0, 500);
        emitir('erro', { mensagem: texto, origem: 'console.error' }, `console:${texto.slice(0, 120)}`);
      } catch (_) { /* nunca quebrar o console do jogo */ }
      erroOriginal?.(...args);
    };
  }

  // 2) Assets 404 que escaparem do listener de captura.
  try {
    const obs = new win.PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries()) {
        if (typeof entrada.responseStatus === 'number' && entrada.responseStatus >= 400) {
          emitir('asset404', { url: entrada.name || '', status: entrada.responseStatus }, `asset:${entrada.name || ''}`);
        }
      }
    });
    obs.observe({ type: 'resource', buffered: true });
  } catch (_) { /* PerformanceObserver indisponível: o listener de captura cobre */ }

  // 3) Cliques em botões (fase de captura, com rótulo).
  doc.addEventListener('click', (e) => {
    const alvo = e?.target?.closest?.('button, a, [role="button"], [data-acao]');
    if (!alvo) return;
    const rotulo = rotuloBotao(alvo);
    if (!rotulo) return;
    emitir('clique', { rotulo, id: alvo.id || '', tag: String(alvo.tagName || '').toLowerCase() });
    agendarDeteccaoTela();
  }, true);

  // 4) Ações de batalha via #bat-log (o log de batalha do jogo).
  const batLog = doc.querySelector('#bat-log');
  if (batLog && typeof win.MutationObserver === 'function') {
    new win.MutationObserver((mutacoes) => {
      for (const m of mutacoes) {
        for (const no of m.addedNodes || []) {
          const texto = (no.textContent || '').trim();
          if (texto) emitir('batalha', { linha: texto.slice(0, 500) });
        }
      }
    }).observe(batLog, { childList: true, subtree: true });
  }

  // 5) Troca de tela (observa o DOM, debounced).
  if (typeof win.MutationObserver === 'function') {
    new win.MutationObserver(agendarDeteccaoTela).observe(doc.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'hidden', 'style'],
    });
  }

  // 6) Estado inválido no HUD (NaN/undefined), verificado a cada 2 s.
  const vistosInvalidos = new Set();
  const checarEstado = () => {
    const hud = doc.querySelector('#hud');
    const texto = hud?.textContent || '';
    if (temEstadoInvalido(texto)) {
      const trecho = texto.match(/.{0,40}(NaN|undefined).{0,40}/s)?.[0]?.trim() || 'HUD';
      if (!vistosInvalidos.has(trecho)) {
        vistosInvalidos.add(trecho);
        emitir('estado_invalido', { trecho: trecho.slice(0, 200), onde: 'HUD' });
      }
    }
  };
  const estadoTimer = win.setInterval(checarEstado, 2000);

  // 7) FPS baixo (só alerta) + heartbeat a cada 60 s.
  let quadros = 0;
  let ultimoFps = Date.now();
  const contarQuadro = () => {
    quadros += 1;
    const agora = Date.now();
    if (agora - ultimoFps >= 1000) {
      const fps = Math.round((quadros * 1000) / (agora - ultimoFps));
      quadros = 0;
      ultimoFps = agora;
      if (fps > 0 && fps < 20) emitir('fps_baixo', { fps });
    }
    win.requestAnimationFrame(contarQuadro);
  };
  if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(contarQuadro);
  const heartbeatTimer = win.setInterval(() => {
    emitir('heartbeat', { eventos: totalEventos, tela: telaAtual });
  }, 60_000);

  // 8) Falhas nativas: perda de contexto WebGL e ReportingObserver.
  const cena = doc.querySelector('#cena');
  cena?.addEventListener?.('webglcontextlost', (e) => {
    try { e.preventDefault(); } catch (_) { /* noop */ }
    emitir('contexto_perdido', { onde: 'canvas #cena' });
  });
  try {
    if (typeof win.ReportingObserver === 'function') {
      new win.ReportingObserver((lista) => {
        for (const rel of lista.getEntries()) {
          emitir('erro', { mensagem: String(rel.body?.message || rel.type || 'relato do navegador'), origem: 'ReportingObserver', tipoRelato: rel.type || '' });
        }
      }, { types: ['crash', 'deprecation', 'intervention'], buffered: true }).observe();
    }
  } catch (_) { /* ReportingObserver indisponível */ }

  // 9) Responde ping do painel (space Testar Jogo) — prova de conexão.
  win.addEventListener('message', (e) => {
    if (e?.data?.tipo === 'cw-telemetria-ping') {
      try {
        e.source?.postMessage({ origem: ORIGEM, tipo: 'cw-telemetria-pong', sessao, tela: telaAtual, eventos: totalEventos }, e.origin || '*');
      } catch (_) { /* noop */ }
    }
  });

  // 10) Sessão: início agora, fim em beforeunload (flush do buffer).
  emitir('sessao_inicio', {
    url: win.location?.href || '',
    viewport: `${win.innerWidth || 0}x${win.innerHeight || 0}`,
    userAgent: win.navigator?.userAgent || '',
  });
  detectarTela();
  win.addEventListener('beforeunload', () => {
    emitir('sessao_fim', { eventos: totalEventos });
    persistir();
  });

  return {
    sessao,
    buffer,
    emitir,
    detectarTela,
    parar() {
      win.clearInterval?.(estadoTimer);
      win.clearInterval?.(heartbeatTimer);
      persistir();
    },
  };
}

// Auto-início no navegador (nunca em Node/testes, onde window não existe).
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  try {
    if (deveAtivar(window.location?.search || '')) {
      window.cwTelemetria = iniciarTelemetria(window, document);
    }
  } catch (_) {
    // Telemetria nunca pode quebrar o jogo: falha silenciosa.
  }
}
