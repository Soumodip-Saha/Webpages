# DELD Studio Pro

A self-contained, browser-based **Digital Logic & IC Trainer Kit Simulator** built as a single-file static app and ready to deploy on **Cloudflare Workers Static Assets** via Wrangler. No backend or build step is required.

## Highlights

- **1,820 Integrated Circuits** across 9 families and **13 package shapes** (`DIP`, `SOIC`, `TSSOP`, `SMD`, `QFP`, `QFN`, `DFN`, `LGA`, `BGA`, `PLCC`, `TO-220`, `TO-92`, `SOT-23`), from **4-pin to 208-pin**:
  - 7400-Series TTL / HC / Widebus / 1G–3G / Translators (**1,564**)
  - 4000-Series CMOS (**64**)
  - Analog & Interface (**59**)
  - MCU / CPU / Memory (**35**)
  - Power Management & Motor Drivers (**31**)
  - Opto, Sensors & Isolators (**30**)
  - Comm & Wireless Interface (**18**)
  - FPGA / CPLD / DSP / AI (**11**)
  - Audio / Video (**8**)
- **Accurate Two-Phase Sequential Simulation**: All **486 sequential ICs** (flip-flops, latches, counters, shift registers) run with `Pre-edge Settle → Sample → Atomic Commit → Post-edge Settle` so synchronous counters advance cleanly without race conditions. Active-low `PRE#` / `CLR#` inputs override the clock immediately (including dual-active `Q = 1, Q# = 1` on `74LS74`, `74LS76`, `CD4013`, `74109`, and `74112`).
- **Power-Aware Wiring**: Strict `VCC` / `GND` power gating (with an optional **Auto PWR** toggle), open-collector (`OC`) Wire-AND + pull-up resistor support, short-circuit / bus-contention detection, and toggleable **Curve / 90° Manhattan** routing.
- **Interactive Workbench**:
  - Infinite pan/zoom canvas with an auto-shown **Mini-map** for circuits with more than 20 nodes (click to pan).
  - Live vector **Magnifying Glass (`Z`)** with scroll-wheel zoom (`1.8×–5.0×`).
  - **CW (`↻`) / CCW (`↺`) rotation**, **Copy / Paste (`Ctrl+C` / `Ctrl+V`)** with internal wires preserved, and **universal component naming** (`✎` or double-click any IC, switch, LED, VCC, or GND).
  - **Top-layer pin label pills** rendered above wires so pin names and numbers stay readable in both dark and light themes.
  - **8 selectable LED colours** (click the LED bulb to cycle: Red, Green, Yellow, Blue, Orange, Purple, Cyan, White).
  - **Wires (`N`) tab** with live search/filter and click-to-highlight (halo, dimmed siblings, pulsing pin rings, and auto-pan).
- **Analysis & Debugging Tools**:
  - **Truth Table** generator (clones circuit state so live flip-flops are never mutated): sweeps up to **10 switches** (1,024 rows, holding extra switches at live state), paginates initial display at 256 rows with **Show all**, updates the `.live` row highlight in place when swept switches flip, and runs Quine–McCluskey minimization automatically for `≤ 8` inputs.
  - **K-Map Solver** for 2-, 3-, and 4-variable Boolean simplification.
  - **Logic Probe** waveform strip (right-click any IC pin to add a channel) with Pause/Clear and **CSV export** (`deld-probe.csv`).
  - **Single-Step Clock (`1↑`)** button that fires a clean `0 → 1 → 0` edge on all Clock nodes.
- **Persistence, Recycle Bin & Export**:
  - Local saves (`deld_v4_saved`) with **duplicate-name prompting** (OK updates and moves the previous version to the Recycle Bin; Cancel auto-numbers as `Name (2)`).
  - **30-day Recycle Bin** (`deld_v4_trash`) with Restore, Delete Forever, Empty, and automatic expiry cleanup.
  - **Backup / Restore (`.json`)** in the `Saved` tab, plus `localStorage` quota warnings.
  - **SVG / PNG schematic export** with clean dark and light-paper color conversion.

## Keyboard Shortcuts

| Action | Shortcut |
| --- | --- |
| Wire / Move / Select / Cut mode | `W` / `M` / `S` / `C` |
| Fit all nodes in view | `F` |
| Rotate clockwise / anticlockwise | `R` / `Shift+R` |
| Copy / Paste selected components | `Ctrl+C` / `Ctrl+V` |
| Delete selected components | `Del` / `Backspace` |
| Undo / Redo | `Ctrl+Z` / `Ctrl+Shift+Z` (`Ctrl+Y`) |
| Toggle Logic Probe | `P` |
| Toggle Magnifying Glass | `Z` |
| Autosave locally | `Ctrl+S` |
| Cancel (modal → loupe → wire/select) | `Esc` |
| Open Shortcuts & Component Guide | `?` |

## Project Structure

```text
.
├── public/
│   └── index.html      # Complete single-file simulator app
├── package.json        # Wrangler dev/deploy scripts
├── wrangler.jsonc      # Cloudflare Workers static assets config
├── .gitignore
└── README.md
```

## Quick Deploy with Cloudflare Wrangler

1. Install dependencies (optional, or run via `npx`):
   ```bash
   npm install
   ```
2. Sign in to Cloudflare (one-time):
   ```bash
   npx wrangler login
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Deploy to production:
   ```bash
   npm run deploy
   ```

## Local Storage Keys

- `deld_v4_saved` — Saved circuits library
- `deld_v4_trash` — 30-day Recycle Bin (auto-purged on read)
- `deld_v4_autosave` — Last manual autosave (`Ctrl+S`)
- `deld_v4_theme` — Dark / light theme preference
