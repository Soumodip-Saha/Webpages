# Odd One Out — Live Multiplayer Party Game

A fast, ultra-low-data, cross-device multiplayer social deduction party game powered by **Cloudflare Workers & SQLite-backed Durable Objects** (with optional WebRTC P2P and Solo Bot Demo modes).

---

## How to Play

1. **Create or Join a Lobby (Default 4–16 Players, Host Adjustable up to 50):**
   - The **Host** enters their name, a custom room code (3–14 characters), **Max Players** (default `16`, adjustable from `4` to `50` at creation or in the waiting room), and an optional **Number of Rounds** (`1–50`, or leave blank for endless mode with an **END** button).
   - Other players join from any phone, tablet, or laptop using the room code or by tapping a room in the **Live & Ongoing Lobbies** list (showing room code, host name, player count, pre-set rounds, and status).
   - **Join Ongoing Games:** Players can click an ongoing lobby to view active players and **Request to Join Next Round**. The Host can **Allow** or **Deny**; approved players wait on a queued screen, enter automatically on the next round, and trigger a live join notification for everyone.
   - **Mobile Refresh / Reconnect Recovery:** If you accidentally refresh or switch apps on mobile, your seat, score, and role are saved in `sessionStorage` and restored automatically.
2. **6-Second Auto-Start:**
   - Once at least **4 players** are in the lobby, the Host starts the game and a **6-second countdown** begins.
   - The ongoing round count (`Round X` or `Round X / Y`) is always displayed to all players.
3. **Secret Questions (90s Timer + Independent Skip):**
   - Each round picks a random, non-repeating pair from **466 question pairs (932 unique questions)**.
   - **1 randomly selected player** is the secret **Odd One** and receives a slightly different question; all other players receive the normal question.
   - Everyone gets **90 seconds** to read their question (with an independent **Skip Question Timer** button), then the question disappears and each player submits their answer (with an independent **90-second Answer Timer** and skip option) before waiting for others to finish.
4. **Live Poll (Compulsory 1 Locked Vote + No-Consensus Rule):**
   - All answers are revealed while the questions remain hidden.
   - Poll duration is **45 seconds** (automatically increased by **+30s to 75s** when more than 16 players are in the game).
   - Voting is **compulsory** for all players (`-30` penalty for abstaining). Every player casts **1 locked vote** (cannot be changed once submitted; self-voting is allowed).
   - **No Consensus Protection (`maxVotes >= 2`):** If the highest vote count is `<= 1` (e.g., everyone received 1 vote), no one is busted and the Odd One escapes.
5. **Results & Scoring:**
   - Reveals **1) Odd One Decided by Others**, **2) The Real Odd One**, both questions, and every player's submitted answer, accompanied by a **Busted** sound effect if caught or an **"Oh noo !!"** sound if the Odd One escapes.
   - **Scoring:**
     - **Right vote** (voting for the real Odd One): **`+12`**
     - **Wrong vote** (voting for an innocent player): **`-10`**
     - **Abstaining from voting:** **`-30`**
     - **Odd One hidden** (did not receive the maximum votes, or `maxVotes <= 1`): **`+20`** (plus their own vote score)
     - **Odd One busted** (received the maximum votes with `maxVotes >= 2`): **`-24`** (plus their own vote score)
6. **Game Over, Final Standings & Superlatives:**
   - When all pre-set rounds are completed or the Host presses **END**, the **Final Standings** screen displays the **Top 3 Players**, **End-of-Game Superlatives** (*Master Detective*, *Mastermind*, *Most Sus*), and **All Players** sorted in descending order with **dense ranking** (`1, 1, 2...`).
   - Results stay visible for **30 seconds** before returning everyone to the home page (with a **Skip → Home** button).

---

## Deploy on Cloudflare Workers & Durable Objects (Free Plan)

```bash
npm install
npx wrangler login
npx wrangler deploy
```
