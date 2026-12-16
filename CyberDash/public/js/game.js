/**
 * Main Game Controller for CYBERDASH // Solo & Live 4P Multiplayer Endless Runner.
 */
function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    this.safeGet = (key, fallback = null) => {
      try {
        const val = localStorage.getItem(key);
        return val !== null ? val : fallback;
      } catch (e) {
        return fallback;
      }
    };
    this.safeSet = (key, val) => {
      try {
        localStorage.setItem(key, val);
      } catch (e) {}
    };

    // Profile & Multiplayer Managers
    this.profileMgr = new ProfileManager();
    this.mp = new MultiplayerManager(this.profileMgr);

    // UI Elements - HUD
    this.scoreValEl = document.getElementById('score-val');
    this.distValEl = document.getElementById('dist-val');
    this.bestLabelEl = document.getElementById('best-label');
    this.bestValEl = document.getElementById('best-val');
    this.heartsDisplayEl = document.getElementById('hearts-display');
    this.pilotNameHudEl = document.getElementById('pilot-name-hud');
    this.btnPilotHud = document.getElementById('btn-pilot-hud');
    this.btnPause = document.getElementById('btn-pause');
    this.missionsHudEl = document.getElementById('missions-hud');
    this.pursuitBannerEl = document.getElementById('pursuit-banner');
    this.mpRankBoardEl = document.getElementById('mp-rank-board');
    this.spectatorBannerEl = document.getElementById('spectator-banner');
    this.spectatorTextEl = document.getElementById('spectator-text');
    this.btnReclaimControl = document.getElementById('btn-reclaim-control');

    // UI Elements - Jukebox
    this.btnPrevSong = document.getElementById('btn-prev-song');
    this.btnNextSong = document.getElementById('btn-next-song');
    this.songDisplayEl = document.getElementById('song-display');
    this.songTitleHudEl = document.getElementById('song-title-hud');
    this.btnSound = document.getElementById('btn-sound');
    this.soundIconEl = document.getElementById('sound-icon');
    this.soundLabelEl = document.getElementById('sound-label');

    // UI Elements - Dashboard & Modals
    this.startModal = document.getElementById('start-modal');
    this.lobbyModal = document.getElementById('lobby-modal');
    this.pauseModal = document.getElementById('pause-modal');
    this.pauseStatsLineEl = document.getElementById('pause-stats-line');
    this.btnSimDisconnect = document.getElementById('btn-sim-disconnect');
    this.gameoverModal = document.getElementById('gameover-modal');
    this.gameoverTitleEl = document.getElementById('gameover-title');
    this.mpResultsListEl = document.getElementById('mp-results-list');
    this.charModal = document.getElementById('char-modal');
    this.worldModal = document.getElementById('world-modal');
    this.nameModal = document.getElementById('name-modal');
    this.renameCharModal = document.getElementById('rename-char-modal');
    this.customBuilderModal = document.getElementById('custom-builder-modal');
    this.leaderboardModal = document.getElementById('leaderboard-modal');
    this.btnLeaderboard = document.getElementById('btn-leaderboard');
    this.charToRenameIndex = -1;

    this.dashCharNameEl = document.getElementById('dash-char-name');
    this.dashWorldNameEl = document.getElementById('dash-world-name');
    this.gameoverPilotBannerEl = document.getElementById('gameover-pilot-banner');

    this.finalScoreEl = document.getElementById('final-score');
    this.finalDistEl = document.getElementById('final-distance');
    this.finalBestLabelEl = document.getElementById('final-best-label');
    this.finalBestEl = document.getElementById('final-best');
    this.comboBadge = document.getElementById('combo-badge');
    this.comboTitleEl = document.getElementById('combo-title');
    this.comboSubEl = document.getElementById('combo-sub');

    // Subsystems
    this.particles = new ParticleSystem();
    this.background = new Background(this.canvas);
    this.player = new Player(this.canvas, this.particles);
    this.obstacles = new ObstacleManager(this.canvas, this.particles);
    this.obstacles.setWorld(this.background.getCurrentWorld());

    // Game Modes & States
    this.mode = 'SOLO'; // 'SOLO' or 'MULTI'
    this.soloBotCount = 0; // 0..3 bots in solo mode
    this.state = 'MENU'; // 'MENU', 'PLAYING', 'PAUSED', 'GAMEOVER'
    this.localAlive = true;
    this.localBotTakeover = false;

    // Runner Instances for Bots & Remote Shadows
    this.botRunners = []; // { id, name, isBot, player, score, distance, hearts, alive, combo, comboTimer }
    this.remoteShadows = {}; // id -> Player instance

    // Lives / Heart System
    this.maxHearts = 3;
    this.hearts = 2;

    // Gameplay Metrics & Progression
    this.baseSpeed = 320;
    this.speed = this.baseSpeed;
    this.maxSpeed = 820;
    this.distance = 0;
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.maxComboTimer = 3.5;
    this.nextMilestone = 250;

    // Cyber Pursuit Boss Wave (every 500m)
    this.nextPursuitDist = 500;
    this.pursuitTimer = 0;
    this.pursuitBeamCooldown = 0;
    this.pursuitHighToggle = false;

    // Run Missions
    this.missions = [];

    // Screen Shake & Cooldown
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.restartCooldown = 0;

    // Loop Timing
    this.lastTime = 0;
    this.groundY = 0;

    // Device-independent scaling
    this.scaleFactor = 1.0;
    this.virtualWidth = 850;
    this.virtualHeight = 600;

    // Skills & Power-Ups System
    this.maxSkillCharges = 3;
    this.skillCharges = { gun: 1, snail: 1, jet: 1, spring: 1 };

    this.gunTimer = 0;
    this.gunDuration = 10;
    this.gunFireTimer = 0;
    this.gunFireInterval = 0.26;

    this.snailTimer = 0;
    this.snailDuration = 8;

    this.jetTimer = 0;
    this.jetDuration = 10;

    this.springTimer = 0;
    this.springDuration = 12;

    this.speedMultiplier = 1.0;
    this.skillsHudEl = document.getElementById('skills-hud');

    this.handleResize = this.handleResize.bind(this);
    this.handleOneButtonDown = this.handleOneButtonDown.bind(this);
    this.handleOneButtonUp = this.handleOneButtonUp.bind(this);
    this.loop = this.loop.bind(this);

    this.init();
  }

  get pilotName() {
    return this.profileMgr.getActiveProfile().name;
  }

  init() {
    this.handleResize();
    window.addEventListener('resize', this.handleResize);

    const prof = this.profileMgr.getActiveProfile();
    this.player.setCharacter(prof.charIndex || 0);

    const savedWorld = parseInt(this.safeGet('cyberdash_world', '0'), 10) || 0;
    this.background.selectWorld(savedWorld);
    this.obstacles.setWorld(this.background.getCurrentWorld());

    this.updatePilotUI();
    this.updateDashboardUI();
    this.updateJukeboxUI();
    this.updateHeartsUI();
    this.updateSkillDockUI();

    this.populateCharacterModal();
    this.populateWorldModal();
    this.setupModalEvents();
    this.setupMultiplayerEvents();

    if (window.location.search.includes('autostart')) {
      setTimeout(() => this.startSoloGame(), 50);
    }

    // Keyboard Input Listeners
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (this.hasOpenSecondaryModal()) {
          this.closeAllSecondaryModals();
        } else if (this.state === 'PLAYING') {
          this.pauseGame();
        } else if (this.state === 'PAUSED') {
          this.resumeGame();
        }
        return;
      }

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (e.repeat) return;
        this.handleOneButtonDown();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (e.repeat) return;
        if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) {
          if (this.player.startSlide()) {
            this.progressMission('slide', 1);
          }
        }
      } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
        if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) this.useSkillCharge('gun');
      } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) this.useSkillCharge('snail');
      } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
        if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) this.useSkillCharge('jet');
      } else if (e.code === 'Digit4' || e.code === 'Numpad4') {
        if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) this.useSkillCharge('spring');
      }
    });

    window.addEventListener('keyup', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.handleOneButtonUp();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this.player.endSlide();
      }
    });

    // Touch & Mouse Support
    let lastTouchTime = 0;
    let touchStartY = null;
    let swipedDown = false;

    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      lastTouchTime = Date.now();
      touchStartY = e.touches && e.touches[0] ? e.touches[0].clientY : null;
      swipedDown = false;
      this.handleOneButtonDown();
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      if (touchStartY !== null && !swipedDown && e.touches && e.touches[0]) {
        const dy = e.touches[0].clientY - touchStartY;
        if (dy > 36 && this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) {
          swipedDown = true;
          this.player.endJump();
          if (this.player.startSlide()) {
            this.progressMission('slide', 1);
          }
        }
      }
    }, { passive: true });

    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      touchStartY = null;
      this.handleOneButtonUp();
      this.player.endSlide();
    }, { passive: false });

    this.canvas.addEventListener('touchcancel', () => {
      touchStartY = null;
      this.handleOneButtonUp();
      this.player.endSlide();
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (Date.now() - lastTouchTime < 450) return;
      if (e.button === 0) {
        this.handleOneButtonDown();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.handleOneButtonUp();
      }
    });

    // Dedicated Mobile / Tablet Touch Action Buttons
    const touchControlsEl = document.getElementById('touch-controls');
    const btnTouchJump = document.getElementById('btn-touch-jump');
    const btnTouchSlide = document.getElementById('btn-touch-slide');
    this.touchControlsEl = touchControlsEl;

    if (btnTouchJump) {
      const onJumpDown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.handleOneButtonDown();
      };
      const onJumpUp = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.handleOneButtonUp();
      };
      btnTouchJump.addEventListener('touchstart', onJumpDown, { passive: false });
      btnTouchJump.addEventListener('touchend', onJumpUp, { passive: false });
      btnTouchJump.addEventListener('touchcancel', onJumpUp);
      btnTouchJump.addEventListener('mousedown', onJumpDown);
      btnTouchJump.addEventListener('mouseup', onJumpUp);
    }

    if (btnTouchSlide) {
      const onSlideDown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) {
          this.player.endJump();
          if (this.player.startSlide()) {
            this.progressMission('slide', 1);
          }
        }
      };
      const onSlideUp = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.player.endSlide();
      };
      btnTouchSlide.addEventListener('touchstart', onSlideDown, { passive: false });
      btnTouchSlide.addEventListener('touchend', onSlideUp, { passive: false });
      btnTouchSlide.addEventListener('touchcancel', onSlideUp);
      btnTouchSlide.addEventListener('mousedown', onSlideDown);
      btnTouchSlide.addEventListener('mouseup', onSlideUp);
    }


    // Start / Restart / Pause Buttons
    document.getElementById('btn-start').addEventListener('click', (e) => {
      e.stopPropagation();
      this.startSoloGame();
    });

    document.getElementById('btn-restart').addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.mode === 'MULTI') {
        this.gameoverModal.classList.add('hidden');
        this.lobbyModal.classList.remove('hidden');
        this.renderLobbyUI();
      } else {
        this.startSoloGame();
      }
    });

    document.getElementById('btn-gameover-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      this.returnToMenu();
    });

    // Solo Bots Selector
    const soloBotsCountEl = document.getElementById('solo-bots-count');
    const updateSoloBotsLabel = () => {
      soloBotsCountEl.textContent = `${this.soloBotCount} ${this.soloBotCount === 1 ? 'BOT' : 'BOTS'}`;
    };
    document.getElementById('btn-solo-bots-dec').addEventListener('click', (e) => {
      e.stopPropagation();
      this.soloBotCount = Math.max(0, this.soloBotCount - 1);
      updateSoloBotsLabel();
    });
    document.getElementById('btn-solo-bots-inc').addEventListener('click', (e) => {
      e.stopPropagation();
      this.soloBotCount = Math.min(3, this.soloBotCount + 1);
      updateSoloBotsLabel();
    });

    if (this.btnPause) {
      this.btnPause.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.state === 'PLAYING') this.pauseGame();
        else if (this.state === 'PAUSED') this.resumeGame();
      });
    }

    document.getElementById('btn-resume').addEventListener('click', (e) => {
      e.stopPropagation();
      this.resumeGame();
    });

    document.getElementById('btn-pause-restart').addEventListener('click', (e) => {
      e.stopPropagation();
      this.pauseModal.classList.add('hidden');
      if (this.mode === 'MULTI' && this.mp.isHost) {
        this.mp.startMatch(this.background.selectedWorldIndex, this.background.endlessCycle);
      } else {
        this.startSoloGame();
      }
    });

    document.getElementById('btn-pause-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      this.returnToMenu();
    });

    // Simulate Mid-Game Disconnect -> Bot Takeover -> Reclaim Control
    this.btnSimDisconnect.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.mode === 'MULTI' && this.state === 'PAUSED') {
        this.localBotTakeover = true;
        this.mp.simulateDisconnect();
        this.resumeGame();
        this.spectatorTextEl.textContent = '🤖 BOT TOOK OVER YOUR RUNNER!';
        this.btnReclaimControl.style.display = 'inline-flex';
        this.spectatorBannerEl.classList.remove('hidden');
      }
    });

    this.btnReclaimControl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.mode === 'MULTI' && this.localBotTakeover) {
        this.localBotTakeover = false;
        this.mp.simulateReconnect();
        this.btnReclaimControl.style.display = 'none';
        if (this.localAlive) {
          this.spectatorBannerEl.classList.add('hidden');
          this.particles.emitFloatingText(this.player.x + 30, this.player.y - 25, 'CONTROLS RESTORED!', '#00ff66', 18);
        } else {
          this.spectatorTextEl.textContent = '👁️ SPECTATING — MATCH CONTINUES UNTIL ALL RUNNERS CRASH';
        }
      }
    });

    this.btnSound.addEventListener('click', (e) => {
      e.stopPropagation();
      const isMuted = window.audioEngine.toggleMute();
      this.soundIconEl.textContent = isMuted ? '🔇' : '🔊';
      this.soundLabelEl.textContent = isMuted ? 'MUTED' : 'AUDIO';
    });

    const switchTrack = (dir) => {
      if (dir < 0) window.audioEngine.prevTrack();
      else window.audioEngine.nextTrack();
      this.updateJukeboxUI();
      if (this.state === 'PLAYING') {
        window.audioEngine.stopMusic();
        window.audioEngine.startMusic();
      }
    };

    this.btnPrevSong.addEventListener('click', (e) => { e.stopPropagation(); switchTrack(-1); });
    this.btnNextSong.addEventListener('click', (e) => { e.stopPropagation(); switchTrack(1); });
    this.songDisplayEl.addEventListener('click', (e) => { e.stopPropagation(); switchTrack(1); });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mode === 'MULTI' && this.state === 'PLAYING') {
          // In live multiplayer, tab-away triggers seamless bot takeover!
          this.localBotTakeover = true;
          this.mp.simulateDisconnect();
        } else if (this.state === 'PLAYING') {
          this.pauseGame();
        } else {
          window.audioEngine.stopMusic();
        }
      } else if (this.mode === 'MULTI' && this.state === 'PLAYING' && this.localBotTakeover) {
        this.localBotTakeover = false;
        this.mp.simulateReconnect();
        this.particles.emitFloatingText(this.player.x + 30, this.player.y - 25, 'WELCOME BACK!', '#00ff66', 18);
      }
    });

    window.addEventListener('beforeunload', () => {
      if (this.mp.roomCode) this.mp.leaveLobby();
    });

    const bindSkillBtn = (id, key) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) this.useSkillCharge(key);
      });
      btn.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
      btn.addEventListener('touchend', (e) => { e.stopPropagation(); }, { passive: true });
    };

    bindSkillBtn('btn-skill-gun', 'gun');
    bindSkillBtn('btn-skill-snail', 'snail');
    bindSkillBtn('btn-skill-jet', 'jet');
    bindSkillBtn('btn-skill-spring', 'spring');

    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  setupMultiplayerEvents() {
    this.mp.onUpdateUI = () => this.renderLobbyUI();
    this.mp.onError = (msg) => {
      const status = document.getElementById('lobby-status-msg');
      if (status) {
        status.textContent = `⚠️ ${msg}`;
        status.style.color = '#ff0077';
      }
    };
    this.mp.onMatchStart = (seed, worldIdx, endless, slots) => {
      this.background.selectWorld(worldIdx || 0);
      this.background.setEndlessOdyssey(!!endless);
      this.startMultiplayerMatch(seed, slots);
    };

    document.getElementById('btn-open-lobby').addEventListener('click', (e) => {
      e.stopPropagation();
      this.lobbyModal.classList.remove('hidden');
      this.renderLobbyUI();
    });

    document.getElementById('btn-close-lobby').addEventListener('click', (e) => {
      e.stopPropagation();
      this.lobbyModal.classList.add('hidden');
    });

    document.getElementById('btn-create-lobby').addEventListener('click', (e) => {
      e.stopPropagation();
      this.mp.createLobby(this.background.selectedWorldIndex, this.background.endlessCycle);
      this.renderLobbyUI();
    });

    document.getElementById('btn-join-lobby').addEventListener('click', (e) => {
      e.stopPropagation();
      const code = document.getElementById('lobby-code-input').value.trim().toUpperCase();
      if (code.length >= 4) {
        this.mp.joinLobby(code);
        this.renderLobbyUI();
      }
    });

    document.getElementById('btn-add-bot').addEventListener('click', (e) => {
      e.stopPropagation();
      this.mp.addRandomBot();
    });

    document.getElementById('btn-start-mp').addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.mp.isHost) {
        this.mp.startMatch(this.background.selectedWorldIndex, this.background.endlessCycle);
      }
    });

    document.getElementById('btn-leave-lobby').addEventListener('click', (e) => {
      e.stopPropagation();
      this.mp.leaveLobby();
    });

    const btnCopyInvite = document.getElementById('btn-copy-invite');
    if (btnCopyInvite) {
      btnCopyInvite.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.mp.roomCode) return;
        const base = window.location.href.split('?')[0];
        const inviteUrl = `${base}?room=${this.mp.roomCode}`;
        const statusEl = document.getElementById('lobby-status-msg');
        if (navigator.clipboard) {
          navigator.clipboard.writeText(inviteUrl).then(() => {
            if (statusEl) statusEl.textContent = `Invite link copied: ${inviteUrl}`;
          }).catch(() => {
            if (statusEl) statusEl.textContent = `Share link: ${inviteUrl}`;
          });
        } else if (statusEl) {
          statusEl.textContent = `Share link: ${inviteUrl}`;
        }
      });
    }
  }

  renderLobbyUI() {
    const infoEl = document.getElementById('lobby-room-info');
    const slotsEl = document.getElementById('lobby-slots');
    const codeDisp = document.getElementById('lobby-code-display');
    const roleBadge = document.getElementById('lobby-role-badge');
    const addBotBtn = document.getElementById('btn-add-bot');
    const startBtn = document.getElementById('btn-start-mp');

    if (!this.mp.inLobby) {
      infoEl.style.display = 'none';
      return;
    }

    infoEl.style.display = 'block';
    codeDisp.textContent = this.mp.roomCode || '----';
    roleBadge.textContent = this.mp.isHost ? '(HOST)' : '(GUEST)';
    const connBadge = document.getElementById('lobby-conn-badge');
    if (connBadge) {
      if (this.mp.isCloudConnected()) {
        connBadge.textContent = '☁️ CLOUD WS CONNECTED';
        connBadge.style.color = '#00ff66';
        connBadge.style.background = 'rgba(0,255,102,0.14)';
      } else {
        connBadge.textContent = 'LOCAL / AUTO-CLOUD READY';
        connBadge.style.color = 'var(--neon-cyan)';
        connBadge.style.background = 'rgba(0,240,255,0.12)';
      }
    }
    addBotBtn.style.display = this.mp.isHost ? 'inline-flex' : 'none';
    startBtn.style.display = this.mp.isHost ? 'inline-block' : 'none';
    const qrWrap = document.getElementById('lobby-qr-wrap');
    const qrCanvas = document.getElementById('lobby-qr-canvas');
    if (qrWrap && qrCanvas && this.mp.roomCode && typeof renderCompactQR === 'function') {
      const base = window.location.href.split('?')[0];
      if (base.startsWith('http')) {
        qrWrap.style.display = 'flex';
        renderCompactQR(qrCanvas, `${base}?room=${this.mp.roomCode}`);
      } else {
        qrWrap.style.display = 'none';
      }
    }

    slotsEl.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const slot = this.mp.slots[i];
      if (slot) {
        const char = this.player.characters[slot.charIndex % this.player.characters.length];
        const div = document.createElement('div');
        div.className = 'lobby-slot-card';
        div.innerHTML = `
          <div>
            <strong style="font-family: var(--font-display); font-size: 13px; color: ${slot.isBot ? '#e0aaff' : '#00f0ff'};">
              ${slot.isBot ? '🤖' : '👤'} ${escapeHtml(slot.name)}
            </strong>
            <div style="font-size: 11px; color: rgba(255,255,255,0.65);">${char.name} • ${slot.isBot ? 'AI Bot' : 'Human'}</div>
          </div>
          ${this.mp.isHost && slot.id !== this.profileMgr.getActiveProfile().id
            ? `<button class="mini-btn" data-remove="${slot.id}" title="Remove">✕</button>`
            : ''}
        `;
        const remBtn = div.querySelector('[data-remove]');
        if (remBtn) {
          remBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.mp.removeSlot(slot.id);
          });
        }
        slotsEl.appendChild(div);
      } else {
        const empty = document.createElement('div');
        empty.className = 'lobby-slot-card empty-slot';
        empty.textContent = `SLOT ${i + 1} — WAITING OR ADD BOT`;
        slotsEl.appendChild(empty);
      }
    }
  }

  initMissions() {
    const pool = [
      { type: 'shards', label: 'Collect 10 Shards', target: 10, current: 0, done: false },
      { type: 'destroy', label: 'Blast 4 Hazards', target: 4, current: 0, done: false },
      { type: 'combo', label: 'Reach 5x Combo', target: 5, current: 1, done: false, isMax: true },
      { type: 'skills', label: 'Use 2 Skills', target: 2, current: 0, done: false },
      { type: 'slide', label: 'Slide 3 Times', target: 3, current: 0, done: false },
      { type: 'distance', label: 'Reach 350m', target: 350, current: 0, done: false, isMax: true }
    ];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.missions = pool.slice(0, 3);
    this.renderMissionsHUD();
  }

  progressMission(type, value, isAbsolute = false) {
    let changed = false;
    for (let i = 0; i < this.missions.length; i++) {
      const m = this.missions[i];
      if (m.done || m.type !== type) continue;
      if (isAbsolute) {
        if (value > m.current) {
          m.current = Math.min(m.target, value);
          changed = true;
        }
      } else {
        m.current = Math.min(m.target, m.current + value);
        changed = true;
      }
      if (m.current >= m.target && !m.done) {
        m.done = true;
        this.score += 300;
        this.particles.emitFloatingText(this.virtualWidth * 0.5, this.groundY - 175, `MISSION CLEAR! +300`, '#00ff66', 20);
        window.audioEngine.playMilestone();
      }
    }
    if (changed) this.renderMissionsHUD();
  }

  renderMissionsHUD() {
    if (!this.missionsHudEl) return;
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED') {
      this.missionsHudEl.innerHTML = '';
      return;
    }
    this.missionsHudEl.innerHTML = this.missions.map(m => `
      <div class="mission-pill ${m.done ? 'done' : ''}">
        <span>${m.done ? '✓' : '▸'} ${m.label}</span>
        <span class="mission-prog">${m.done ? 'DONE' : `${Math.floor(m.current)}/${m.target}`}</span>
      </div>
    `).join('');
  }

  hasOpenSecondaryModal() {
    return (
      !this.lobbyModal.classList.contains('hidden') ||
      !this.charModal.classList.contains('hidden') ||
      !this.worldModal.classList.contains('hidden') ||
      !this.nameModal.classList.contains('hidden') ||
      !this.renameCharModal.classList.contains('hidden') ||
      !this.customBuilderModal.classList.contains('hidden') ||
      !this.leaderboardModal.classList.contains('hidden')
    );
  }

  closeAllSecondaryModals() {
    this.lobbyModal.classList.add('hidden');
    this.charModal.classList.add('hidden');
    this.worldModal.classList.add('hidden');
    this.nameModal.classList.add('hidden');
    this.renameCharModal.classList.add('hidden');
    this.customBuilderModal.classList.add('hidden');
    this.leaderboardModal.classList.add('hidden');
  }

  pauseGame() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    if (this.touchControlsEl) this.touchControlsEl.classList.add('hidden');
    window.audioEngine.stopMusic();
    this.pauseStatsLineEl.textContent = `SCORE: ${Math.floor(this.score)} • DISTANCE: ${Math.floor(this.distance)}m`;
    this.btnSimDisconnect.style.display = (this.mode === 'MULTI' && this.localAlive && !this.localBotTakeover) ? 'inline-flex' : 'none';
    this.pauseModal.classList.remove('hidden');
  }

  resumeGame() {
    if (this.state !== 'PAUSED') return;
    this.pauseModal.classList.add('hidden');
    this.state = 'PLAYING';
    if (this.profileMgr) this.profileMgr.setCloudGameplayLock(true);
    if (this.touchControlsEl) this.touchControlsEl.classList.remove('hidden');
    this.lastTime = performance.now();
    window.audioEngine.startMusic();
  }

  returnToMenu() {
    this.state = 'MENU';
    window.audioEngine.stopMusic();
    if (this.mp.inMatch) {
      this.mp.leaveLobby();
    }
    this.pauseModal.classList.add('hidden');
    this.gameoverModal.classList.add('hidden');
    this.startModal.classList.remove('hidden');
    this.comboBadge.classList.remove('active');
    this.mpRankBoardEl.classList.add('hidden');
    this.spectatorBannerEl.classList.add('hidden');
    if (this.pursuitBannerEl) this.pursuitBannerEl.classList.add('hidden');
    if (this.btnPause) this.btnPause.style.display = 'none';
    this.missions = [];
    this.botRunners = [];
    this.remoteShadows = {};
    this.renderMissionsHUD();
    this.player.reset();
    this.obstacles.reset();
    this.particles.reset();
  }

  setupModalEvents() {
    this.btnPilotHud.addEventListener('click', (e) => {
      e.stopPropagation();
      // Switching device/profile during active gameplay is not allowed
      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.particles.emitFloatingText(this.virtualWidth * 0.5, 90, 'PROFILE LOCKED DURING MATCH!', '#ff0077', 16);
        return;
      }
      this.renderProfilesModal();
      this.nameModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-profiles').addEventListener('click', (e) => {
      e.stopPropagation();
      this.nameModal.classList.add('hidden');
    });

    document.getElementById('btn-save-name').addEventListener('click', (e) => {
      e.stopPropagation();
      const val = document.getElementById('pilot-name-input').value.trim();
      if (val) {
        this.profileMgr.editProfile(this.profileMgr.activeProfileId, val, this.player.characterIndex);
        this.updatePilotUI();
        this.renderProfilesModal();
      }
    });

    document.getElementById('btn-create-profile').addEventListener('click', (e) => {
      e.stopPropagation();
      const val = document.getElementById('pilot-name-input').value.trim() || 'NEW_PILOT';
      this.profileMgr.createProfile(val, this.player.characterIndex);
      this.updatePilotUI();
      this.renderProfilesModal();
    });

    document.getElementById('btn-random-name').addEventListener('click', (e) => {
      e.stopPropagation();
      const prefixes = ['NEO', 'CYBER', 'PHANTOM', 'VORTEX', 'BLAZE', 'VIPER', 'NEXUS', 'SHADOW', 'TITAN', 'PULSE'];
      const suffix = Math.floor(Math.random() * 90 + 10);
      document.getElementById('pilot-name-input').value = `${prefixes[Math.floor(Math.random() * prefixes.length)]}_${suffix}`;
    });

    document.getElementById('btn-export-sync').addEventListener('click', (e) => {
      e.stopPropagation();
      const code = this.profileMgr.exportSyncCode();
      const msgEl = document.getElementById('profile-sync-msg');
      document.getElementById('sync-code-input').value = code;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code);
        } else {
          document.getElementById('sync-code-input').select();
          document.execCommand('copy');
        }
        msgEl.textContent = 'Sync code copied! Paste it on another device to carry your profile & high scores.';
      } catch (err) {
        msgEl.textContent = 'Sync code generated in box—copy it to transfer across devices.';
      }
    });

    document.getElementById('btn-import-sync').addEventListener('click', (e) => {
      e.stopPropagation();
      const code = document.getElementById('sync-code-input').value;
      const msgEl = document.getElementById('profile-sync-msg');
      const imported = this.profileMgr.importSyncCode(code);
      if (imported) {
        this.player.setCharacter(imported.charIndex || 0);
        this.updatePilotUI();
        this.updateDashboardUI();
        this.renderProfilesModal();
        msgEl.textContent = `Imported & activated profile ${imported.name}!`;
      } else {
        msgEl.textContent = 'Invalid sync code.';
      }
    });

    const btnCloudRegister = document.getElementById('btn-cloud-register');
    const btnCloudLogin = document.getElementById('btn-cloud-login');
    const btnCloudLogout = document.getElementById('btn-cloud-logout');

    if (btnCloudRegister) {
      btnCloudRegister.addEventListener('click', async (e) => {
        e.stopPropagation();
        const key = document.getElementById('cloud-sync-id-input').value.trim();
        const pin = document.getElementById('cloud-pin-input').value.trim();
        const msgEl = document.getElementById('profile-sync-msg');
        msgEl.textContent = 'Registering private cloud account...';
        const res = await this.profileMgr.cloudRegister(key, pin);
        if (res.ok) {
          document.getElementById('cloud-pin-input').value = '';
          this.renderProfilesModal();
          msgEl.textContent = `🔐 Account ${res.profile.syncKey} registered & synced privately!`;
        } else {
          msgEl.textContent = `⚠️ ${res.error}`;
        }
      });
    }

    if (btnCloudLogin) {
      btnCloudLogin.addEventListener('click', async (e) => {
        e.stopPropagation();
        const msgEl = document.getElementById('profile-sync-msg');
        if (this.state === 'PLAYING' || this.state === 'PAUSED') {
          msgEl.textContent = 'Switching account during gameplay is not allowed.';
          return;
        }
        const key = document.getElementById('cloud-sync-id-input').value.trim();
        const pin = document.getElementById('cloud-pin-input').value.trim();
        msgEl.textContent = 'Authenticating...';
        const res = await this.profileMgr.cloudLogin(key, pin);
        if (res.ok) {
          document.getElementById('cloud-pin-input').value = '';
          this.player.setCharacter(res.profile.charIndex || 0);
          this.updatePilotUI();
          this.updateDashboardUI();
          this.populateCharacterModal();
          this.renderProfilesModal();
          msgEl.textContent = `🔑 Signed in as ${res.profile.name} (${res.profile.syncKey})!`;
        } else {
          msgEl.textContent = `⚠️ ${res.error}`;
        }
      });
    }

    if (btnCloudLogout) {
      btnCloudLogout.addEventListener('click', async (e) => {
        e.stopPropagation();
        const msgEl = document.getElementById('profile-sync-msg');
        await this.profileMgr.cloudLogout();
        this.renderProfilesModal();
        msgEl.textContent = '🚪 Signed out of cloud session on this device.';
      });
    }

    this.btnLeaderboard.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.state === 'PLAYING') this.pauseGame();
      this.renderLeaderboard();
      this.leaderboardModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-leaderboard').addEventListener('click', (e) => {
      e.stopPropagation();
      this.leaderboardModal.classList.add('hidden');
    });

    document.getElementById('btn-cancel-rename').addEventListener('click', (e) => {
      e.stopPropagation();
      this.renameCharModal.classList.add('hidden');
    });

    document.getElementById('btn-save-char-name').addEventListener('click', (e) => {
      e.stopPropagation();
      const val = document.getElementById('rename-char-input').value.trim();
      if (val && this.charToRenameIndex >= 0) {
        this.player.setCustomCharacterName(this.charToRenameIndex, val);
        this.populateCharacterModal();
        this.updateDashboardUI();
      }
      this.renameCharModal.classList.add('hidden');
    });

    document.getElementById('btn-open-forge').addEventListener('click', (e) => {
      e.stopPropagation();
      this.customBuilderModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-builder').addEventListener('click', (e) => {
      e.stopPropagation();
      this.customBuilderModal.classList.add('hidden');
    });

    document.getElementById('btn-save-custom-bot').addEventListener('click', (e) => {
      e.stopPropagation();
      const name = document.getElementById('custom-bot-name-input').value.trim() || 'PHANTOM-X';
      const c1 = document.getElementById('custom-color1-input').value;
      const c2 = document.getElementById('custom-color2-input').value;
      const acc = document.getElementById('custom-acc-select').value;

      this.player.updateCustomBot(name, c1, c2, acc);
      const customIdx = this.player.characters.findIndex(c => c.id === 'custom');
      if (customIdx >= 0) {
        this.player.setCharacter(customIdx);
        this.profileMgr.editProfile(this.profileMgr.activeProfileId, null, customIdx);
      }

      this.populateCharacterModal();
      this.updateDashboardUI();
      this.customBuilderModal.classList.add('hidden');
      this.charModal.classList.add('hidden');
    });

    document.getElementById('btn-open-char').addEventListener('click', (e) => {
      e.stopPropagation();
      this.charModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-char').addEventListener('click', (e) => {
      e.stopPropagation();
      this.charModal.classList.add('hidden');
    });

    document.getElementById('btn-open-world').addEventListener('click', (e) => {
      e.stopPropagation();
      this.worldModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-world').addEventListener('click', (e) => {
      e.stopPropagation();
      this.worldModal.classList.add('hidden');
    });

    const btnOdyssey = document.getElementById('btn-endless-odyssey');
    const odysseyStatus = document.getElementById('odyssey-status');
    btnOdyssey.addEventListener('click', (e) => {
      e.stopPropagation();
      const newState = !this.background.endlessCycle;
      this.background.setEndlessOdyssey(newState);
      if (newState) {
        btnOdyssey.classList.add('active');
        odysseyStatus.textContent = 'ON (Morphs Every 300m!)';
        this.dashWorldNameEl.textContent = '🌀 Endless Odyssey';
      } else {
        btnOdyssey.classList.remove('active');
        odysseyStatus.textContent = 'OFF (Select Fixed World)';
        this.dashWorldNameEl.textContent = this.background.getCurrentWorld().name;
      }
    });
  }

  renderProfilesModal() {
    const listEl = document.getElementById('profile-list');
    const inputEl = document.getElementById('pilot-name-input');
    const statusEl = document.getElementById('cloud-auth-status');
    const logoutBtn = document.getElementById('btn-cloud-logout');
    const syncInput = document.getElementById('cloud-sync-id-input');
    const active = this.profileMgr.getActiveProfile();
    inputEl.value = active.name;
    listEl.innerHTML = '';

    const isAuthed = this.profileMgr.isCloudAuthenticated(active);
    if (statusEl) {
      statusEl.innerHTML = isAuthed
        ? `🔒 SIGNED IN TO PRIVATE ACCOUNT: <strong>${escapeHtml(active.syncKey)}</strong>`
        : '📴 LOCAL OFFLINE PROFILE (Register or Sign In below to sync privately across devices)';
    }
    if (logoutBtn) logoutBtn.style.display = isAuthed ? 'inline-flex' : 'none';
    if (syncInput && isAuthed) syncInput.value = active.syncKey;

    this.profileMgr.profiles.forEach((p) => {
      const isAct = p.id === active.id;
      const pAuthed = this.profileMgr.isCloudAuthenticated(p);
      const row = document.createElement('div');
      row.className = `profile-item ${isAct ? 'active' : ''}`;
      row.innerHTML = `
        <div>
          <strong style="font-family: var(--font-display); color: ${isAct ? '#ffe600' : '#fff'}; font-size: 13px;">
            ${isAct ? '★ ' : ''}${escapeHtml(p.name)} ${pAuthed ? '<span style="font-size:10px; color:#00ff66;">[CLOUD]</span>' : ''}
          </strong>
          <div class="profile-scores">
            Solo Best: <strong>${p.bestSingleScore || 0}</strong> (${p.bestSingleDist || 0}m) •
            Multi Best: <strong>${p.bestMultiScore || 0}</strong> • Wins: ${p.wins || 0}
          </div>
        </div>
        <div style="display:flex; gap:6px;">
          ${this.profileMgr.profiles.length > 1
            ? `<button class="mini-btn" data-del="${escapeHtml(p.id)}" title="Delete Profile" style="color:#ff0077;">🗑️</button>`
            : ''}
        </div>
      `;
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        this.profileMgr.setActiveProfile(p.id);
        this.player.setCharacter(p.charIndex || 0);
        this.updatePilotUI();
        this.updateDashboardUI();
        this.populateCharacterModal();
        this.renderProfilesModal();
      });
      const delBtn = row.querySelector('[data-del]');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.profileMgr.deleteProfile(p.id);
          this.updatePilotUI();
          this.renderProfilesModal();
        });
      }
      listEl.appendChild(row);
    });
  }

  populateCharacterModal() {
    const grid = document.getElementById('char-grid');
    grid.innerHTML = '';

    this.player.characters.forEach((char, idx) => {
      const card = document.createElement('div');
      card.className = `char-card ${idx === this.player.characterIndex ? 'active' : ''}`;
      card.innerHTML = `
        <div class="card-top">
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="char-dot" style="color: ${char.primary}; background: ${char.primary}"></span>
            <span style="font-size: 10px; font-family: var(--font-display); color: ${char.primary}; letter-spacing: 1px;">#${String(idx + 1).padStart(2, '0')}</span>
          </div>
          <button class="card-rename-btn" title="Rename this runner">✏️ Rename</button>
        </div>
        <div class="char-name">${char.name}</div>
        <div class="char-subtitle">${char.title}</div>
        <div class="char-perk">⚡ ${char.perkTitle}: ${char.perkDesc}</div>
        <div class="char-desc">${char.desc}</div>
      `;

      card.addEventListener('click', (e) => {
        e.stopPropagation();
        this.player.setCharacter(idx);
        this.profileMgr.editProfile(this.profileMgr.activeProfileId, null, idx);

        const cards = grid.querySelectorAll('.char-card');
        cards.forEach((c, i) => c.classList.toggle('active', i === idx));

        this.updateDashboardUI();
        this.charModal.classList.add('hidden');
      });

      const renameBtn = card.querySelector('.card-rename-btn');
      renameBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.charToRenameIndex = idx;
        document.getElementById('rename-char-target').textContent = `RENAME ${char.title.toUpperCase()}`;
        document.getElementById('rename-char-input').value = char.name;
        this.renameCharModal.classList.remove('hidden');
      });

      grid.appendChild(card);
    });
  }

  populateWorldModal() {
    const grid = document.getElementById('world-grid');
    grid.innerHTML = '';

    this.background.worlds.forEach((world, idx) => {
      const card = document.createElement('div');
      card.className = `world-card ${idx === this.background.selectedWorldIndex ? 'active' : ''}`;
      card.innerHTML = `
        <div class="card-top">
          <span class="char-dot" style="color: ${world.primary}; background: ${world.primary}"></span>
          <span style="font-size: 10px; font-family: var(--font-display); color: ${world.primary}; letter-spacing: 1px;">ZONE ${idx + 1}</span>
        </div>
        <div class="world-name">${world.name}</div>
        <div class="world-subtitle">${world.subtitle}</div>
      `;

      card.addEventListener('click', (e) => {
        e.stopPropagation();
        this.background.selectWorld(idx);
        this.obstacles.setWorld(world);
        this.safeSet('cyberdash_world', idx.toString());

        this.background.setEndlessOdyssey(false);
        document.getElementById('btn-endless-odyssey').classList.remove('active');
        document.getElementById('odyssey-status').textContent = 'OFF (Select Fixed World)';

        const cards = grid.querySelectorAll('.world-card');
        cards.forEach((c, i) => c.classList.toggle('active', i === idx));

        this.updateDashboardUI();
        this.worldModal.classList.add('hidden');
      });

      grid.appendChild(card);
    });
  }

  updatePilotUI() {
    const prof = this.profileMgr.getActiveProfile();
    this.pilotNameHudEl.textContent = prof.name;
    this.gameoverPilotBannerEl.textContent = `PILOT: ${prof.name}`;
    const isMulti = this.mode === 'MULTI';
    this.bestLabelEl.textContent = isMulti ? 'Best (Multi)' : 'Best (Solo)';
    this.bestValEl.textContent = isMulti ? (prof.bestMultiScore || 0) : (prof.bestSingleScore || 0);
  }

  updateDashboardUI() {
    const char = this.player.getCharacter();
    const world = this.background.getCurrentWorld();

    this.dashCharNameEl.textContent = `${char.name} (${char.perkTitle})`;
    if (this.background.endlessCycle) {
      this.dashWorldNameEl.textContent = '🌀 Endless Odyssey';
    } else {
      this.dashWorldNameEl.textContent = world.name;
    }
  }

  updateJukeboxUI() {
    const track = window.audioEngine.getCurrentTrack();
    this.songTitleHudEl.textContent = track.title;
  }

  updateHeartsUI() {
    if (!this.heartsDisplayEl) return;
    this.heartsDisplayEl.textContent = this.hearts > 0 ? '💖'.repeat(this.hearts) : '💀';
    this.heartsDisplayEl.classList.remove('beat');
    void this.heartsDisplayEl.offsetWidth;
    this.heartsDisplayEl.classList.add('beat');
  }

  updateSkillDockUI() {
    const keys = ['gun', 'snail', 'jet', 'spring'];
    keys.forEach((k) => {
      const countEl = document.getElementById(`count-${k}`);
      const btnEl = document.getElementById(`btn-skill-${k}`);
      const count = this.skillCharges[k] || 0;
      if (countEl) countEl.textContent = `x${count}`;
      if (btnEl) btnEl.classList.toggle('empty', count <= 0);
    });
  }

  handleResize() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isPortrait = h > w;

    if (isPortrait) {
      this.scaleFactor = Math.max(0.75, Math.min(w / 410, 1.25));
    } else {
      const scaleByH = h / 580;
      const scaleByW = w / 880;
      this.scaleFactor = Math.min(scaleByH, scaleByW);
      this.scaleFactor = Math.max(0.75, Math.min(this.scaleFactor, 2.0));
    }

    this.virtualWidth = Math.round(w / this.scaleFactor);
    this.virtualHeight = Math.round(h / this.scaleFactor);

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);

    const groundMargin = Math.max(110, Math.round(this.virtualHeight * 0.24));
    this.groundY = this.virtualHeight - groundMargin;

    this.background.resize(this.virtualWidth, this.virtualHeight, this.groundY);
    this.player.resize(this.virtualWidth, this.virtualHeight, this.groundY);
    this.obstacles.resize(this.virtualWidth, this.virtualHeight, this.groundY);
  }

  handleOneButtonDown() {
    if (this.hasOpenSecondaryModal()) return;

    window.audioEngine.ensureContext();

    if (this.state === 'MENU') {
      this.startSoloGame();
    } else if (this.state === 'PAUSED') {
      return;
    } else if (this.state === 'GAMEOVER') {
      if (this.restartCooldown <= 0) {
        if (this.mode === 'MULTI') {
          this.gameoverModal.classList.add('hidden');
          this.lobbyModal.classList.remove('hidden');
          this.renderLobbyUI();
        } else {
          this.startSoloGame();
        }
      }
    } else if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) {
      (this.vibrate(10), this.player.startJump());
    }
  }

  handleOneButtonUp() {
    if (this.state === 'PLAYING' && this.localAlive && !this.localBotTakeover) {
      this.player.endJump();
    }
  }

  getSkillDurationMultiplier() {
    const id = this.player.getCharacter().id;
    if (id === 'nova') return 1.25;
    if (id === 'custom') return 1.1;
    return 1.0;
  }

  useSkillCharge(skillKey) {
    if (this.skillCharges[skillKey] <= 0) {
      this.particles.emitFloatingText(this.player.x + 25, this.player.y - 20, 'NO CHARGES!', '#ff0077', 16);
      return;
    }
    this.skillCharges[skillKey]--;
    this.updateSkillDockUI();
    this.progressMission('skills', 1);

    if (skillKey === 'gun') this.activateGun();
    else if (skillKey === 'snail') this.activateSnail();
    else if (skillKey === 'jet') this.activateJet();
    else if (skillKey === 'spring') this.activateSpring();
  }

  pickupSkillOrb(skillKey) {
    if (this.skillCharges[skillKey] < this.maxSkillCharges) {
      this.skillCharges[skillKey]++;
      this.updateSkillDockUI();
      this.particles.emitFloatingText(this.player.x + 30, this.player.y - 28, `+1 ${skillKey.toUpperCase()} CHARGE!`, '#ffe600', 18);
    } else {
      this.score += 150 * this.combo;
      this.particles.emitFloatingText(this.player.x + 30, this.player.y - 28, `+${150 * this.combo} FULL CHARGE!`, '#00f0ff', 18);
    }
    window.audioEngine.playCollect(this.combo);
  }

  activateGun() {
    this.gunDuration = Math.round(10 * this.getSkillDurationMultiplier());
    this.gunTimer = this.gunDuration;
    this.player.isGunActive = true;
    this.gunFireTimer = 0.05;
    window.audioEngine.playLaserShot();
    this.particles.emitFloatingText(this.player.x + 30, this.player.y - 25, 'BLASTER ARMED! 🔫', '#00f0ff', 20);
    this.updateSkillsHUD();
  }

  activateSnail() {
    this.snailDuration = Math.round(8 * this.getSkillDurationMultiplier());
    this.snailTimer = this.snailDuration;
    this.speedMultiplier = 0.80;
    window.audioEngine.playSnailSlow();
    this.particles.emitFloatingText(this.player.x + 30, this.player.y - 25, `${this.snailDuration}s SLOW-MO! 🐌`, '#39ff14', 20);
    this.updateSkillsHUD();
  }

  activateJet() {
    this.jetDuration = Math.round(10 * this.getSkillDurationMultiplier());
    this.jetTimer = this.jetDuration;
    this.player.isJetActive = true;
    window.audioEngine.playJetThrust();
    this.particles.emitFloatingText(this.player.x + 30, this.player.y - 30, `JETPACK LIFT (${this.jetDuration}s)! 🚀`, '#ff5500', 20);
    this.updateSkillsHUD();
  }

  activateSpring() {
    this.springDuration = Math.round(12 * this.getSkillDurationMultiplier());
    this.springTimer = this.springDuration;
    this.player.isSpringActive = true;
    window.audioEngine.playSpringBoing();
    this.particles.emitFloatingText(this.player.x + 30, this.player.y - 25, 'SUPER SPRING BOOTS! 🌀', '#ffe600', 20);
    this.updateSkillsHUD();
  }

  updateSkills(dt) {
    if (this.gunTimer > 0) {
      this.gunTimer -= dt;
      this.player.isGunActive = true;

      this.gunFireTimer -= dt;
      if (this.gunFireTimer <= 0) {
        this.gunFireTimer = this.gunFireInterval;
        const muzzleX = this.player.x + this.player.w + 14;
        const muzzleY = this.player.y + this.player.h * 0.42;
        this.particles.emitLaser(muzzleX, muzzleY, '#00f0ff');
        window.audioEngine.playLaserShot();
      }

      if (this.gunTimer <= 0) {
        this.gunTimer = 0;
        this.player.isGunActive = false;
      }
    }

    if (this.snailTimer > 0) {
      this.snailTimer -= dt;
      if (this.snailTimer <= 0) {
        this.snailTimer = 0;
        this.speedMultiplier = 1.0;
      }
    }

    for (let lIdx = this.particles.lasers.length - 1; lIdx >= 0; lIdx--) {
      const laser = this.particles.lasers[lIdx];
      let hit = false;

      for (let oIdx = this.obstacles.obstacles.length - 1; oIdx >= 0; oIdx--) {
        const obs = this.obstacles.obstacles[oIdx];
        if (obs.isHazard) {
          const obsY = obs.renderY || obs.y;
          if (
            laser.x + laser.w >= obs.x &&
            laser.x <= obs.x + obs.w &&
            laser.y + laser.h >= obsY &&
            laser.y - laser.h <= obsY + obs.h
          ) {
            const bonus = this.obstacles.destroyObstacle(oIdx);
            this.score += bonus * this.combo;
            this.progressMission('destroy', 1);
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        this.particles.lasers.splice(lIdx, 1);
      }
    }

    if (this.jetTimer > 0) {
      this.jetTimer -= dt;
      this.player.isJetActive = true;

      if (this.jetTimer <= 0) {
        this.jetTimer = 0;
        this.player.isJetActive = false;

        this.particles.emitSafeLandingRing(this.player.x + this.player.w / 2, this.groundY);
        for (let i = this.obstacles.obstacles.length - 1; i >= 0; i--) {
          const obs = this.obstacles.obstacles[i];
          if (obs.isHazard && obs.x >= this.player.x - 30 && obs.x <= this.player.x + 220) {
            this.obstacles.destroyObstacle(i);
          }
        }
        this.player.invincibleTimer = 1.5;
        this.particles.emitFloatingText(this.player.x + 30, this.groundY - 45, 'SAFE TOUCHDOWN! 🛡️', '#00f0ff', 18);
      }
    }

    if (this.springTimer > 0) {
      this.springTimer -= dt;
      this.player.isSpringActive = true;

      if (this.springTimer <= 0) {
        this.springTimer = 0;
        this.player.isSpringActive = false;
      }
    }

    this.updateSkillsHUD();
  }

  updateSkillsHUD() {
    if (!this.skillsHudEl) return;

    let html = '';
    if (this.gunTimer > 0) {
      const pct = Math.max(0, Math.min(100, (this.gunTimer / this.gunDuration) * 100));
      html += `<div class="skill-badge gun-badge"><span class="skill-icon">🔫</span><div class="skill-meter"><span class="skill-name">GUN ${this.gunTimer.toFixed(1)}s</span><div class="skill-bar"><div class="skill-fill" style="width: ${pct}%"></div></div></div></div>`;
    }
    if (this.snailTimer > 0) {
      const pct = Math.max(0, Math.min(100, (this.snailTimer / this.snailDuration) * 100));
      html += `<div class="skill-badge snail-badge"><span class="skill-icon">🐌</span><div class="skill-meter"><span class="skill-name">SNAIL ${this.snailTimer.toFixed(1)}s</span><div class="skill-bar"><div class="skill-fill" style="width: ${pct}%"></div></div></div></div>`;
    }
    if (this.jetTimer > 0) {
      const pct = Math.max(0, Math.min(100, (this.jetTimer / this.jetDuration) * 100));
      const isLow = this.jetTimer <= 2.5;
      html += `<div class="skill-badge jet-badge ${isLow ? 'warning' : ''}"><span class="skill-icon">🚀</span><div class="skill-meter"><span class="skill-name">JET ${this.jetTimer.toFixed(1)}s</span><div class="skill-bar"><div class="skill-fill" style="width: ${pct}%"></div></div></div></div>`;
    }
    if (this.springTimer > 0) {
      const pct = Math.max(0, Math.min(100, (this.springTimer / this.springDuration) * 100));
      html += `<div class="skill-badge spring-badge"><span class="skill-icon">🌀</span><div class="skill-meter"><span class="skill-name">SPRING ${this.springTimer.toFixed(1)}s</span><div class="skill-bar"><div class="skill-fill" style="width: ${pct}%"></div></div></div></div>`;
    }
    this.skillsHudEl.innerHTML = html;
  }

  spawnSoloBots(count) {
    this.botRunners = [];
    const used = new Set([this.pilotName]);
    for (let i = 0; i < count; i++) {
      const avail = CYBERDASH_BOT_POOL.filter(n => !used.has(n));
      const name = avail[Math.floor(Math.random() * avail.length)] || `BOT_${i + 1}`;
      used.add(name);
      const bp = new Player(this.canvas, this.particles);
      bp.setCharacter(Math.floor(Math.random() * 10));
      bp.resize(this.virtualWidth, this.virtualHeight, this.groundY);
      bp.reset();
      bp.x += (i + 1) * 10; // slight visual offset so shadow is visible
      this.botRunners.push({
        id: 'SOLO_BOT_' + i,
        name,
        isBot: true,
        player: bp,
        score: 0,
        distance: 0,
        hearts: bp.getCharacter().id === 'aegis' ? 3 : 2,
        alive: true,
        combo: 1,
        comboTimer: 0
      });
    }
  }

  startSoloGame() {
    this.mode = 'SOLO';
    this.obstacles.setSeed(null);
    this.resetCommonMatchState();
    this.spawnSoloBots(this.soloBotCount);
    this.setupRankedBoard();
  }

  startMultiplayerMatch(seed, slots) {
    this.mode = 'MULTI';
    this.lobbyModal.classList.add('hidden');
    this.obstacles.setSeed(seed);
    this.resetCommonMatchState();

    const myId = this.profileMgr.getActiveProfile().id;
    this.botRunners = [];
    this.remoteShadows = {};

    slots.forEach((slot, idx) => {
      if (slot.id === myId) return;
      const p = new Player(this.canvas, this.particles);
      p.setCharacter(slot.charIndex || 0);
      p.resize(this.virtualWidth, this.virtualHeight, this.groundY);
      p.reset();
      p.x += (idx + 1) * 8;

      if (slot.isBot) {
        this.botRunners.push({
          id: slot.id,
          name: slot.name,
          isBot: true,
          player: p,
          score: 0,
          distance: 0,
          hearts: p.getCharacter().id === 'aegis' ? 3 : 2,
          alive: true,
          combo: 1,
          comboTimer: 0
        });
      } else {
        this.remoteShadows[slot.id] = p;
      }
    });

    this.setupRankedBoard();
  }

  resetCommonMatchState() {
    const char = this.player.getCharacter();
    this.state = 'PLAYING';
    if (this.touchControlsEl) this.touchControlsEl.classList.remove('hidden');
    this.localAlive = true;
    this.localBotTakeover = false;
    this.speedMultiplier = 1.0;
    this.speed = this.baseSpeed;
    this.distance = 0;
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.maxComboTimer = char.id === 'kitsune' ? 5.0 : 3.5;
    this.nextMilestone = 250;
    this.nextPursuitDist = 500;
    this.pursuitTimer = 0;
    this.pursuitBeamCooldown = 0;
    if (this.pursuitBannerEl) this.pursuitBannerEl.classList.add('hidden');
    this.spectatorBannerEl.classList.add('hidden');
    this.btnReclaimControl.style.display = 'none';

    this.hearts = char.id === 'aegis' ? 3 : 2;
    this.skillCharges = {
      gun: char.id === 'zero' ? 2 : 1,
      snail: 1,
      jet: char.id === 'zero' ? 2 : 1,
      spring: 1
    };

    this.gunTimer = 0;
    this.snailTimer = 0;
    this.jetTimer = 0;
    this.springTimer = 0;
    this.updateSkillsHUD();
    this.updateSkillDockUI();

    this.player.reset();
    this.obstacles.reset();
    this.particles.reset();
    this.obstacles.setWorld(this.background.getCurrentWorld());

    this.startModal.classList.add('hidden');
    this.pauseModal.classList.add('hidden');
    this.gameoverModal.classList.add('hidden');
    this.mpResultsListEl.classList.add('hidden');
    this.comboBadge.classList.remove('active');
    if (this.btnPause) this.btnPause.style.display = 'flex';

    this.initMissions();
    this.updatePilotUI();
    this.updateHUD();
    this.updateHeartsUI();
    window.audioEngine.startMusic();
  }

  getRankedParticipants() {
    const list = [];
    const myId = this.profileMgr.getActiveProfile().id;
    list.push({
      id: myId,
      name: this.pilotName,
      score: Math.floor(this.score),
      hearts: this.hearts,
      alive: this.localAlive,
      isMe: true,
      isBot: false,
      botTakeover: this.localBotTakeover
    });

    if (this.mode === 'MULTI') {
      this.mp.slots.forEach(s => {
        if (s.id === myId) return;
        const botRunner = this.botRunners.find(b => b.id === s.id);
        list.push({
          id: s.id,
          name: s.name,
          score: botRunner ? Math.floor(botRunner.score) : Math.floor(s.score || 0),
          hearts: botRunner ? botRunner.hearts : (s.hearts || 0),
          alive: botRunner ? botRunner.alive : !!s.alive,
          isMe: false,
          isBot: !!s.isBot,
          botTakeover: !!s.botTakeover
        });
      });
    } else {
      this.botRunners.forEach(b => {
        list.push({
          id: b.id,
          name: b.name,
          score: Math.floor(b.score),
          hearts: b.hearts,
          alive: b.alive,
          isMe: false,
          isBot: true,
          botTakeover: false
        });
      });
    }

    list.sort((a, b) => b.score - a.score);
    return list;
  }

  setupRankedBoard() {
    const participants = this.getRankedParticipants();
    if (participants.length <= 1) {
      this.mpRankBoardEl.classList.add('hidden');
      this.mpRankBoardEl.innerHTML = '';
      return;
    }
    this.mpRankBoardEl.classList.remove('hidden');
    this.mpRankBoardEl.style.height = `${participants.length * 28}px`;
    this.mpRankBoardEl.innerHTML = participants.map((p, idx) => `
      <div class="mp-rank-row ${p.isMe ? 'is-me' : ''} ${!p.alive ? 'is-dead' : ''}" data-pid="${p.id}" style="transform: translateY(${idx * 28}px);">
        <div class="mp-rank-left">
          <span class="mp-rank-pos">#${idx + 1}</span>
          <span class="mp-rank-name">${escapeHtml(p.name)}</span>
          ${p.isBot ? '<span class="mp-rank-tag">BOT</span>' : (p.botTakeover ? '<span class="mp-rank-tag">AI</span>' : '')}
        </div>
        <div class="mp-rank-right">
          <span>${p.alive ? '💖'.repeat(Math.max(1, p.hearts)) : '💀'}</span>
          <span class="mp-rank-score">${p.score}</span>
        </div>
      </div>
    `).join('');
  }

  updateRankedBoard() {
    const participants = this.getRankedParticipants();
    if (participants.length <= 1) return;

    participants.forEach((p, idx) => {
      const row = this.mpRankBoardEl.querySelector(`[data-pid="${p.id}"]`);
      if (!row) return;
      row.style.transform = `translateY(${idx * 28}px)`;
      row.classList.toggle('is-dead', !p.alive);
      const posEl = row.querySelector('.mp-rank-pos');
      const rightEl = row.querySelector('.mp-rank-right');
      if (posEl) posEl.textContent = `#${idx + 1}`;
      if (rightEl) {
        rightEl.innerHTML = `<span>${p.alive ? '💖'.repeat(Math.max(1, p.hearts)) : '💀'}</span><span class="mp-rank-score">${p.score}</span>`;
      }
    });
  }

  triggerLocalDeath() {
    this.localAlive = false;
    this.hearts = 0;
    this.updateHeartsUI();
    window.audioEngine.playCrash();
    this.shakeDuration = 0.45;
    this.shakeIntensity = 18;
    this.particles.emitExplosion(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);

    if (this.mode === 'SOLO') {
      this.triggerGameOver();
    } else {
      // Multiplayer continues until ALL players die completely!
      this.mp.sendLocalState({
        y: this.player.y, vy: this.player.vy, isSliding: false, invincible: false,
        hearts: 0, score: this.score, distance: this.distance, alive: false
      });
      const anyAlive = this.getRankedParticipants().some(p => p.alive);
      if (!anyAlive) {
        this.triggerGameOver();
      } else {
        this.spectatorTextEl.textContent = '👁️ SPECTATING — MATCH CONTINUES UNTIL ALL RUNNERS CRASH';
        this.btnReclaimControl.style.display = 'none';
        this.spectatorBannerEl.classList.remove('hidden');
      }
    }
  }

  triggerGameOver() {
    this.state = 'GAMEOVER';
    if (this.touchControlsEl) this.touchControlsEl.classList.add('hidden');
    if (this.profileMgr) this.profileMgr.setCloudGameplayLock(false);
    this.mp.inMatch = false;
    window.audioEngine.stopMusic();
    if (this.btnPause) this.btnPause.style.display = 'none';
    if (this.pursuitBannerEl) this.pursuitBannerEl.classList.add('hidden');
    this.spectatorBannerEl.classList.add('hidden');

    this.restartCooldown = 0.35;
    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distance);

    const ranked = this.getRankedParticipants();
    const wonMulti = this.mode === 'MULTI' && ranked.length > 0 && ranked[0].isMe;
    const { isNewRecord } = this.profileMgr.recordRun(this.mode, finalScore, finalDist, wonMulti);

    const prof = this.profileMgr.getActiveProfile();
    const modeBest = this.mode === 'MULTI' ? (prof.bestMultiScore || 0) : (prof.bestSingleScore || 0);

    this.recordToLeaderboard(finalScore, finalDist);
    if (finalScore > 10 && typeof submitGlobalScore === 'function') {
      const char = this.player.getCharacter();
      const world = this.background.getCurrentWorld();
      submitGlobalScore({
        pilot: this.pilotName,
        mode: this.mode === 'MULTI' ? 'MULTI' : 'SOLO',
        character: char.name,
        world: world.name,
        distance: finalDist,
        score: finalScore
      });
    }

    this.gameoverTitleEl.textContent = this.mode === 'MULTI' ? (wonMulti ? 'VICTORY // #1' : 'MATCH COMPLETE') : 'SYSTEM CRASH';
    this.finalScoreEl.textContent = finalScore;
    this.finalDistEl.textContent = `${finalDist}m`;
    this.finalBestLabelEl.textContent = this.mode === 'MULTI' ? 'MULTI BEST' : 'SOLO BEST';
    this.finalBestEl.textContent = modeBest;
    this.finalScoreEl.classList.toggle('new-record', isNewRecord);

    if (ranked.length > 1) {
      this.mpResultsListEl.classList.remove('hidden');
      this.mpResultsListEl.innerHTML = ranked.map((p, idx) => `
        <div class="mp-result-row" style="border: 1px solid ${p.isMe ? '#ffe600' : 'rgba(255,255,255,0.1)'};">
          <span>#${idx + 1} ${escapeHtml(p.name)} ${p.isBot ? '🤖' : ''}</span>
          <span>${p.score} pts</span>
        </div>
      `).join('');
    } else {
      this.mpResultsListEl.classList.add('hidden');
    }

    this.updatePilotUI();
    this.gameoverModal.classList.remove('hidden');
  }

  recordToLeaderboard(score, distance) {
    if (score <= 10) return;
    try {
      let records = JSON.parse(this.safeGet('cyberdash_leaderboard', '[]'));
      const char = this.player.getCharacter();
      const world = this.background.getCurrentWorld();

      records.push({
        pilot: this.pilotName,
        mode: this.mode === 'MULTI' ? 'MULTI' : 'SOLO',
        runner: char.name,
        zone: world.name,
        distance: distance,
        score: score
      });

      records.sort((a, b) => b.score - a.score);
      records = records.slice(0, 12);
      this.safeSet('cyberdash_leaderboard', JSON.stringify(records));
    } catch (e) {}
  }

  renderLeaderboard() {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    let records = [];
    try {
      records = JSON.parse(this.safeGet('cyberdash_leaderboard', '[]'));
    } catch (e) {}

    if (records.length === 0) {
      records = [
        { pilot: 'NEXUS_99', mode: 'SOLO', runner: 'Neo', zone: 'Cyber City', distance: 1840, score: 24500 },
        { pilot: 'KAGE_X', mode: 'MULTI', runner: 'Kage', zone: 'Neon Tokyo', distance: 1420, score: 18900 },
        { pilot: 'VALKYR_01', mode: 'SOLO', runner: 'Valkyrie', zone: 'Electric Skyway', distance: 1100, score: 14200 }
      ];
      this.safeSet('cyberdash_leaderboard', JSON.stringify(records));
    }

    records.forEach((r, idx) => {
      const tr = document.createElement('tr');
      const rankClass = idx === 0 ? 'rank-1' : (idx === 1 ? 'rank-2' : (idx === 2 ? 'rank-3' : ''));
      tr.innerHTML = `
        <td class="${rankClass}">#${idx + 1}</td>
        <td><strong>${escapeHtml(r.pilot)}</strong></td>
        <td>${r.mode || 'SOLO'}</td>
        <td>${escapeHtml(r.runner)}</td>
        <td>${escapeHtml(r.zone)}</td>
        <td>${r.distance}m</td>
        <td class="${rankClass}">${r.score}</td>
      `;
      tbody.appendChild(tr);
    });

    if (typeof fetchGlobalLeaderboard === 'function') {
      fetchGlobalLeaderboard().then((globalEntries) => {
        if (!globalEntries || globalEntries.length === 0) return;
        const merged = [...records, ...globalEntries.map(g => ({
          pilot: g.pilot + ' 🌐',
          mode: g.mode,
          runner: g.character || g.runner,
          zone: g.world || g.zone,
          distance: g.distance,
          score: g.score
        }))];
        const seen = new Set();
        const deduped = [];
        merged.sort((a, b) => b.score - a.score);
        for (const item of merged) {
          const k = `${item.pilot.replace(' 🌐','')}|${item.score}|${item.distance}`;
          if (!seen.has(k)) {
            seen.add(k);
            deduped.push(item);
          }
        }
        tbody.innerHTML = '';
        deduped.slice(0, 20).forEach((r, idx) => {
          const tr = document.createElement('tr');
          const rankClass = idx === 0 ? 'rank-1' : (idx === 1 ? 'rank-2' : (idx === 2 ? 'rank-3' : ''));
          tr.innerHTML = `
            <td class="${rankClass}">#${idx + 1}</td>
            <td><strong>${escapeHtml(r.pilot)}</strong></td>
            <td>${r.mode || 'SOLO'}</td>
            <td>${escapeHtml(r.runner)}</td>
            <td>${escapeHtml(r.zone)}</td>
            <td>${r.distance}m</td>
            <td class="${rankClass}">${r.score}</td>
          `;
          tbody.appendChild(tr);
        });
      });
    }
  }

  vibrate(pattern) { try { if (navigator && navigator.vibrate) navigator.vibrate(pattern); } catch (e) {} }

  applyHazardHit() {
    this.vibrate([28, 18, 36]);
    const char = this.player.getCharacter();
    if (char.id === 'glitch' && Math.random() < 0.20) {
      this.player.triggerHurt();
      this.particles.emitFloatingText(this.player.x + 25, this.player.y - 22, 'PHASE SHIFT! 👻', '#00ff66', 18);
      return;
    }

    this.combo = 1;
    this.comboTimer = 0;
    this.comboBadge.classList.remove('active');

    if (this.hearts > 1) {
      this.hearts--;
      this.player.triggerHurt();
      window.audioEngine.playHurt();
      this.shakeDuration = 0.25;
      this.shakeIntensity = 10;
      this.particles.addFloatingText('-1 💔', this.player.x + this.player.w / 2, this.player.y - 15, '#ff0077', 22);
      this.updateHeartsUI();
    } else {
      this.triggerLocalDeath();
    }
  }

  checkCollisions() {
    if (!this.localAlive) return;
    const pHit = this.player.getHitbox();

    if (this.pursuitTimer > 0 && !this.player.isInvincible()) {
      if (this.obstacles.checkBeamCollision(pHit)) {
        this.applyHazardHit();
        if (!this.localAlive) return;
      }
    }

    for (let i = 0; i < this.obstacles.obstacles.length; i++) {
      const obs = this.obstacles.obstacles[i];
      const obsY = obs.renderY || obs.y;

      const isOverlapping = (
        pHit.x < obs.x + obs.w - 4 &&
        pHit.x + pHit.w > obs.x + 4 &&
        pHit.y < obsY + obs.h - 4 &&
        pHit.y + pHit.h > obsY + 4
      );

      if (isOverlapping) {
        if (obs.isHazard) {
          if (!this.player.isInvincible()) {
            this.applyHazardHit();
            if (!this.localAlive) return;
          }
        } else if (obs.type === 'SHARD' && !obs.collected) {
          obs.collected = true;
          this.collectShard(obs.x + obs.w / 2, obsY + obs.h / 2);
        } else if (obs.type === 'HEART' && !obs.collected) {
          obs.collected = true;
          this.collectHeart(obs.x + obs.w / 2, obsY + obs.h / 2);
        } else if (obs.type === 'GUN' && !obs.collected) {
          obs.collected = true;
          this.pickupSkillOrb('gun');
        } else if (obs.type === 'SNAIL' && !obs.collected) {
          obs.collected = true;
          this.pickupSkillOrb('snail');
        } else if (obs.type === 'JET' && !obs.collected) {
          obs.collected = true;
          this.pickupSkillOrb('jet');
        } else if (obs.type === 'SPRING' && !obs.collected) {
          obs.collected = true;
          this.pickupSkillOrb('spring');
        }
      }
    }
  }

  updateBots(dt) {
    for (let bIdx = 0; bIdx < this.botRunners.length; bIdx++) {
      const bot = this.botRunners[bIdx];
      if (!bot.alive) continue;

      BotAI.update(bot, this.obstacles.obstacles, this.obstacles.pursuitBeams, this.groundY, this.speed, dt);
      bot.player.update(dt, this.speed);
      bot.distance += (this.speed * dt) * 0.1;
      bot.score += dt * 10 * bot.combo;
      if (bot.comboTimer > 0) {
        bot.comboTimer -= dt;
        if (bot.comboTimer <= 0) bot.combo = 1;
      }

      const bHit = bot.player.getHitbox();
      if (this.pursuitTimer > 0 && !bot.player.isInvincible() && this.obstacles.checkBeamCollision(bHit)) {
        bot.hearts--;
        bot.combo = 1;
        if (bot.hearts <= 0) bot.alive = false;
        else bot.player.triggerHurt();
        continue;
      }

      for (let i = 0; i < this.obstacles.obstacles.length; i++) {
        const obs = this.obstacles.obstacles[i];
        const obsY = obs.renderY || obs.y;
        const hit = (
          bHit.x < obs.x + obs.w - 4 &&
          bHit.x + bHit.w > obs.x + 4 &&
          bHit.y < obsY + obs.h - 4 &&
          bHit.y + bHit.h > obsY + 4
        );
        if (hit && obs.isHazard && !bot.player.isInvincible()) {
          bot.hearts--;
          bot.combo = 1;
          if (bot.hearts <= 0) {
            bot.alive = false;
            break;
          } else {
            bot.player.triggerHurt();
          }
        } else if (hit && obs.type === 'SHARD') {
          bot.score += 60 * bot.combo;
          bot.combo = Math.min(8, bot.combo + 1);
          bot.comboTimer = 3.5;
        }
      }
    }

    // Also drive any disconnected remote human slots with BotAI!
    if (this.mode === 'MULTI') {
      const myId = this.profileMgr.getActiveProfile().id;
      this.mp.slots.forEach((slot) => {
        if (slot.id === myId || slot.isBot || !slot.botTakeover || !slot.alive) return;
        const sp = this.remoteShadows[slot.id];
        if (!sp) return;
        const proxy = { alive: slot.alive, player: sp };
        BotAI.update(proxy, this.obstacles.obstacles, this.obstacles.pursuitBeams, this.groundY, this.speed, dt);
        sp.update(dt, this.speed);
        slot.y = sp.y;
        slot.vy = sp.vy;
        slot.isSliding = sp.isSliding;
        slot.distance = (slot.distance || 0) + (this.speed * dt) * 0.1;
        slot.score = (slot.score || 0) + dt * 10;
      });
    }
  }

  collectHeart(x, y) {
    if (this.hearts < this.maxHearts) {
      this.hearts++;
      this.score += 250;
      this.particles.addFloatingText('+1 💖 LIFE UP!', x, y - 25, '#ff0077', 22);
    } else {
      this.score += 500;
      this.particles.addFloatingText('+500 💖 MAX BONUS!', x, y - 25, '#ffe600', 22);
    }
    this.particles.emitHeartBurst(x, y);
    window.audioEngine.playHeartCollect();
    this.updateHeartsUI();
  }

  collectShard(x, y) {
    const char = this.player.getCharacter();
    const scoreMult = char.id === 'neo' ? 1.10 : (char.id === 'custom' ? 1.05 : 1.0);
    const shardBonus = Math.round(100 * this.combo * scoreMult);
    this.score += shardBonus;

    this.combo = Math.min(10, this.combo + 1);
    this.comboTimer = this.maxComboTimer;

    this.progressMission('shards', 1);
    this.progressMission('combo', this.combo, true);

    const world = this.background.getCurrentWorld();
    this.particles.emitShardBurst(x, y, world.primary);
    this.particles.addFloatingText(`+${shardBonus}`, x, y - 20, world.accent, 20);
    window.audioEngine.playCollect(this.combo);

    this.comboTitleEl.textContent = `COMBO x${this.combo}!`;
    this.comboSubEl.textContent = `+${this.combo * 100}% SCORE BONUS`;
    this.comboBadge.classList.add('active');
  }

  updateHUD() {
    this.scoreValEl.textContent = Math.floor(this.score);
    this.distValEl.textContent = `${Math.floor(this.distance)}m`;
  }

  loop(timestamp) {
    const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastTime) / 1000));
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame(this.loop);
  }

  update(dt) {
    if (this.state === 'PAUSED') return;

    if (this.state === 'PLAYING') {
      const char = this.player.getCharacter();
      const scoreMult = char.id === 'neo' ? 1.10 : (char.id === 'custom' ? 1.05 : 1.0);

      const rawSpeed = this.baseSpeed + Math.sqrt(this.distance) * 8.5;
      this.speed = Math.min(this.maxSpeed, rawSpeed * this.speedMultiplier);
      window.audioEngine.updateTempo(this.speed / this.baseSpeed);

      this.distance += (this.speed * dt) * 0.1;

      if (this.localAlive) {
        if (this.localBotTakeover) {
          BotAI.update({ alive: true, player: this.player }, this.obstacles.obstacles, this.obstacles.pursuitBeams, this.groundY, this.speed, dt);
        }

        this.score += dt * 10 * this.combo * scoreMult;
        this.progressMission('distance', this.distance, true);

        if (char.id === 'spark') {
          const px = this.player.x + this.player.w / 2;
          const py = this.player.y + this.player.h / 2;
          for (let i = 0; i < this.obstacles.obstacles.length; i++) {
            const obs = this.obstacles.obstacles[i];
            if ((obs.type === 'SHARD' || obs.type === 'HEART') && !obs.collected) {
              const ox = obs.x + obs.w / 2;
              const oy = (obs.renderY || obs.y) + obs.h / 2;
              const dx = px - ox;
              const dy = py - oy;
              const dist = Math.hypot(dx, dy);
              if (dist < 130 && dist > 1) {
                obs.x += (dx / dist) * 340 * dt;
                obs.y += (dy / dist) * 340 * dt;
              }
            }
          }
        }

        if (this.distance >= this.nextMilestone) {
          this.score += 250;
          this.particles.emitMilestoneBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
          this.particles.emitFloatingText(this.virtualWidth * 0.5, this.groundY - 145, `${this.nextMilestone}m MILESTONE! +250`, '#ffe600', 22);
          window.audioEngine.playMilestone();
          this.nextMilestone += 250;
        }

        if (this.comboTimer > 0) {
          this.comboTimer -= dt;
          if (this.comboTimer <= 0) {
            this.combo = 1;
            this.comboBadge.classList.remove('active');
          }
        }

        this.player.update(dt, this.speed);
        this.updateSkills(dt);
        this.checkCollisions();
      }

      // Cyber Pursuit Boss Wave (every 500m)
      if (this.distance >= this.nextPursuitDist && this.pursuitTimer <= 0) {
        this.pursuitTimer = 12;
        this.pursuitBeamCooldown = 1.1;
        this.nextPursuitDist += 500;
        if (this.pursuitBannerEl) this.pursuitBannerEl.classList.remove('hidden');
      }

      if (this.pursuitTimer > 0) {
        this.pursuitTimer -= dt;
        this.pursuitBeamCooldown -= dt;
        if (this.pursuitBeamCooldown <= 0) {
          this.pursuitBeamCooldown = 2.6;
          this.pursuitHighToggle = !this.pursuitHighToggle;
          this.obstacles.spawnPursuitBeam(this.pursuitHighToggle);
        }
        if (this.pursuitTimer <= 0) {
          this.pursuitTimer = 0;
          if (this.pursuitBannerEl) this.pursuitBannerEl.classList.add('hidden');
          if (this.localAlive) {
            this.score += 500;
            const keys = ['gun', 'snail', 'jet', 'spring'];
            const pick = keys[Math.floor(Math.random() * keys.length)];
            if (this.skillCharges[pick] < this.maxSkillCharges) {
              this.skillCharges[pick]++;
              this.updateSkillDockUI();
            }
            this.particles.emitFloatingText(this.virtualWidth * 0.5, this.groundY - 155, `PURSUIT SURVIVED! +500 & +1 ${pick.toUpperCase()}`, '#00ff66', 18);
            window.audioEngine.playMilestone();
          }
        }
      }

      this.obstacles.setWorld(this.background.getCurrentWorld());
      this.obstacles.update(dt, this.speed, this.player, this.distance);
      this.updateBots(dt);

      if (this.mode === 'MULTI') {
        this.mp.checkTimeouts();
        this.mp.syncTimer += dt;
        if (this.mp.syncTimer >= 0.06) {
          this.mp.syncTimer = 0;
          this.mp.sendLocalState({
            y: this.player.y, vy: this.player.vy, isSliding: this.player.isSliding,
            invincible: this.player.isInvincible(), hearts: this.hearts,
            score: this.score, distance: this.distance, alive: this.localAlive
          });
        }
        // End multiplayer match only when ALL players (humans + bots) die completely
        if (this.state === 'PLAYING' && !this.getRankedParticipants().some(p => p.alive)) {
          this.triggerGameOver();
        }
      }

      this.updateRankedBoard();
      this.updateHUD();
    }

    const bgSpeed = (this.state === 'PLAYING') ? this.speed : 120;
    this.background.update(dt, bgSpeed, this.distance);
    this.particles.update(dt);

    if (this.shakeDuration > 0) {
      this.shakeDuration -= dt;
      if (this.shakeDuration <= 0) this.shakeIntensity = 0;
    }

    if (this.state === 'GAMEOVER' && this.restartCooldown > 0) {
      this.restartCooldown -= dt;
    }
  }

  render() {
    const dpr = window.devicePixelRatio || 1;

    this.ctx.save();
    this.ctx.setTransform(dpr * this.scaleFactor, 0, 0, dpr * this.scaleFactor, 0, 0);

    if (this.shakeDuration > 0) {
      const offsetX = (Math.random() - 0.5) * this.shakeIntensity;
      const offsetY = (Math.random() - 0.5) * this.shakeIntensity;
      this.ctx.translate(offsetX, offsetY);
    }

    this.ctx.clearRect(0, 0, this.virtualWidth, this.virtualHeight);
    this.background.render(this.ctx);
    this.obstacles.render(this.ctx);

    // Render other players & bots as semi-transparent neon shadows on the same screen
    for (let i = 0; i < this.botRunners.length; i++) {
      const b = this.botRunners[i];
      if (b.alive) {
        b.player.renderShadow(this.ctx, b.name, true);
      }
    }

    if (this.mode === 'MULTI') {
      const myId = this.profileMgr.getActiveProfile().id;
      this.mp.slots.forEach((slot) => {
        if (slot.id === myId || slot.isBot || !slot.alive) return;
        const sp = this.remoteShadows[slot.id];
        if (sp) {
          if (!slot.botTakeover && typeof slot.y === 'number' && slot.y > 0) {
            const diff = slot.y - sp.y;
            sp.y = Math.abs(diff) > 140 ? slot.y : sp.y + diff * 0.42;
            sp.vy = slot.vy || 0;
            sp.isSliding = slot.isSliding;
          }
          sp.renderShadow(this.ctx, slot.botTakeover ? `${slot.name} (AI)` : slot.name, !!slot.botTakeover);
        }
      });
    }

    // Render local player's own character clearly at 100% visibility
    if (this.state !== 'GAMEOVER' && this.localAlive) {
      this.player.render(this.ctx);
    }

    this.particles.render(this.ctx);
    this.ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
});
