// Demonstração de catálogo, deliberadamente isolada do save, da economia e do Passe sazonal.
export const REFERENCIA_PASSE_COSMETICO = 'R$ 4,99';
const ARTE = '../../../assets/confusion/interface/';
export const CATALOGO_PASSE_COSMETICO = Object.freeze([
  Object.freeze({ id: 'retrato', nome: 'Retrato do Azazel', tipo: 'Avatar', arte: 'descanso-v1/avatar-azazel.webp' }),
  Object.freeze({ id: 'cenario', nome: 'Cenário da Equipe', tipo: 'Fundo de menu', arte: 'ui-e7/fundo-equipe.webp' }),
  Object.freeze({ id: 'emblema', nome: 'Emblema do Farol', tipo: 'Insígnia', arte: 'descanso-v1/icones/casa.png' }),
]);

const CSS = `
#temp-passe-cosmetico { color:#f4f4ff; margin:0 0 10px; background:#131b31; border-radius:10px; }
#temp-passe-cosmetico summary { cursor:pointer; padding:8px 12px; min-height:42px; box-sizing:border-box; font-weight:700; }
#temp-passe-cosmetico summary:focus-visible,#temp-passe-cosmetico button:focus-visible { outline:2px solid #93e4ff; outline-offset:2px; }
.cw-pc-corpo { padding:0 12px 10px; }
.cw-pc-corpo p { margin:4px 0 8px; }
.cw-pc-itens { list-style:none; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin:0 0 8px; padding:0; }
.cw-pc-itens li { padding:5px; border-radius:7px; background:#1e2943; text-align:center; min-width:0; overflow-wrap:anywhere; }
.cw-pc-itens img { display:block; width:100%; height:clamp(45px,15dvh,94px); object-fit:contain; margin:0 0 4px; }
#temp-passe-cosmetico [hidden] { display:none !important; }
.cw-pc-itens .cw-pc-selo { color:#9cede9;font-weight:700; }
.cw-pc-itens small { display:block; color:#cfd9ec; }
#temp-passe-cosmetico .cw-pc-botoes { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
#temp-passe-cosmetico .cw-pc-botoes button { min-height:40px; }
`;

export function montarPasseCosmetico(host) {
  if (!host || host.dataset.passeCosmetico) return;
  host.dataset.passeCosmetico = 'montado';
  const estilo = host.ownerDocument.createElement('style');
  estilo.textContent = CSS;
  host.ownerDocument.head.append(estilo);
  host.innerHTML = `<summary>Prévia do Passe Cosmético</summary>
    <div class="cw-pc-corpo">
      <p><b>Preço de referência: ${REFERENCIA_PASSE_COSMETICO} (simulado).</b> Esta prévia é separada do Premium. Sem cobrança, assinatura ou renovação.</p>
      <p>Este catálogo tem três itens fixos, com artes provisórias que já existem no jogo. Não há atributos, sorteios nem mudança nos itens grátis.</p>
      <ul class="cw-pc-itens" aria-label="Catálogo fixo">${CATALOGO_PASSE_COSMETICO.map(({ nome, tipo, arte, id }) => `
        <li data-cosmetico="${id}"><img src="${ARTE + arte}" alt="" loading="lazy"><b>${nome}</b><small>${tipo}</small><small class="cw-pc-selo" hidden>Em prévia</small></li>`).join('')}</ul>
      <div class="cw-pc-botoes">
        <button class="btn-sec" type="button" data-pc-simular>Simular ativação</button>
        <span data-pc-status role="status">Nenhum item será adicionado à conta.</span>
      </div>
    </div>`;
  const botao = host.querySelector('[data-pc-simular]');
  const status = host.querySelector('[data-pc-status]');
  const exibir = (ativo) => {
    for (const selo of host.querySelectorAll('.cw-pc-selo')) selo.hidden = !ativo;
    botao.dataset.simulando = String(ativo);
    botao.textContent = ativo ? 'Encerrar simulação' : 'Simular ativação';
    status.textContent = ativo ? 'Simulação ativa: os três itens estão em prévia. Nada foi cobrado nem salvo.' : 'Nenhum item será adicionado à conta.';
  };
  botao.addEventListener('click', () => exibir(botao.dataset.simulando !== 'true'));
  host.addEventListener('toggle', () => { if (!host.open) exibir(false); });
}

if (typeof document !== 'undefined') montarPasseCosmetico(document.getElementById('temp-passe-cosmetico'));
