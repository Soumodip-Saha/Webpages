/**
 * Procedural Obstacle, Collectible & Telegraphed Pursuit Beam Manager for CyberDash.
 */
class ObstacleManager {
  constructor(canvas, particleSystem) {
    this.canvas = canvas;
    this.particles = particleSystem;
    this.obstacles = [];
    this.pursuitBeams = [];
    this.groundY = 0;
    this.w = window.innerWidth;
    this.h = window.innerHeight;

    this.distanceSinceLastSpawn = 0;
    this.nextSpawnDistance = 400;
    this.currentWorld = null;
    this.rng = Math.random;
  }

  setSeed(seed) {
    this.rng = (typeof createSeededRng === 'function' && seed) ? createSeededRng(seed) : Math.random;
  }

  rand() {
    return this.rng();
  }

  setWorld(world) {
    this.currentWorld = world;
  }

  setGroundY(groundY) {
    this.groundY = groundY;
  }

  resize(w, h, groundY) {
    this.w = w;
    this.h = h;
    this.groundY = groundY;
  }

  reset() {
    this.obstacles.length = 0;
    this.pursuitBeams.length = 0;
    this.distanceSinceLastSpawn = 0;
    this.nextSpawnDistance = 400;
  }

  spawnPursuitBeam(isHighLane) {
    const y = isHighLane ? this.groundY - 56 : this.groundY - 22;
    this.pursuitBeams.push({
      y,
      h: 14,
      warnTimer: 0.95,
      fireTimer: 0.35,
      isHighLane
    });
  }

  checkBeamCollision(pHit) {
    for (let i = 0; i < this.pursuitBeams.length; i++) {
      const b = this.pursuitBeams[i];
      if (b.warnTimer <= 0 && b.fireTimer > 0) {
        if (pHit.y < b.y + b.h && pHit.y + pHit.h > b.y) {
          return true;
        }
      }
    }
    return false;
  }

  update(dt, speed, player, distance = 0) {
    // Update telegraphed pursuit beams
    for (let i = this.pursuitBeams.length - 1; i >= 0; i--) {
      const b = this.pursuitBeams[i];
      if (b.warnTimer > 0) {
        b.warnTimer -= dt;
        if (b.warnTimer <= 0) {
          window.audioEngine.playLaserShot();
        }
      } else {
        b.fireTimer -= dt;
        if (b.fireTimer <= 0) {
          this.pursuitBeams.splice(i, 1);
        }
      }
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= speed * dt;

      if (obs.type === 'ZONE_HAZARD') {
        obs.hoverTimer = (obs.hoverTimer || 0) + dt * 3.5;
        if (obs.subType === 'BIO_SPORE' || obs.subType === 'SINGULARITY_ORB') {
          obs.renderY = this.groundY - obs.h - Math.abs(Math.sin(obs.hoverTimer)) * 56;
        } else if (obs.subType === 'JELLYFISH' || obs.subType === 'ORBITAL_MINE' || obs.subType === 'PIXEL_INVADER') {
          obs.renderY = obs.y + Math.sin(obs.hoverTimer) * 20;
        } else if (obs.subType === 'GLITCH_WALL') {
          obs.renderY = obs.y + (Math.sin(obs.hoverTimer * 2.5) > 0.3 ? -16 : 0);
        } else {
          obs.renderY = obs.y;
        }
      } else if (obs.type === 'DRONE' || obs.type === 'SHARD' || obs.type === 'HEART' ||
          obs.type === 'GUN' || obs.type === 'SNAIL' || obs.type === 'JET' || obs.type === 'SPRING') {
        obs.hoverTimer = (obs.hoverTimer || 0) + dt * (obs.patrol ? 3.2 : 2.2);
        const amp = obs.patrol ? 26 : 5;
        obs.renderY = obs.y + Math.sin(obs.hoverTimer) * amp;
      } else {
        obs.renderY = obs.y;
      }

      if (obs.x + obs.w < -80) {
        this.obstacles.splice(i, 1);
      }
    }

    this.distanceSinceLastSpawn += speed * dt;

    if (this.distanceSinceLastSpawn >= this.nextSpawnDistance) {
      this.spawnPattern(speed, distance);
      this.distanceSinceLastSpawn = 0;

      const baseGap = Math.max(360, speed * 0.75);
      const randomPadding = this.rand() * 200 + 100;
      this.nextSpawnDistance = baseGap + randomPadding;
    }
  }

