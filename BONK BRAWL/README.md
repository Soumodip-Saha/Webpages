# BONK BRAWL — Cloudflare Wrangler Project

One-command deployable **Cloudflare Workers + Static Assets + Durable Objects** package (uses SQLite-backed Durable Objects for Free Tier compatibility).

## Deploy in 2 Commands
```bash
npm i -g wrangler
wrangler login
wrangler deploy
```
Once deployed, open your `https://bonk-brawl.<subdomain>.workers.dev` URL!
- The **Online Room** tab automatically fills in `wss://<your-worker>.workers.dev`.
- **Bots** start on **Easy** mode by default (switchable to Medium / Hard).
- Share the 4-character Room Code or inline **QR Code** with Player 2 (max 2 players per room, lobby closes on start, stay in lobby + Ready Up for next round, 1 active device per account with PIN-protected handoff).

## Local Dev
```bash
wrangler dev
```
