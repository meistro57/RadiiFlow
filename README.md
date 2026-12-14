<p align="center">
  <img src="docs/radiiflow-banner.svg" alt="RadiiFlow Estimator — a steel spiral stair with an orange helical handrail" width="100%">
</p>

<p align="center">
  <a href="https://meistro57.github.io/RadiiFlow/"><strong>Open RadiiFlow in your browser ↗</strong></a>
</p>

<p align="center">
  <img alt="Version 0.1.0" src="https://img.shields.io/badge/version-0.1.0-e0592a?style=flat-square">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-3D-333333?style=flat-square">
  <img alt="Go 1.22+" src="https://img.shields.io/badge/Go-1.22%2B-00ADD8?style=flat-square&amp;logo=go&amp;logoColor=white">
  <img alt="Local first" src="https://img.shields.io/badge/Local-first-ef762d?style=flat-square">
</p>

# RadiiFlow Estimator

**Should you build the spiral stair in your shop or buy a kit?** Lay out the stair once, inspect it in 3D and compare both prices side by side. Select either estimate to use it for the bid.

RadiiFlow shares [FlowCore](https://github.com/meistro57/FlowCore) with [RailFlow](https://github.com/meistro57/RailFlow) and [StairFlow](https://github.com/meistro57/StairFlow). This release covers spiral stairs, including the rolled helical handrail.

> [!IMPORTANT]
> **All prices are placeholders.** Enter current kit prices, roller quotes and shop rates before bidding. Keep shop data in `private/` and out of Git.

## Run it

From the project folder, run `run.bat` on Windows or `./run.sh` on macOS or Linux. Open the URL printed in the terminal. Both servers start at port **8092** and try the next free port if it’s busy.

| Where you work | How to start | Where bids and the parts library live |
|---|---|---|
| Across the shop | Run the launcher with Go 1.22+ installed | On the Go server, shared over the shop network |
| In one browser | Run `python serve.py` with Python 3 | In that browser’s local storage |

Without Go, the launcher uses Python. You can export a bid to a file and import it in another browser.

## From layout to bid

1. **Set the rise and diameter.** Enter the floor-to-floor height, diameter, tread angle and riser limit. Choose the turn direction, column size and either welded treads or stacked hub sleeves.
2. **Check the fit in 3D.** Follow the climb to the landing. Review the riser count, treads per turn, rotation, floor opening and well rail as you adjust the layout.
3. **Review the takeoff.** Check linear stock, plate, purchased parts and weights. The rolled rail has its own dimensions, including diameter, rise, sweep, length and piece count based on 21′ stock.
4. **Compare the two estimates.** Both include installation, delivery, overhead and profit. Select the option you want to bid.

| Fabricate in the shop | Buy a kit |
|---|---|
| Price material, waste, shop labor, drafting, finish and rolling. | Price the kit by diameter and tread count, then add freight and an allowance for modifications. |
| Compare an outside roller’s quote with setup and bending time at your shop rate. | Check the supplier’s current price against the same stair layout. |

### Code screening

Choose IRC 2018+, IBC or OSHA to screen clear width, riser height, tread depth, headroom, handrail height, baluster openings and landing width. **These checks are preliminary screening only. They do not replace engineering review.**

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

## Develop

Run `npm test` with Node.js 18 or newer. No package installation is required.

| Function | Purpose |
|---|---|
| [`resolveSpiral()`](js/spiral.js) | Calculate the stair layout. |
| [`buildModel()`](js/geometry.js) | Turn the layout into a material takeoff and rolled members. |
| [`estimate()`](js/estimate.js) | Price fabrication and kit options. |
| [`codeCheck()`](js/codecheck.js) | Screen the layout against the selected rules. |

- Rules for every change are in [`CLAUDE.md`](CLAUDE.md): changelog entries, version bumps, no shop data, feet-inch units.
- GitHub Pages (optional): move [`docs/deploy-pages.yml.example`](docs/deploy-pages.yml.example) to `.github/workflows/deploy-pages.yml`. It publishes only the web files, never the servers.

MIT — see [`LICENSE`](LICENSE). Bundled: Three.js (MIT, [`vendor/three/LICENSE`](vendor/three/LICENSE)) and the Barlow typeface (SIL Open Font License, [`fonts/OFL-LICENSE.txt`](fonts/OFL-LICENSE.txt)).
