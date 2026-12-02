#!/usr/bin/env python3
"""Estabiliza a linha dos pés de loops de animação dos Oníricos.

Alguns loops gerados sobem ou pulam ao longo dos quadros (ex.: ignaraz-f3: o leão
começa no chão e termina ~80 px acima). No Refúgio e na arena isso aparece como
Onírico flutuando, longe da etiqueta, ou sobrepondo o vizinho.

Para cada quadro mede a base (última linha com massa opaca relevante) e desloca o
quadro verticalmente para que todos fiquem na base do chão do próprio arquivo.
Geometria, escala e tamanho do quadro não mudam. Regrava .webm (VP9 com alfa) e
.webp animado com os mesmos exportadores de tools/processar_animacao.py.

Uso:
  python3 tools/estabilizar_base_animacoes.py assets/confusion/animacoes/ignaraz-f3/idle-direita.webm [...]
  python3 tools/estabilizar_base_animacoes.py --verificar <arquivos>   # só mede, código 1 se houver deriva
  # Quadros defeituosos (ex.: lanterna da cauda do ignaraz-f3 some nos quadros 18-31):
  python3 tools/estabilizar_base_animacoes.py --trecho 32-44,0-17 --vaivem <arquivo>
"""
from __future__ import annotations

import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from processar_animacao import exportar_webm_alfa, exportar_webp_animado  # noqa: E402

FPS = 12
LIMIAR_ALFA = 96
TOLERANCIA = 0.035  # fração da altura do quadro


def ler_quadros(webm: Path) -> np.ndarray:
    dims = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(webm)],
        capture_output=True, text=True, check=True).stdout.strip().split(",")
    w, h = int(dims[0]), int(dims[1])
    bruto = subprocess.run(
        ["ffmpeg", "-v", "error", "-c:v", "libvpx-vp9", "-i", str(webm), "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(bruto, np.uint8).reshape(-1, h, w, 4).copy()


def bases(quadros: np.ndarray) -> list[int | None]:
    out = []
    for q in quadros:
        linhas = (q[..., 3] >= LIMIAR_ALFA).sum(1)
        if linhas.max() < 3:
            out.append(None)
            continue
        ys = np.nonzero(linhas >= max(3, linhas.max() * 0.08))[0]
        out.append(int(ys.max()))
    return out


def deriva(quadros: np.ndarray) -> int:
    b = [x for x in bases(quadros) if x is not None]
    return (max(b) - min(b)) if b else 0


def estabilizar(quadros: np.ndarray) -> np.ndarray:
    b = bases(quadros)
    validas = [x for x in b if x is not None]
    alvo = max(validas)  # chão do próprio loop (bases já ignoram pixels soltos)
    saida = np.zeros_like(quadros)
    for i, (q, base) in enumerate(zip(quadros, b)):
        dy = 0 if base is None else alvo - base
        if dy > 0:
            saida[i, dy:] = q[:-dy]
        elif dy < 0:
            saida[i, :dy] = q[-dy:]
        else:
            saida[i] = q
    # Pixels soltos que estavam abaixo do corpo descem além do chão com o deslocamento:
    # nada fica abaixo da base do loop (a margem dos pés já é transparente no original).
    saida[:, alvo + 3:] = 0
    return saida


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("arquivos", nargs="+", type=Path)
    ap.add_argument("--verificar", action="store_true")
    ap.add_argument("--trecho", help="quadros a manter, em ordem, ex.: 32-44,0-17")
    ap.add_argument("--vaivem", action="store_true", help="loop de ida e volta (sem emenda)")
    args = ap.parse_args()
    falhas = 0
    for webm in args.arquivos:
        quadros = ler_quadros(webm)
        h = quadros.shape[1]
        antes = deriva(quadros)
        if args.verificar:
            ok = antes <= h * TOLERANCIA
            falhas += not ok
            print(f"{'ok ' if ok else 'DERIVA'} {webm} deriva={antes}px")
            continue
        if args.trecho:
            ordem = [i for parte in args.trecho.split(",") for a, b in [map(int, parte.split("-"))] for i in range(a, b + 1)]
            quadros = quadros[ordem]
        if args.vaivem:
            quadros = np.concatenate([quadros, quadros[-2:0:-1]])
        novos = estabilizar(quadros)
        imagens = [Image.fromarray(q, "RGBA") for q in novos]
        with tempfile.TemporaryDirectory() as tmp:
            kb_webm = exportar_webm_alfa(imagens, webm, FPS, Path(tmp))
        webp = webm.with_suffix(".webp")
        kb_webp = exportar_webp_animado(imagens, webp, FPS) if webp.exists() else None
        depois = deriva(ler_quadros(webm))
        print(f"{webm}: deriva {antes}px -> {depois}px (webm {kb_webm} KB, webp {kb_webp} KB)")
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
