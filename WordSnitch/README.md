# WordSnitch — Multiplayer Secret-Word Chat Party Game

Real-time, ultra-low-bandwidth cross-device multiplayer party game for **2 to 16 players** with **24 unique AI bots**, powered by **Cloudflare Workers + Durable Objects (WebSocket Hibernation + SQLite)**.

## Features
- **Cross-Device Live Gameplay**: Phones, tablets, and desktops over a compact delta WebSocket protocol (minimal data usage).
- **2–16 Players + 24 Distinct Bots**: Each bot has its own personality, speaking style, mission-sneaking behavior, and "Caught You!" reactions.
- **Zero-Repeat Word Ledger**: SQLite-backed word tracking ensures no word is ever reused until exhausted. When low, the server fetches 10,000+ fresh words in the background without interrupting gameplay; if offline, it safely recycles the farthest-time-of-use words.
- **Missions & Auto-Validation**: Default 3 unique cards per player (host-configurable up to 10) with `3, 4, 3, 4...` point scaling. First to **10 points** wins.
- **"Caught You!" 30-Second Pause**: Press Caught You on any message to freeze chat for everyone and get 30 seconds to tap the secret word. Correct catch steals the points; wrong catch costs `-1` point, each with custom synthesized comedy sounds.
- **Live & Ongoing Lobbies**: Join waiting rooms instantly, or request to join ongoing games with live Host approval.
- **6-Second Start Countdown & 15-Second Post-Game Rankings**: Auto-ends on target score, all cards exhausted, or Host override, then returns to Home after 15 seconds.

## Quick Deploy (Cloudflare Workers Free Plan)
```bash
npm install
npx wrangler login
npx wrangler deploy
```

## Local Development
```bash
npm run dev
```
Open the local URL shown by Wrangler on any device on your network (or deploy to `*.workers.dev` for instant cross-device play).
