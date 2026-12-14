# RadiiFlow Estimator

![version](https://img.shields.io/badge/version-0.1.0-e0592a)

**RadiiFlow — curved rail & stair estimator.** The third Flow estimator, beside [RailFlow](https://github.com/meistro57/RailFlow) and [StairFlow](https://github.com/meistro57/StairFlow), for the work that lives on a radius: spiral stairs first, then helical rails and stairs, then curved guardrails.

Built on [FlowCore](https://github.com/meistro57/FlowCore), the shared base under the Flow estimators.

## What it does (0.1.0 — spiral stairs)

- **Lay out** a spiral stair from floor-to-floor, diameter, tread angle and riser limit. It solves the risers, rotation to the landing, treads per turn, floor opening and helical rail length.
- **See it in 3D** — column, pie treads, balusters, the rolled helical rail, top landing, landing rail, upper floor and well rail.
- **Price it two ways, side by side:** fabricate it in the shop, or buy out a kit. Click either one to make it the bid.
- **Roll it out or in:** the helical rail goes to an outside roller or the shop's own bender, picked per job.
- **Screen it** against IRC 2018+, IBC or OSHA: clear width, riser, tread depth (walkline or 12" from the narrow edge), headroom, handrail height, baluster opening, landing width. *Screening only — not engineering.*

Every price ships as a **placeholder**. Load real kit prices, roller quotes and shop rates before bidding, and keep them out of git (`private/`).

### How a spiral is modeled

- Inches and degrees inside; feet-inches with fractions on screen.
- Tread *i* sits at *i* × riser and sweeps one tread angle; the top landing is the last riser.
- The landing is a square platform filling one corner of a square floor opening (opening = 2 × landing side; default landing = radius + 1"). Its outer edges sit on the floor framing; the edge that looks into the well gets the landing rail, and the rest of the opening gets the well rail.
- With stacked hubs, the treads' narrow edge is the hub face — width and tread depth are measured from there.

## Roadmap

- Helical stairs (open center, rolled stringers)
- Helical handrails on curved and straight stairs
- Curved balcony guardrails
- Proposal sheet and shop data import (via FlowCore's estimating layer)

## Run it

| | Shop server (Go) | Static (Python) |
|---|---|---|
| Start | `./run.sh` / `run.bat` with Go installed | `python serve.py` |
| Bids | shared by every estimator on the LAN | saved in each browser |
| Port | 8092 (next free one if busy) | 8092 (next free one if busy) |

## Develop

- `npm test` — Node 18+, no installs. The pipeline is `resolveSpiral()` (`js/spiral.js`) → `buildModel()` (`js/geometry.js`) → `estimate()` (`js/estimate.js`) → `codeCheck()` (`js/codecheck.js`); all four are pure and tested directly.
- Rules for every change are in [`CLAUDE.md`](CLAUDE.md): changelog entries, version bumps, no shop data, feet-inch units.
- GitHub Pages (optional): move [`docs/deploy-pages.yml.example`](docs/deploy-pages.yml.example) to `.github/workflows/deploy-pages.yml`. It publishes only the web files, never the servers.

MIT — see [`LICENSE`](LICENSE). Bundled: Three.js (MIT, [`vendor/three/LICENSE`](vendor/three/LICENSE)) and the Barlow typeface (SIL Open Font License, [`fonts/OFL-LICENSE.txt`](fonts/OFL-LICENSE.txt)).
