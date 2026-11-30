# Border cleanup — E2E record

Base commit: `c8202230` (PR #260 integrated in `lab`).

The new CSS cleanup was exercised with `tools/e2e_jogador_novo.py` in landscape at all three required sizes. All 23 journey checks passed in each run:

| Viewport | Journey checks | Page errors | Quality audit issues | HTTP / console |
|---|---:|---:|---:|---|
| 1280×720 | 23/23 PASS | 0 | 0 | One console 404: missing `feedback-rodada/elementos-glamour/individuais/neutro.png` |
| 844×390 | 23/23 PASS | 0 | 0 | One console 404: missing `feedback-rodada/elementos-glamour/individuais/neutro.png` |
| 740×360 | 23/23 PASS | 0 | 0 | One console 404: missing `feedback-rodada/elementos-glamour/individuais/neutro.png` |

The strict-quality run therefore remains blocked by the missing neutral icon asset, unrelated to this CSS change. The fallback fix is being prepared separately; rerun strict-quality after that fix is included before marking this PR ready.

`npm test`: 475 JavaScript tests and 75 Python tests passed. `git diff --check` is clean.
