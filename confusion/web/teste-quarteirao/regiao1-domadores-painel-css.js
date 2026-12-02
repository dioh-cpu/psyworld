export const CSS_DOMADORES_PAINEL = `
#modal-exp .dom-aux { --dom-acento:#c8dbed; max-width:1330px; margin-inline:auto; padding:0 4px 18px; box-sizing:border-box }
#modal-exp .dom-aux > .dom-aux-intro { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:5px 16px; padding:9px clamp(12px,2vw,24px); background:#111a29e5; }
#modal-exp .dom-aux-intro h4 { margin:0; color:#ffe1a7; font:700 clamp(17px,2.1vw,27px)/1.1 Georgia,serif; }
#modal-exp .dom-aux-intro p { margin:0; color:#d5e4f1; font-size:clamp(11px,1.2vw,14px); line-height:1.3; }
#modal-exp .dom-aux > .dom-aux-lista { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:stretch; gap:clamp(8px,1.6vw,20px); }
#modal-exp .dom-aux-lista > .dom-aux-card { --dom-acento:#fac184; display:flex; flex-direction:column; gap:clamp(7px,1.1vh,14px); padding:clamp(8px,1.3vw,18px);
  background:linear-gradient(155deg,#1f2738ec,#10192aeb 62%); box-shadow:0 9px 20px #08091466; border-radius:12px; }
#modal-exp .dom-aux-card[data-domador="manipulador"] { --dom-acento:#c9b6ff; background:linear-gradient(155deg,#342d4aef,#10192aed 65%); }
#modal-exp .dom-aux-card [hidden] { display:none; }
#modal-exp .dom-aux-heroi { display:grid; grid-template-columns:minmax(84px,.82fr) minmax(0,1fr); gap:clamp(7px,1.3vw,16px); align-items:center; }
#modal-exp .dom-aux-retrato { display:grid; place-items:center; padding:3px; margin:0; min-width:0; height:clamp(104px,24dvh,225px); border-radius:11px;
 background:radial-gradient(ellipse at 50% 70%,color-mix(in srgb,var(--dom-acento) 30%,#1f263d),#0f1728 73%); }
#modal-exp .dom-aux-retrato img { width:100%; height:100%; min-height:0; object-fit:contain; object-position:center; filter:drop-shadow(0 5px 6px #0708109c); }
#modal-exp .dom-aux-ident { min-width:0; }
#modal-exp .dom-aux-ident h4 { margin:4px 0; color:#fff4e4; font:700 clamp(15px,2.35vw,35px)/1.1 Georgia,serif; }
#modal-exp .dom-aux-ident p { margin:3px 0; line-height:1.25; font-size:clamp(11px,1vw,14px); color:#d3dfef; }
#modal-exp .dom-aux-status { display:inline-flex; width:max-content; max-width:100%; padding:2px 7px; border-radius:6px; background:#283348; color:#e4ebf5; font-size:clamp(10px,1vw,13px); font-weight:700; }
#modal-exp .dom-aux-status[data-estado="ativo"] { background:#133930; color:#c9fae3; }
#modal-exp .dom-aux-status[data-estado="bloqueado"] { background:#3b3049; color:#f3dcff; }
#modal-exp .dom-aux-nivel { display:grid; gap:2px; margin-top:8px; color:#dbe8f4; font-size:clamp(10px,1vw,13px); }
#modal-exp .dom-aux-nivel progress { width:100%; height:9px; accent-color:var(--dom-acento); }
#modal-exp .dom-aux-passiva { background:#0c1a2ea8; border-inline-start:3px solid var(--dom-acento); padding:6px 9px; border-radius:5px; font-size:clamp(11px,1vw,14px); }
#modal-exp .dom-aux-passiva h5,#modal-exp .dom-aux-habilidades h5 { margin:0 0 3px; color:var(--dom-acento); font-size:clamp(12px,1.2vw,16px); }
#modal-exp .dom-aux-passiva p,#modal-exp .dom-aux-passiva small { margin:0; line-height:1.3; color:#e1eaf4; }
#modal-exp .dom-aux-skill-list { display:grid; gap:4px; list-style:none; margin:0; padding:0; }
#modal-exp .dom-aux-skill { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 7px; align-items:start; padding:5px 7px; border-radius:7px; background:#14243a; color:#e6eff9; }
#modal-exp .dom-aux-skill-head { display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:2px 6px; font-size:clamp(11px,1.13vw,15px); line-height:1.2; }
#modal-exp .dom-aux-skill p { margin:3px 0 0; font-size:clamp(10.5px,1vw,13px); line-height:1.24; color:#cbd9e8; }
#modal-exp .dom-aux-recarga { color:#c9dbef; white-space:nowrap; font-size:.86em; }
#modal-exp .dom-aux-acoes { display:flex; align-items:start; flex-direction:column; gap:5px; padding-top:2px; }
#modal-exp .dom-aux-acoes p { margin:0; line-height:1.3; color:#e3dcee; font-size:clamp(11px,1vw,14px); }
#modal-exp .dom-aux-botoes { display:flex; gap:5px; flex-wrap:wrap; }
#modal-exp .dom-aux-botoes button { white-space:normal; text-align:center; }
#modal-exp .dom-aux-acoes button.btn-pri:not(:disabled) { color:#122033; background:#f6d399; font-weight:800; }
#modal-exp .dom-aux-acoes button.btn-sec:not(:disabled) { color:#edf2fc; background:#28394e; }
#modal-exp .dom-aux-acoes button:disabled { opacity:.77; }
@media (max-width:560px) { #modal-exp .dom-aux > .dom-aux-lista { grid-template-columns:1fr; } }
@media (max-height:430px) and (orientation:landscape) {
  #modal-exp .dom-aux-retrato { height:114px; }
  #modal-exp .dom-aux > .dom-aux-intro { padding:5px 8px; margin-bottom:5px; }
}
`;
