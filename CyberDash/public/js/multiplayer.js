/**
 * Multiplayer, AI Bots, Profile Manager & Deterministic PRNG for CyberDash.
 * Supports:
 * - Up to 4 players (Humans + 10 random AI Bots)
 * - Instantaneous low-data BroadcastChannel + Cloudflare Durable Objects WebSocket sync
 * - Mid-game disconnect -> Bot takeover -> Rejoin control handoff
 * - Device lock during active gameplay (prevents switching device mid-match)
 * - Profile CRUD (Create, Edit, Delete, Offline Sync Token + Cloud Sync) + Per-Mode High Scores
 */

const CYBERDASH_BOT_POOL = [
  'APEX-01', 'VEX-7', 'NOVA-AI', 'KRAKEN', 'SPECTRE',
  'PULSE-9', 'ORION', 'BYTE-X', 'ZEPHYR', 'TITAN-0'
];

function isCloudOriginAvailable() {
  if (typeof window === 'undefined' || !window.location) return false;
  const proto = window.location.protocol;
  const host = window.location.hostname || '';
  if (proto !== 'http:' && proto !== 'https:') return false;
  if (!host || host.includes('googleusercontent.com') || host.includes('scf.usercontent.goog')) return false;
  return true;
}

function createSeededRng(seed) {
  let a = (seed >>> 0) || 1337;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class ProfileManager {
  constructor() {
    this.storageKey = 'cyberdash_profiles_v2';
    this.activeKey = 'cyberdash_active_profile_id';
    this.deviceKey = 'cyberdash_device_id';
    this.deviceId = this.getOrCreateDeviceId();
    this.profiles = this.loadProfiles();
    this.activeProfileId = this.safeGet(this.activeKey, this.profiles[0].id);
    if (!this.getActiveProfile()) {
      this.activeProfileId = this.profiles[0].id;
      this.safeSet(this.activeKey, this.activeProfileId);
    }
  }

  safeGet(k, fallback = null) {
    try {
      const v = localStorage.getItem(k);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  safeSet(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  }

  getOrCreateDeviceId() {
    let id = this.safeGet(this.deviceKey, null);
    if (!id) {
      id = 'DEV_' + Math.random().toString(36).substring(2, 10).toUpperCase();
      this.safeSet(this.deviceKey, id);
    }
    return id;
  }

  loadProfiles() {
    try {
      const raw = this.safeGet(this.storageKey, null);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}

    const legacyName = this.safeGet('cyberdash_pilot', 'CYBER_ACE');
    const legacyBest = parseInt(this.safeGet('cyberdash_highscore', '0'), 10) || 0;
    const legacyDist = parseInt(this.safeGet('cyberdash_bestdist', '0'), 10) || 0;

    const defaultProfile = {
      id: 'PROF_' + Math.random().toString(36).substring(2, 9).toUpperCase(),
      name: legacyName,
      charIndex: parseInt(this.safeGet('cyberdash_character', '0'), 10) || 0,
      bestSingleScore: legacyBest,
      bestSingleDist: legacyDist,
      bestMultiScore: 0,
      bestMultiDist: 0,
      wins: 0,
      gamesPlayed: 0,
      syncKey: '',
      authToken: '',
      createdAt: Date.now()
    };
    this.saveProfiles([defaultProfile]);
    return [defaultProfile];
  }

  saveProfiles(list = this.profiles) {
    this.profiles = list;
    this.safeSet(this.storageKey, JSON.stringify(this.profiles));
  }

  getActiveProfile() {
    return this.profiles.find(p => p.id === this.activeProfileId) || this.profiles[0];
  }

  isCloudAuthenticated(p = this.getActiveProfile()) {
    return !!(p && p.syncKey && p.authToken);
  }

  setActiveProfile(id) {
    const found = this.profiles.find(p => p.id === id);
    if (!found) return null;
    this.activeProfileId = found.id;
    this.safeSet(this.activeKey, found.id);
    this.safeSet('cyberdash_pilot', found.name);
    return found;
  }

  createProfile(name, charIndex = 0) {
    const clean = (name || 'PILOT').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14) || 'PILOT';
    const profile = {
      id: 'PROF_' + Math.random().toString(36).substring(2, 9).toUpperCase(),
      name: clean,
      charIndex,
      bestSingleScore: 0,
      bestSingleDist: 0,
      bestMultiScore: 0,
      bestMultiDist: 0,
      wins: 0,
      gamesPlayed: 0,
      syncKey: '',
      authToken: '',
      createdAt: Date.now()
    };
    this.profiles.push(profile);
    this.saveProfiles();
    this.setActiveProfile(profile.id);
    return profile;
  }

  editProfile(id, newName, charIndex) {
    const p = this.profiles.find(x => x.id === id);
    if (!p) return null;
    if (newName) {
      p.name = newName.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14) || p.name;
    }
    if (typeof charIndex === 'number') {
      p.charIndex = charIndex;
    }
    this.saveProfiles();
    if (p.id === this.activeProfileId) {
      this.safeSet('cyberdash_pilot', p.name);
    }
    if (this.isCloudAuthenticated(p) && isCloudOriginAvailable()) {
      this.cloudSyncPush(p).catch(() => {});
    }
    return p;
  }

  deleteProfile(id) {
    if (this.profiles.length <= 1) return false;
    this.profiles = this.profiles.filter(p => p.id !== id);
    this.saveProfiles();
    if (this.activeProfileId === id) {
      this.setActiveProfile(this.profiles[0].id);
    }
    return true;
  }

  recordRun(mode, score, distance, won = false) {
    const p = this.getActiveProfile();
    if (!p) return { isNewRecord: false };
    p.gamesPlayed = (p.gamesPlayed || 0) + 1;
    let isNewRecord = false;
    if (mode === 'MULTI') {
      if (score > (p.bestMultiScore || 0)) {
        p.bestMultiScore = score;
        isNewRecord = true;
      }
      if (distance > (p.bestMultiDist || 0)) p.bestMultiDist = distance;
      if (won) p.wins = (p.wins || 0) + 1;
    } else {
      if (score > (p.bestSingleScore || 0)) {
        p.bestSingleScore = score;
        isNewRecord = true;
      }
      if (distance > (p.bestSingleDist || 0)) p.bestSingleDist = distance;
    }
    this.saveProfiles();
    if (this.isCloudAuthenticated(p) && isCloudOriginAvailable()) {
      this.cloudSyncPush(p).catch(() => {});
    }
    return { isNewRecord };
  }

  exportSyncCode(id = this.activeProfileId) {
    const p = this.profiles.find(x => x.id === id) || this.getActiveProfile();
    try {
      const { syncKey, authToken, ...safeExport } = p;
      return btoa(unescape(encodeURIComponent(JSON.stringify(safeExport))));
    } catch (e) {
      return '';
    }
  }

  mergeProfileData(data, authMeta = null) {
    if (!data || !data.id || !data.name) return null;
    const existingIdx = this.profiles.findIndex(p => p.id === data.id);
    if (existingIdx >= 0) {
      const ex = this.profiles[existingIdx];
      ex.name = data.name;
      ex.charIndex = typeof data.charIndex === 'number' ? data.charIndex : ex.charIndex;
      ex.bestSingleScore = Math.max(ex.bestSingleScore || 0, data.bestSingleScore || 0);
      ex.bestSingleDist = Math.max(ex.bestSingleDist || 0, data.bestSingleDist || 0);
      ex.bestMultiScore = Math.max(ex.bestMultiScore || 0, data.bestMultiScore || 0);
      ex.bestMultiDist = Math.max(ex.bestMultiDist || 0, data.bestMultiDist || 0);
      ex.wins = Math.max(ex.wins || 0, data.wins || 0);
      ex.gamesPlayed = Math.max(ex.gamesPlayed || 0, data.gamesPlayed || 0);
      if (authMeta?.syncKey) ex.syncKey = authMeta.syncKey;
      if (authMeta?.authToken) ex.authToken = authMeta.authToken;
    } else {
      this.profiles.push({
        id: data.id,
        name: data.name,
        charIndex: data.charIndex || 0,
        bestSingleScore: data.bestSingleScore || 0,
        bestSingleDist: data.bestSingleDist || 0,
        bestMultiScore: data.bestMultiScore || 0,
        bestMultiDist: data.bestMultiDist || 0,
        wins: data.wins || 0,
        gamesPlayed: data.gamesPlayed || 0,
        syncKey: authMeta?.syncKey || '',
        authToken: authMeta?.authToken || '',
        createdAt: data.createdAt || Date.now()
      });
    }
    this.saveProfiles();
    this.setActiveProfile(data.id);
    return this.getActiveProfile();
  }

  importSyncCode(code) {
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const data = JSON.parse(json);
      return this.mergeProfileData(data, null);
    } catch (e) {
      return null;
    }
  }

  getCloudBaseUrl() {
    const custom = this.safeGet('cyberdash_relay_http', '');
    if (custom && /^https?:\/\//.test(custom)) return custom.replace(/\/+$/, '');
    if (isCloudOriginAvailable()) return window.location.origin;
    return null;
  }

  async cloudRegister(syncKey, passcode) {
    const base = this.getCloudBaseUrl();
    if (!base) return { ok: false, error: 'Deploy to Cloudflare Workers for Cloud Accounts, or use Offline Backup.' };
    const cleanKey = (syncKey || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanKey.length < 3 || cleanKey.length > 16) return { ok: false, error: 'Sync ID must be 3–16 characters.' };
    if (!passcode || passcode.trim().length < 4) return { ok: false, error: 'Secret PIN must be at least 4 characters.' };

    const prof = this.getActiveProfile();
    const { syncKey: _sk, authToken: _at, ...cleanProf } = prof;

    try {
      const res = await fetch(`${base}/api/profile/${encodeURIComponent(cleanKey)}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: cleanProf, passcode: passcode.trim(), deviceId: this.deviceId })
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Registration failed.' };
      }
      const merged = this.mergeProfileData(data.profile, { syncKey: cleanKey, authToken: data.token });
      return { ok: true, profile: merged };
    } catch (e) {
      return { ok: false, error: 'Cloud server unreachable.' };
    }
  }

  async cloudLogin(syncKey, passcode) {
    const base = this.getCloudBaseUrl();
    if (!base) return { ok: false, error: 'Deploy to Cloudflare Workers for Cloud Accounts, or use Offline Backup.' };
    const cleanKey = (syncKey || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanKey.length < 3 || cleanKey.length > 16) return { ok: false, error: 'Sync ID must be 3–16 characters.' };
    if (!passcode || passcode.trim().length < 4) return { ok: false, error: 'Enter your Secret PIN (4+ characters).' };

    try {
      const res = await fetch(`${base}/api/profile/${encodeURIComponent(cleanKey)}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim(), deviceId: this.deviceId })
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Invalid Sync ID or PIN.' };
      }
      if (data.profile && data.token) {
        const merged = this.mergeProfileData(data.profile, { syncKey: cleanKey, authToken: data.token });
        return { ok: true, profile: merged };
      }
      return { ok: false, error: 'Invalid server response.' };
    } catch (e) {
      return { ok: false, error: 'Cloud server unreachable.' };
    }
  }

  async cloudSyncPush(prof = this.getActiveProfile()) {
    const base = this.getCloudBaseUrl();
    if (!base || !this.isCloudAuthenticated(prof)) {
      return { ok: false, error: 'Sign in with your Sync ID & PIN first.' };
    }
    const { syncKey, authToken, ...cleanProf } = prof;
    try {
      const res = await fetch(`${base}/api/profile/${encodeURIComponent(syncKey)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ profile: cleanProf, deviceId: this.deviceId })
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          prof.authToken = '';
          this.saveProfiles();
        }
        return { ok: false, error: data.error || 'Cloud sync failed.' };
      }
      if (data.profile) this.mergeProfileData(data.profile, { syncKey, authToken });
      return { ok: true, profile: this.getActiveProfile() };
    } catch (e) {
      return { ok: false, error: 'Cloud server unreachable.' };
    }
  }

  async cloudLogout() {
    const prof = this.getActiveProfile();
    const base = this.getCloudBaseUrl();
    if (prof && prof.syncKey && prof.authToken && base) {
      try {
        await fetch(`${base}/api/profile/${encodeURIComponent(prof.syncKey)}/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${prof.authToken}`
          }
        });
      } catch (e) {}
    }
    if (prof) {
      prof.syncKey = '';
      prof.authToken = '';
      this.saveProfiles();
    }
  }

  async setCloudGameplayLock(locked) {
    const prof = this.getActiveProfile();
    const base = this.getCloudBaseUrl();
    if (!this.isCloudAuthenticated(prof) || !base) return;
    try {
      await fetch(`${base}/api/profile/${encodeURIComponent(prof.syncKey)}/${locked ? 'lock' : 'unlock'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${prof.authToken}`
        },
        body: JSON.stringify({ deviceId: this.deviceId })
      });
    } catch (e) {}
  }
}

class BotAI {
  static update(runner, obstacles, pursuitBeams, groundY, speed, dt) {
    if (!runner.alive) return;
    const p = runner.player;
    const lookAhead = Math.max(150, speed * 0.42);

    for (let i = 0; i < pursuitBeams.length; i++) {
      const b = pursuitBeams[i];
      if (b.warnTimer > 0 && b.warnTimer < 0.42) {
        if (b.isHighLane) {
          if (p.isGrounded) p.startSlide();
        } else {
          if (p.isGrounded) p.startJump();
        }
        return;
      }
    }

    let nearest = null;
    let minDx = Infinity;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (!obs.isHazard) continue;
      const dx = obs.x - (p.x + p.w);
      if (dx > -12 && dx < lookAhead && dx < minDx) {
        minDx = dx;
        nearest = obs;
      }
    }

    if (nearest) {
      if (nearest.slideable) {
        if (minDx < 140 && p.isGrounded) {
          p.startSlide();
        }
      } else if (nearest.type === 'DRONE' && !nearest.slideable) {
        if (minDx < 110 && !p.isGrounded && p.y < groundY - 120) {
          p.startSlide();
        }
      } else {
        if (minDx < 125) {
          if (p.isGrounded) {
            p.startJump();
          } else if (p.vy > -40 && p.canDoubleJump && (nearest.type === 'LASER_BARRIER' || nearest.type === 'SPIKE_CLUSTER')) {
            p.startJump();
          }
        }
      }
    }
  }
}

class MultiplayerManager {
  constructor(profileManager) {
    this.pm = profileManager;
    this.channel = null;
    this.ws = null;
    this.wsReady = false;
    this.roomCode = null;
    this.roomSeed = 1337;
    this.isHost = false;
    this.inLobby = false;
    this.inMatch = false;
    this.maxPlayers = 4;
    this.slots = [];
    this.onUpdateUI = null;
    this.onMatchStart = null;
    this.onError = null;
    this.syncTimer = 0;
    this.heartbeatTimer = 0;
    this.pendingQueue = [];

    this.initChannel();
  }

  initChannel() {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        this.channel = new BroadcastChannel('cyberdash_mp_v1');
        this.channel.onmessage = (e) => this.handleMessage(e.data);
      }
    } catch (e) {}
  }

  getAutoWsUrl(roomCode) {
    if (!roomCode) return null;
    const customRelay = this.pm.safeGet('cyberdash_relay_ws', '');
    if (customRelay && /^wss?:\/\//.test(customRelay)) {
      return `${customRelay.replace(/\/+$/, '')}/ws/${roomCode}`;
    }
    if (isCloudOriginAvailable()) {
      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProto}//${window.location.host}/ws/${roomCode}`;
    }
    return null;
  }

  isCloudConnected() {
    return !!(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  connectRoomSocket(roomCode) {
    const url = this.getAutoWsUrl(roomCode);
    if (!url) return false;
    try {
      if (this.ws) {
        this.ws.onclose = null;
        this.ws.close();
      }
      this.wsReady = false;
      this.ws = new WebSocket(url);
      this.ws.onopen = () => {
        this.wsReady = true;
        while (this.pendingQueue.length > 0) {
          const item = this.pendingQueue.shift();
          try {
            this.ws.send(JSON.stringify(item));
          } catch (e) {}
        }
        if (this.onUpdateUI) this.onUpdateUI();
      };
      this.ws.onmessage = (e) => {
        try {
          this.handleMessage(JSON.parse(e.data));
        } catch (err) {}
      };
      this.ws.onclose = () => {
        this.wsReady = false;
        if (this.onUpdateUI) this.onUpdateUI();
      };
      this.ws.onerror = () => {
        this.wsReady = false;
      };
      return true;
    } catch (e) {
      return false;
    }
  }

  closeRoomSocket() {
    this.pendingQueue = [];
    this.wsReady = false;
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.close();
      } catch (e) {}
      this.ws = null;
    }
  }

  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  send(msg) {
    const payload = { ...msg, room: this.roomCode, sender: this.pm.getActiveProfile().id, dev: this.pm.deviceId };
    try {
      if (this.channel) this.channel.postMessage(payload);
    } catch (e) {}
    try {
      if (this.ws) {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify(payload));
        } else if (this.ws.readyState === WebSocket.CONNECTING) {
          this.pendingQueue.push(payload);
        }
      }
    } catch (e) {}
  }

  createLobby(worldIndex = 0, endless = false) {
    const prof = this.pm.getActiveProfile();
    this.roomCode = this.generateRoomCode();
    this.roomSeed = Math.floor(Math.random() * 999999) + 1;
    this.isHost = true;
    this.inLobby = true;
    this.inMatch = false;
    this.worldIndex = worldIndex;
    this.endless = endless;

    this.slots = [{
      id: prof.id,
      name: prof.name,
      charIndex: prof.charIndex || 0,
      isBot: false,
      botTakeover: false,
      deviceId: this.pm.deviceId,
      connected: true,
      lastSeen: Date.now(),
      score: 0,
      distance: 0,
      hearts: 2,
      alive: true,
      y: 0,
      vy: 0,
      isSliding: false,
      invincible: false
    }];

    this.connectRoomSocket(this.roomCode);
    this.send({
      t: 'CREATE_LOBBY',
      worldIndex,
      endless,
      prof: { id: prof.id, name: prof.name, charIndex: prof.charIndex || 0, deviceId: this.pm.deviceId }
    });
    this.broadcastLobbyState();
    if (this.onUpdateUI) this.onUpdateUI();
    return this.roomCode;
  }

  joinLobby(code) {
    const clean = (code || '').trim().toUpperCase();
    if (clean.length < 4) return false;
    this.roomCode = clean;
    this.isHost = false;
    this.inLobby = true;
    const prof = this.pm.getActiveProfile();

    this.connectRoomSocket(this.roomCode);
    this.send({
      t: 'JOIN_REQ',
      prof: { id: prof.id, name: prof.name, charIndex: prof.charIndex || 0, deviceId: this.pm.deviceId }
    });
    if (this.onUpdateUI) this.onUpdateUI();
    return true;
  }

  leaveLobby() {
    if (this.roomCode) {
      this.send({ t: 'LEAVE' });
    }
    this.closeRoomSocket();
    this.roomCode = null;
    this.isHost = false;
    this.inLobby = false;
    this.inMatch = false;
    this.slots = [];
    if (this.onUpdateUI) this.onUpdateUI();
  }

  addRandomBot() {
    if (!this.isHost || this.slots.length >= this.maxPlayers) return null;
    const usedNames = new Set(this.slots.map(s => s.name));
    const available = CYBERDASH_BOT_POOL.filter(n => !usedNames.has(n));
    const pool = available.length > 0 ? available : CYBERDASH_BOT_POOL;
    const botName = pool[Math.floor(Math.random() * pool.length)];
    const botChar = Math.floor(Math.random() * 10);

    const botSlot = {
      id: 'BOT_' + Math.random().toString(36).substring(2, 7).toUpperCase(),
      name: botName,
      charIndex: botChar,
      isBot: true,
      botTakeover: false,
      deviceId: 'BOT',
      connected: true,
      lastSeen: Date.now(),
      score: 0,
      distance: 0,
      hearts: 2,
      alive: true,
      y: 0,
      vy: 0,
      isSliding: false,
      invincible: false
    };
    if (this.isCloudConnected()) {
      this.send({ t: 'ADD_BOT' });
    } else {
      this.slots.push(botSlot);
      this.broadcastLobbyState();
    }
    if (this.onUpdateUI) this.onUpdateUI();
    return botSlot;
  }

  removeSlot(id) {
    if (!this.isHost) return;
    const prof = this.pm.getActiveProfile();
    if (id === prof.id) return;
    if (this.isCloudConnected()) {
      this.send({ t: 'REMOVE_SLOT', targetId: id });
    } else {
      this.slots = this.slots.filter(s => s.id !== id);
      this.broadcastLobbyState();
    }
    if (this.onUpdateUI) this.onUpdateUI();
  }

  broadcastLobbyState() {
    if (!this.isHost) return;
    this.send({
      t: 'LOBBY_STATE',
      seed: this.roomSeed,
      worldIndex: this.worldIndex,
      endless: this.endless,
      inMatch: this.inMatch,
      slots: this.slots
    });
  }

  startMatch(worldIndex, endless) {
    if (!this.isHost) return;
    this.worldIndex = worldIndex;
    this.endless = endless;
    this.inMatch = true;
    this.roomSeed = Math.floor(Math.random() * 999999) + 1;
    this.slots.forEach(s => {
      s.score = 0;
      s.distance = 0;
      s.hearts = 2;
      s.alive = true;
      s.botTakeover = false;
    });
    this.send({
      t: 'START_MATCH',
      seed: this.roomSeed,
      worldIndex: this.worldIndex,
      endless: this.endless,
      slots: this.slots
    });
    if (this.onMatchStart) this.onMatchStart(this.roomSeed, this.worldIndex, this.endless, this.slots);
  }

  sendLocalState(stateObj) {
    if (!this.inMatch || !this.roomCode) return;
    const pkt = [
      Math.round(stateObj.y),
      Math.round(stateObj.vy),
      stateObj.isSliding ? 1 : 0,
      stateObj.invincible ? 1 : 0,
      stateObj.hearts,
      Math.floor(stateObj.score),
      Math.floor(stateObj.distance),
      stateObj.alive ? 1 : 0
    ];
    const key = pkt.join(',');
    if (this._lastPktKey === key) return;
    this._lastPktKey = key;
    this.send({ t: 'P_STATE', d: pkt });
  }

  simulateDisconnect() {
    const prof = this.pm.getActiveProfile();
    const me = this.slots.find(s => s.id === prof.id);
    if (me && this.inMatch) {
      me.botTakeover = true;
      me.connected = false;
      this.send({ t: 'LEAVE' });
    }
  }

  simulateReconnect() {
    const prof = this.pm.getActiveProfile();
    const me = this.slots.find(s => s.id === prof.id);
    if (me && this.inMatch) {
      me.botTakeover = false;
      me.connected = true;
      me.lastSeen = Date.now();
      this.send({ t: 'REJOIN_REQ', prof: { id: prof.id, deviceId: this.pm.deviceId } });
    }
  }

  handleMessage(msg) {
    if (!msg || msg.room !== this.roomCode) return;
    const myId = this.pm.getActiveProfile().id;
    if (msg.sender === myId && (!msg.dev || msg.dev === this.pm.deviceId)) return;

    if (msg.t === 'JOIN_REQ' && this.isHost) {
      const p = msg.prof;
      const existing = this.slots.find(s => s.id === p.id);
      if (existing) {
        if (this.inMatch && existing.connected && !existing.botTakeover && existing.deviceId !== p.deviceId) {
          this.send({ t: 'JOIN_ERR', target: p.id, msg: 'Switching device during gameplay is not allowed.' });
          return;
        }
        existing.botTakeover = false;
        existing.connected = true;
        existing.deviceId = p.deviceId;
        existing.lastSeen = Date.now();
      } else if (!this.inMatch && this.slots.length < this.maxPlayers) {
        this.slots.push({
          id: p.id,
          name: p.name,
          charIndex: p.charIndex || 0,
          isBot: false,
          botTakeover: false,
          deviceId: p.deviceId,
          connected: true,
          lastSeen: Date.now(),
          score: 0,
          distance: 0,
          hearts: 2,
          alive: true,
          y: 0,
          vy: 0,
          isSliding: false,
          invincible: false
        });
      }
      this.broadcastLobbyState();
      if (this.onUpdateUI) this.onUpdateUI();
    } else if (msg.t === 'LOBBY_STATE') {
      if (msg.hostId) this.isHost = (msg.hostId === myId);
      else if (this.isHost) return;
      this.roomSeed = msg.seed;
      this.worldIndex = msg.worldIndex;
      this.endless = msg.endless;
      this.slots = msg.slots || [];
      if (msg.inMatch && !this.inMatch) {
        this.inMatch = true;
        if (this.onMatchStart) this.onMatchStart(this.roomSeed, this.worldIndex, this.endless, this.slots);
      }
      if (this.onUpdateUI) this.onUpdateUI();
    } else if (msg.t === 'START_MATCH' && (!this.isHost || !this.inMatch)) {
      this.roomSeed = msg.seed;
      this.worldIndex = msg.worldIndex;
      this.endless = msg.endless;
      this.slots = msg.slots || [];
      this.inMatch = true;
      if (this.onMatchStart) this.onMatchStart(this.roomSeed, this.worldIndex, this.endless, this.slots);
    } else if (msg.t === 'P_STATE') {
      const slot = this.slots.find(s => s.id === msg.sender);
      if (slot && Array.isArray(msg.d)) {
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
    } else if (msg.t === 'LEAVE') {
      const slot = this.slots.find(s => s.id === msg.sender);
      if (slot) {
        if (this.inMatch) {
          slot.connected = false;
          slot.botTakeover = true;
        } else if (this.isHost) {
          this.slots = this.slots.filter(s => s.id !== msg.sender);
          this.broadcastLobbyState();
          if (this.onUpdateUI) this.onUpdateUI();
        }
      }
    } else if (msg.t === 'REJOIN_REQ') {
      const slot = this.slots.find(s => s.id === msg.sender);
      if (slot) {
        slot.connected = true;
        slot.botTakeover = false;
        slot.lastSeen = Date.now();
      }
    } else if (msg.t === 'JOIN_ERR' && msg.target === myId) {
      if (this.onError) this.onError(msg.msg);
    }
  }

  checkTimeouts() {
    if (!this.inMatch) return;
    const now = Date.now();
    const myId = this.pm.getActiveProfile().id;
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.isBot && s.id !== myId && s.connected && (now - s.lastSeen > 3000)) {
        s.connected = false;
        s.botTakeover = true;
      }
    }
  }
}


