/**
 * Player Entity with 10 Distinct Playable Characters + Custom Rig,
 * Unique Passive Perks, Slide & Fast-Fall Mechanics, and Particle Trails.
 */
class Player {
  constructor(canvas, particleSystem) {
    this.canvas = canvas;
    this.particles = particleSystem;

    const safeGet = (key, fallback) => {
      try {
        return localStorage.getItem(key) || fallback;
      } catch (e) {
        return fallback;
      }
    };

    // Dimensions
    this.w = 42;
    this.h = 54;
    this.x = 80;
    this.y = 0;
    this.groundY = 0;

    // Physics constants
    this.vy = 0;
    this.gravity = 1420;
    this.zoneGravityScale = 1.0;
    this.initialJumpForce = -680;
    this.holdJumpForce = -720;
    this.maxHoldTime = 0.20;
    this.holdTimer = 0;
    this.isHoldingJump = false;
    this.jumpBuffer = 0;
    this.jumpBufferMax = 0.14;

    // Slide & Fast-Fall
    this.isSliding = false;
    this.slideTimer = 0;
    this.slideDuration = 0.55;
    this.isHoldingSlide = false;

    // Active Skills
    this.isGunActive = false;
    this.isJetActive = false;
    this.isSpringActive = false;
    this.jetHoverTarget = 75;

    // State
    this.isGrounded = true;
    this.canDoubleJump = true;
    this.hasDoubleJumped = false;
    this.invincibleTimer = 0;

    // Squash & Stretch
    this.scaleX = 1.0;
    this.scaleY = 1.0;

    // Procedural run, tilt & accessory cycles
    this.runCycle = 0;
    this.accessoryTimer = 0;
    this.currentTilt = 0;
    this.flipAngle = 0;
    this.hoverFloat = 0;

    // 10 Character Definitions + Custom (each with a unique passive perk)
    this.characters = [
      { id: 'neo', name: 'Neo', title: 'Cyber Runner', primary: '#00f0ff', secondary: '#ff0077', armor: '#18152e', trail: '#00f0ff', perkTitle: 'Overdrive', perkDesc: '+10% score from shards & distance', desc: 'Aerodynamic speedster with dual plasma jets' },
      { id: 'kage', name: 'Kage', title: 'Neon Ninja', primary: '#ff0055', secondary: '#ffffff', armor: '#120d18', trail: '#ff0055', perkTitle: 'Shadow Reflex', perkDesc: '+0.6s longer post-hit invulnerability', desc: 'Crimson shadow with flowing cyber-scarf' },
      { id: 'spark', name: 'Spark', title: 'Robo-Cat', primary: '#ffe600', secondary: '#00f0ff', armor: '#1e1c2b', trail: '#ffe600', perkTitle: 'Shard Magnet', perkDesc: 'Pulls nearby shards & hearts within 120px', desc: 'Agile feline droid with animated ears and tail' },
      { id: 'valkyrie', name: 'Valkyrie', title: 'Holo-Angel', primary: '#ff00aa', secondary: '#00ffff', armor: '#251538', trail: '#ff77dd', perkTitle: 'Featherfall', perkDesc: '-18% gravity for floatier air control', desc: 'Radiant cyber angel with flapping holo-wings' },
      { id: 'aegis', name: 'Aegis', title: 'Titan Mech', primary: '#ffaa00', secondary: '#00f0ff', armor: '#14141e', trail: '#ff9900', perkTitle: 'Heavy Plating', perkDesc: 'Starts every run with 3 💖 max hearts', desc: 'Heavily armored gold & obsidian battle frame' },
      { id: 'glitch', name: 'Glitch', title: 'Pixel Ghost', primary: '#00ff66', secondary: '#ffffff', armor: '#0a1a0f', trail: '#00ff66', perkTitle: 'Phase Shift', perkDesc: '20% chance to phase through hazards', desc: 'Corrupted matrix phantom with shifting bit-blocks' },
      { id: 'kitsune', name: 'Kitsune', title: 'Quantum Fox', primary: '#bd00ff', secondary: '#00f0ff', armor: '#1a102e', trail: '#bd00ff', perkTitle: 'Spirit Echo', perkDesc: '+1.5s longer combo window (5.0s)', desc: 'Spirit fox orbited by twin quantum spheres' },
      { id: 'zero', name: 'Zero', title: 'Void Marauder', primary: '#8800ff', secondary: '#00ffee', armor: '#0c0717', trail: '#9933ff', perkTitle: 'Void Charge', perkDesc: 'Starts with +1 extra Blaster & Jetpack', desc: 'Stealth assassin shrouded in dark matter cloak' },
      { id: 'nova', name: 'Nova', title: 'Solar Pilot', primary: '#ff5500', secondary: '#ffe600', armor: '#2b1408', trail: '#ff6600', perkTitle: 'Solar Surge', perkDesc: '+25% longer duration on all active skills', desc: 'Solar flight captain with incandescent booster flame' },
      { id: 'ribbit', name: 'Ribbit', title: 'Mecha-Frog', primary: '#33ff00', secondary: '#ffff00', armor: '#10240e', trail: '#44ff22', perkTitle: 'Hydro Pistons', perkDesc: '+12% higher base & double-jump impulse', desc: 'Ultra-springy cyber amphibian with coiled pistons' },
      {
        id: 'custom',
        name: safeGet('cyberdash_custom_bot_name', 'PHANTOM-X'),
        title: 'Custom Runner',
        primary: safeGet('cyberdash_custom_bot_color1', '#00f0ff'),
        secondary: safeGet('cyberdash_custom_bot_color2', '#ff0077'),
        armor: '#100e24',
        trail: safeGet('cyberdash_custom_bot_color1', '#00f0ff'),
        accessory: safeGet('cyberdash_custom_bot_acc', 'wings'),
        perkTitle: 'Omni-Core',
        perkDesc: '+5% score bonus & +1s skill duration',
        desc: 'Custom-built cyber runner with your own custom name & colors'
      }
    ];

    try {
      const savedCustomNames = JSON.parse(localStorage.getItem('cyberdash_char_custom_names') || '{}');
      this.characters.forEach(char => {
        if (savedCustomNames[char.id]) {
          char.name = savedCustomNames[char.id];
        }
      });
    } catch (e) {}

    this.characterIndex = 0;
  }

