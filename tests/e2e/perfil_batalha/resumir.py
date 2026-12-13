"""Lê os JSONL de medir.py e imprime um CSV compacto por amostra e etapa."""

import csv
import json
import sys
from pathlib import Path

colunas = [
    'grupo',
    'tela',
    'rep',
    'cache',
    'idles',
    'auto',
    'vel',
    'acao',
    'evento',
    'fase',
    'quadros',
    'p95_ms',
    'max_ms',
    'pausas_50',
    'descartados',
    'ativos_max',
    'idles_max',
    'idles_ocultos_quadros',
    'leitura_ms',
    'escrita_ms',
    'desenho_ms',
    'play_ms',
    'playing_ms',
    'callback_video_ms',
    'audio_ms',
    'impacto_ms',
    'audio_menos_impacto_ms',
    'pico_impacto',
    'alvo',
    'bloqueio_mudo_ou_espera',
    'erros',
]
out = csv.writer(sys.stdout, lineterminator='\n')
out.writerow(colunas)


def arredondar(x):
    return round(x, 2) if isinstance(x, float) else x


for arquivo in sys.argv[1:]:
    with Path(arquivo).open() as entrada:
        for r in map(json.loads, entrada):
            for nome in ['entrada', 'semClipe', 'habilidade', 'onda', 'volta']:
                f = r['fases'][nome]
                quadro = nome == 'habilidade'
                clip = next((c for c in r['clipes'] if c['fase'] == nome), {})
                impacto, alvo, _, pico = r['impactos'][0] if quadro and r['impactos'] else [None] * 4
                som = clip.get('som')
                dif = som - impacto if som is not None and impacto is not None else None
                falha = bool(clip and (clip.get('erro') or clip.get('mudo') or clip.get('esperas')))
                custos = [
                    r['canvas'].get(nome + '-' + k, {}).get('ms', 0)
                    for k in ('getImageData', 'putImageData', 'drawImage')
                ]
                out.writerow(
                    map(
                        arredondar,
                        [
                            Path(arquivo).stem,
                            r['tela'],
                            r['rep'],
                            r['cache'],
                            r['idles'],
                            int(r['auto']),
                            r['vel'],
                            r['acao'],
                            r.get('evento'),
                            nome,
                            f['n'],
                            f['p95'],
                            f['max'],
                            f['pausas'],
                            f['descartados'],
                            f['ativos'],
                            f['loops'],
                            f['ocultos'],
                            *custos,
                            clip.get('chamada'),
                            clip.get('playing'),
                            clip.get('frame'),
                            som,
                            impacto,
                            dif,
                            pico,
                            alvo,
                            int(falha),
                            len(r['erros']),
                        ],
                    )
                )
