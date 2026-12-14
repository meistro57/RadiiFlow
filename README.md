# RadiiFlow Estimator

![version](https://img.shields.io/badge/version-0.0.1-e0592a)

**RadiiFlow — curved rail & stair estimator.** The third Flow estimator, beside [RailFlow](https://github.com/meistro57/RailFlow) and [StairFlow](https://github.com/meistro57/StairFlow), for the work that lives on a radius: spiral stairs first, then helical rails and stairs, then curved guardrails.

Built on [FlowCore](https://github.com/meistro57/FlowCore), the shared base under the Flow estimators.

> Skeleton only so far — the spiral stair lands in the first feature release.

## Run it

| | Shop server (Go) | Static (Python) |
|---|---|---|
| Start | `./run.sh` / `run.bat` with Go installed | `python serve.py` |
| Bids | shared by every estimator on the LAN | saved in each browser |
| Port | 8092 (next free one if busy) | 8092 (next free one if busy) |

## Develop

- `npm test` — Node 18+, no installs.
- Rules for every change are in [`CLAUDE.md`](CLAUDE.md): changelog entries, version bumps, no shop data, feet-inch units.
- GitHub Pages (optional): move [`docs/deploy-pages.yml.example`](docs/deploy-pages.yml.example) to `.github/workflows/deploy-pages.yml`. It publishes only the web files, never the servers.

MIT — see [`LICENSE`](LICENSE). Bundled: Three.js (MIT, [`vendor/three/LICENSE`](vendor/three/LICENSE)) and the Barlow typeface (SIL Open Font License, [`fonts/OFL-LICENSE.txt`](fonts/OFL-LICENSE.txt)).