  setCustomCharacterName(charIndex, newName) {
    if (this.characters[charIndex]) {
      this.characters[charIndex].name = newName;
      try {
        const customNames = JSON.parse(localStorage.getItem('cyberdash_char_custom_names') || '{}');
        customNames[this.characters[charIndex].id] = newName;
        localStorage.setItem('cyberdash_char_custom_names', JSON.stringify(customNames));
      } catch (e) {}
    }
  }

  updateCustomBot(name, color1, color2, accessory) {
    const customChar = this.characters.find(c => c.id === 'custom');
    if (customChar) {
      customChar.name = name;
      customChar.primary = color1;
      customChar.secondary = color2;
      customChar.trail = color1;
      customChar.accessory = accessory;
      try {
        localStorage.setItem('cyberdash_custom_bot_name', name);
        localStorage.setItem('cyberdash_custom_bot_color1', color1);
        localStorage.setItem('cyberdash_custom_bot_color2', color2);
        localStorage.setItem('cyberdash_custom_bot_acc', accessory);
      } catch (e) {}
    }
  }

  setCharacter(index) {
    this.characterIndex = (index + this.characters.length) % this.characters.length;
    return this.getCharacter();
  }

  getCharacter() {
    return this.characters[this.characterIndex];
  }

  triggerHurt() {
    const char = this.getCharacter();
    this.invincibleTimer = char.id === 'kage' ? 1.9 : 1.3;
  }

  isInvincible() {
    return this.invincibleTimer > 0;
  }

  setGroundY(groundY) {
    this.groundY = groundY;
    if (this.isGrounded) {
      this.y = this.groundY - this.h;
    }
  }

  resize(w, h, groundY) {
    this.groundY = groundY;
    this.x = Math.max(60, Math.min(160, Math.round(w * 0.14)));
    if (this.isGrounded) {
      this.y = this.groundY - this.h;
    }
  }

  reset() {
    this.y = this.groundY - this.h;
    this.vy = 0;
    this.isGrounded = true;
    this.canDoubleJump = true;
    this.hasDoubleJumped = false;
    this.isHoldingJump = false;
    this.holdTimer = 0;
    this.jumpBuffer = 0;
    this.isSliding = false;
    this.slideTimer = 0;
    this.isHoldingSlide = false;
    this.isGunActive = false;
    this.isJetActive = false;
    this.isSpringActive = false;
    this.invincibleTimer = 0;
    this.scaleX = 1.0;
    this.scaleY = 1.0;
    this.runCycle = 0;
    this.accessoryTimer = 0;
    this.currentTilt = 0;
    this.flipAngle = 0;
    this.hoverFloat = 0;
  }

