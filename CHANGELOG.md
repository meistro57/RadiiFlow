# Changelog

All notable changes to RadiiFlow. Versions follow [semantic versioning](https://semver.org/):
**patch** = fixes, **minor** = new features that keep saved bids and libraries loading,
**major** = anything that changes a saved bid's price or breaks a saved file.

Every change adds a line under **[Unreleased]** (Added / Changed / Fixed), in plain shop language.

## [Unreleased]

### Changed
- Added a spiral stair banner and a link to open RadiiFlow in the browser. Updated the README with setup, bid storage and pricing guidance.

## [0.1.0] — 2026-12-14

### Added
- **Spiral stairs.** Type the floor-to-floor and pick a diameter (4'-0" to 7'-0" or custom), tread angle (12 to 16 per turn), riser limit, turn direction, column size, and whether treads weld to the column or ride on stacked hub sleeves. Risers solve to the fewest that stay under your limit; rotation, treads per turn, floor opening and rail length update as you go.
- **3D view** of the column, pie treads and stiffeners, balusters, the rolled helical rail, the top landing with its landing rail, and the upper floor with a square opening squared to the landing, plus a well rail around the rest of the opening.
- **Bill of materials:** linear stock, plate (treads, landing, base plate), purchased parts and weights, with the helical rail listed as the rolled member — diameter, rise, sweep, length and pieces at 21' stock.
- **Fabricate vs. kit, priced side by side.** Fabricated: material + waste, shop hours, drafting, finish, install, delivery, overhead and profit. Kit: placeholder price by diameter and tread count, freight, mods allowance and install. Click either to make it the bid.
- **Rolling, picked per job:** send the helical rail out to a roller (per foot, per piece, minimum, freight) or roll it in-house (setup + hours per foot at the shop rate).
- **Code screening** against IRC 2018+ (walkline 12" out from the narrow edge, 6 3/4" min, walkline radius ≤ 24 1/2"), IBC and OSHA (7 1/2" min at 12" from the narrow edge): 26" clear width, 9 1/2" max riser, 6'-6" headroom (tread over tread and under the landing), handrail height, baluster opening and landing width. Balusters per tread default to the fewest that meet the opening. Screening only — not engineering.
- Bids save in the browser or on the shared Go server; export / import as a file; undo / redo; in-app changelog from the version badge.
- 40 tests, including 1,000 random spirals across every option.

### Notes
- Every price is a placeholder — kit prices, roller quotes and shop rates are examples until real numbers are loaded.

## [0.0.1] — 2026-12-14

### Added
- Project skeleton on **FlowCore 0.1.0**: feet-inch helpers, dialogs, form kit, UI icons, the static `serve.py` and the Go shop server (port 8092), version guard tests, and an example GitHub Pages workflow (`docs/deploy-pages.yml.example`).
