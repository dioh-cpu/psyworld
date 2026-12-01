#!/usr/bin/env python3
"""Exporta artes aprovadas do menu Equipe, sem ativar arquivos apenas descobertos.

Exemplo:
    python tools/exportar_fundos_equipe.py ../equipe-previa fogo agua planta
    python tools/exportar_fundos_equipe.py ../equipe-previa/fundos-originais terra luz
"""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent.parent
PASTA = "menus-v1/equipe/fundos"
DESTINO = ROOT / "assets/confusion/interface" / PASTA
MANIFESTO = ROOT / "confusion/web/teste-quarteirao/regiao1-equipe-fundos.js"
CABECALHO = "// Gerado por tools/exportar_fundos_equipe.py; não edite à mão.\nexport const FUNDOS_ORIGINAIS_EQUIPE = Object.freeze("
RODAPE = ");\n"
NOMES_APROVADOS = {"agua": "Agua", "fogo": "Fogo", "planta": "Planta"}


def executar(*args):
    return subprocess.run(args, cwd=ROOT, check=True, capture_output=True, text=True).stdout


def elementos():
    return set(json.loads(executar(
        "node", "--input-type=module", "-e",
        "import { NOME_ELEMENTO } from './confusion/web/core.js'; console.log(JSON.stringify(Object.keys(NOME_ELEMENTO)))",
    ))) - {"trevas"}  # O observatório de Trevas é mantido no caminho já publicado.


def tamanho_arte(caminho, codec):
    dados = json.loads(executar(
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "stream=codec_name,width,height", "-of", "json", str(caminho),
    ))["streams"]
    if len(dados) != 1 or dados[0]["codec_name"] != codec:
        raise ValueError(f"{caminho.name}: esperado arquivo {codec}")
    return dados[0]["width"], dados[0]["height"]


def fonte_para(origem, id_elemento):
    candidatos = [origem / f"{id_elemento}.png", origem / "fundos-originais" / f"{id_elemento}.png"]
    if id_elemento in NOMES_APROVADOS:
        candidatos.append(origem / f"Fundo-Equipe-{NOMES_APROVADOS[id_elemento]}.png")
    fontes = [p for p in candidatos if p.is_file()]
    if len(fontes) != 1:
        raise ValueError(f"{id_elemento}: esperado exatamente um PNG de origem, encontrei {len(fontes)}")
    return fontes[0]


def ler_manifesto(validos):
    if not MANIFESTO.exists():
        return {}
    texto = MANIFESTO.read_text(encoding="utf-8")
    if not texto.startswith(CABECALHO) or not texto.endswith(RODAPE):
        raise ValueError(f"Formato inesperado em {MANIFESTO.name}")
    mapa = json.loads(texto[len(CABECALHO):-len(RODAPE)])
    if not isinstance(mapa, dict):
        raise ValueError("Manifesto não contém um mapa de elementos.")
    for chave, caminho in mapa.items():
        if chave not in validos or caminho != f"{PASTA}/{chave}.webp":
            raise ValueError(f"Entrada fora dos caminhos aprovados: {chave}: {caminho}")
        if tamanho_arte(DESTINO / f"{chave}.webp", "webp") != (1600, 900):
            raise ValueError(f"{chave}: fundo já registrado deve ter 1600 × 900")
    return mapa


def converter(id_elemento, fonte, pasta):
    largura, altura = tamanho_arte(fonte, "png")
    if largura < 1280 or altura < 720 or abs(largura / altura - 16 / 9) > 0.055:
        raise ValueError(f"{fonte.name}: {largura}×{altura}; use 16:9 com pelo menos 1280×720")
    saida = pasta / f"{id_elemento}.webp"
    executar(
        "ffmpeg", "-v", "error", "-nostdin", "-y", "-threads", "2", "-i", str(fonte),
        "-map_metadata", "-1", "-frames:v", "1", "-vf", "scale=1600:900:flags=lanczos",
        "-c:v", "libwebp", "-preset", "picture", "-compression_level", "6",
        "-quality", "88", "-threads", "2", str(saida),
    )
    if tamanho_arte(saida, "webp") != (1600, 900) or saida.stat().st_size > 950 * 1024:
        raise ValueError(f"{saida.name}: tamanho de imagem ou peso fora do limite")
    print(f"{id_elemento}: {largura}×{altura} → 1600×900, {saida.stat().st_size / 1024:.0f} KiB")
    return saida


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("origem", type=Path)
    parser.add_argument("elementos", nargs="+", help="IDs aprovados; Trevas já usa o observatório.")
    args = parser.parse_args()
    try:
        validos = elementos()
        ids = sorted(set(args.elementos))
        if fora := set(ids) - validos:
            raise ValueError(f"IDs de elemento não disponíveis: {', '.join(sorted(fora))}")
        mapa = ler_manifesto(validos)
        fontes = [fonte_para(args.origem.resolve(), id_elemento) for id_elemento in ids]
        DESTINO.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(prefix=".conversao-", dir=DESTINO) as base:
            pasta = Path(base)
            with ThreadPoolExecutor(max_workers=min(3, len(ids))) as pool:
                saidas = list(pool.map(converter, ids, fontes, [pasta] * len(ids)))
            for id_elemento, saida in zip(ids, saidas):
                mapa[id_elemento] = f"{PASTA}/{saida.name}"
            texto = CABECALHO + json.dumps(mapa, ensure_ascii=False, sort_keys=True, indent=2) + RODAPE
            manifesto = pasta / MANIFESTO.name
            manifesto.write_text(texto, encoding="utf-8")
            for saida in saidas:
                saida.replace(DESTINO / saida.name)
            manifesto.replace(MANIFESTO)
    except (ValueError, OSError, subprocess.CalledProcessError) as erro:
        detalhe = getattr(erro, "stderr", None) or str(erro)
        parser.exit(1, f"Erro: {detalhe.strip()}\n")


if __name__ == "__main__":
    main()
