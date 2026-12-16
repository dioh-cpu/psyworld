// Acabamento visual da aba Oníricos. A Ficha, os Domadores e a Formação usam as telas originais.
export const CSS_EQUIPE_SANTUARIO = `
#modal-exp[data-tela="equipe"][data-equipe-elemento] {
  --eq-santuario-linha:#b8d0d263;
  --eq-santuario-ouro:#fff0d4;
  --eq-santuario-legenda:#cedfdc;
  --eq-santuario-painel:linear-gradient(145deg,#162334ef,#101e2df2);
}
#modal-exp[data-tela="equipe"][data-equipe-elemento="planta"] {
  --eq-santuario-arte:url('../../../assets/confusion/interface/menus-v1/equipe/fundo-equipe-santuario.webp') center/cover no-repeat;
}
#modal-exp[data-tela="equipe"][data-equipe-elemento] > .exp-card {
  background:linear-gradient(90deg,#0915214f,#14273728 52%,#0b182c48),
    var(--eq-santuario-arte,linear-gradient(transparent,transparent)),
    var(--eq-cenario,none) center/cover no-repeat,
    #132235 !important;
}
#modal-exp[data-tela="equipe"][data-equipe-elemento] > .exp-card > :is(.modal-head,.exp-abas) {
  background:transparent; border-color:#bdd6d240;
}
#modal-exp[data-tela="equipe"][data-equipe-elemento] #exp-titulo { color:var(--eq-santuario-ouro); }
#modal-exp[data-tela="equipe"][data-equipe-elemento] .exp-abas > button[role="tab"] { color:#e5eeed; }
#modal-exp[data-tela="equipe"][data-equipe-elemento] .exp-abas > button[aria-selected="true"] { box-shadow:inset 0 -2px #b3d5c7; }
#modal-exp[data-tela="equipe"][data-equipe-elemento] .eq-sheet.eq-palco-leitura {
  grid-template-columns:minmax(0,1.06fr) minmax(0,1.56fr) minmax(0,.99fr);
  gap:clamp(6px,1.5vw,24px);
  padding:clamp(4px,1vw,16px) clamp(8px,3.6vw,58px) clamp(8px,3vw,38px);
}
#modal-exp[data-equipe-elemento] .eq-sheet.eq-palco-leitura :is(.eq-sheet-left,.eq-sheet-roster,.eq-sheet-stage) {
  border:1px solid var(--eq-santuario-linha);
  border-radius:clamp(8px,1.2vw,18px); box-shadow:inset 0 0 24px #b1b5be12,0 9px 26px #08101980;
}
#modal-exp[data-equipe-elemento] .eq-sheet.eq-palco-leitura :is(.eq-sheet-left,.eq-sheet-roster) {
  padding:clamp(7px,1.43vw,23px); background:var(--eq-santuario-painel);
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura :is(.eq-sheet-left,.eq-sheet-roster) :is(h4,.eq-roster-info b) {
  color:var(--eq-santuario-ouro); text-shadow:none;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-left h3 { color:var(--eq-santuario-ouro) !important; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-left h4::after { content:none; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura :is(.eq-ident,.eq-roster-info small) { color:var(--eq-santuario-legenda); }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stat { border-color:#adccc330; color:#edf6f2; padding-block:clamp(3px,.52vh,7px); }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stat :is(i,b) { color:var(--eq-santuario-ouro); }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-medidor-xp { background:#2b4856; margin-block:9px; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-medidor-xp::-webkit-progress-bar { background:#2b4856; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-medidor-xp::-webkit-progress-value { background:#a3cbb3; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-medidor-xp::-moz-progress-bar { background:#a3cbb3; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-classe-acoes .eq-gear-auto {
  background:linear-gradient(135deg,#355b61,#3b6556); border:1px solid #bee0bf8c; border-image:none; border-radius:8px; box-shadow:none;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-hab-lista { gap:5px; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-hab-lista > li { padding:0; border:0; display:block; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-hab-botao {
  padding:5px; background:linear-gradient(100deg,#314b53ae,#18263880); border:1px solid #a3c4ba3c;
  border-radius:9px; box-shadow:none; grid-template-columns:clamp(27px,3.35vw,48px) minmax(0,1fr) auto;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-hab-icone { border:0; box-shadow:none; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stage {
  align-items:stretch; padding:clamp(3px,1.2vw,19px); background:linear-gradient(110deg,#1d394777,#0e213681);
  grid-template-columns:clamp(32px,5.45vw,87px) minmax(0,1fr) clamp(32px,5.45vw,87px);
  grid-template-rows:auto minmax(0,1fr) auto;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stage .eq-gear-col {
  height:auto; gap:clamp(8px,9vh,99px); align-self:center;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stage .eq-gear {
  width:100%; aspect-ratio:1; border-color:#a4beb28c; border-radius:clamp(5px,.88vw,14px); padding:4px 2px;
  background:linear-gradient(145deg,#203744f8,#101e2ded); box-shadow:0 5px 14px #070e1695;
  grid-template-rows:minmax(0,1fr) auto;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stage .eq-gear img {
  width:76%; height:100%; min-height:0; object-fit:contain;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stage .eq-gear[data-vazio="true"] img { opacity:.74; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-gear-label {
  color:#edece1; font-weight:650; font-size:clamp(7px,.88vw,12px);
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura :is(.eq-palco-label,.eq-palco-legenda) {
  grid-column:1/-1; text-align:center; font-size:clamp(8px,.9vw,13px); color:#e3eeea;
  margin:0; font-weight:650; z-index:2; pointer-events:none; text-shadow:0 2px 7px #141a29;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-palco-label { letter-spacing:.13em; text-transform:uppercase; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-roster .eq-col {
  border-color:#9cbfc333 !important; border-radius:10px; padding:4px 5px; min-height:clamp(53px,10.5vh,103px);
  background:linear-gradient(90deg,#3851597d,#1423356f);
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-roster .eq-col.em-foco {
  border-color:#a9cfacaa !important; background:linear-gradient(90deg,#42665e94,#192d3af1);
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-retrato { background:transparent; }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-roster .eq-col-focus { grid-template-columns:clamp(32px,5.2vw,76px) minmax(0,1fr); }
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-col-ficha,
#modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-filtros-menu > summary {
  background:#1d3141e3; border:1px solid #b2cfc050; border-image:none; color:#eef6f2; box-shadow:none;
  border-radius:8px; font:650 clamp(11px,1vw,15px)/1.2 system-ui,sans-serif;
}
#modal-exp[data-equipe-elemento] .eq-palco-leitura .icone-elemento { width:clamp(12px,1.5vw,21px); height:clamp(12px,1.5vw,21px); }
@media(orientation:landscape) and (max-height:500px) {
  #modal-exp[data-equipe-elemento] .eq-sheet.eq-palco-leitura { padding:2px 6px 6px; gap:5px; grid-template-columns:minmax(0,1.22fr) minmax(0,1.5fr) minmax(0,1fr); }
  #modal-exp[data-equipe-elemento] .eq-sheet.eq-palco-leitura :is(.eq-sheet-left,.eq-sheet-roster,.eq-sheet-stage) { padding:5px; }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stat { padding-block:2px; }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-hab-botao { padding:2px; }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-medidor-xp { margin-block:3px; }
}
@media(orientation:portrait) and (max-width:600px) {
  #modal-exp[data-equipe-elemento] > .exp-card > .exp-corpo { overflow-y:auto; }
  #modal-exp[data-equipe-elemento] .eq-sheet.eq-palco-leitura {
    height:auto; grid-template-columns:minmax(0,1fr) minmax(0,.85fr);
    grid-template-rows:auto auto; gap:7px; padding:5px 7px 12px;
  }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stage { grid-column:1/-1; grid-row:1; height:clamp(164px,28dvh,232px); }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura :is(.eq-sheet-left,.eq-sheet-roster) { grid-row:2; overflow:visible; }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-roster-list { max-height:42dvh; }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-classe-acoes { grid-template-columns:minmax(0,1fr); }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-classe-acoes .eq-gear-auto { justify-self:start; min-height:34px; }
  #modal-exp[data-equipe-elemento] .eq-palco-leitura .eq-sheet-stage .eq-gear-col { gap:9px; }
}
/* Slots de Relíquia (Coroa, Amuleto, Anel, Talismã): os quatro do mesmo
   tamanho, largos o bastante para ícone + rótulo legíveis no celular deitado.
   Antes o botão encolhia até o texto (23 a 38 px, rótulo de 7 a 8 px).
   Só deitado (PC e celular); o retrato mantém a coluna estreita. */
@media(orientation:landscape) {
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage .eq-gear-wrap { width:100%; min-width:0; justify-items:center; }
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage .eq-gear-mini-acoes { max-width:100%; flex-wrap:wrap; justify-content:center; gap:2px; }
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage .eq-gear-mini { padding:1px 4px; }
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage .eq-gear-wrap > .eq-gear { width:100%; max-width:none; }
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-gear-label { font-size:clamp(11px,1.05vw,13px); line-height:1.1; }
}
@media(orientation:landscape) and (max-height:500px) {
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage {
    grid-template-columns:clamp(68px,8.5vw,87px) minmax(0,1fr) clamp(68px,8.5vw,87px);
  }
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage .eq-gear-col { gap:clamp(8px,6vh,40px); }
}
/* Palco da Equipe enquadrado (regiao1-equipe-palco-caixa.js): a arte pode usar
   a faixa larga abaixo dos espaços de Relíquia; o painel corta o que passar.
   Painel mais alto que largo (PC): os espaços sobem para o topo e liberam a
   faixa de baixo para o Onírico crescer. */
html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage { overflow:hidden; }
html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-art[data-eq-enquadrado] { overflow:visible; }
html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-art[data-eq-enquadrado] > img { pointer-events:none; transform:none !important; max-width:none; max-height:none; }
html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage[data-eq-palco-alto] .eq-gear-col { align-self:start; margin-top:clamp(4px,2vh,18px); position:relative; z-index:2; }
/* Celular 16:9 (568×320): espaços de Relíquia um pouco mais estreitos para a
   coluna do Onírico não ficar apertada; rótulo segue legível. */
@media(orientation:landscape) and (max-height:340px) {
  html body #modal-exp .eq-sheet.eq-palco-leitura .eq-sheet-stage {
    grid-template-columns:clamp(56px,8.5vw,87px) minmax(0,1fr) clamp(56px,8.5vw,87px);
  }
}
`;