  startSlide() {
    this.isHoldingSlide = true;
    if (this.isJetActive) return false;

    if (!this.isGrounded) {
      // Fast-fall in mid-air
      this.isHoldingJump = false;
      this.vy = Math.max(this.vy, 820);
      this.scaleX = 0.85;
      this.scaleY = 1.18;
      this.particles.emitThruster(this.x + this.w / 2, this.y, true);
      return false;
    }

    if (!this.isSliding) {
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.scaleX = 1.25;
      this.scaleY = 0.72;
      this.particles.emitGroundPuff(this.x + this.w / 2, this.groundY);
      return true;
    }
    return false;
  }

  endSlide() {
    this.isHoldingSlide = false;
  }

  startJump() {
    const char = this.getCharacter();
    const perkJumpMult = char.id === 'ribbit' ? 1.12 : 1.0;
    const springMult = (this.isSpringActive ? 1.4 : 1.0) * perkJumpMult;

    // Cancel slide immediately on jump
    if (this.isSliding) {
      this.isSliding = false;
      this.slideTimer = 0;
    }

    if (this.isJetActive) {
      this.vy = -560;
      this.particles.emitJetExhaust(this.x + this.w * 0.35, this.y + this.h);
      this.particles.emitThruster(this.x, this.y + this.h * 0.6, true);
      window.audioEngine.playJetThrust();
      return true;
    }

    if (this.isGrounded) {
      this.isGrounded = false;
      this.vy = this.initialJumpForce * springMult;
      this.isHoldingJump = true;
      this.holdTimer = this.maxHoldTime;
      this.canDoubleJump = true;
      this.hasDoubleJumped = false;

      this.scaleX = 0.88;
      this.scaleY = 1.18;

      this.particles.emitGroundPuff(this.x + this.w / 2, this.groundY);
      if (this.isSpringActive) {
        window.audioEngine.playSpringBoing();
      } else {
        window.audioEngine.playJump();
      }
      return true;
    } else if (this.canDoubleJump) {
      this.canDoubleJump = false;
      this.hasDoubleJumped = true;
      this.vy = this.initialJumpForce * 0.96 * springMult;
      this.isHoldingJump = true;
      this.holdTimer = this.maxHoldTime * 0.85;

      this.flipAngle = 0;
      this.scaleX = 0.90;
      this.scaleY = 1.15;

      this.particles.emitThruster(this.x, this.y + this.h * 0.6, true);
      if (this.isSpringActive) {
        window.audioEngine.playSpringBoing();
      } else {
        window.audioEngine.playDoubleJump();
      }
      return true;
    } else {
      this.jumpBuffer = this.jumpBufferMax;
    }
    return false;
  }

  endJump() {
    this.isHoldingJump = false;
    if (this.vy < -180) {
      this.vy = Math.max(this.vy * 0.65, -180);
    }
  }

  update(dt, speed) {
    const char = this.getCharacter();
    this.accessoryTimer += dt * 3.5;

    if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
      if (this.isGrounded) {
        this.jumpBuffer = 0;
        this.startJump();
      }
    }

    // Slide timer management
    if (this.isSliding) {
      if (!this.isHoldingSlide) {
        this.slideTimer -= dt;
        if (this.slideTimer <= 0) {
          this.isSliding = false;
        }
      }
      if (Math.random() < 0.45) {
        this.particles.emitGroundPuff(this.x + 8, this.groundY);
      }
    }

