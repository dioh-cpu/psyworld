import { renderizarBannerReliquiasOuro, tratarCliqueBannerReliquiasOuro } from './regiao1-banner-reliquias-ouro-ui.js';
import { CALABOUCOS_CATALOGO, CALABOUCOS_POR_ID, calaboucosDe } from './regiao1-calaboucos-regras.js';
import { renderizarAltarAmetista, tratarCliqueAltarAmetista } from './regiao1-calaboucos-ui.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ESTILO = `
.rel-invocacao-dialog{box-sizing:border-box;width:min(760px,calc(100vw - 24px));max-height:90dvh;overflow:auto;background:#21152b;color:#fff2dc;border:1px solid #b39470;border-radius:14px;padding:0;font:14px/1.4 system-ui;overscroll-behavior:contain;color-scheme:dark}
.rel-invocacao-dialog::backdrop{background:#0d0815bb}
.rel-invocacao-dialog>header{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 10px;background:#2d1e39;border-bottom:1px solid #b3947066}
.rel-invocacao-dialog>header h2{font:700 clamp(17px,3vw,24px) Georgia,serif;margin:0;color:#ffddb0}
.rel-invocacao-dialog nav{display:flex;flex-wrap:wrap;gap:5px;padding:6px 10px}
.rel-invocacao-dialog button,.rel-invocacao-dialog select{min-height:38px;padding:4px 8px;border:1px solid #a78361;border-radius:7px;background:#30233e;color:inherit;cursor:pointer;font:inherit}
.rel-invocacao-dialog .btn-pri,.rel-invocacao-dialog [aria-pressed=true]{background:#f1c787;color:#22182c;font-weight:700}
.rel-invocacao-dialog button:disabled{cursor:not-allowed;opacity:.5}
.rel-invocacao-dialog [data-rel-invocar-corpo]{padding:0 10px 8px}
.rel-invocacao-dialog .rel-ouro-arte,.rel-invocacao-dialog .cal-altar-ametista-arte{height:clamp(82px,30dvh,242px)}
.rel-invocacao-dialog .cal-dg-loja{border:1px solid #a98bde;border-radius:10px;padding:8px;min-width:0}
.rel-invocacao-dialog .cal-dg-loja header,.rel-invocacao-dialog .cal-dg-revelacao,.rel-invocacao-dialog .cal-dg-compras{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.rel-invocacao-dialog .cal-dg-loja :is(h4,p){margin:4px 0}
.rel-invocacao-dialog .cal-dg-loja h4{color:#eddbff}
.rel-invocacao-dialog .cal-dg-revelacao{justify-content:start;background:#21182e;border:1px solid var(--cal-rar);border-radius:7px;padding:5px}
.rel-invocacao-dialog .cal-dg-revelacao img{width:44px;height:44px;object-fit:contain}
.rel-invocacao-dialog .cal-dg-revelacao small{display:block}
.rel-invocacao-dialog label{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:4px 0 8px}
.rel-invocacao-dialog select{max-width:100%}
`;

export function abrirInvocacoesReliquias({ save, salvar, mostrarToast, render, st, origem }) {
  if (document.querySelector('dialog[data-rel-invocacao][open]')) return;
  if (st.invocacaoSave !== save) { st.invocacaoSave = save; st.invocacao = {}; }
  const dados = (st.invocacao ||= {});
  const dlg = document.createElement('dialog');
  dlg.className = 'rel-invocacao-dialog';
  dlg.dataset.relInvocacao = '';
  dlg.setAttribute('aria-labelledby', 'rel-invocar-titulo');
  dlg.innerHTML = `<style>${ESTILO}</style><header><h2 id="rel-invocar-titulo">Invocar relíquias</h2><button type="button" data-rel-invocar-fechar autofocus>Fechar</button></header>
    <nav aria-label="Opções de invocação"><button type="button" data-rel-invocar-aba="ouro">Cofre de Topázio · Ouro</button><button type="button" data-rel-invocar-aba="moedas">Altar Ametista · Moedas de calabouço</button></nav>
    <div data-rel-invocar-corpo></div>`;
  const corpo = dlg.querySelector('[data-rel-invocar-corpo]');
  const atualizar = () => {
    dlg.querySelectorAll('[data-rel-invocar-aba]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.relInvocarAba === (dados.aba || 'ouro'))));
    if (dados.aba !== 'moedas') {
      corpo.innerHTML = renderizarBannerReliquiasOuro(save, dados);
    } else {
      const cal = CALABOUCOS_POR_ID[dados.calId] || CALABOUCOS_CATALOGO[0];
      corpo.innerHTML = `<strong>Saldo: ${calaboucosDe(save).moedas.toLocaleString('pt-BR')} moedas de calabouço</strong>
        <label>Local de origem <select data-rel-invocar-local aria-label="Local de origem da relíquia">
          ${CALABOUCOS_CATALOGO.map((local) => `<option value="${esc(local.id)}" ${local.id === cal.id ? 'selected' : ''}>${esc(local.nome)}</option>`).join('')}
        </select></label>${renderizarAltarAmetista(save, dados, cal)}`;
    }
  };
  const repintar = () => { render(false); atualizar(); };
  dlg.addEventListener('change', (e) => {
    if (!e.target.matches('[data-rel-invocar-local]') || !CALABOUCOS_POR_ID[e.target.value]) return;
    dados.calId = e.target.value;
    atualizar();
    dlg.querySelector('[data-rel-invocar-local]')?.focus({ preventScroll: true });
  });
  dlg.addEventListener('click', (e) => {
    const botao = e.target.closest?.('button');
    if (!botao || botao.disabled) return;
    const d = botao.dataset;
    if (d.relInvocarFechar !== undefined) { dlg.close(); return; }
    if (d.relInvocarAba) { dados.aba = d.relInvocarAba; atualizar(); return; }
    if ((window.regiao1?.save?.() || save) !== save) { dlg.close(); return; }
    if (tratarCliqueBannerReliquiasOuro(d, { save, salvar, mostrarToast, render: repintar, st: dados })) return;
    tratarCliqueAltarAmetista(d, { save, salvar, mostrarToast, st: dados,
      renderSelecao: (atributo, valor) => {
        repintar();
        const alvo = dlg.querySelector(`[${atributo}="${CSS.escape(valor)}"]`);
        if (atributo === 'data-cal-invocar' && (!alvo || alvo.disabled)) dlg.querySelector('[data-cal-saldo-altar]')?.focus();
        else alvo?.focus();
      },
      aoRevelar: () => dlg.querySelector('.cal-dg-revelacao')?.scrollIntoView({ block: 'nearest' }),
    });
  });
  // Deixa o navegador fechar só este diálogo, sem fechar a Bolsa por trás.
  dlg.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') event.stopPropagation();
  });
  dlg.addEventListener('close', () => {
    dlg.remove();
    (origem?.isConnected ? origem : document.querySelector('#modal-exp [data-rel-invocar-abrir]'))?.focus({ preventScroll: true });
  }, { once: true });
  atualizar();
  document.body.append(dlg);
  dlg.showModal();
}