async function fetchGlobalLeaderboard() {
  if (!isCloudOriginAvailable()) return null;
  try {
    const res = await fetch('/api/leaderboard');
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.entries) ? data.entries : null;
  } catch (e) {
    return null;
  }
}

async function submitGlobalScore(entry) {
  if (!isCloudOriginAvailable()) return false;
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry)
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

/**
 * Lightweight pure-JS QR Code renderer (Byte mode, ECC-L, Versions 1-4) for ?room=CODE invite links.
 */
function renderCompactQR(canvas, text) {
  if (!canvas || !text) return;
  const ctx = canvas.getContext('2d');
  // Minimal GF(256) Reed-Solomon + QR matrix encoder
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  const rsGen = (deg) => {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
      }
      poly = next;
    }
    return poly;
  };
  const rsEncode = (data, eccLen) => {
    const gen = rsGen(eccLen);
    const res = new Uint8Array(data.length + eccLen);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const factor = res[i];
      if (factor !== 0) {
        for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], factor);
      }
    }
    return res.slice(data.length);
  };

  const bytes = new TextEncoder().encode(text);
  // Versions 1..4 (ECC-L capacities: 17, 32, 53, 78 bytes; data codewords: 19, 34, 55, 80; ecc: 7, 10, 15, 20)
  const specs = [
    { v: 1, size: 21, cap: 17, dc: 19, ec: 7, align: [] },
    { v: 2, size: 25, cap: 32, dc: 34, ec: 10, align: [6, 18] },
    { v: 3, size: 29, cap: 53, dc: 55, ec: 15, align: [6, 22] },
    { v: 4, size: 33, cap: 78, dc: 80, ec: 20, align: [6, 26] }
  ];
  const spec = specs.find(s => bytes.length <= s.cap) || specs[3];
  const msgBytes = bytes.slice(0, spec.cap);

  const bits = [];
  const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  pushBits(0b0100, 4); // Byte mode
  pushBits(msgBytes.length, 8);
  for (const b of msgBytes) pushBits(b, 8);
  pushBits(0, Math.min(4, spec.dc * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (bits.length < spec.dc * 8) { pushBits(padBytes[pi % 2], 8); pi++; }

  const dataCW = new Uint8Array(spec.dc);
  for (let i = 0; i < spec.dc; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | bits[i * 8 + b];
    dataCW[i] = val;
  }
  const eccCW = rsEncode(dataCW, spec.ec);
  const allCW = new Uint8Array(spec.dc + spec.ec);
  allCW.set(dataCW);
  allCW.set(eccCW, spec.dc);

  const N = spec.size;
  const grid = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
  const reserved = Array.from({ length: N }, () => new Uint8Array(N));

  const setMod = (r, c, v, res = true) => {
    if (r >= 0 && r < N && c >= 0 && c < N) {
      grid[r][c] = v ? 1 : 0;
      if (res) reserved[r][c] = 1;
    }
  };
  const drawFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = inOuter && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setMod(rr, cc, dark, true);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  for (let i = 8; i < N - 8; i++) {
    setMod(6, i, i % 2 === 0, true);
    setMod(i, 6, i % 2 === 0, true);
  }
  setMod(N - 8, 8, 1, true);

  if (spec.align.length >= 2) {
    const a = spec.align[1];
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        setMod(a + r, a + c, dark, true);
      }
    }
  }

  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = 1;
    if (!reserved[i][8]) reserved[i][8] = 1;
    if (i < 8) {
      reserved[8][N - 1 - i] = 1;
      reserved[N - 1 - i][8] = 1;
    }
  }

  let bitIdx = 0;
  const totalBits = allCW.length * 8;
  let dir = -1;
  for (let col = N - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let row = dir === -1 ? N - 1 : 0; dir === -1 ? row >= 0 : row < N; row += dir) {
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[row][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (allCW[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          const mask = ((row + c) % 2 === 0) ? 1 : 0; // Mask 0
          grid[row][c] = bit ^ mask;
        }
      }
    }
    dir *= -1;
  }

  // Format info for ECC-L (01) + Mask 0 (000) -> 01000 -> BCH = 111011111000100
  const fmt = 0b111011111000100;
  for (let i = 0; i < 6; i++) {
    const v = (fmt >> (14 - i)) & 1;
    grid[8][i] = v;
    grid[N - 1 - i][8] = v;
  }
  grid[8][7] = (fmt >> 8) & 1;
  grid[8][8] = (fmt >> 7) & 1;
  grid[7][8] = (fmt >> 6) & 1;
  grid[N - 7][8] = (fmt >> 7) & 1;
  for (let i = 0; i < 8; i++) {
    const v = (fmt >> (7 - i)) & 1;
    if (i > 0) grid[8][N - 8 + i] = v;
    if (i < 6) grid[5 - i][8] = (fmt >> i) & 1;
  }

  const quiet = 2;
  const scale = Math.floor(canvas.width / (N + quiet * 2)) || 3;
  const dim = (N + quiet * 2) * scale;
  canvas.width = dim;
  canvas.height = dim;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = '#05030a';
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (grid[r][c] === 1) {
        ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  }
}