  spawnPattern(speed, distance = 0) {
    const screenW = this.w || window.innerWidth;
    const spawnX = screenW + 60;
    const rand = this.rand();

    const skillChance = (this.currentWorld && this.currentWorld.id === 'candy_kingdom') ? 0.45 : 0.30;
    if (this.rand() < skillChance) {
      this.createRandomSkill(spawnX + 185, this.groundY - 88);
    }

    if (this.currentWorld && this.currentWorld.zoneHazard && rand < 0.32) {
      this.createZoneHazard(spawnX, this.currentWorld.zoneHazard);
      if (this.currentWorld.id === 'candy_kingdom' && this.rand() < 0.5) {
        this.createHeart(spawnX + 40, this.groundY - 115);
      } else {
        this.createDataShard(spawnX + 10, this.groundY - 110);
      }
      return;
    }

    if (rand < 0.30) {
      this.createGroundSpike(spawnX);
      if (this.rand() < 0.35) {
        this.createHeart(spawnX, this.groundY - 110);
      } else {
        this.createDataShard(spawnX - 42, this.groundY - 72);
        this.createDataShard(spawnX + 6, this.groundY - 108);
        this.createDataShard(spawnX + 54, this.groundY - 72);
      }
    } else if (rand < 0.54) {
      this.createSpikeCluster(spawnX);
      if (this.rand() < 0.38) {
        this.createHeart(spawnX + 30, this.groundY - 115);
      } else if (this.rand() < 0.75) {
        this.createDataShard(spawnX + 30, this.groundY - 110);
      }
    } else if (rand < 0.80) {
      // Mid-height drone you can slide under OR jump over
      const isSlideDrone = this.rand() < 0.45;
      const isPatrol = !isSlideDrone && distance > 250 && this.rand() < 0.45;
      this.createAerialDrone(spawnX, isPatrol, isSlideDrone);
      if (this.rand() < 0.4) {
        this.createHeart(spawnX, this.groundY - 32);
      } else {
        this.createDataShard(spawnX, this.groundY - 28);
      }
    } else {
      this.createLaserBarrier(spawnX);
      if (this.rand() < 0.38) {
        this.createHeart(spawnX + 70, this.groundY - 120);
      } else {
        this.createDataShard(spawnX + 60, this.groundY - 120);
      }
    }
  }

  createGroundSpike(x) {
    this.obstacles.push({ type: 'SPIKE', x, y: this.groundY - 38, w: 34, h: 38, isHazard: true });
  }

  createSpikeCluster(x) {
    this.obstacles.push({ type: 'SPIKE_CLUSTER', x, y: this.groundY - 38, w: 64, h: 38, isHazard: true });
  }

  createLaserBarrier(x) {
    this.obstacles.push({ type: 'LASER_BARRIER', x, y: this.groundY - 58, w: 22, h: 58, isHazard: true });
  }

  createAerialDrone(x, patrol = false, slideable = false) {
    const offset = slideable ? 64 : (patrol ? 90 : 105);
    this.obstacles.push({
      type: 'DRONE',
      x,
      y: this.groundY - offset,
      w: 42,
      h: 26,
      isHazard: true,
      patrol,
      slideable,
      hoverTimer: this.rand() * Math.PI
    });
  }


  createZoneHazard(x, subType) {
    const slideableTypes = ['ICE_STALACTITE', 'BIO_VINE'];
    const highFloatTypes = ['ORBITAL_MINE', 'JELLYFISH', 'PIXEL_INVADER', 'SHURIKEN', 'VOID_RIFT'];
    const isSlideable = slideableTypes.includes(subType);
    const isFloat = highFloatTypes.includes(subType);

    let w = 38, h = 44, y = this.groundY - h;
    if (isSlideable) {
      w = 34; h = 58; y = this.groundY - 102; // Hanging from above: slide under!
    } else if (isFloat) {
      w = 38; h = 34; y = this.groundY - 92;
    } else if (subType === 'ACID_GEYSER' || subType === 'MAGMA_PLUME' || subType === 'TESLA_ARC' || subType === 'PLASMA_ARC' || subType === 'TOMB_OBELISK' || subType === 'HOLO_BARRICADE' || subType === 'GLITCH_WALL' || subType === 'DUST_DEVIL') {
      w = 28; h = 56; y = this.groundY - h;
    } else {
      // Saws & Bouncing spores
      w = 38; h = 38; y = this.groundY - h;
    }

    this.obstacles.push({
      type: 'ZONE_HAZARD',
      subType,
      x,
      y,
      w,
      h,
      isHazard: true,
      slideable: isSlideable,
      patrol: isFloat,
      hoverTimer: this.rand() * Math.PI
    });
  }

