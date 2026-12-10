// Popup de reforço da Forja Escarlate: vídeo de upgrade à esquerda e, à
// direita, os atributos da relíquia com os números SUBINDO EM TEMPO REAL
// (contagem dos valores antigos para os novos), por ordem do João (07/12).
//
// Vídeo aprovado por ele: ~/workspace/imagine_media/forge-upgrade/
// media-generation-forja-upgrade-animacao-0-e57f3310-e95b-405d-bd8b-a9b4b2dce1cc.mp4
// (~8,6 MB, 16:9, coroa na bigorna, fogo, faíscas, explosão dourada).
// Caminho no repo: assets/confusion/interface/forja/upgrade-animacao.mp4 —
// o BINÁRIO entra por upload via navegador, fora do git. Enquanto o arquivo
// não existe no repo, o popup tem fallback: esconde o vídeo e mostra só os
// números (o reforço continua funcionando igual).
export const VIDEO_UPGRADE_FORJA = new URL('../../../assets/confusion/interface/forja/upgrade-animacao.mp4', import.meta.url).href;

// Interpolação linear da contagem (0 = valor antigo, 1 = valor novo). Pura, testável.
export const interpolarContagem = (de, para, k) => de + (para - de) * Math.min(1, Math.max(0, k));

export function exibirReforcoReliquia(r, fmtAttr, devolverFoco) {
  const dlg = document.createElement('dialog');
  dlg.dataset.relRefFeedback = '';
  dlg.setAttribute('aria-labelledby', 'rel-ref-titulo');
  dlg.style.cssText = 'box-sizing:border-box;width:min(780px,calc(100vw - 24px));max-height:85dvh;overflow:auto;background:#231a32;color:#fff4ea;border:1px solid #cdad73;border-radius:12px;padding:14px;font:14px system-ui';
  dlg.innerHTML = `<div class="rf-upgrade-layout" style="display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start">
    <div class="rf-upgrade-video" style="position:sticky;top:0"><video src="${VIDEO_UPGRADE_FORJA}" autoplay muted loop playsinline style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;border:1px solid #cdad7355;background:#000"></video></div>
    <div class="rf-upgrade-numeros"><h2 id="rel-ref-titulo" style="margin:0">Fortalecimento</h2><p role="status"></p><progress aria-label="Progresso do reforço" style="width:100%"></progress><ul style="padding-inline-start:20px"></ul><button type="button" class="btn-pri" data-rel-ref-fechar>Fechar</button></div>
  </div>`;
  const videoBox = dlg.querySelector('.rf-upgrade-video');
  const video = videoBox.querySelector('video');
  // Fallback: sem o binário no repo, some o vídeo e fica só os números.
  video.addEventListener('error', () => {
    videoBox.remove();
    dlg.querySelector('.rf-upgrade-layout').style.gridTemplateColumns = 'minmax(0,1fr)';
  });
  const status = dlg.querySelector('[role=status]'), progresso = dlg.querySelector('progress'), lista = dlg.querySelector('ul'), fechar = dlg.querySelector('button');
  let ocupada = r.ok;
  fechar.disabled = ocupada;
  fechar.onclick = () => dlg.close();
  dlg.addEventListener('cancel', e => { if (ocupada) e.preventDefault(); });
  dlg.addEventListener('close', () => { try { video.pause(); } catch { /* sem vídeo */ } dlg.remove(); devolverFoco?.(); }, { once:true });
  document.body.append(dlg);
  dlg.showModal();
  if (!r.ok) {
    status.textContent = `Não foi possível fortalecer. ${r.motivo} Nada foi gasto.`;
    progresso.hidden = lista.hidden = true; fechar.focus(); return;
  }
  progresso.max = r.passos.length; progresso.value = 0;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bases = [r.antes.principal, ...r.antes.secundarios];
  // Último valor exibido por slot (para a contagem não voltar atrás entre passos).
  const exibidos = new Map();
  function animarValor(li, indice, attr, de, para) {
    if (reduz || de === para || !Number.isFinite(de) || !Number.isFinite(para)) {
      li.textContent = fmtAttr(attr, para);
      exibidos.set(indice, para);
      return;
    }
    const inicio = performance.now(), dur = 150;
    const passo = (t) => {
      if (!dlg.open || !li.isConnected) return;
      const k = (t - inicio) / dur;
      const v = interpolarContagem(de, para, k);
      li.textContent = fmtAttr(attr, v);
      exibidos.set(indice, v);
      if (k < 1) requestAnimationFrame(passo);
      else { li.textContent = fmtAttr(attr, para); exibidos.set(indice, para); }
    };
    requestAnimationFrame(passo);
  }
  function pintar(p, i, final) {
    progresso.value = i + 1;
    status.textContent = final ? `Reforço concluído: +${r.antes.nivel} → +${p.nivel} · ${r.ouro.toLocaleString('pt-BR')} ouro`
      : `Fortalecendo +${p.nivel} · ${i+1}/${r.passos.length}`;
    lista.replaceChildren(...[p.principal, ...p.secundarios].map((a, indice) => {
      const li = document.createElement('li');
      const antes = bases[indice]?.attr === a.attr ? bases[indice].valor : undefined;
      const de = exibidos.has(indice) ? exibidos.get(indice) : (antes ?? 0);
      animarValor(li, indice, a.attr, de, a.valor);
      return li;
    }));
    if (final) { ocupada = false; fechar.disabled = false; fechar.focus(); }
  }
  if (reduz) { pintar(r.depois, r.passos.length - 1, true); return; }
  pintar(r.passos[0], 0, r.passos.length === 1);
  for (let i=1;i<r.passos.length;i++) setTimeout(() => {
    if (dlg.open) pintar(r.passos[i],i,i===r.passos.length-1);
  },i*170);
}
