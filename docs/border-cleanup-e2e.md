# Border cleanup — E2E record

Base commit: `c8202230` (PR #260 integrated in `lab`).

The CSS cleanup and neutral-icon fallback were exercised with `tools/e2e_jogador_novo.py --strict-quality` in landscape at all three required sizes. The strict run exited 0; all 23 journey checks passed in each viewport:

| Viewport | Journey checks | Page errors | Quality audit issues | HTTP / console |
|---|---:|---:|---:|---|
| 1280×720 | 23/23 PASS | 0 | 0 | 0 console errors, 0 HTTP errors |
| 844×390 | 23/23 PASS | 0 | 0 | 0 console errors, 0 HTTP errors |
| 740×360 | 23/23 PASS | 0 | 0 | 0 console errors, 0 HTTP errors |

Collision checks: all four boss maps passed.

`npm test`: 475 JavaScript tests and 75 Python tests passed. `git diff --check` is clean.
