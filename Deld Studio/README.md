# DELD Studio Pro — Cloudflare Wrangler Deployment

Self-contained Digital Logic & IC Trainer Kit simulator with 43 standard 74LSxx ICs (14, 16, and 20-pin), an expandable pan/zoom workbench, short-circuit detection, separated BCD/direct 7-segment display modes, a built-in truth table & Quine-McCluskey K-Map solver, and mobile/touch support.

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
