// Repetição automática compartilhada pelos modos que usam o resultado global.
// Mesmo comportamento da Campanha Mini: opt-in por luta, contagem de 3s no
// resultado da vitória, cancelamento por clique, Esc, Voltar ou saída da página.
import { fecharResultadoBatalha } from './regiao1-resultado-ui.js';

export const SEGUNDOS_REPETICAO_AUTO = 3;

/**
 * @param {object} cfg
 * @param {(save:object, contaUid:string|undefined) => boolean} cfg.podeContinuar
 * @param {(chave:string) => boolean} cfg.iniciar  inicia a mesma luta de novo; false = não iniciou
 * @param {() => void} [cfg.aoMudar] chamado quando o estado liga/desliga (para repintar botões externos)
 */
export function criarRepeticaoAuto({ podeContinuar, iniciar, aoMudar } = {}) {
  let atual = null; // { chave, save, contaUid }
  let limparControle = null;

  const preparada = (chave, save) => atual?.chave === chave && atual.save === save && atual.contaUid === save?.conta?.uid;
  function parar() {
    const tinha = Boolean(atual);
    atual = null;
    limparControle?.();
    if (tinha) aoMudar?.();
  }
  function preparar(chave, save) {
    if (!podeContinuar(save, save?.conta?.uid)) return false;
    atual = { chave, save, contaUid: save?.conta?.uid };
    aoMudar?.();
    return true;
  }
  function alternar(chave, save) {
    if (preparada(chave, save)) { parar(); return false; }
    return preparar(chave, save);
  }

  if (typeof document !== 'undefined') {
    globalThis.addEventListener?.('pagehide', parar);
  }

  /** Coloca o botão "Repetição automática" ao lado de Repetir no resultado. */
  function montarNoResultado(overlay, { chave, rotulo, save, suspenderAutoProxima }) {
    const repetirManual = overlay?.querySelector('[data-rb-rep]');
    if (!repetirManual) return null;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'rb-btn';
    botao.dataset.rbRepetirAuto = chave;
    const status = document.createElement('span');
    status.className = 'rb-chip';
    status.setAttribute('role', 'status');
    repetirManual.after(botao, status);
    let timer = null;
    let removeuParaRepetir = false;
    const pintar = (restante) => {
      const ativo = restante != null;
      botao.setAttribute('aria-pressed', String(ativo));
      botao.textContent = ativo ? 'Cancelar repetição' : 'Repetição automática';
      status.hidden = !ativo;
      status.textContent = ativo ? `Repetir ${rotulo} em ${restante}s` : '';
    };
    const pararLocal = () => {
      clearInterval(timer);
      timer = null;
      pintar();
    };
    const contaUid = save?.conta?.uid;
    const pode = () => overlay.isConnected && podeContinuar(save, contaUid);
    limparControle = pararLocal;
    function armar() {
      if (!pode()) { parar(); return; }
      suspenderAutoProxima?.();
      const mudou = !preparada(chave, save);
      atual = { chave, save, contaUid };
      if (mudou) aoMudar?.();
      const prazo = performance.now() + SEGUNDOS_REPETICAO_AUTO * 1000;
      pintar(SEGUNDOS_REPETICAO_AUTO);
      timer = setInterval(() => {
        if (!pode()) { parar(); return; }
        const segundos = Math.ceil((prazo - performance.now()) / 1000);
        if (segundos > 0) { pintar(segundos); return; }
        pararLocal();
        removeuParaRepetir = true;
        fecharResultadoBatalha();
        if (!iniciar(chave)) parar();
      }, 500);
    }
    botao.addEventListener('click', () => { if (timer) parar(); else armar(); });
    const teclado = (e) => {
      if (timer && e.key === 'Escape') { parar(); e.stopImmediatePropagation(); }
    };
    globalThis.addEventListener('keydown', teclado, true);
    const observarFechamento = new MutationObserver(() => {
      if (overlay.isConnected) return;
      observarFechamento.disconnect();
      globalThis.removeEventListener('keydown', teclado, true);
      pararLocal();
      if (limparControle === pararLocal) limparControle = null;
      // Fechar o resultado por Voltar/Equipe/Próxima desliga a repetição.
      if (!removeuParaRepetir && preparada(chave, save)) parar();
    });
    observarFechamento.observe(document.body, { childList: true });
    pintar();
    if (preparada(chave, save)) armar();
    return { armar, parar: pararLocal };
  }

  return { preparada, preparar, alternar, parar, montarNoResultado, get ativa() { return atual; } };
}
