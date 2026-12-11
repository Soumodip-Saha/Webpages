# Odd One Out — Live Multiplayer Party Game

A fast, ultra-low-data, cross-device multiplayer social deduction party game powered by **Cloudflare Workers & SQLite-backed Durable Objects** (with optional WebRTC P2P and Solo Bot Demo modes).

---

## How to Play

1. **Create or Join a Lobby (Default 4–16 Players, Host Adjustable up to 50):**
   - The **Host** enters their name, a custom room code (3–14 characters), **Max Players** (default `16`, adjustable from `4` to `50` at creation or in the waiting room), and an optional **Number of Rounds** (`1–50`, or leave blank for endless mode with an **END** button).
   - Other players join from any phone, tablet, or laptop using the room code or by tapping a room in the **Live & Ongoing Lobbies** list (showing room code, host name, player count, pre-set rounds, and status).
   - **Join Ongoing Games:** Players can click an ongoing lobby to view active players and **Request to Join Next Round**. The Host can **Allow** or **Deny**; approved players wait on a queued screen, enter automatically on the next round, and trigger a live join notification for everyone.
   - Live notifications alert everyone when players join or leave, showing joined count, open slots, and total leaves.
2. **6-Second Auto-Start:**
   - Once at least **4 players** are in the lobby, the Host starts the game and a **6-second countdown** begins.
   - The ongoing round count (`Round X` or `Round X / Y`) is always displayed to all players.
3. **Secret Questions (90s Timer + Independent Skip):**
   - Each round picks a random, non-repeating pair from **100 question pairs (200 unique questions)**.
   - **1 randomly selected player** is the secret **Odd One** and receives a slightly different question; all other players receive the normal question.
   - Everyone gets **90 seconds** to read their question (with an independent **Skip Question Timer** button), then the question disappears and each player submits their answer (with an independent **90-second Answer Timer** and skip option) before waiting for others to finish.
4. **Live Poll (Compulsory 1 Locked Vote):**
   - All answers are revealed while the questions remain hidden.
   - Poll duration is **45 seconds** (automatically increased by **+30s to 75s** when more than 16 players are in the game).
   - Voting is **compulsory** for all players. Every player casts **1 locked vote** (cannot be changed once submitted; self-voting is allowed). Live vote counts update in real time.
5. **Results & Scoring:**
   - Reveals **1) Odd One Decided by Others** (most voted), **2) The Real Odd One**, both questions, and every player's submitted answer, accompanied by a **Busted** sound effect if caught or an **"Oh noo !!"** sound if the Odd One escapes.
   - **Scoring:**
     - **Right vote** (voting for the real Odd One): **`+12`**
     - **Wrong vote** (voting for an innocent player): **`-10`**
     - **Abstaining from voting:** **`-30`**
     - **Odd One hidden** (did not receive the maximum votes): **`+20`** (plus their own vote score)
     - **Odd One busted** (received the maximum votes in the poll): **`-24`** (plus their own vote score)
   - Total scores persist across rounds until the Host clicks **Next Question →** (or **END** in endless mode).
6. **Game Over & Final Standings:**
   - When all pre-set rounds are completed or the Host presses **END**, the **Final Standings** screen displays the **Top 3 Players** and **All Players** sorted in descending order with **dense ranking** (tied scores share the same position without skipping numbers).
   - The results stay visible for **30 seconds** before automatically returning everyone to the home page (with a **Skip → Home** button).

---

## Features

- **Cross-Device & Responsive:** Works on mobile, tablet, and desktop browsers.
- **Global Live & Ongoing Lobbies:** Real-time directory powered by Cloudflare Durable Objects with WebSocket Hibernation and persistent storage, plus mid-game join requests.
- **16 Smart Bots (32,000 Preset Answers):** Add distinct bots in any mode; each bot has 10 personality-styled, question-related answers for all 200 questions.
- **Low-Data Real-Time Sync:** Compact JSON packets (~40–150 bytes per action) with a live data-usage counter and Web Audio API sound effects (join/leave chimes, countdown ticks, Busted stinger, "Oh noo !!" slide, and mute toggle).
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
