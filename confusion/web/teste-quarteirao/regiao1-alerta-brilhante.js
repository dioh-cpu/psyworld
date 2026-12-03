import { pref, tocar } from './regiao1-sfx.js';

export const CSS_ALERTA_BRILHANTE = `
  .arena > .cw-alerta-brilhante {
    position:absolute;z-index:75;inset-block-start:clamp(56px,15%,130px);inset-inline:0;
    width:max-content;max-width:94%;margin-inline:auto;padding:7px 13px;box-sizing:border-box;
    border:1px solid #ffdc69;border-radius:14px;color:#fff4ae;background:#201134f4;
    box-shadow:0 0 14px #f7be4e70;text-align:center;pointer-events:none;
    animation:cw-alerta-brilhante-entrada 440ms cubic-bezier(.24,.8,.22,1) both;
  }
  .cw-alerta-brilhante strong,.cw-alerta-brilhante small {display:block}
  .cw-alerta-brilhante strong {font:900 clamp(13px,2.8vw,23px)/1.18 system-ui;letter-spacing:.04em}
  .cw-alerta-brilhante small {font:700 clamp(11px,2.4vw,15px)/1.2 system-ui;margin-top:3px;color:#fff}
  @keyframes cw-alerta-brilhante-entrada {
    from { transform:translateY(-10px) scale(.87) rotate(-3deg); opacity:.25 }
    60% { transform:translateY(2px) scale(1.035) rotate(2deg); opacity:1 }
    to { transform:none; opacity:1 }
  }
  .arena > .cw-alerta-brilhante[data-reduzir] {animation:none}
  @media(prefers-reduced-motion:reduce) {.arena > .cw-alerta-brilhante {animation:none}}
`;

export function inimigoBrilhanteElegivel(u) {
  return u?.lado === 'i' && u.brilhanteReal === true && u.hp > 0;
}

// A batalha, não o nó da arena, é a identidade estável. Remontar ao voltar
// da aba ou restaurar o combate nunca toca novamente para a mesma unidade.
const estados = new WeakMap();
export function avisarEntradaBrilhante(arena, batalha, unidade) {
  if (!inimigoBrilhanteElegivel(unidade) || document.hidden || !arena.isConnected) return;
  let e = estados.get(batalha);
  if (!e) { e = { vistos: new Set(), nomes: [] }; estados.set(batalha, e); }
  if (e.vistos.has(unidade.id)) return;
  e.vistos.add(unidade.id);
  e.nomes.push(unidade.especie);
  if (e.nomes.length !== 1) return;
  queueMicrotask(() => {
    const nomes = e.nomes.splice(0);
    if (!arena.isConnected || !arena.querySelector('.tb-campo')) return;
    arena.querySelector(':scope > .cw-alerta-brilhante')?.remove();
    const aviso = document.createElement('div'), titulo = document.createElement('strong'), detalhes = document.createElement('small');
    aviso.className = 'cw-alerta-brilhante';
    aviso.setAttribute('role', 'status');
    aviso.setAttribute('aria-atomic', 'true');
    aviso.toggleAttribute('data-reduzir', pref.reduzir);
    titulo.textContent = '🚨 ALERTA! ALERTA! ALERTA BRILHANTE!';
    detalhes.textContent = nomes.join(' · ');
    aviso.append(titulo, detalhes);
    arena.append(aviso);
    tocar('alerta_brilhante');
    setTimeout(() => aviso.remove(), 2700);
  });
}
