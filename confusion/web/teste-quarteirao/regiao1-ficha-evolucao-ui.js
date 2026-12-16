import { LINHAGENS_HW, formaDoTier } from './regiao1-halloween-dados.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';

export function modeloFormas(u, arv, evo) {
  const sazonal = u.tierHW && LINHAGENS_HW.find((linha) => linha.especie === u.especie);
  if (sazonal) {
    const atual = formaDoTier(u.tierHW);
    const arteAtual = sazonal.arte[atual];
    const formas = sazonal.arte.map((arte, i) => ({
      especie: u.especie, arte: i === atual || (arte !== arteAtual && sazonal.arte.indexOf(arte) === i) ? arte : null,
    }));
    return { atual, formas, proxima:null, pode:false, sazonal:true };
  }
  const formas = arv.formas.map((no, i) => ({
    especie: no.especie, arte: arv.formas.findIndex((f) => f.arte === no.arte) === i || no.atual ? no.arte : null,
  }));
  return { atual: arv.indiceAtual, formas, proxima: evo?.proximaFase ? evo.proximaFase - 1 : null,
    pode: Boolean(evo?.podeEvoluir), sazonal: false };
}

const TONALIDADES_ESSENCIA = Object.freeze({
  ignea: '#ff9969', mares: '#73d5f1', verde: '#8cda9f', mineral: '#dfbb98', solar: '#ffd477',
  sombria: '#c39ded', glacial: '#9de4fb', draconica: '#ff9fac', arcana: '#efadf8',
});
const ARTES_ESSENCIA = 'assets/confusion/interface/feedback-rodada/icones-loot';
export function renderEssenciasEvolucao(evo, esc, img) {
  if (!evo?.custoEssencias) return '';
  const cor = TONALIDADES_ESSENCIA[evo.parEssencia] || '#a7c9eb';
  const itens = [['menor', 'Menor'], ['media', 'Média'], ['maior', 'Maior']]
    .filter(([id]) => evo.custoEssencias[id] > 0).map(([id, rotulo]) => {
      const precisa = evo.custoEssencias[id], tem = evo.saldoEssencias?.[id] || 0;
      return `<li class="cw-evo-essencia" data-porte="${id}" data-suficiente="${tem >= precisa}">
        <span class="cw-evo-essencia-icone"><img src="${esc(img(`${ARTES_ESSENCIA}/essencia-${id}.png`))}" alt=""></span>
        <span><small>${esc(evo.essenciaNome)}</small><b>${rotulo}</b></span>
        <strong>${tem}/${precisa}</strong>
      </li>`;
    }).join('');
  return itens ? `<ul class="cw-evo-essencias" aria-label="Essências necessárias" style="--cw-evo-essencia-cor:${cor}">${itens}</ul>` : '';
}

export function renderTrilhaEvolucao({ u, arv, evo, esc, img, requisitosNormal, acoesFicha = '', arteAtual = null }) {
  const m = modeloFormas(u, arv, evo);
  return `<section class="cw-evo-trilha" aria-label="Formas e evolução">
    <h4>Formas e evolução</h4><p class="cw-evo-nota">O tier de origem não muda. As estrelas podem subir.</p>
    <ol class="cw-evo-formas">${Array.from({length:3}, (_, i) => {
      const no = m.formas[i];
      const estado = !no ? 'indisponivel' : i === m.atual ? 'atual' : m.sazonal ? (no.arte ? 'distinta' : 'indisponivel') : i < m.atual ? 'evoluida' :
        i === m.proxima && m.pode ? 'elegivel' : 'bloqueada';
      const rotulo = { indisponivel:'Indisponível', atual:'Atual', distinta:'Forma distinta · desbloqueio indisponível', evoluida:'Já evoluída', elegivel:'Pronta para evoluir', bloqueada:'Bloqueada' }[estado];
      const arte = estado === 'atual' && arteAtual ? arteAtual : no?.arte;
      // Shiny sem arte própria (ex.: Nebulimperatriz) recebe o filtro brilhante;
      // a forma atual do inicial F1 shiny já usa a arte shiny própria, sem filtro por cima.
      const filtro = (u?.shiny === true || u?.brilhante === true) && !(estado === 'atual' && shinyInicialComArtePropria(u))
        ? attrsBrilhante({ especie: no?.especie || u.especie, shiny: true }) : '';
      return `<li data-evo-estado="${estado}"${estado === 'atual' ? ' aria-current="step"' : ''}>
        <small>${i + 1}ª forma</small>
        <div class="cw-evo-arte">${arte ? `<img src="${esc(img(arte))}" alt=""${filtro} onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>Arte indisponível</span>` :
          `<span>${no ? 'Arte indisponível' : 'Sem forma cadastrada'}</span>`}</div>
        ${no ? `<strong>${esc(no.especie)}</strong>` : ''}<span class="cw-evo-estado">${rotulo}</span>
      </li>`;
    }).join('')}</ol>
    <div class="cw-evo-par">
      ${m.sazonal ? '<p class="cw-evo-requisitos">Outras formas de Halloween não têm desbloqueio disponível.</p>' : requisitosNormal}
      ${acoesFicha}
    </div>
  </section>`;
}

