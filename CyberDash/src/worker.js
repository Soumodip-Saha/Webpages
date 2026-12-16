/**
 * CyberDash Cloudflare Worker + Durable Objects
 * - Static Assets via env.ASSETS (including manifest.json & sw.js)
 * - /ws/:roomCode -> Server-authoritative GameRoom Durable Object (max 4 players, host migration, bot takeover)
 * - /api/profile/:syncKey -> ProfileStore Durable Object (cross-device profile sync + gameplay device lock)
 * - /api/leaderboard -> LeaderboardStore Durable Object (global cross-device Hall of Fame)
 */

import { DurableObject } from "cloudflare:workers";

function sanitizeText(val, maxLen = 14, fallback = "PILOT") {
  const clean = String(val || "").replace(/[^A-Za-z0-9 _-]/g, "").trim().slice(0, maxLen);
  return clean || fallback;
}

function securityHeaders(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    ...extra,
  };
}

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    ...extra,
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders({ "Content-Type": "application/json", ...securityHeaders() }),
  });
}

const BOT_POOL = [
  "APEX-01", "VEX-7", "NOVA-AI", "KRAKEN", "SPECTRE",
  "PULSE-9", "ORION", "BYTE-X", "ZEPHYR", "TITAN-0"
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    if (url.pathname === "/favicon.ico") {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="24" fill="#05030a"/><rect x="22" y="28" width="84" height="72" rx="14" fill="none" stroke="#00f0ff" stroke-width="8"/><path d="M42 52h44v16H42z" fill="#ff0077"/></svg>`;
      return new Response(svg, {
        status: 200,
        headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400", ...securityHeaders() },
      });
    }

    // 1. WebSocket Multiplayer Room: /ws/:roomCode
    if (url.pathname.startsWith("/ws/")) {
      const roomCode = url.pathname.slice(4).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (!roomCode || roomCode.length < 4) {
        return new Response("Invalid room code", { status: 400 });
      }
      const id = env.GAME_ROOMS.idFromName(roomCode);
      const stub = env.GAME_ROOMS.get(id);
      return stub.fetch(request);
    }

    // 2. Cross-Device Profile Sync API: /api/profile/:syncKey[/lock|/unlock]
    if (url.pathname.startsWith("/api/profile/")) {
      const parts = url.pathname.slice("/api/profile/".length).split("/").filter(Boolean);
      const syncKey = (parts[0] || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (!syncKey || syncKey.length < 3) {
        return jsonResponse({ error: "Invalid sync ID" }, 400);
      }
      const id = env.PROFILE_STORE.idFromName(syncKey);
      const stub = env.PROFILE_STORE.get(id);
      return stub.fetch(request);
    }

    // 3. Global Cross-Device Hall of Fame: /api/leaderboard
    if (url.pathname === "/api/leaderboard") {
      const id = env.LEADERBOARD_STORE.idFromName("GLOBAL_HALL_OF_FAME");
      const stub = env.LEADERBOARD_STORE.get(id);
      return stub.fetch(request);
    }

    // 4. Static Assets
    return env.ASSETS.fetch(request);
  },
};

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
    this.metaBySocket = new WeakMap();
    this.state = {
      roomCode: "",
      hostId: null,
      roomSeed: Math.floor(Math.random() * 999999) + 1,
      worldIndex: 0,
      endless: false,
      inMatch: false,
      slots: [],
    };
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }
    const url = new URL(request.url);
    this.state.roomCode = url.pathname.slice(4).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast(payload, excludeWs = null) {
    const raw = JSON.stringify(payload);
    for (const sock of this.ctx.getWebSockets()) {
      if (sock !== excludeWs) {
        try {
          sock.send(raw);
        } catch {}
      }
    }
  }

  broadcastLobbyState() {
    this.broadcast({
      t: "LOBBY_STATE",
      room: this.state.roomCode,
      hostId: this.state.hostId,
      seed: this.state.roomSeed,
      worldIndex: this.state.worldIndex,
      endless: this.state.endless,
      inMatch: this.state.inMatch,
      slots: this.state.slots,
    });
  }

  migrateHostIfNeeded() {
    const hostAlive = this.state.slots.some(s => !s.isBot && s.connected && s.id === this.state.hostId);
    if (!hostAlive) {
      const nextHuman = this.state.slots.find(s => !s.isBot && s.connected);
      this.state.hostId = nextHuman ? nextHuman.id : null;
    }
  }

  webSocketMessage(ws, message) {
    const rawStr = typeof message === "string" ? message : new TextDecoder().decode(message);
    if (rawStr.length > 2048) return;
    let msg;
    try {
      msg = JSON.parse(rawStr);
    } catch {
      return;
    }
    if (!msg || !msg.t) return;

    if (msg.sender && msg.dev) {
      this.metaBySocket.set(ws, { sender: msg.sender, dev: msg.dev, room: this.state.roomCode });
    }

    if (msg.t === "CREATE_LOBBY") {
      const p = msg.prof || {};
      this.state.worldIndex = msg.worldIndex || 0;
      this.state.endless = !!msg.endless;
      this.state.inMatch = false;
      this.state.roomSeed = Math.floor(Math.random() * 999999) + 1;
      this.state.hostId = p.id;
      this.state.slots = [{
        id: p.id,
        name: sanitizeText(p.name, 14, "PILOT"),
        charIndex: p.charIndex || 0,
        isBot: false,
        botTakeover: false,
        deviceId: p.deviceId || msg.dev,
        connected: true,
        lastSeen: Date.now(),
        score: 0,
        distance: 0,
        hearts: 2,
        alive: true,
        y: 0,
        vy: 0,
        isSliding: false,
        invincible: false,
      }];
      this.broadcastLobbyState();
      return;
    }

    if (msg.t === "JOIN_REQ") {
      const p = msg.prof || {};
      const existing = this.state.slots.find(s => s.id === p.id);
      if (existing) {
        if (this.state.inMatch && existing.connected && !existing.botTakeover && existing.deviceId !== p.deviceId) {
          ws.send(JSON.stringify({
            t: "JOIN_ERR",
            room: this.state.roomCode,
            target: p.id,
            msg: "Switching device during gameplay is not allowed.",
          }));
          return;
        }
        existing.botTakeover = false;
        existing.connected = true;
        existing.deviceId = p.deviceId || msg.dev;
        existing.lastSeen = Date.now();
      } else if (!this.state.inMatch && this.state.slots.length < 4) {
        if (!this.state.hostId) this.state.hostId = p.id;
        this.state.slots.push({
          id: p.id,
          name: sanitizeText(p.name, 14, "PILOT"),
          charIndex: p.charIndex || 0,
          isBot: false,
          botTakeover: false,
          deviceId: p.deviceId || msg.dev,
          connected: true,
          lastSeen: Date.now(),
          score: 0,
          distance: 0,
          hearts: 2,
          alive: true,
          y: 0,
          vy: 0,
          isSliding: false,
          invincible: false,
        });
      } else {
        ws.send(JSON.stringify({
          t: "JOIN_ERR",
          room: this.state.roomCode,
          target: p.id,
          msg: this.state.inMatch ? "Match already in progress." : "Room is full (max 4).",
        }));
        return;
      }
      this.migrateHostIfNeeded();
      this.broadcastLobbyState();
      return;
    }

    if (msg.t === "ADD_BOT" && msg.sender === this.state.hostId && !this.state.inMatch && this.state.slots.length < 4) {
      const used = new Set(this.state.slots.map(s => s.name));
      const avail = BOT_POOL.filter(n => !used.has(n));
      const pool = avail.length > 0 ? avail : BOT_POOL;
      const botName = pool[Math.floor(Math.random() * pool.length)];
      this.state.slots.push({
        id: "BOT_" + Math.random().toString(36).substring(2, 7).toUpperCase(),
        name: botName,
        charIndex: Math.floor(Math.random() * 10),
        isBot: true,
        botTakeover: false,
        deviceId: "BOT",
        connected: true,
        lastSeen: Date.now(),
        score: 0,
        distance: 0,
        hearts: 2,
        alive: true,
        y: 0,
        vy: 0,
        isSliding: false,
        invincible: false,
      });
      this.broadcastLobbyState();
      return;
    }

    if (msg.t === "REMOVE_SLOT" && msg.sender === this.state.hostId && !this.state.inMatch) {
      if (msg.targetId && msg.targetId !== this.state.hostId) {
        this.state.slots = this.state.slots.filter(s => s.id !== msg.targetId);
        this.broadcastLobbyState();
      }
      return;
    }

    if (msg.t === "START_MATCH" && msg.sender === this.state.hostId) {
      this.state.worldIndex = msg.worldIndex ?? this.state.worldIndex;
      this.state.endless = !!msg.endless;
      this.state.inMatch = true;
      this.state.roomSeed = Math.floor(Math.random() * 999999) + 1;
      this.state.slots.forEach(s => {
        s.score = 0;
        s.distance = 0;
        s.hearts = 2;
        s.alive = true;
        s.botTakeover = false;
      });
      this.broadcast({
        t: "START_MATCH",
        room: this.state.roomCode,
        hostId: this.state.hostId,
        seed: this.state.roomSeed,
        worldIndex: this.state.worldIndex,
        endless: this.state.endless,
        slots: this.state.slots,
      });
      return;
    }

    if (msg.t === "P_STATE" && Array.isArray(msg.d) && msg.d.length === 8 && msg.d.every(v => typeof v === "number" && Number.isFinite(v))) {
      const slot = this.state.slots.find(s => s.id === msg.sender);
      if (slot) {
        slot.y = msg.d[0];
        slot.vy = msg.d[1];
        slot.isSliding = !!msg.d[2];
        slot.invincible = !!msg.d[3];
        slot.hearts = msg.d[4];
        slot.score = msg.d[5];
        slot.distance = msg.d[6];
        slot.alive = !!msg.d[7];
        slot.connected = true;
        slot.botTakeover = false;
        slot.lastSeen = Date.now();
      }
      this.broadcast(msg, ws);
      return;
    }

    if (msg.t === "REJOIN_REQ") {
      const slot = this.state.slots.find(s => s.id === msg.sender);
      if (slot) {
        slot.connected = true;
        slot.botTakeover = false;
        slot.lastSeen = Date.now();
      }
      this.broadcast(msg, ws);
      return;
    }

    if (msg.t === "LEAVE") {
      this.handleDisconnect(msg.sender, ws);
    }
  }

  handleDisconnect(senderId, ws = null) {
    const slot = this.state.slots.find(s => s.id === senderId);
    if (!slot) return;
    if (this.state.inMatch) {
      slot.connected = false;
      slot.botTakeover = true;
      this.broadcast({ t: "LEAVE", room: this.state.roomCode, sender: senderId, dev: slot.deviceId }, ws);
    } else {
      this.state.slots = this.state.slots.filter(s => s.id !== senderId);
      this.migrateHostIfNeeded();
      this.broadcastLobbyState();
    }
  }

  webSocketClose(ws) {
    const meta = this.metaBySocket.get(ws);
    if (meta && meta.sender) {
      this.handleDisconnect(meta.sender, ws);
    }
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }
}

export class ProfileStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const parts = url.pathname.slice("/api/profile/".length).split("/").filter(Boolean);
    const action = parts[1] || "";

    let stored = (await this.ctx.storage.get("profile")) || null;
    let lock = (await this.ctx.storage.get("lock")) || { deviceId: null, until: 0 };
    const now = Date.now();

    if (request.method === "GET") {
      if (!stored) {
        return jsonResponse({ error: "Profile not found for this Sync ID." }, 404);
      }
      const reqDev = url.searchParams.get("deviceId") || "";
      if (lock.until > now && lock.deviceId && reqDev && lock.deviceId !== reqDev) {
        return jsonResponse({ error: "Switching device during gameplay is not allowed." }, 409);
      }
      return jsonResponse({ profile: stored });
    }

    if (request.method === "POST" && action === "lock") {
      const body = await request.json().catch(() => ({}));
      if (lock.until > now && lock.deviceId && body.deviceId && lock.deviceId !== body.deviceId) {
        return jsonResponse({ error: "Switching device during gameplay is not allowed." }, 409);
      }
      lock = { deviceId: body.deviceId || null, until: now + 10 * 60 * 1000 };
      await this.ctx.storage.put("lock", lock);
      return jsonResponse({ ok: true });
    }

    if (request.method === "POST" && action === "unlock") {
      const body = await request.json().catch(() => ({}));
      if (!lock.deviceId || lock.deviceId === body.deviceId) {
        lock = { deviceId: null, until: 0 };
        await this.ctx.storage.put("lock", lock);
      }
      return jsonResponse({ ok: true });
    }

    if (request.method === "PUT") {
      const body = await request.json().catch(() => null);
      if (!body || !body.profile || !body.profile.id || !body.profile.name) {
        return jsonResponse({ error: "Invalid profile payload." }, 400);
      }
      if (lock.until > now && lock.deviceId && body.deviceId && lock.deviceId !== body.deviceId) {
        return jsonResponse({ error: "Switching device during gameplay is not allowed." }, 409);
      }

      const incoming = body.profile;
      if (stored) {
        stored = {
          ...stored,
          name: sanitizeText(incoming.name, 14, "PILOT"),
          charIndex: typeof incoming.charIndex === "number" ? incoming.charIndex : stored.charIndex,
          bestSingleScore: Math.max(stored.bestSingleScore || 0, incoming.bestSingleScore || 0),
          bestSingleDist: Math.max(stored.bestSingleDist || 0, incoming.bestSingleDist || 0),
          bestMultiScore: Math.max(stored.bestMultiScore || 0, incoming.bestMultiScore || 0),
          bestMultiDist: Math.max(stored.bestMultiDist || 0, incoming.bestMultiDist || 0),
          wins: Math.max(stored.wins || 0, incoming.wins || 0),
          gamesPlayed: Math.max(stored.gamesPlayed || 0, incoming.gamesPlayed || 0),
          syncKey: incoming.syncKey || stored.syncKey || "",
        };
      } else {
        stored = incoming;
      }

      await this.ctx.storage.put("profile", stored);
      return jsonResponse({ ok: true, profile: stored });
    }

    return jsonResponse({ error: "Method not allowed" }, 405);
  }
}

export class LeaderboardStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    let entries = (await this.ctx.storage.get("entries")) || [];

    if (request.method === "GET") {
      return jsonResponse({ entries });
    }

    if (request.method === "POST") {
      const body = await request.json().catch(() => null);
      if (!body || typeof body.score !== "number" || !body.pilot) {
        return jsonResponse({ error: "Invalid leaderboard entry." }, 400);
      }
      entries.push({
        pilot: sanitizeText(body.pilot, 14, "PILOT"),
        mode: body.mode === "MULTI" ? "MULTI" : "SOLO",
        character: sanitizeText(body.character, 20, "Neo"),
        world: sanitizeText(body.world, 24, "Cyber City"),
        distance: Math.floor(Number(body.distance) || 0),
        score: Math.floor(Number(body.score) || 0),
        date: new Date().toISOString().slice(0, 10),
      });
      entries.sort((a, b) => b.score - a.score);
      entries = entries.slice(0, 50);
      await this.ctx.storage.put("entries", entries);
      return jsonResponse({ ok: true, entries });
    }

    return jsonResponse({ error: "Method not allowed" }, 405);
  }
}
