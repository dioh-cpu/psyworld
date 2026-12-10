// Abertura do Banner de Halloween: clipe do Abyssar (máscara, adaga e asas) em tela cheia
// assim que o banner abre. Toca uma vez por sessão; depois só pelo botão "Ver abertura". Um toque pula.
export const ABERTURA_BANNER_HW = {
  clip: '../../../assets/confusion/interface/eventos/halloween/abertura/abyssar-abertura-banner.mp4',
  duracaoMs: 10000,
  saidaMs: 600, // dissolve para o banner
  limiteMs: 11500, // trava de segurança: se o vídeo travar, o banner aparece mesmo assim
};

// Abertura aprovada: Nebulimperatriz no galho, vídeo horizontal completo.
export const ABERTURA_BANNER_NEBULIMPERATRIZ = {
  clip: new URL('../../../assets/confusion/interface/eventos/semanais/nebulimperatriz/abertura/nebulimperatriz-abertura-banner.mp4?v=galho-1', import.meta.url).href,
  rotulo: 'Abertura do Banner Semanal da Nebulimperatriz',
  duracaoMs: 10000,
  saidaMs: 600,
  limiteMs: 11500,
};

// Vídeo das 4 habilidades da Nebulimperatriz, feito pelo Cláudio (9:16,
// 1080×1920, 30,6 s, esquete 3D). A VERSÃO FINAL vem do João (melhora no
// Gemini) e o binário entra por upload, fora do git — enquanto o arquivo não
// existe no repo, tocarAberturaBanner resolve 'erro' e o botão mostra o aviso.
// NÃO usar o concat nebulimperatriz-4-habilidades.mp4 (55 s, 16:9); só fallback.
export const HABILIDADES_BANNER_NEBULIMPERATRIZ = {
  clip: new URL('../../../assets/confusion/interface/eventos/semanais/nebulimperatriz/abertura/nebulimperatriz-4-habilidades.mp4', import.meta.url).href,
  rotulo: 'Habilidades da Nebulimperatriz',
  duracaoMs: 30600,
  saidaMs: 600,
  limiteMs: 32000, // trava de segurança: se o vídeo travar, o banner aparece mesmo assim
};

// Decide se a abertura toca ao abrir o modal.
export function deveTocarAbertura({ aba, liberado, jaVista, rapido = false }) {
  return aba === 0 && Boolean(liberado) && !jaVista && !rapido;
}

let estilo = null;
function injetarEstilo() {
  if (estilo || typeof document === 'undefined') return;
  estilo = document.createElement('style');
  estilo.textContent = `
    #abertura-hw { position: fixed; inset: 0; z-index: 9999; background: #000; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .25s ease; cursor: pointer; }
    #abertura-hw.on { opacity: 1; }
    dialog#abertura-hw { width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; border: 0; padding: 0; }
    dialog#abertura-hw::backdrop { background: transparent; }
    #abertura-hw video { width: 100%; height: 100%; object-fit: contain; background: #000; }
    #abertura-hw .pular { position: absolute; right: max(14px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); background: rgba(20,10,28,.72); color: #fff7ed; border: 1px solid rgba(251,146,60,.55); border-radius: 999px; padding: 7px 14px; font: 600 13px system-ui, sans-serif; cursor: pointer; }
    #abertura-hw .som { position: absolute; left: max(14px, env(safe-area-inset-left)); bottom: max(14px, env(safe-area-inset-bottom)); background: rgba(20,10,28,.72); color: #fff7ed; border: 1px solid rgba(251,146,60,.4); border-radius: 999px; padding: 7px 12px; font: 600 13px system-ui, sans-serif; cursor: pointer; display: none; }
  `;
  document.head.append(estilo);
}

// Toca o clipe por cima de tudo e resolve quando termina, é pulado ou falha.
export function tocarAberturaBanner(cfg = ABERTURA_BANNER_HW, { focoAoFechar } = {}) {
  if (typeof document === 'undefined') return Promise.resolve('sem-dom');
  injetarEstilo();
  document.getElementById('abertura-hw')?.remove();
  const modal = typeof focoAoFechar === 'function' && typeof globalThis.HTMLDialogElement?.prototype?.showModal === 'function';
  const el = document.createElement(modal ? 'dialog' : 'div');
  el.id = 'abertura-hw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', cfg.rotulo || 'Abertura do Banner de Halloween');
  el.innerHTML = `<video playsinline preload="auto" src="${cfg.clip}"></video><button class="som" type="button">🔊 Ativar som</button><button class="pular" type="button">Pular ⏭</button>`;
  document.body.append(el);
  const v = el.querySelector('video'), som = el.querySelector('.som');
  return new Promise((resolve) => {
    let fim = false, trava = null;
    const sair = (motivo) => {
      if (fim) return; fim = true; clearTimeout(trava);
      el.classList.remove('on');
      setTimeout(() => {
        try { v.pause(); } catch { /* sem vídeo */ }
        if (modal && el.open) {
          el.close();
          const origem = focoAoFechar();
          if (origem?.getClientRects().length) origem.focus({ preventScroll: true });
        }
        el.remove(); resolve(motivo);
      }, motivo === 'pulou' ? 200 : cfg.saidaMs);
    };
    el.addEventListener('click', (e) => {
      if (e.target === som) {
        v.muted = false; som.style.display = 'none';
        if (modal) el.querySelector('.pular').focus({ preventScroll: true });
        v.play().catch(() => {}); return;
      }
      sair('pulou');
    });
    if (modal) {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          sair('pulou');
        } else if (e.key === 'Tab') {
          const botoes = [...el.querySelectorAll('button')].filter(b => b.getClientRects().length);
          const i = botoes.indexOf(document.activeElement);
          if (botoes.length && (i < 0 || (e.shiftKey ? i === 0 : i === botoes.length - 1))) {
            e.preventDefault();
            (e.shiftKey ? botoes.at(-1) : botoes[0]).focus({ preventScroll: true });
          }
        }
      });
      el.addEventListener('cancel', (e) => { e.preventDefault(); sair('pulou'); });
      el.showModal();
      el.querySelector('.pular').focus({ preventScroll: true });
    }
    v.addEventListener('ended', () => sair('terminou'));
    v.addEventListener('error', () => sair('erro'));
    v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime >= v.duration - cfg.saidaMs / 1000) el.classList.remove('on'); });
    trava = setTimeout(() => sair('trava'), cfg.limiteMs);
    requestAnimationFrame(() => el.classList.add('on'));
    // abrir o banner é um toque, então o som costuma ser liberado; se o navegador barrar, toca mudo e oferece o som
    v.play().catch(() => { v.muted = true; som.style.display = 'block'; return v.play(); }).catch(() => sair('erro'));
  });
}