export const CSS_FICHA_EVOLUCAO = `
#modal-exp:has(.cw-ficha-evo) > .exp-card { background:#16111c !important; border-image:none !important; box-shadow:none; }
#modal-exp:has(.cw-ficha-evo) > .exp-card::after { content:none !important; }
#modal-exp:has(.cw-ficha-evo) #exp-corpo { background:none !important; border-image:none !important; box-shadow:none !important; max-width:100%; }
#modal-exp:has(.cw-ficha-evo) #exp-corpo::before { content:none !important; }
#modal-exp:has(.cw-ficha-evo) .exp-abas { display:none; }
#modal-exp:has(.cw-ficha-evo) #exp-corpo[data-cw-scroll-hint]::after { content:none; }
#modal-exp #ficha-onirico.cw-ficha-evo { background:linear-gradient(180deg,#18121def 0%,#17121cbe 45%,#151019f5 90%),var(--evo-cenario,none) center 38% / cover no-repeat #15101a; border:0 !important; box-shadow:none; border-image:none !important; animation:none; color:#fff0dc; width:100%; box-sizing:border-box; }
#modal-exp #ficha-onirico.cw-ficha-evo::after { content:none !important; }
#modal-exp .cw-ficha-evo .card-on { padding:0 0 8px; background:none; border:0; box-shadow:none; min-width:0; }
#modal-exp .cw-evo-trilha { margin-block:8px 12px; }
#modal-exp .cw-ficha-evo :is(.card-on h4,.cw-evo-trilha > h4,.cw-evo-formas strong) { font-family:Georgia,"Times New Roman",serif; color:#ffe5bc; }
#modal-exp .cw-evo-formas small { color:#e4d1bc; letter-spacing:.04em; }
#modal-exp .cw-evo-formas { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); list-style:none; padding:0; margin:6px 0; gap:clamp(4px,1vw,12px); }
#modal-exp .cw-evo-formas > li { display:flex; flex-direction:column; align-items:center; text-align:center; min-width:0; gap:3px; border:1px solid #d2a26b66; border-radius:9px; padding:5px 4px; background:radial-gradient(ellipse at 50% 42%,var(--evo-cor,#2c243a) 0%,#1c1424c9 67%); box-shadow:inset 0 0 0 2px #160d1bb3; overflow-wrap:anywhere; }
#modal-exp .cw-evo-formas > li[data-evo-estado="atual"] { border-color:var(--evo-acento,#eac68d); background:radial-gradient(ellipse at 50% 43%,var(--evo-cor,#3d2d45),#191121de 74%); }
#modal-exp .cw-evo-formas > li[data-evo-estado="elegivel"] { border-color:#9ee5a5; background:radial-gradient(ellipse at 50% 43%,#36533c,#17251fe8 74%); }
#modal-exp .cw-evo-arte { display:grid; place-items:center; width:100%; height:clamp(64px,32dvh,220px); color:#cbd5e1; font-size:clamp(10px,1.4vw,15px); }
#modal-exp .cw-evo-arte img { width:100%; height:100%; max-height:clamp(64px,32dvh,220px); object-fit:contain; }
#modal-exp .eq-guarda-roupa { display:flex;flex-wrap:wrap;align-items:center;gap:6px; }
#modal-exp .eq-guarda-roupa .eq-roupa { margin:0;min-height:38px; }
#modal-exp .eq-guarda-roupa .eq-roupa[aria-pressed="true"] { border-color:#ffd477;box-shadow:inset 0 0 0 1px #ffd477,0 0 10px #ffd47766;color:#fff6d8; }
#modal-exp .eq-guarda-roupa .eq-roupa:disabled { opacity:.55;cursor:not-allowed; }
#modal-exp .cw-evo-arte[data-evo-enquadrado] { position:relative; overflow:hidden; }
#modal-exp .cw-evo-arte[data-evo-enquadrado] > img { position:absolute; max-width:none; max-height:none; }
#modal-exp .cw-evo-formas li:is([data-evo-estado="bloqueada"],[data-evo-estado="distinta"]) img { filter:grayscale(1) brightness(.7); }
#modal-exp .cw-evo-formas li[data-evo-estado="elegivel"] img { filter:drop-shadow(0 0 8px #86efac); animation:cw-evo-disponivel 1.8s ease-in-out infinite alternate; }
#modal-exp .cw-evo-formas li[data-evo-estado="elegivel"] img[data-brilhante] { filter:var(--cw-brilho) drop-shadow(0 0 8px #86efac); animation:none; }
#modal-exp .cw-evo-estado { color:#dbe5f4; font-size:clamp(10px,1.4vw,14px); }
#modal-exp [data-evo-estado="elegivel"] .cw-evo-estado { color:#a7f3bb; font-weight:700; }
#modal-exp .cw-evo-nota { margin:0 0 4px;color:#dbe5f4;font-size:.85em; }
#modal-exp .cw-evo-requisitos { margin-top:8px; padding:7px 8px; background:#182234; border-radius:6px; }
#modal-exp .cw-evo-requisitos p { margin:3px 0 6px; }
#modal-exp .cw-evo-par { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:clamp(6px,1.5vw,16px);margin-top:8px; }
#modal-exp .cw-evo-par > :is(.cw-evo-requisitos,.eq-gerenciar) { margin:0;min-width:0;padding:clamp(6px,1.25vw,12px);background:linear-gradient(160deg,#281d2de9,#1a131eea);border:1px solid #bf94665c;border-radius:8px; }
#modal-exp .cw-evo-par h5 { margin:0 0 5px;color:#e5effa;font-size:clamp(12px,1.3vw,16px); }
#modal-exp .cw-evo-par button { min-height:38px;margin:2px; }
#modal-exp .cw-evo-par .eq-sheet-controls { grid-template-columns:repeat(2,minmax(0,1fr)); }
#modal-exp .cw-evo-par .eq-level-potions { display:grid;grid-template-columns:1fr; }
#modal-exp .cw-evo-essencias { display:grid;gap:4px;list-style:none;margin:6px 0;padding:0; }
#modal-exp .cw-evo-essencia { display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:6px;align-items:center;
  padding:2px 6px;background:#101a28;border-radius:5px;border-inline-start:2px solid var(--cw-evo-essencia-cor);font-size:clamp(10px,1vw,13px); }
#modal-exp .cw-evo-essencia small { display:block;color:var(--cw-evo-essencia-cor);line-height:1.15; }
#modal-exp .cw-evo-essencia strong { font-variant-numeric:tabular-nums;color:#ffb0b0; }
#modal-exp .cw-evo-essencia[data-suficiente="true"] strong { color:#a0e9b2; }
#modal-exp .cw-evo-essencia-icone { display:grid;place-items:center;width:29px;height:29px;border-radius:6px;background:color-mix(in srgb,var(--cw-evo-essencia-cor) 18%,#172030); }
#modal-exp .cw-evo-essencia-icone img { width:var(--cw-evo-joia,21px);height:var(--cw-evo-joia,21px);object-fit:contain; }
#modal-exp .cw-evo-essencia[data-porte="media"] { --cw-evo-joia:25px; }
#modal-exp .cw-evo-essencia[data-porte="maior"] { --cw-evo-joia:28px; }
@media(max-width:520px) { #modal-exp .cw-evo-par { grid-template-columns:1fr; } }
@keyframes cw-evo-disponivel { to { filter:drop-shadow(0 0 16px #86efac); } }
@media (max-height:450px) and (orientation:landscape) {
  #modal-exp:has(.cw-ficha-evo) .modal-head { margin-bottom:3px; padding-block:2px; }
  #modal-exp .cw-evo-trilha { margin-top:2px; }
  #modal-exp .cw-evo-trilha > h4 { margin:1px 0 2px; }
  #modal-exp .cw-ficha-evo .card-on { padding-bottom:2px; }
  #modal-exp .cw-evo-formas > li { padding-block:3px; gap:2px; }
  #modal-exp .cw-evo-arte { height:clamp(48px,18dvh,80px); }
  #modal-exp .cw-evo-arte img { max-height:clamp(48px,18dvh,80px); }
}
@media (prefers-reduced-motion:reduce) { #modal-exp .cw-evo-formas li[data-evo-estado="elegivel"] img { animation:none; } }
`; 
