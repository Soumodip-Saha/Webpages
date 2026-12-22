/**
 * BONK BRAWL v2 — Ultra Low-Data 2-Player WebSocket Relay
 * Cloudflare Workers + Durable Objects
 *
 * Features:
 * - Strictly enforces MAX 2 PLAYERS per room code (no public/ongoing lobby list).
 * - Closes the lobby immediately once the host starts the match.
 * - Enforces ONLY 1 ACTIVE DEVICE per Account ID per room.
 * - Supports seamless mid-game device switching via ?takeover=1.
 * - Forfeit / disconnect (after short 6s grace) declares the opponent winner.
 * - Relays raw binary ArrayBuffer frames untouched (12 bytes per state tick).
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const m = url.pathname.match(/^\/room\/([A-Za-z0-9_-]{1,12})$/);
    if (m && request.headers.get('Upgrade') === 'websocket') {
      const code = m[1].toUpperCase();
      const id = env.GAME_ROOM.idFromName(code);
      return env.GAME_ROOM.get(id).fetch(request);
    }
    if (url.pathname === '/health') return new Response('ok', { headers: cors });
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Bonk Brawl Relay. Connect via wss://<host>/room/<CODE>', { status: 200, headers: cors });
  },
};

export class GameRoom {
  constructor(state) {
    this.state = state;
    this.slots = [null, null]; // { ws, acct, dev, name, timer }
    this.locked = false;       // true once match starts (lobby closed)
    this.matchActive = false;
    this.timeLimit = 120;
    this.startedAt = 0;
    this.ready = [false, false];
    this.scores = [0, 0];
    this.pins = ['', ''];
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }
    const url = new URL(request.url);
    const acct = (url.searchParams.get('acct') || '').trim().toUpperCase().slice(0, 16) || ('ANON-' + Math.random().toString(36).slice(2, 6));
    const dev = (url.searchParams.get('dev') || '').trim().slice(0, 24) || 'DEV';
    const name = (url.searchParams.get('name') || 'Player').slice(0, 18);
    const takeover = url.searchParams.get('takeover') === '1';
    const pin = (url.searchParams.get('pin') || '').replace(/\D/g,'').slice(0,4);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    // 1. Check if this account already owns a slot (1 device per account rule!)
    const existingIdx = this.slots.findIndex(s => s && s.acct === acct);
    let slot = -1;
    let takenOver = false;

    if (existingIdx !== -1) {
      const old = this.slots[existingIdx];
      if (this.pins[existingIdx] && pin !== this.pins[existingIdx]) {
        server.send(JSON.stringify({ t: 'account_active' }));
        server.close(4004, 'BAD_PIN');
        return new Response(null, { status: 101, webSocket: client });
      }
      if (old.dev !== dev && old.ws && old.ws.readyState === 1 && !takeover) {
        server.send(JSON.stringify({ t: 'account_active' }));
        server.close(4002, 'ACCOUNT_ACTIVE_ELSEWHERE');
        return new Response(null, { status: 101, webSocket: client });
      }
      // Seamless handoff / takeover!
      if (old.timer) clearTimeout(old.timer);
      if (old.ws && old.ws.readyState === 1 && old.dev !== dev) {
        try { old.ws.send(JSON.stringify({ t: 'switched_out' })); } catch (_) {}
        try { old.ws.close(4001, 'SWITCHED_DEVICE'); } catch (_) {}
        takenOver = true;
      }
      slot = existingIdx;
    } else {
      // 2. New player trying to join
      if (this.locked) {
        server.send(JSON.stringify({ t: 'closed' }));
        server.close(4003, 'LOBBY_CLOSED');
        return new Response(null, { status: 101, webSocket: client });
      }
      slot = this.slots[0] === null ? 0 : (this.slots[1] === null ? 1 : -1);
      if (slot === -1) {
        server.send(JSON.stringify({ t: 'full' }));
        server.close(4000, 'ROOM_FULL');
        return new Response(null, { status: 101, webSocket: client });
      }
    }

    this.slots[slot] = { ws: server, acct, dev, name, timer: null };
    if (pin && !this.pins[slot]) this.pins[slot] = pin;
    const elapsed = this.matchActive ? (Date.now() - this.startedAt) / 1000 : 0;
    const timeLeft = Math.max(1, this.timeLimit - elapsed);

    server.send(JSON.stringify({
      t: 'welcome',
      slot,
      count: this.playerCount(),
      takenOver,
      matchActive: this.matchActive,
      snapshot: this.matchActive ? { timeLimit: this.timeLimit, timeLeft } : null,
    }));
    this.broadcastJSON({ t: 'peer', count: this.playerCount(), names: this.playerNames() });

    server.addEventListener('message', (ev) => {
      if (typeof ev.data === 'string') {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.t === 'start' && slot === 0 && !this.matchActive) {
            this.locked = true;
            this.matchActive = true;
            this.timeLimit = Number(msg.timeLimit) || 120;
            this.startedAt = Date.now();
            return;
          }
          if (msg.t === 'ready') {
            this.ready[slot] = !!msg.ready;
            this.broadcastJSON({ t: 'ready_state', ready: this.ready });
            if (this.ready[0] && this.ready[1] && this.playerCount() === 2) {
              this.ready = [false, false];
              this.locked = true;
              this.matchActive = true;
              this.startedAt = Date.now();
              const mapId = Math.floor(Math.random() * 8);
              this.scores = [0, 0];
              this.broadcastJSON({ t: 'both_ready', mapId });
            }
            return;
          }
          if (msg.t === 'match_over') {
            this.matchActive = false;
            this.ready = [false, false];
            this.broadcastJSON({ t: 'ready_state', ready: this.ready });
            return;
          }
          if (msg.t === 'forfeit') {
            this.matchActive = false;
            this.locked = false;
            this.ready = [false, false];
            const opp = this.slots[1 - slot];
            if (opp && opp.ws && opp.ws.readyState === 1) {
              try { opp.ws.send(JSON.stringify({ t: 'opponent_left' })); } catch (_) {}
            }
            return;
          }
        } catch (_) {}
      }
      // Track authoritative score from binary state packet (type 1, bytes 10-11)
      if (ev.data instanceof ArrayBuffer && ev.data.byteLength >= 12) {
        const dv = new DataView(ev.data);
        if (dv.getUint8(0) === 1) {
          const reported = dv.getUint16(10);
          if (reported >= this.scores[slot] && reported - this.scores[slot] <= 120) this.scores[slot] = reported;
        }
      }
      // Binary frame passthrough (low data!)
      const opp = this.slots[1 - slot];
      if (opp && opp.ws && opp.ws.readyState === 1) {
        opp.ws.send(ev.data);
      }
    });

    const onDisconnect = () => {
      const cur = this.slots[slot];
      if (!cur || cur.ws !== server) return;
      if (this.matchActive) {
        // Short 6s grace window for mobile network blips / device handoff
        cur.ws = null;
        cur.timer = setTimeout(() => {
          if (this.slots[slot] && this.slots[slot].ws === null && this.matchActive) {
            this.matchActive = false;
            this.locked = false;
            const opp = this.slots[1 - slot];
            if (opp && opp.ws && opp.ws.readyState === 1) {
              try { opp.ws.send(JSON.stringify({ t: 'opponent_left' })); } catch (_) {}
            }
            this.slots[slot] = null;
            this.pins[slot] = '';
          }
        }, 6000);
      } else {
        this.slots[slot] = null;
        this.pins[slot] = '';
        this.ready[slot] = false;
        this.locked = false;
        this.broadcastJSON({ t: 'peer', count: this.playerCount(), names: this.playerNames() });
      }
    };
    server.addEventListener('close', onDisconnect);
    server.addEventListener('error', onDisconnect);

    return new Response(null, { status: 101, webSocket: client });
  }

  playerNames() {
    return [this.slots[0]?.name || 'P1', this.slots[1]?.name || 'P2'];
  }

  playerCount() {
    return (this.slots[0] && this.slots[0].ws ? 1 : 0) + (this.slots[1] && this.slots[1].ws ? 1 : 0);
  }

  broadcastJSON(obj) {
    const raw = JSON.stringify(obj);
    for (const s of this.slots) {
      if (s && s.ws && s.ws.readyState === 1) {
        try { s.ws.send(raw); } catch (_) {}
      }
    }
  }
}
