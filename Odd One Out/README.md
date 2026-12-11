# Odd One Out — Live Multiplayer Party Game

A fast, ultra-low-data, cross-device multiplayer social deduction party game powered by **Cloudflare Workers & SQLite-backed Durable Objects** (with optional WebRTC P2P and Solo Bot Demo modes).

---

## How to Play

1. **Create or Join a Lobby (3–12 Players):**
   - The **Host** enters their name and any custom room code (3–14 characters) to create a lobby.
   - Other players join from any phone, tablet, or laptop using the room code or by tapping a room in the **Live & Ongoing Lobbies** list (showing room code, host name, player count, and status).
   - Live notifications alert everyone when players join or leave, showing joined count, open slots, and total leaves.
2. **6-Second Auto-Start:**
   - Once at least **3 players** are in the lobby, the Host starts the game and a **6-second countdown** begins.
3. **Secret Questions (90s Timer + Independent Skip):**
   - Each round picks a random, non-repeating pair from **100 question pairs (200 unique questions)**.
   - **1 randomly selected player** is the secret **Odd One** and receives a slightly different question; all other players receive the normal question.
   - Everyone gets **90 seconds** to read their question (with an independent **Skip Question Timer** button), then the question disappears and each player submits their answer (with an independent **90-second Answer Timer** and skip option) before waiting for others to finish.
4. **Live Poll (1 Locked Vote):**
   - All answers are revealed while the questions remain hidden.
   - Every player casts **1 locked vote** (cannot be changed once submitted; the Odd One may also vote for themselves). Live vote counts update in real time.
5. **Results & Scoring:**
   - Reveals **1) Odd One Decided by Others** (most voted), **2) The Real Odd One**, both questions, and every player's submitted answer.
   - **Scoring:**
     - **Right vote** (voting for the real Odd One): **`+12`**
     - **Wrong vote** (voting for an innocent player): **`-10`**
     - **Odd One hidden** (no other player voted for them): **`+20`** (plus their own vote score)
     - **Odd One exposed** (at least one other player voted for them): **`-24`** (plus their own vote score)
   - Total scores persist across rounds until the Host clicks **Next Question →**.

---

## Features

- **Cross-Device & Responsive:** Works on mobile, tablet, and desktop browsers.
- **Global Live & Ongoing Lobbies:** Real-time directory powered by Cloudflare Durable Objects with WebSocket Hibernation and persistent storage.
- **16 Smart Bots (32,000 Preset Answers):** Add up to 16 distinct bots in any mode; each bot has 10 personality-styled, question-related answers for all 200 questions.
- **Low-Data Real-Time Sync:** Compact JSON packets (~40–150 bytes per action) with a live data-usage counter and Web Audio API sound effects (with mute toggle).
- **3 Network Modes:**
  - **Backend Server (WebSocket):** Default when hosted on Cloudflare Workers.
  - **Online P2P (No Server):** PeerJS WebRTC fallback for standalone HTML use.
  - **Solo / Bot Demo:** Instant local testing with AI bots.

---

## Project Structure

```text
odd_one_out_cloudflare/
├── public/
│   └── index.html      # Single-file responsive frontend
├── src/
│   └── worker.js       # Cloudflare Worker + GameHub Durable Object (WebSockets & Alarms)
├── package.json        # Wrangler CLI dependency & scripts
├── wrangler.toml       # Cloudflare Workers + SQLite Durable Object config (Free Plan)
└── README.md
```

---

## Deploy on Cloudflare Workers & Durable Objects (Free Plan)

Runs **$0/month** with no credit card required, no sleep delays, and automatic `wss://` WebSockets.

1. Install [Node.js 18+](https://nodejs.org/) and dependencies:
   ```bash
   npm install
   ```
2. Log in to your Cloudflare account:
   ```bash
   npx wrangler login
   ```
3. Deploy live:
   ```bash
   npx wrangler deploy
   ```

### Local Development
```bash
npm run dev
```
