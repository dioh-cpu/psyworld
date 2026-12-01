// Áudio separado dos vídeos. O dono da tela informa a área e o ciclo de vida.
import { ELEMENTOS } from '../core.js';

const DIRETORIO = '../../../assets/confusion/interface/idle-ambientes/';
const ALIASES = new Map([['normal', 'neutro'], ['diurno', 'luz'], ['noturno', 'trevas']]);
const IDS = new Set(ELEMENTOS);

export function caminhoAmbienteIdle(elemento) {
  if (typeof elemento !== 'string') return null;
  const id = elemento.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/^farm-/, '');
  const canonico = ALIASES.get(id) ?? id;
  return IDS.has(canonico) ? new URL(`${DIRETORIO}${canonico}.flac`, import.meta.url).href : null;
}

export function ambienteIdleMudo(save) {
  return save?.idle?.somAmbienteMudo === true;
}

/**
 * Monte em um contêiner de controles pertencente à tela de Idle.
 * Na seleção, passe o evento click original para ativarPorClique.
 * Para troca de área sem desmontar, chame definirElemento. Na saída, destruir.
 */
export function montarSomAmbienteIdle({
  raiz,
  elemento,
  obterSave,
  salvar,
  buscar = globalThis.fetch?.bind(globalThis),
  criarContexto = () => {
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    return Audio ? new Audio() : null;
  },
} = {}) {
  const doc = raiz?.ownerDocument;
  if (!doc || typeof obterSave !== 'function' || typeof salvar !== 'function') {
    throw new TypeError('Passe o contêiner de controles, obterSave e salvar.');
  }
  const botao = doc.createElement('button');
  botao.type = 'button';
  botao.className = 'cw-idle-ambiente';
  botao.setAttribute('aria-label', 'Silenciar som ambiente');
  raiz.append(botao);

  let url = caminhoAmbienteIdle(elemento), liberado = false, encerrado = false;
  let contexto = null, pedido = null, fonte = null;

  function pintarBotao() {
    const mudo = ambienteIdleMudo(obterSave());
    botao.setAttribute('aria-pressed', String(mudo));
    botao.textContent = mudo ? '🔇 Ambiente: mudo' : '🔊 Ambiente: ligado';
  }

  function parar() {
    pedido?.abort();
    pedido = null;
    if (!fonte) return;
    try { fonte.stop(); } catch { /* já parou */ }
    fonte.disconnect();
    fonte = null;
  }

  async function tocar() {
    if (encerrado || !liberado || !url || ambienteIdleMudo(obterSave()) || !buscar || fonte || pedido) return;
    const carga = new AbortController();
    const arquivo = url;
    pedido = carga;
    try {
      const audio = contexto ??= criarContexto();
      if (!audio) return;
      if (audio.state !== 'running') await audio.resume();
      if (carga.signal.aborted || audio.state !== 'running') return;
      const resposta = await buscar(arquivo, { signal: carga.signal });
      if (!resposta.ok || carga.signal.aborted) return;
      const bytes = await resposta.arrayBuffer();
      if (carga.signal.aborted) return;
      const buffer = await audio.decodeAudioData(bytes);
      if (carga.signal.aborted || pedido !== carga || encerrado || ambienteIdleMudo(obterSave())) return;
      const canal = audio.createBufferSource();
      canal.buffer = buffer;
      canal.loop = true;
      canal.connect(audio.destination);
      try { canal.start(); } catch (erro) { canal.disconnect(); throw erro; }
      fonte = canal;
    } catch { /* falta de áudio, bloqueio ou carga cancelada não interfere no Idle */ }
    finally { if (pedido === carga) pedido = null; }
  }

  function ativarPorClique(evento) {
    if (encerrado || evento?.type !== 'click' || evento.isTrusted !== true) return;
    liberado = true;
    void tocar();
  }

  function aoClicar(evento) {
    if (evento.target !== botao) ativarPorClique(evento);
  }

  function alternar(evento) {
    if (evento.isTrusted !== true) return;
    const save = obterSave();
    if (!save) return;
    save.idle ??= {};
    save.idle.somAmbienteMudo = !ambienteIdleMudo(save);
    pintarBotao();
    if (save.idle.somAmbienteMudo) parar();
    ativarPorClique(evento);
    salvar();
  }

  botao.addEventListener('click', alternar);
  raiz.addEventListener('click', aoClicar);
  pintarBotao();

  return {
    ativarPorClique,
    definirElemento(novoElemento) {
      if (encerrado) return;
      const proxima = caminhoAmbienteIdle(novoElemento);
      if (url === proxima) return;
      parar();
      url = proxima;
      void tocar();
    },
    destruir() {
      if (encerrado) return;
      encerrado = true;
      parar();
      botao.removeEventListener('click', alternar);
      raiz.removeEventListener('click', aoClicar);
      botao.remove();
      if (contexto && contexto.state !== 'closed') void contexto.close().catch(() => {});
      contexto = null;
    },
  };
}
