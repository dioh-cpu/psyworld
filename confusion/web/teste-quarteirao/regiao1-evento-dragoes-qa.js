import { DRAGOES_CAPITULOS, DRAGOES_FASES, tierChefeFaseDragoes } from './regiao1-evento-dragoes-regras.js';
import { NEBULIMPERATRIZ, NEBULIMPERATRIZ_ARTE } from './regiao1-banner-semanal-nebulimperatriz-dados.js';

const escapes = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const esc = valor => String(valor).replace(/[&<>"']/g, ch=>escapes[ch]);

export function modoEventosDragoesQA(busca, local = globalThis.location) {
  // A prévia só pode abrir na própria Lab ou em um servidor local de QA.
  const rota = '/confusion/web/teste-quarteirao/regiao1.html';
  const naLab = local?.origin === 'https://dioh-cpu.github.io' && local.pathname === '/psyworld' + rota;
  const emQA = ['localhost', '127.0.0.1'].includes(local?.hostname) &&
    [rota, '/psyworld' + rota].includes(local.pathname);
  if (!(naLab || emQA)) return false;
  const params = new URLSearchParams(busca);
  return params.get('testeLocal') === '1' && params.get('eventosDragoesQA') === '1';
}

const CSS = `
  #cw-eventos-dragoes{box-sizing:border-box;background:#171826;color:#f7f1e7;border:1px solid #b29d7c;border-radius:14px;width:min(1020px,96vw);max-height:94dvh;padding:0;overflow:auto}
  #cw-eventos-dragoes::backdrop{background:#080810c7}
  #cw-eventos-dragoes header,#cw-eventos-dragoes nav{padding:8px 14px;display:flex;gap:8px;align-items:center;justify-content:space-between}
  #cw-eventos-dragoes h2,#cw-eventos-dragoes h3,#cw-eventos-dragoes p{margin:0}
  #cw-eventos-dragoes button{min-height:44px;padding:5px 10px;color:#f7f1e7;background:#302943;border:1px solid #a48fab;border-radius:8px;cursor:pointer}
  #cw-eventos-dragoes button:focus-visible{outline:2px solid #f6dbad;outline-offset:1px}
  #cw-eventos-dragoes button[aria-pressed=true]{background:#e7c893;color:#1a1425;font-weight:800}
  #cw-eventos-dragoes .ev-miolo{display:grid;grid-template-columns:minmax(100px,.64fr) minmax(200px,1.15fr) minmax(200px,1.5fr);min-height:min(55vh,470px);gap:8px;padding:0 12px 12px}
  #cw-eventos-dragoes .ev-capitulos,#cw-eventos-dragoes .ev-fases{min-width:0;min-height:0;padding:7px;background:#161323}
  #cw-eventos-dragoes .ev-capitulos{display:grid;align-content:start;gap:5px}
  #cw-eventos-dragoes .ev-fases ol{list-style:none;margin:5px 0 0;padding:0;display:grid;gap:4px}
  #cw-eventos-dragoes .ev-fases li{display:flex;justify-content:space-between;gap:6px;padding:4px 6px;background:#29233b;border-radius:4px}
  #cw-eventos-dragoes .ev-palco{position:relative;min-height:160px;margin:0;isolation:isolate;display:grid;align-items:end;overflow:hidden;border-radius:8px;background:radial-gradient(ellipse at 40% 38%,#62507d,#222139)}
  #cw-eventos-dragoes .ev-palco img{position:absolute;width:100%;height:100%;object-fit:contain}
  #cw-eventos-dragoes .ev-cenario{inset:0;object-fit:cover!important;object-position:62% center}
  #cw-eventos-dragoes .ev-personagem{inset:3% 4% 23%;width:92%!important;height:74%!important;filter:drop-shadow(0 6px 10px #150d28bf)}
  #cw-eventos-dragoes .ev-palco figcaption{z-index:1;padding:10px;background:#110e20e8}
  #cw-eventos-dragoes .ev-rotulo{font-size:.8em;text-transform:uppercase;color:#e9ca9b}
  #cw-eventos-dragoes .ev-nota{padding:0 14px 8px;color:#eed9b7;line-height:1.35}
  #cw-eventos-dragoes .ev-legado{justify-content:flex-start;flex-wrap:wrap}
  @media (max-width:650px){#cw-eventos-dragoes .ev-miolo{grid-template-columns:minmax(64px,.65fr) minmax(120px,1.14fr) minmax(123px,1.3fr);gap:4px;padding:0 6px 6px}}
  @media (orientation:portrait) and (max-width:450px){#cw-eventos-dragoes .ev-miolo{grid-template-columns:minmax(82px,.65fr) minmax(135px,1.15fr)} #cw-eventos-dragoes .ev-palco{grid-column:1/-1}}
`;

const cenario = '../../../assets/confusion/interface/eventos/dragoes/nebulimperatriz-santuario-lunar.webp';
const retrato = '../../../' + NEBULIMPERATRIZ_ARTE.transparente;
export function renderEventosDragoesQA({ capitulo = 1, temHalloween = false } = {}) {
  const cap = Number.isInteger(capitulo) && capitulo >= 1 && capitulo <= DRAGOES_CAPITULOS ? capitulo : 1;
  const fases = Array.from({length: DRAGOES_FASES}, (_, i) =>
    '<li><span>Fase ' + (i+1) + '</span><b>Chefe T' + tierChefeFaseDragoes(i+1) + '</b></li>').join('');
  const capitulos = Array.from({length: DRAGOES_CAPITULOS}, (_, i) =>
    '<button type="button" data-ev-cap="' + (i+1) + '" aria-pressed="' + (i+1 === cap) + '">Semana ' + (i+1) + '</button>').join('');
  return `<header><div><p class="ev-rotulo">Prévia de desenvolvimento</p><h2 id="cw-eventos-dragoes-titulo">Eventos · Dragões</h2></div><button data-ev-sair aria-label="Fechar Eventos" type="button">✕</button></header>
  <p class="ev-nota">Combates indisponíveis nesta prévia. Calendário e chefes aguardam definição.</p>
  <div class="ev-miolo">
    <nav class="ev-capitulos" aria-label="Capítulos do evento">${capitulos}</nav>
    <section class="ev-fases" aria-label="Fases previstas"><h3>Capítulo ${cap} · 11 fases</h3><p>Os mesmos 5 dragões, de T1 a T5, voltam toda semana. Só o exclusivo T6 da final muda.</p><ol>${fases}<li><span>Fase 11 · final</span><b>Exclusivo T6</b></li></ol><p>3★: 2 tickets semanais por fase, uma única vez. A fase 11 abre com 3★ nas 10 fases deste capítulo e vale 10 tickets na primeira conclusão com 3★.</p></section>
    <figure class="ev-palco"><img class="ev-cenario" alt="" src="${esc(cenario)}"><img class="ev-personagem" alt="" src="${esc(retrato)}"><figcaption><p class="ev-rotulo">Destaque atual do Semanal</p><h3>${esc(NEBULIMPERATRIZ)}</h3></figcaption></figure>
  </div>
  <nav class="ev-legado" aria-label="Outros eventos">${temHalloween ? '<button type="button" data-ev-halloween>Halloween</button>' : ''}<button type="button" data-ev-passe>Passe</button></nav>`;
}

export function abrirEventosDragoesQA({ temHalloween, abrirHalloween, abrirPasse, devolverFoco } = {}) {
  const id = 'cw-eventos-dragoes';
  if (typeof document === 'undefined') return false;
  const anterior = document.getElementById(id);
  if (anterior?.open) return true;
  
  let navegou = false;
  const foco = document.activeElement;
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return false;
  dialog.id = id;
  dialog.setAttribute('aria-labelledby', id + '-titulo');
  if (!document.getElementById(id + '-css')) {
    const style = document.createElement('style');
    style.id = id + '-css';
    style.textContent = CSS;
    document.head.append(style);
  }
  function render(capitulo) { dialog.innerHTML = renderEventosDragoesQA({capitulo,temHalloween}); }
  dialog.addEventListener('click', e=>{
    const b = e.target.closest?.('button');
    if (!b) return;
    if (b.dataset.evCap) {
      const cap = Number(b.dataset.evCap);
      render(cap);
      dialog.querySelector('[data-ev-cap="' + cap + '"]')?.focus({ preventScroll:true });
      return;
    }
    if (b.hasAttribute('data-ev-sair')) { dialog.close(); return; }
    if (b.hasAttribute('data-ev-halloween')) { navegou = true; dialog.close(); abrirHalloween?.(); return; }
    if (b.hasAttribute('data-ev-passe')) { navegou = true; dialog.close(); abrirPasse?.(); }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (navegou) return;
    const origem = devolverFoco ? devolverFoco() : foco;
    if (origem?.getClientRects().length) origem.focus({ preventScroll: true });
  }, { once: true });
  render(1);
  document.body.append(dialog);
  dialog.showModal();
  return true;
}