  createHeart(x, y) {
    this.obstacles.push({ type: 'HEART', x, y, w: 28, h: 28, isHazard: false, collected: false, hoverTimer: this.rand() * Math.PI });
  }

  createDataShard(x, y) {
    this.obstacles.push({ type: 'SHARD', x, y, w: 22, h: 22, isHazard: false, collected: false, hoverTimer: this.rand() * Math.PI });
  }

  createRandomSkill(x, y) {
    const list = ['GUN', 'SNAIL', 'JET', 'SPRING'];
    const pick = list[Math.floor(this.rand() * list.length)];
    if (pick === 'GUN') this.createGun(x, y);
    else if (pick === 'SNAIL') this.createSnail(x, y);
    else if (pick === 'JET') this.createJet(x, y);
    else if (pick === 'SPRING') this.createSpring(x, y);
  }

  createGun(x, y) {
    this.obstacles.push({ type: 'GUN', x, y, w: 32, h: 32, isHazard: false, collected: false, hoverTimer: this.rand() * Math.PI });
  }

  createSnail(x, y) {
    this.obstacles.push({ type: 'SNAIL', x, y, w: 32, h: 32, isHazard: false, collected: false, hoverTimer: this.rand() * Math.PI });
  }

  createJet(x, y) {
    this.obstacles.push({ type: 'JET', x, y, w: 32, h: 32, isHazard: false, collected: false, hoverTimer: this.rand() * Math.PI });
  }

  createSpring(x, y) {
    this.obstacles.push({ type: 'SPRING', x, y, w: 32, h: 32, isHazard: false, collected: false, hoverTimer: this.rand() * Math.PI });
  }

  destroyObstacle(index) {
    if (index >= 0 && index < this.obstacles.length) {
      const obs = this.obstacles[index];
      const cx = obs.x + obs.w / 2;
      const cy = (obs.renderY || obs.y) + obs.h / 2;
      this.particles.emitObstacleDestruction(cx, cy, '#ff0077');
      this.particles.emitFloatingText(cx, cy - 20, '+150 DESTROYED!', '#00f0ff', 18);
      window.audioEngine.playExplosion();
      this.obstacles.splice(index, 1);
      return 150;
    }
    return 0;
  }

  render(ctx) {
    const world = this.currentWorld || {
      id: 'cyber_city',
      primary: '#00f0ff',
      secondary: '#ff0077',
      accent: '#ffe600'
    };

    ctx.save();

    // Render Telegraphed Pursuit Beams
    for (let i = 0; i < this.pursuitBeams.length; i++) {
      const b = this.pursuitBeams[i];
      const w = this.w || window.innerWidth;
      ctx.save();
      if (b.warnTimer > 0) {
        ctx.strokeStyle = '#ff0077';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 10]);
        ctx.globalAlpha = 0.55 + Math.sin(Date.now() * 0.02) * 0.35;
        ctx.beginPath();
        ctx.moveTo(0, b.y + b.h / 2);
        ctx.lineTo(w, b.y + b.h / 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#ff0077';
        ctx.font = '900 12px Orbitron, sans-serif';
        ctx.fillText(b.isHighLane ? '⚠️ SLIDE!' : '⚠️ JUMP!', w - 110, b.y - 4);
      } else {
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ff0077';
        ctx.fillStyle = 'rgba(255, 0, 119, 0.55)';
        ctx.fillRect(0, b.y - 4, w, b.h + 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, b.y + 3, w, b.h - 6);
      }
      ctx.restore();
    }

    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const y = obs.renderY || obs.y;