    if (this.isJetActive) {
      this.isSliding = false;
      this.hoverFloat = (this.hoverFloat || 0) + dt * 3.2;
      const hoverTargetY = this.groundY - this.h - this.jetHoverTarget + Math.sin(this.hoverFloat) * 4;
      if (this.vy < 0) {
        this.vy += this.gravity * 0.75 * dt;
        this.y += this.vy * dt;
      } else {
        this.y += (hoverTargetY - this.y) * 6 * dt;
        this.vy = 0;
      }

      if (this.y < 35) {
        this.y = 35;
        this.vy = 0;
      }

      this.isGrounded = false;
      this.canDoubleJump = true;
      this.particles.emitJetExhaust(this.x + this.w * 0.35, this.y + this.h);
    } else {
      if (this.isHoldingJump && this.holdTimer > 0) {
        const springHoldMult = this.isSpringActive ? 1.25 : 1.0;
        this.vy += this.holdJumpForce * springHoldMult * dt;
        this.holdTimer -= dt;
        if (this.holdTimer <= 0) {
          this.isHoldingJump = false;
        }
      }

      let effectiveGravity = this.gravity * (char.id === 'valkyrie' ? 0.82 : 1.0) * (this.zoneGravityScale || 1.0);
      if (!this.isGrounded && Math.abs(this.vy) < 120) {
        effectiveGravity *= 0.68;
      }

      this.vy += effectiveGravity * dt;
      this.y += this.vy * dt;

      const floorY = this.groundY - this.h;
      if (this.y >= floorY) {
        this.y = floorY;
        if (!this.isGrounded) {
          this.scaleX = 1.15;
          this.scaleY = 0.86;
          this.particles.emitGroundPuff(this.x + this.w / 2, this.groundY);
          if (this.isHoldingSlide) {
            this.isSliding = true;
            this.slideTimer = this.slideDuration;
          }
        }
        this.vy = 0;
        this.isGrounded = true;
        this.canDoubleJump = true;
        this.hasDoubleJumped = false;
      }
    }

    this.scaleX += (1.0 - this.scaleX) * 10 * dt;
    this.scaleY += (1.0 - this.scaleY) * 10 * dt;

    let targetTilt = 0;
    if (this.isSliding) {
      targetTilt = -0.95;
    } else if (!this.isGrounded) {
      targetTilt = Math.max(-0.28, Math.min(0.28, this.vy * 0.00035));
    }

    if (char.id === 'kage' && !this.isGrounded && this.hasDoubleJumped) {
      this.flipAngle = (this.flipAngle || 0) + dt * 9;
      this.currentTilt = -this.flipAngle;
    } else {
      this.flipAngle = 0;
      this.currentTilt += (targetTilt - this.currentTilt) * 12 * dt;
    }

    if (this.invincibleTimer > 0) {
      this.invincibleTimer -= dt;
    }

