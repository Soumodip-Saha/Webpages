/**
 * High-performance Particle & Floating Text System for CyberDash.
 * Handles thruster trails, impact dust, shard sparkles, explosions, and floating score texts.
 */
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
    this.lasers = [];
  }

  reset() {
    this.particles.length = 0;
    this.floatingTexts.length = 0;
    this.lasers.length = 0;
  }

  emitThruster(x, y, isDoubleJump = false) {
    const count = isDoubleJump ? 6 : 2;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() * 4 - 2),
        y: y + (Math.random() * 6 - 3),
        vx: -(Math.random() * 120 + 80),
        vy: (Math.random() - 0.5) * 60 + (isDoubleJump ? 40 : 0),
        size: Math.random() * 3 + 2,
        life: 0.35,
        maxLife: 0.35,
        color: isDoubleJump ? '#ff0077' : '#00f0ff',
        type: 'glow'
      });
    }
  }

  emitGroundPuff(x, y) {
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: x + (Math.random() * 20 - 10),
        y: y - 2,
        vx: (Math.random() - 0.5) * 140,
        vy: -(Math.random() * 40 + 10),
        size: Math.random() * 4 + 2,
        life: 0.4,
        maxLife: 0.4,
        color: 'rgba(0, 240, 255, 0.6)',
        type: 'dust'
      });
    }
  }

  emitShardBurst(x, y, color = '#00f0ff') {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() * 0.2);
      const speed = Math.random() * 180 + 100;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4 + 2,
        life: 0.5,
        maxLife: 0.5,
        color: color,
        type: 'spark'
      });
    }
    this.particles.push({
      x: x,
      y: y,
      radius: 5,
      maxRadius: 45,
      life: 0.3,
      maxLife: 0.3,
      color: color,
      type: 'ring'
    });
  }

  emitMilestoneBurst(x, y, color = '#ffe600') {
    this.particles.push({
      x: x,
      y: y,
      radius: 10,
      maxRadius: 110,
      life: 0.5,
      maxLife: 0.5,
      color: color,
      type: 'ring'
    });
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18;
      const speed = Math.random() * 160 + 110;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4 + 2,
        life: 0.55,
        maxLife: 0.55,
        color: color,
        type: 'spark'
      });
    }
  }

  emitHeartBurst(x, y) {
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20 + (Math.random() * 0.2);
      const speed = Math.random() * 200 + 80;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: Math.random() * 5 + 3,
        life: 0.6,
        maxLife: 0.6,
        color: Math.random() > 0.3 ? '#ff0077' : '#ff77aa',
        type: 'spark'
      });
    }

    this.particles.push({
      x: x,
      y: y,
      radius: 6,
      maxRadius: 60,
      life: 0.4,
      maxLife: 0.4,
      color: '#ff0077',
      type: 'ring'
    });

    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: x + (Math.random() * 20 - 10),
        y: y + (Math.random() * 20 - 10),
        vx: (Math.random() - 0.5) * 60,
        vy: -(Math.random() * 80 + 40),
        size: 16,
        life: 0.7,
        maxLife: 0.7,
        color: '#ff0077',
        type: 'heart'
      });
    }
  }

  emitExplosion(x, y) {
    this.particles.push({
      x: x,
      y: y,
      radius: 10,
      maxRadius: 100,
      life: 0.45,
      maxLife: 0.45,
      color: '#ff0077',
      type: 'ring'
    });

    const colors = ['#ffffff', '#00f0ff', '#ff0077', '#ffe600'];
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 320 + 80;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: Math.random() * 6 + 3,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 12,
        life: 0.75,
        maxLife: 0.75,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: 'debris'
      });
    }
  }

  addFloatingText(arg1, arg2, arg3, color = '#ffe600', size = 18) {
    let text = arg1;
    let x = arg2;
    let y = arg3;

    if (typeof arg1 === 'number' && typeof arg2 === 'number') {
      x = arg1;
      y = arg2;
      text = arg3;
    }

    this.floatingTexts.push({
      text: String(text || ''),
      x: Number(x) || 0,
      y: Number(y) || 0,
      vy: -60,
      life: 0.85,
      maxLife: 0.85,
      color: color || '#ffe600',
      size: size || 18
    });
  }

  emitFloatingText(arg1, arg2, arg3, color = '#ffe600', size = 18) {
    this.addFloatingText(arg1, arg2, arg3, color, size);
  }

  emitLaser(x, y, color = '#00f0ff') {
    this.lasers.push({
      x: x,
      y: y,
      vx: 1200,
      w: 26,
      h: 6,
      color: color,
      life: 1.5
    });
  }

  emitObstacleDestruction(x, y, color = '#ff0077') {
    this.particles.push({
      x: x,
      y: y,
      radius: 6,
      maxRadius: 70,
      life: 0.35,
      maxLife: 0.35,
      color: color,
      type: 'ring'
    });

    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 260 + 70;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: Math.random() * 5 + 3,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 12,
        life: 0.55,
        maxLife: 0.55,
        color: color,
        type: 'debris'
      });
    }
  }

  emitJetExhaust(x, y) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: x + (Math.random() * 10 - 5),
        y: y + 4,
        vx: -(Math.random() * 90 + 30),
        vy: Math.random() * 220 + 100,
        size: Math.random() * 4 + 3,
        life: 0.25,
        maxLife: 0.25,
        color: Math.random() > 0.4 ? '#ff5500' : '#ffe600',
        type: 'glow'
      });
    }
  }

  emitSafeLandingRing(x, y) {
    this.particles.push({
      x: x,
      y: y,
      radius: 10,
      maxRadius: 140,
      life: 0.55,
      maxLife: 0.55,
      color: '#00f0ff',
      type: 'ring'
    });

    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI;
      const speed = Math.random() * 200 + 80;
      this.particles.push({
        x: x,
        y: y - 2,
        vx: Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed * 0.5,
        size: Math.random() * 4 + 2,
        life: 0.45,
        maxLife: 0.45,
        color: '#00f0ff',
        type: 'dust'
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.type === 'ring') {
        const progress = 1 - (p.life / p.maxLife);
        p.radius = p.maxRadius * progress;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === 'debris') {
          p.vy += 450 * dt;
          p.rot += p.rotSpeed * dt;
        }
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.x += l.vx * dt;
      l.life -= dt;
      if (l.life <= 0 || l.x > 3000) {
        this.lasers.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();

    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = l.color;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(l.x, l.y - l.h / 2, l.w, l.h);
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(l.x, l.y - l.h / 2, l.w, l.h);

      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.arc(l.x + l.w, l.y, l.h * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);

      if (p.type === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha * 0.8;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'debris') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      } else if (p.type === 'heart') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `${Math.round(p.size)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ff0077';
        ctx.fillText('💖', p.x, p.y);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      ctx.shadowBlur = 10;
      ctx.shadowColor = ft.color;
      ctx.fillStyle = ft.color;
      ctx.font = `900 ${ft.size}px Orbitron, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.restore();
  }
}