      if (obs.type === 'ZONE_HAZARD') {
        const st = obs.subType;
        const cx = obs.x + obs.w / 2;
        const cy = y + obs.h / 2;
        const tNow = Date.now() * 0.005;
        ctx.save();
        ctx.shadowBlur = 14;
        ctx.shadowColor = world.primary;

        if (st === 'SYNTH_SAW' || st === 'GEAR_SAW' || st === 'PEPPERMINT_SAW' || st === 'SHURIKEN') {
          ctx.translate(cx, cy);
          ctx.rotate(tNow * 2.2);
          ctx.fillStyle = st === 'PEPPERMINT_SAW' ? '#ff3399' : world.secondary;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          const spikes = st === 'SHURIKEN' ? 4 : 8;
          const rOut = obs.w * 0.52;
          const rIn = obs.w * 0.28;
          ctx.beginPath();
          for (let k = 0; k < spikes * 2; k++) {
            const ang = (Math.PI * k) / spikes;
            const rr = k % 2 === 0 ? rOut : rIn;
            if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
            else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (st === 'ICE_STALACTITE' || st === 'BIO_VINE') {
          ctx.fillStyle = st === 'ICE_STALACTITE' ? '#88ddff' : '#00ff88';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(obs.x, y);
          ctx.lineTo(obs.x + obs.w, y);
          ctx.lineTo(cx, y + obs.h);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (st === 'JELLYFISH') {
          ctx.fillStyle = world.primary;
          ctx.beginPath();
          ctx.arc(cx, cy - 4, obs.w * 0.44, Math.PI, 0);
          ctx.fill();
          ctx.strokeStyle = world.secondary;
          ctx.lineWidth = 2;
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.moveTo(cx + k * 8, cy - 4);
            ctx.lineTo(cx + k * 8 + Math.sin(tNow + k) * 4, y + obs.h);
            ctx.stroke();
          }
        } else if (st === 'PIXEL_INVADER') {
          ctx.fillStyle = world.primary;
          const p = 5;
          ctx.fillRect(obs.x + p, y, obs.w - p * 2, obs.h - p * 2);
          ctx.fillRect(obs.x, y + p, obs.w, p * 2);
          ctx.fillStyle = '#000000';
          ctx.fillRect(obs.x + p * 2, y + p, p, p);
          ctx.fillRect(obs.x + obs.w - p * 3, y + p, p, p);
        } else if (st === 'ORBITAL_MINE' || st === 'BIO_SPORE' || st === 'SINGULARITY_ORB' || st === 'VOID_RIFT') {
          if (st === 'VOID_RIFT') ctx.globalAlpha = 0.5 + Math.abs(Math.sin(tNow)) * 0.5;
          ctx.fillStyle = world.secondary;
          ctx.strokeStyle = world.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, obs.w * 0.38, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const a = tNow * 0.5 + (Math.PI * 2 * k) / 6;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * obs.w * 0.35, cy + Math.sin(a) * obs.w * 0.35);
            ctx.lineTo(cx + Math.cos(a) * obs.w * 0.56, cy + Math.sin(a) * obs.w * 0.56);
            ctx.stroke();
          }
        } else {
          // Vertical zone hazard: ACID_GEYSER, MAGMA_PLUME, TESLA_ARC, PLASMA_ARC, TOMB_OBELISK, HOLO_BARRICADE, GLITCH_WALL, DUST_DEVIL
          ctx.fillStyle = `${world.primary}77`;
          ctx.strokeStyle = world.accent;
          ctx.lineWidth = 2;
          ctx.fillRect(obs.x + 2, y, obs.w - 4, obs.h);
          ctx.strokeRect(obs.x + 2, y, obs.w - 4, obs.h);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(obs.x + obs.w * 0.4, y + 4, obs.w * 0.2, obs.h - 8);
        }
        ctx.restore();

      } else if (obs.type === 'SPIKE') {
        ctx.fillStyle = world.secondary;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 12;
        ctx.shadowColor = world.secondary;

        if (world.id === 'frozen_tundra') {
          ctx.beginPath();
          ctx.moveTo(obs.x + 6, y + obs.h);
          ctx.lineTo(obs.x + obs.w / 2, y);
          ctx.lineTo(obs.x + obs.w - 6, y + obs.h);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (world.id === 'volcanic_core') {
          ctx.beginPath();
          ctx.moveTo(obs.x, y + obs.h);
          ctx.lineTo(obs.x + 8, y + 10);
          ctx.lineTo(obs.x + obs.w / 2, y);
          ctx.lineTo(obs.x + obs.w - 6, y + 14);
          ctx.lineTo(obs.x + obs.w, y + obs.h);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(obs.x, y + obs.h);
          ctx.lineTo(obs.x + obs.w / 2, y);
          ctx.lineTo(obs.x + obs.w, y + obs.h);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.fillStyle = world.accent;
        ctx.beginPath();
        ctx.moveTo(obs.x + 8, y + obs.h);
        ctx.lineTo(obs.x + obs.w / 2, y + 12);
        ctx.lineTo(obs.x + obs.w - 8, y + obs.h);
        ctx.closePath();
        ctx.fill();

      } else if (obs.type === 'SPIKE_CLUSTER') {
        ctx.fillStyle = world.secondary;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 12;
        ctx.shadowColor = world.secondary;

        const halfW = obs.w / 2;
        ctx.beginPath();
        ctx.moveTo(obs.x, y + obs.h);
        ctx.lineTo(obs.x + halfW / 2, y);
        ctx.lineTo(obs.x + halfW, y + obs.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(obs.x + halfW, y + obs.h);
        ctx.lineTo(obs.x + halfW * 1.5, y);
        ctx.lineTo(obs.x + obs.w, y + obs.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

      } else if (obs.type === 'LASER_BARRIER') {
        const pulse = Math.sin(Date.now() * 0.005) * 0.22 + 0.78;
        ctx.shadowBlur = 14 * pulse;
        ctx.shadowColor = world.primary;

        ctx.fillStyle = `${world.primary}66`;
        ctx.fillRect(obs.x - 4, y, obs.w + 8, obs.h);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(obs.x + 6, y, obs.w - 12, obs.h);

        ctx.fillStyle = '#1b1236';
        ctx.strokeStyle = world.primary;
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x - 2, y + obs.h - 8, obs.w + 4, 8);
        ctx.fillRect(obs.x - 2, y + obs.h - 8, obs.w + 4, 8);

      } else if (obs.type === 'DRONE') {
        ctx.shadowBlur = 12;
        ctx.shadowColor = obs.patrol ? '#ff0077' : world.accent;

        ctx.fillStyle = '#1e1438';
        ctx.strokeStyle = obs.patrol ? '#ff0077' : world.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(obs.x, y + 6, obs.w, obs.h - 12, 6) : ctx.rect(obs.x, y + 6, obs.w, obs.h - 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = world.secondary;
        ctx.shadowColor = world.secondary;
        ctx.beginPath();
        ctx.arc(obs.x + 12, y + obs.h / 2, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = world.primary;
        ctx.beginPath();
        ctx.moveTo(obs.x + 6, y + 6);
        ctx.lineTo(obs.x + obs.w - 6, y + 6);
        ctx.moveTo(obs.x + 6, y + obs.h - 6);
        ctx.lineTo(obs.x + obs.w - 6, y + obs.h - 6);
        ctx.stroke();

      } else if (obs.type === 'SHARD' && !obs.collected) {
        const centerX = obs.x + obs.w / 2;
        const centerY = y + obs.h / 2;
        const pulse = Math.sin(Date.now() * 0.004) * 0.12 + 1.0;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(pulse, pulse);

        ctx.shadowBlur = 15;
        ctx.shadowColor = world.primary;
        ctx.fillStyle = world.primary;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, -obs.h / 2);
        ctx.lineTo(obs.w / 2, 0);
        ctx.lineTo(0, obs.h / 2);
        ctx.lineTo(-obs.w / 2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -obs.h / 4);
        ctx.lineTo(obs.w / 4, 0);
        ctx.lineTo(0, obs.h / 4);
        ctx.lineTo(-obs.w / 4, 0);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

      } else if (obs.type === 'HEART' && !obs.collected) {
        const centerX = obs.x + obs.w / 2;
        const centerY = y + obs.h / 2;
        const time = Date.now() * 0.0035;
        const beatCycle = time % Math.PI;
        const pulse = 1.0 + Math.pow(Math.sin(beatCycle), 10) * 0.22;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(pulse, pulse);

        ctx.shadowBlur = 18;
        ctx.shadowColor = '#ff0077';

        ctx.font = `${obs.w}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💖', 0, 0);

        ctx.restore();
      } else if ((obs.type === 'GUN' || obs.type === 'SNAIL' || obs.type === 'JET' || obs.type === 'SPRING') && !obs.collected) {
        const centerX = obs.x + obs.w / 2;
        const centerY = y + obs.h / 2;
        const time = Date.now() * 0.0025;
        const pulse = 1.0 + Math.sin(time * 3) * 0.08;

        let icon = '🔫';
        let glowColor = '#00f0ff';
        if (obs.type === 'SNAIL') {
          icon = '🐌';
          glowColor = '#39ff14';
        } else if (obs.type === 'JET') {
          icon = '🚀';
          glowColor = '#ff5500';
        } else if (obs.type === 'SPRING') {
          icon = '🌀';
          glowColor = '#ffe600';
        }

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(pulse, pulse);

        ctx.fillStyle = 'rgba(10, 10, 24, 0.75)';
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 18;
        ctx.shadowColor = glowColor;
        ctx.beginPath();
        ctx.arc(0, 0, obs.w * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = `${Math.round(obs.w * 0.72)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, 0, 1);

        ctx.restore();
      }
    }

    ctx.restore();
  }
}