    if (this.isGrounded) {
      const strideFreq = 6.2 + (speed / 180);
      this.runCycle += dt * strideFreq;
      if (!this.isSliding && Math.random() < 0.30) {
        this.particles.emitThruster(this.x, this.y + this.h - 8);
      }
    } else {
      if (Math.random() < 0.60) {
        this.particles.emitThruster(this.x, this.y + this.h * 0.55, this.hasDoubleJumped);
      }
    }
  }

  getHitbox() {
    const insetX = 6;
    if (this.isSliding) {
      return {
        x: this.x + insetX,
        y: this.y + this.h * 0.48,
        w: this.w - insetX * 2,
        h: this.h * 0.52 - 2
      };
    }
    const insetY = 5;
    return {
      x: this.x + insetX,
      y: this.y + insetY,
      w: this.w - insetX * 2,
      h: this.h - insetY * 2
    };
  }

  render(ctx) {
    const char = this.getCharacter();
    ctx.save();

    if (this.invincibleTimer > 0) {
      ctx.globalAlpha = 0.45 + Math.cos(this.invincibleTimer * 14) * 0.35;
    }

    const centerX = this.x + this.w / 2;
    const centerY = this.y + this.h / 2 + (this.isSliding ? 14 : 0);
    const runBobY = (this.isGrounded && !this.isSliding) ? Math.abs(Math.sin(this.runCycle)) * 2.2 : 0;

    ctx.translate(centerX, centerY - runBobY);
    ctx.rotate(this.currentTilt);
    ctx.scale(this.scaleX, this.scaleY);

    const halfW = this.w / 2;
    const halfH = this.h / 2;

    ctx.shadowBlur = 10;
    ctx.shadowColor = char.primary;

    // --- CHARACTER ACCESSORIES (BACK) ---
    ctx.save();
    if (char.id === 'valkyrie') {
      const wingFlap = Math.sin(this.accessoryTimer) * 12;
      ctx.fillStyle = char.primary;
      ctx.globalAlpha = (ctx.globalAlpha || 1) * 0.85;

      ctx.beginPath();
      ctx.moveTo(-10, -halfH + 10);
      ctx.lineTo(-halfW - 24, -halfH - 8 + wingFlap);
      ctx.lineTo(-halfW - 8, halfH - 4);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(10, -halfH + 10);
      ctx.lineTo(halfW + 16, -halfH - 8 + wingFlap);
      ctx.lineTo(halfW + 4, halfH - 4);
      ctx.closePath();
      ctx.fill();
    } else if (char.id === 'kage') {
      ctx.strokeStyle = char.primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-halfW + 4, -halfH + 14);
      const wave = Math.sin(this.accessoryTimer) * 8;
      ctx.quadraticCurveTo(-halfW - 14, -halfH + 10 + wave, -halfW - 24, -halfH + 4 - wave);
      ctx.stroke();
    } else if (char.id === 'kitsune') {
      const orbAngle = this.accessoryTimer * 0.5;
      const orbDist = 30;
      ctx.fillStyle = char.primary;
      ctx.shadowColor = char.primary;
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.arc(Math.cos(orbAngle) * orbDist, Math.sin(orbAngle) * orbDist * 0.4, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(Math.cos(orbAngle + Math.PI) * orbDist, Math.sin(orbAngle + Math.PI) * orbDist * 0.4, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (char.id === 'custom') {
      if (char.accessory === 'wings') {
        const wingFlap = Math.sin(this.accessoryTimer) * 12;
        ctx.fillStyle = char.secondary;
        ctx.beginPath();
        ctx.moveTo(-10, -halfH + 10);
        ctx.lineTo(-halfW - 24, -halfH - 8 + wingFlap);
        ctx.lineTo(-halfW - 8, halfH - 4);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(10, -halfH + 10);
        ctx.lineTo(halfW + 16, -halfH - 8 + wingFlap);
        ctx.lineTo(halfW + 4, halfH - 4);
        ctx.closePath();
        ctx.fill();
      } else if (char.accessory === 'scarf') {
        ctx.strokeStyle = char.secondary;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-halfW + 4, -halfH + 14);
        const wave = Math.sin(this.accessoryTimer) * 8;
        ctx.quadraticCurveTo(-halfW - 14, -halfH + 10 + wave, -halfW - 24, -halfH + 4 - wave);
        ctx.stroke();
      } else if (char.accessory === 'orbs') {
        const orbAngle = this.accessoryTimer * 0.5;
        ctx.fillStyle = char.secondary;
        ctx.shadowColor = char.secondary;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(Math.cos(orbAngle) * 30, Math.sin(orbAngle) * 12, 5, 0, Math.PI * 2);
        ctx.arc(Math.cos(orbAngle + Math.PI) * 30, Math.sin(orbAngle + Math.PI) * 12, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // --- 1. TORSO & CHASSIS ---
    ctx.fillStyle = char.armor;
    ctx.fillRect(-halfW + 6, -halfH + 12, this.w - 12, 28);

    ctx.strokeStyle = char.primary;
    ctx.lineWidth = 2;
    ctx.strokeRect(-halfW + 6, -halfH + 12, this.w - 12, 28);

    // Jetpack backpack
    ctx.fillStyle = char.secondary;
    ctx.fillRect(-halfW - 2, -halfH + 16, 8, 18);

    if (char.id === 'aegis') {
      ctx.fillStyle = char.primary;
      ctx.fillRect(-halfW + 2, -halfH + 8, 10, 8);
      ctx.fillRect(halfW - 12, -halfH + 8, 10, 8);
    }

    // --- 2. HELMET & HEAD ---
    ctx.fillStyle = char.armor;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-halfW + 8, -halfH, 26, 16, 4) : ctx.rect(-halfW + 8, -halfH, 26, 16);
    ctx.fill();
    ctx.stroke();

    if (char.id === 'spark') {
      ctx.fillStyle = char.primary;
      ctx.beginPath();
      ctx.moveTo(-halfW + 10, -halfH);
      ctx.lineTo(-halfW + 14, -halfH - 8);
      ctx.lineTo(-halfW + 18, -halfH);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(halfW - 18, -halfH);
      ctx.lineTo(halfW - 14, -halfH - 8);
      ctx.lineTo(halfW - 10, -halfH);
      ctx.closePath();
      ctx.fill();
    } else if (char.id === 'valkyrie') {
      ctx.strokeStyle = '#ffe600';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -halfH - 5, 14, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (char.id === 'ribbit') {
      ctx.fillStyle = char.primary;
      ctx.beginPath();
      ctx.arc(-halfW + 13, -halfH - 2, 5, 0, Math.PI * 2);
      ctx.arc(halfW - 13, -halfH - 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = char.primary;
    ctx.shadowColor = char.primary;
    ctx.shadowBlur = 8;
    ctx.fillRect(-halfW + 18, -halfH + 4, 16, 6);

    // --- 3. ANIMATED CYBER LEGS ---
    if (this.isGrounded && !this.isSliding) {
      const leg1Angle = Math.sin(this.runCycle) * 12;
      const leg2Angle = Math.sin(this.runCycle + Math.PI) * 12;

      ctx.strokeStyle = char.secondary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-4, halfH - 14);
      ctx.lineTo(-4 - leg2Angle * 0.8, halfH - 4);
      ctx.lineTo(-2 - leg2Angle, halfH);
      ctx.stroke();

      ctx.strokeStyle = char.primary;
      ctx.beginPath();
      ctx.moveTo(6, halfH - 14);
      ctx.lineTo(6 + leg1Angle * 0.8, halfH - 4);
      ctx.lineTo(8 + leg1Angle, halfH);
      ctx.stroke();
    } else {
      const airLegAngle = this.isSliding ? 10 : Math.max(-6, Math.min(8, this.vy * 0.015));
      ctx.strokeStyle = this.hasDoubleJumped ? char.secondary : char.primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-2, halfH - 14);
      ctx.lineTo(-6 - airLegAngle, halfH - 6);
      ctx.lineTo(-3 - airLegAngle * 0.5, halfH - 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(8, halfH - 14);
      ctx.lineTo(4 + airLegAngle, halfH - 4);
      ctx.lineTo(7 + airLegAngle * 0.5, halfH);
      ctx.stroke();
    }

    // --- 4. ACTIVE SKILL RENDER OVERLAYS ---
    if (this.isGunActive) {
      ctx.save();
      ctx.fillStyle = '#121020';
      ctx.fillRect(8, -halfH + 18, 20, 6);
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 10;
      ctx.fillRect(20, -halfH + 17, 8, 8);
      ctx.fillRect(10, -halfH + 19, 6, 4);
      ctx.restore();
    }

    if (this.isJetActive) {
      ctx.save();
      ctx.fillStyle = '#222238';
      ctx.fillRect(-halfW - 8, -halfH + 10, 8, 22);
      ctx.fillStyle = '#ff5500';
      ctx.shadowColor = '#ff5500';
      ctx.shadowBlur = 12;
      ctx.fillRect(-halfW - 10, -halfH + 14, 4, 14);
      const flare = 9 + Math.sin(this.accessoryTimer * 4) * 4;
      ctx.fillStyle = '#ffe600';
      ctx.beginPath();
      ctx.moveTo(-halfW - 8, -halfH + 32);
      ctx.lineTo(-halfW - 4, -halfH + 32 + flare);
      ctx.lineTo(-halfW, -halfH + 32);
      ctx.fill();
      ctx.restore();
    }

    if (this.isSpringActive) {
      ctx.save();
      ctx.strokeStyle = '#ffe600';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ffe600';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(-4, halfH);
      ctx.lineTo(-8, halfH + 4);
      ctx.lineTo(-2, halfH + 8);
      ctx.lineTo(-6, halfH + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, halfH);
      ctx.lineTo(2, halfH + 4);
      ctx.lineTo(8, halfH + 8);
      ctx.lineTo(4, halfH + 12);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  renderShadow(ctx, label = '', isBot = false) {
    const char = this.getCharacter();
    ctx.save();
    ctx.globalAlpha = 0.36;
    const centerX = this.x + this.w / 2;
    const centerY = this.y + this.h / 2 + (this.isSliding ? 14 : 0);
    ctx.translate(centerX, centerY);
    ctx.rotate(this.currentTilt);
    ctx.scale(this.scaleX, this.scaleY);

    const halfW = this.w / 2;
    const halfH = this.h / 2;
    ctx.fillStyle = isBot ? '#9d00ff' : char.primary;
    ctx.strokeStyle = char.primary;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.fillRect(-halfW + 6, -halfH + 12, this.w - 12, 28);
    ctx.strokeRect(-halfW + 6, -halfH + 12, this.w - 12, 28);
    ctx.fillRect(-halfW + 8, -halfH, 26, 16);
    ctx.strokeRect(-halfW + 8, -halfH, 26, 16);
    ctx.restore();

    if (label) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.font = '700 10px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isBot ? '#c77dff' : char.primary;
      ctx.fillText(label, this.x + this.w / 2, this.y - 8);
      ctx.restore();
    }
  }
}
