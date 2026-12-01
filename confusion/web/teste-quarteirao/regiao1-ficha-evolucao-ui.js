import { LINHAGENS_HW, formaDoTier } from './regiao1-halloween-dados.js';
import { infoEvolucao } from './regiao1-halloween-regras.js';

export function modeloFormas(u, arv, evo, doces = 0) {
  const sazonal = u.tierHW && LINHAGENS_HW.find((linha) => linha.especie === u.especie);
  if (sazonal) {
    const atual = formaDoTier(u.tierHW);
    const passo = infoEvolucao(u);
    const mudaForma = Boolean(passo && passo.formaNova !== atual);
    const arteAtual = sazonal.arte[atual];
    const formas = sazonal.arte.map((arte, i) => ({
      especie: u.especie, arte: i === atual || (arte !== arteAtual && sazonal.arte.indexOf(arte) === i) ? arte : null,
      faixa: ['T1–T2', 'T3–T4', 'T5'][i],
    }));
    return { atual, formas, proxima: passo && mudaForma ? passo.formaNova : null,
      pode: Boolean(passo && doces >= passo.custo), passo, mudaForma, sazonal: true };
  }
  const formas = arv.formas.map((no, i) => ({
    especie: no.especie, arte: arv.formas.findIndex((f) => f.arte === no.arte) === i || no.atual ? no.arte : null,
    faixa: no.tierFixo ? `T${no.tierFixo}` : null,
  }));
  return { atual: arv.indiceAtual, formas, proxima: evo?.proximaFase ? evo.proximaFase - 1 : null,
    pode: Boolean(evo?.podeEvoluir), passo: null, sazonal: false };
}

export function renderTrilhaEvolucao({ u, arv, evo, doces, idx, esc, img, requisitosNormal }) {
  const m = modeloFormas(u, arv, evo, doces);
  return `<section class="cw-evo-trilha" aria-label="Formas e evolução">
    <h4>Formas e evolução</h4>
    <ol class="cw-evo-formas">${Array.from({length:3}, (_, i) => {
      const no = m.formas[i];
      const estado = !no ? 'indisponivel' : i === m.atual ? 'atual' : i < m.atual ? 'evoluida' :
        i === m.proxima && m.pode ? 'elegivel' : 'bloqueada';
      const rotulo = { indisponivel:'Indisponível', atual:'Atual', evoluida:'Já evoluída', elegivel:'Pronta para evoluir', bloqueada:'Bloqueada' }[estado];
      return `<li data-evo-estado="${estado}"${estado === 'atual' ? ' aria-current="step"' : ''}>
        <small>${i + 1}ª forma${no?.faixa ? ' · ' + esc(no.faixa) : ''}</small>
        <div class="cw-evo-arte">${no?.arte ? `<img src="${esc(img(no.arte))}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>Arte indisponível</span>` :
          `<span>${no ? 'Arte indisponível' : 'Sem forma cadastrada'}</span>`}</div>
        ${no ? `<strong>${esc(no.especie)}</strong>` : ''}<span class="cw-evo-estado">${rotulo}</span>
      </li>`;
    }).join('')}</ol>
    ${m.sazonal ? (m.passo ? `<div class="cw-evo-requisitos">
      <b>${m.mudaForma ? 'Próxima forma' : 'Próximo tier (mesma forma)'}: T${m.passo.para}</b>
      <p>Doces de Halloween: ${doces}/${m.passo.custo}</p>
      <button class="btn-pri" data-evo-sazonal="${idx}" ${m.pode ? '' : 'disabled'}>${m.mudaForma ? 'Evoluir' : 'Avançar tier'}</button>
    </div>` : '<p class="cw-evo-requisitos">Forma final alcançada.</p>') : requisitosNormal}
  </section>`;
}

export const CSS_FICHA_EVOLUCAO = `
#modal-exp:has(.cw-ficha-evo) > .exp-card { background:#0b1220 !important; border-image:none !important; box-shadow:none; }
#modal-exp:has(.cw-ficha-evo) > .exp-card::after { content:none !important; }
#modal-exp:has(.cw-ficha-evo) #exp-corpo { background:none !important; border-image:none !important; box-shadow:none !important; max-width:100%; }
#modal-exp:has(.cw-ficha-evo) #exp-corpo::before { content:none !important; }
#modal-exp:has(.cw-ficha-evo) .exp-abas { display:none; }
#modal-exp:has(.cw-ficha-evo) #exp-corpo[data-cw-scroll-hint]::after { content:none; }
#modal-exp #ficha-onirico.cw-ficha-evo { background:#111827; border:0 !important; box-shadow:none; border-image:none !important; animation:none; color:#f1f5f9; width:100%; box-sizing:border-box; }
#modal-exp #ficha-onirico.cw-ficha-evo::after { content:none !important; }
#modal-exp .cw-ficha-evo .card-on { padding:0 0 8px; background:none; border:0; box-shadow:none; min-width:0; }
#modal-exp .cw-evo-trilha { margin-block:8px 12px; }
#modal-exp .cw-evo-formas { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); list-style:none; padding:0; margin:6px 0; gap:clamp(4px,1vw,12px); }
#modal-exp .cw-evo-formas > li { display:flex; flex-direction:column; align-items:center; text-align:center; min-width:0; gap:3px; border:0; border-radius:7px; padding:5px 4px; background:#1d2738; overflow-wrap:anywhere; }
#modal-exp .cw-evo-formas > li[data-evo-estado="atual"] { background:#26384a; }
#modal-exp .cw-evo-formas > li[data-evo-estado="elegivel"] { background:#203829; }
#modal-exp .cw-evo-arte { display:grid; place-items:center; width:100%; height:clamp(64px,32dvh,220px); color:#cbd5e1; font-size:clamp(10px,1.4vw,15px); }
#modal-exp .cw-evo-arte img { width:100%; height:100%; max-height:clamp(64px,32dvh,220px); object-fit:contain; }
#modal-exp .cw-evo-formas li[data-evo-estado="bloqueada"] img { filter:grayscale(1) brightness(.7); }
#modal-exp .cw-evo-formas li[data-evo-estado="elegivel"] img { filter:drop-shadow(0 0 8px #86efac); animation:cw-evo-disponivel 1.8s ease-in-out infinite alternate; }
#modal-exp .cw-evo-estado { color:#dbe5f4; font-size:clamp(10px,1.4vw,14px); }
#modal-exp [data-evo-estado="elegivel"] .cw-evo-estado { color:#a7f3bb; font-weight:700; }
#modal-exp .cw-evo-requisitos { margin-top:8px; padding:7px 8px; background:#182234; border-radius:6px; }
#modal-exp .cw-evo-requisitos p { margin:3px 0 6px; }
@keyframes cw-evo-disponivel { to { filter:drop-shadow(0 0 16px #86efac); } }
@media (max-height:450px) and (orientation:landscape) {
  #modal-exp:has(.cw-ficha-evo) .modal-head { margin-bottom:3px; padding-block:2px; }
  #modal-exp .cw-evo-trilha { margin-top:4px; }
  #modal-exp .cw-evo-arte { height:clamp(58px,21dvh,89px); }
  #modal-exp .cw-evo-arte img { max-height:clamp(58px,21dvh,89px); }
}
@media (prefers-reduced-motion:reduce) { #modal-exp .cw-evo-formas li[data-evo-estado="elegivel"] img { animation:none; } }
`;
