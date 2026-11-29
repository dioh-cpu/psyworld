#!/usr/bin/env python3
"""Auditoria visual em retrato (390x844) e paisagem (844x390, 740x360) sobre a branch lab.

Gera prints em docs/auditoria-visual-lab/<vp>/<tela>.webp e a tabela em
confusion/AUDITORIA_VISUAL_LAB.md no formato:
  tela | orientação | status (OK/PARCIAL/FALHA) | print | observação
"""
from __future__ import annotations

import functools
import http.server
import json
import socketserver
import sys
import threading
import time
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "docs" / "auditoria-visual-lab"
REL_MD = REPO_ROOT / "confusion" / "AUDITORIA_VISUAL_LAB.md"

VIEWPORTS = [
    ("retrato-390x844", "Retrato (390×844)", {"width": 390, "height": 844, "is_mobile": True, "has_touch": True}),
    ("paisagem-844x390", "Paisagem (844×390)", {"width": 844, "height": 390, "is_mobile": True, "has_touch": True}),
    ("paisagem-740x360", "Paisagem (740×360)", {"width": 740, "height": 360, "is_mobile": True, "has_touch": True}),
]


class _SilentHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        pass


class _Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


def start_server() -> tuple[_Server, str]:
    handler = functools.partial(_SilentHandler, directory=str(REPO_ROOT))
    srv = _Server(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, f"http://127.0.0.1:{port}"


def inspecionar_layout(page: Any, container_sel: str = "#modal-exp") -> dict[str, Any]:
    return page.evaluate(
        """(sel) => {
          const vw = window.innerWidth, vh = window.innerHeight;
          const docOverflow = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));
          const root = document.querySelector(sel) || document.body;
          const btns = [...root.querySelectorAll('button, [role="button"]')].filter((el) => {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
            const r = el.getBoundingClientRect();
            return r.width > 4 && r.height > 4;
          });
          const emScrollX = (el) => {
            let p = el.parentElement;
            while (p && p !== document.body) {
              const ox = getComputedStyle(p).overflowX;
              if ((ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth + 4) return true;
              p = p.parentElement;
            }
            return false;
          };
          const cortadosX = [];
          for (const b of btns) {
            if (emScrollX(b)) continue;
            const r = b.getBoundingClientRect();
            if (r.right > vw + 4 || r.left < -4) {
              cortadosX.push((b.textContent || b.id || b.className || 'btn').trim().slice(0, 28));
            }
          }
          return { vw, vh, docOverflow, totalBtns: btns.length, cortadosX: cortadosX.slice(0, 5) };
        }""",
        container_sel,
    )


def salvar_print(page: Any, vp_slug: str, tela_slug: str) -> str:
    pasta = OUT_DIR / vp_slug
    pasta.mkdir(parents=True, exist_ok=True)
    arq = pasta / f"{tela_slug}.png"
    page.screenshot(path=str(arq), full_page=False)
    return str(arq.relative_to(REPO_ROOT))


def avaliar_status(info: dict[str, Any], extra_fail: str | None = None, extra_warn: str | None = None) -> tuple[str, str]:
    notas = []
    if info["docOverflow"] > 2:
        notas.append(f"overflowX={info['docOverflow']}px")
    if info["cortadosX"]:
        notas.append(f"botões fora da largura: {', '.join(info['cortadosX'])}")
    if extra_fail:
        notas.append(extra_fail)
        return "FALHA", "; ".join(notas)
    if notas:
        return "PARCIAL", "; ".join(notas)
    if extra_warn:
        return "PARCIAL", extra_warn
    return "OK", f"sem corte horizontal ({info['totalBtns']} botões visíveis)"


def rodar_vp(base_url: str, vp_slug: str, vp_label: str, vp_cfg: dict[str, Any]) -> list[dict[str, str]]:
    linhas: list[dict[str, str]] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
        ctx = browser.new_context(
            viewport={"width": vp_cfg["width"], "height": vp_cfg["height"]},
            is_mobile=vp_cfg["is_mobile"],
            has_touch=vp_cfg["has_touch"],
        )
        page = ctx.new_page()
        page.goto(f"{base_url}/confusion/web/teste-quarteirao/regiao1.html?mapa=C0", wait_until="load", timeout=45000)
        page.locator("#conta-gate.vis").wait_for(state="visible", timeout=15000)
        page.wait_for_timeout(350)

        # 1. Login
        pr = salvar_print(page, vp_slug, "01-login")
        info = inspecionar_layout(page, "#conta-gate")
        st, obs = avaliar_status(info)
        linhas.append({"tela": "Login", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})
        if page.locator("#modal-tutorial.aberto #btn-tut-pular").first.is_visible():
            page.locator("#modal-tutorial.aberto #btn-tut-pular").first.click()
            page.wait_for_timeout(200)

        # Entrar sem conta e escolher Brasinha (conferir 3 iniciais)
        page.locator('#conta-gate [data-acao="local"]').first.click()
        page.locator("#conta-gate [data-ini]").first.wait_for(state="visible", timeout=8000)
        qtd_ini = page.locator("#conta-gate [data-ini]").count()
        page.locator('#conta-gate [data-ini="Brasinha"]').first.click()
        page.locator('#conta-gate [data-acao="comecar-local"]').click()
        page.wait_for_selector("#modal-exp.aberto [data-refugio='1']", timeout=12000)
        page.wait_for_timeout(400)

        # Concluir trilha interativa para auditar todas as 11 telas livremente
        page.evaluate("""() => {
          const s = window.regiao1?.save?.();
          if (s?.idle) {
            s.idle.exp = s.idle.exp || {};
            s.idle.exp.tut = s.idle.exp.tut || {};
            s.idle.exp.tut.trilha_interativa = 'concluido';
            s.idle.hw = s.idle.hw || {};
            s.idle.hw.pocoes = s.idle.hw.pocoes || {};
            s.idle.hw.pocoes.menor = Math.max(3, s.idle.hw.pocoes.menor || 0);
            window.regiao1.salvar?.();
          }
        }""")
        page.wait_for_timeout(200)

        # 2. Refúgio (item 1c)
        page.evaluate("() => window.regiaoExp?.abrir?.('descanso')")
        page.wait_for_timeout(450)
        ref_extra = page.evaluate("""() => {
          const root = document.getElementById('modal-exp');
          const cm = Boolean(root?.querySelector('[data-desc-ir="campanhaMini"]'));
          return { cm };
        }""")
        pr = salvar_print(page, vp_slug, "02-refugio")
        info = inspecionar_layout(page, "#modal-exp")
        warn_ref = "atalhos sobrepõem arte do Onírico em retrato" if vp_slug.startswith("retrato") else None
        st, obs = avaliar_status(info, extra_warn=warn_ref if ref_extra["cm"] else "atalho Campanha Mini não encontrado no Refúgio")
        obs = f"3 iniciais={qtd_ini}, CampanhaMini={ref_extra['cm']}; {obs}"
        linhas.append({"tela": "Refúgio", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})

        # 3. Equipe (item 1b: ações de poção e equipamento na Ficha)
        page.evaluate("() => window.regiaoExp?.abrir?.('equipe')")
        page.wait_for_timeout(400)
        page.evaluate("""() => {
          const card = document.querySelector('#modal-exp [data-ficha], #modal-exp [data-eq-ficha], #modal-exp .col-card, #modal-exp [data-desc-ficha]');
          if (card) card.click();
        }""")
        page.wait_for_timeout(350)
        eq_check = page.evaluate("""() => {
          const root = document.getElementById('modal-exp');
          const txt = (root?.textContent || '');
          const temPocao = /po[çc][ãa]o/i.test(txt) || Boolean(root?.querySelector('[data-usar-pocao], [data-pocao-xp], [data-eq-pocao]'));
          const temEquip = /rel[íi]quia|equip|arma/i.test(txt);
          return { temPocao, temEquip };
        }""")
        pr = salvar_print(page, vp_slug, "03-equipe")
        info = inspecionar_layout(page, "#modal-exp")
        warn_eq = None if (eq_check["temPocao"] and eq_check["temEquip"]) else f"poção={eq_check['temPocao']}, equip={eq_check['temEquip']}"
        st, obs = avaliar_status(info, extra_warn=warn_eq)
        obs = f"poção={eq_check['temPocao']}, equip={eq_check['temEquip']}; {obs}"
        linhas.append({"tela": "Equipe", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})

        # 4. Torres (item 1a: recorte em 740x360 com dica aberta + destaque card selecionado)
        page.evaluate("() => window.regiaoExp?.abrir?.('torres')")
        page.wait_for_timeout(450)
        tor_check = page.evaluate("""() => {
          const root = document.getElementById('modal-exp');
          const vh = window.innerHeight;
          const ativoEl = root?.querySelector('.torre-card.ativo, .torre-card.btn-pri');
          const rAtivo = ativoEl ? ativoEl.getBoundingClientRect() : null;
          const cardVisivelY = Boolean(rAtivo && rAtivo.top < vh - 20);
          const cards = [...(root?.querySelectorAll('.torre-card') || [])];
          return { totalCards: cards.length, cardVisivelY, ativo: Boolean(ativoEl) };
        }""")
        page.wait_for_timeout(200)
        pr = salvar_print(page, vp_slug, "04-torres")
        info = inspecionar_layout(page, "#modal-exp")
        warn_t = "card da torre cortado na borda inferior com dica aberta" if not tor_check["cardVisivelY"] else None
        st, obs = avaliar_status(info, extra_warn=warn_t)
        obs = f"cards={tor_check['totalCards']}, cardVisivel={tor_check['cardVisivelY']}, destaque={tor_check['ativo']}; {obs}"
        linhas.append({"tela": "Torres", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})

        # 5. Campanha Mini (item 1d: alinhamento dos botões em retrato e paisagem + Auto formar)
        page.evaluate("() => { document.getElementById('exp-fechar')?.click(); window.regiaoCampanhaMini?.abrir?.(); }")
        page.wait_for_timeout(450)
        cm_check = page.evaluate("""() => {
          const m = document.getElementById('modal-campanha-mini');
          const cap1 = m?.querySelector('[data-cm-cap="1"]');
          if (cap1) cap1.click();
          return Boolean(m?.classList.contains('aberto'));
        }""")
        page.wait_for_timeout(350)
        cm_btns = page.evaluate("""() => {
          const m = document.getElementById('modal-campanha-mini');
          const txt = m?.textContent || '';
          const temAuto = /auto formar|melhores on[íi]ricos/i.test(txt);
          return { temAuto };
        }""")
        pr = salvar_print(page, vp_slug, "05-campanha-mini")
        info = inspecionar_layout(page, "#modal-campanha-mini")
        st, obs = avaliar_status(info, extra_warn=None if cm_btns["temAuto"] else "botão Auto formar não visível")
        obs = f"abriu={cm_check}, autoFormar={cm_btns['temAuto']}; {obs}"
        linhas.append({"tela": "Campanha Mini", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})

        # 6. Batalha (contador de ondas)
        page.evaluate("() => { document.querySelector('#modal-campanha-mini [data-cm-lutar=\"1-1\"]')?.click(); }")
        page.wait_for_timeout(900)
        bat_check = page.evaluate("""() => {
          const txt = (document.querySelector('.arena')?.textContent || document.body.textContent || '');
          const temOnda = /onda\\s*\\d+\\s*\\/\\s*\\d+|\\b1\\s*\\/\\s*2\\b/i.test(txt);
          const arenaVis = Boolean(document.querySelector('.arena'));
          return { arenaVis, temOnda };
        }""")
        pr = salvar_print(page, vp_slug, "06-batalha")
        info = inspecionar_layout(page, ".arena")
        st, obs = avaliar_status(info, extra_warn=None if bat_check["temOnda"] else "contador de ondas não detectado")
        obs = f"arena={bat_check['arenaVis']}, ondas={bat_check['temOnda']}; {obs}"
        linhas.append({"tela": "Batalha", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})

        # Encerrar batalha / limpar overlays
        page.evaluate("""() => {
          document.querySelector('.arena [data-fugir]')?.click();
          document.querySelector('#res-batalha-overlay [data-rb-voltar]')?.click();
          document.getElementById('res-batalha-overlay')?.remove();
          document.getElementById('modal-campanha-mini')?.classList.remove('aberto');
        }""")
        page.wait_for_timeout(350)

        # 7. Mochila (item 1e)
        page.evaluate("() => window.regiaoExp?.abrir?.('descanso')")
        page.wait_for_timeout(250)
        page.locator('#modal-exp [data-desc-ir="mochila"]').first.click()
        page.wait_for_selector("#modal-mochila.aberto", timeout=6000)
        page.wait_for_timeout(350)
        pr = salvar_print(page, vp_slug, "07-mochila")
        info = inspecionar_layout(page, "#modal-mochila")
        st, obs = avaliar_status(info)
        linhas.append({"tela": "Mochila", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})
        page.evaluate("() => document.querySelector('#modal-mochila .btn-fechar')?.click()")
        page.wait_for_timeout(200)

        # 8-10. Calabouços, Relíquias, Missões
        for slug, nome, alvo in [
            ("08-calaboucos", "Calabouços", "calaboucos"),
            ("09-reliquias", "Relíquias", "reliquias"),
            ("10-missoes", "Missões", "missoes"),
        ]:
            page.evaluate("(a) => window.regiaoExp?.abrir?.(a)", alvo)
            page.wait_for_timeout(450)
            pr = salvar_print(page, vp_slug, slug)
            info = inspecionar_layout(page, "#modal-exp")
            st, obs = avaliar_status(info)
            linhas.append({"tela": nome, "orientacao": vp_label, "status": st, "print": pr, "obs": obs})

        # 11. Passe
        page.evaluate("() => window.regiaoExp?.abrir?.('descanso')")
        page.wait_for_timeout(250)
        page.locator('#modal-exp [data-desc-ir="passe"]').first.click()
        page.wait_for_timeout(450)
        pr = salvar_print(page, vp_slug, "11-passe")
        sel_passe = "#modal-temporada" if page.locator("#modal-temporada.aberto").count() else "#modal-exp"
        info = inspecionar_layout(page, sel_passe)
        st, obs = avaliar_status(info)
        linhas.append({"tela": "Passe", "orientacao": vp_label, "status": st, "print": pr, "obs": obs})

        browser.close()
    return linhas


def main() -> int:
    srv, base_url = start_server()
    todas: list[dict[str, str]] = []
    try:
        for vp_slug, vp_label, vp_cfg in VIEWPORTS:
            for tentativa in range(6):
                try:
                    todas.extend(rodar_vp(base_url, vp_slug, vp_label, vp_cfg))
                    break
                except Exception as exc:
                    if tentativa == 5:
                        raise
                    print(f"[{vp_slug}] retry {tentativa + 1}: {exc}", flush=True)
                    time.sleep(2)
    finally:
        srv.shutdown()

    md = [
        "# Auditoria Visual — Branch `lab` (`876d8ff`)",
        "",
        "| Tela | Orientação | Status | Print | Observação |",
        "|---|---|---|---|---|",
    ]
    for l in todas:
        md.append(f"| {l['tela']} | {l['orientacao']} | **{l['status']}** | `{l['print']}` | {l['obs']} |")
    REL_MD.write_text("\n".join(md) + "\n", encoding="utf-8")
    resumo = {k: sum(1 for l in todas if l["status"] == k) for k in ("OK", "PARCIAL", "FALHA")}
    print(f"AUDITORIA_CONCLUIDA: {json.dumps(resumo)}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
