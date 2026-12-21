# DELD Studio Pro — Cloudflare Wrangler Deployment

Self-contained Digital Logic & IC Trainer Kit simulator with **1,820 ICs** spanning **13 package shapes** (`DIP`, `SOIC`, `TSSOP`, `SMD`, `QFP`, `QFN`, `DFN`, `LGA`, `BGA`, `PLCC`, `TO-220`, `TO-92`, `SOT-23`) from **4-pin to 32-pin** across 9 families:
- 7400-Series TTL/HC (206)
- 4000-Series CMOS (64)
- Analog & Interface (59)
- MCU / CPU / Memory (35)
- Power Mgmt & Motor Drivers (31)
- Opto, Sensors & Isolators (30)
- Comm & Wireless Interface (18)
- FPGA / CPLD / DSP / AI (11)
- Audio / Video (8)

Includes an expandable pan/zoom workbench, strict VCC/GND power-aware simulation, open-collector Wire-AND + pull-up support, short-circuit detection, separated BCD/direct 7-segment display modes, a live Logic Probe waveform viewer, a built-in truth table & Quine-McCluskey K-Map solver, and mobile/touch support.

## Quick Deploy with Cloudflare Wrangler

1. Install dependencies (optional, or use `npx`):
   ```bash
   npm install
   ```
2. Authenticate with Cloudflare (one-time):
   ```bash
   npx wrangler login
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Deploy live:
   ```bash
   npm run deploy
   ```

No backend server or build step is required—everything runs directly in the browser and deploys as static assets on Cloudflare's edge.
