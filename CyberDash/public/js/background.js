/**
 * 20 Distinct Themed Worlds for CyberDash with Unique Relevant Parallax Scenery,
 * Atmospheric Effects, Color Palettes, Horizon Props, and Moving 3D Tracks.
 */
class Background {
  constructor(canvas) {
    this.canvas = canvas;
    this.stars = [];
    this.buildings = [];
    this.cityOffset = 0;
    this.gridOffset = 0;
    this.groundY = 0;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.speedLines = [];
    this.matrixDrops = [];

    this.worlds = [
      { id: 'cyber_city', name: 'Cyber City', subtitle: 'Neon Skyline & Laser Grid', primary: '#00f0ff', secondary: '#ff0077', accent: '#ffe600', skyTop: '#080514', skyBottom: '#190e38', groundTop: '#100a29', groundBottom: '#05030e', propType: 'city', featureName: 'OVERCLOCKED SHARDS', featureDesc: '+25% Shard Points • Holo-Barricades', gravityScale: 1.0, speedMult: 1.0, scoreMult: 1.1, zoneHazard: 'HOLO_BARRICADE' },
      { id: 'synth_sunset', name: 'Synthwave Sunset', subtitle: 'Vector Palms & Wireframe Dunes', primary: '#ff0077', secondary: '#ffe600', accent: '#00f0ff', skyTop: '#0d0417', skyBottom: '#2d0a2f', groundTop: '#24062b', groundBottom: '#0a020d', propType: 'sunset_sun', featureName: 'TURBO SYNTHWAVE', featureDesc: '+10% Cruise Speed • Synth-Palm Saws', gravityScale: 1.0, speedMult: 1.10, scoreMult: 1.15, zoneHazard: 'SYNTH_SAW' },
      { id: 'toxic_sewers', name: 'Toxic Sewers', subtitle: 'Acid Geysers & Biohazard Vats', primary: '#00ff66', secondary: '#aaff00', accent: '#00ffee', skyTop: '#030d05', skyBottom: '#092410', groundTop: '#06170b', groundBottom: '#020a05', propType: 'pipes', featureName: 'ACID SURGE', featureDesc: 'Erupting Acid Geysers • +15% Score', gravityScale: 1.0, speedMult: 1.0, scoreMult: 1.15, zoneHazard: 'ACID_GEYSER' },
      { id: 'quantum_matrix', name: 'Quantum Matrix', subtitle: 'Cascading Code Streams', primary: '#00ff88', secondary: '#ffffff', accent: '#00aaff', skyTop: '#010804', skyBottom: '#04170d', groundTop: '#021208', groundBottom: '#000502', propType: 'matrix', featureName: 'CODE PHASING', featureDesc: 'Flickering Glitch Firewalls • +20% Score', gravityScale: 0.96, speedMult: 1.04, scoreMult: 1.2, zoneHazard: 'GLITCH_WALL' },
      { id: 'volcanic_core', name: 'Volcanic Core', subtitle: 'Molten Magma Fissures', primary: '#ff3300', secondary: '#ffaa00', accent: '#ffff00', skyTop: '#170402', skyBottom: '#380a04', groundTop: '#240602', groundBottom: '#0d0201', propType: 'volcano', featureName: 'MAGMA ERUPTION', featureDesc: 'Rising Magma Plumes • +20% Score', gravityScale: 1.0, speedMult: 1.05, scoreMult: 1.2, zoneHazard: 'MAGMA_PLUME' },
      { id: 'deep_space', name: 'Deep Space', subtitle: 'Orbital Defense & Cosmic Nebulae', primary: '#00ccff', secondary: '#9933ff', accent: '#ffffff', skyTop: '#02020a', skyBottom: '#0a0d24', groundTop: '#060817', groundBottom: '#010208', propType: 'space_station', featureName: 'LOW GRAVITY', featureDesc: '22% Lower Gravity • Orbital Mines', gravityScale: 0.78, speedMult: 1.0, scoreMult: 1.15, zoneHazard: 'ORBITAL_MINE' },
      { id: 'frozen_tundra', name: 'Frozen Tundra', subtitle: 'Glacial Spires & Aurora Borealis', primary: '#00ffff', secondary: '#88ddff', accent: '#ffffff', skyTop: '#020b17', skyBottom: '#08253d', groundTop: '#092238', groundBottom: '#020912', propType: 'icebergs', featureName: 'CRYO GLIDE', featureDesc: 'Slick Ice Slides • Hanging Stalactites', gravityScale: 0.95, speedMult: 1.06, scoreMult: 1.15, zoneHazard: 'ICE_STALACTITE' },
      { id: 'neon_tokyo', name: 'Neon Tokyo', subtitle: 'Cyber Torii Gates & Lanterns', primary: '#ff0055', secondary: '#00e1ff', accent: '#ffcc00', skyTop: '#0a0512', skyBottom: '#240826', groundTop: '#1c0724', groundBottom: '#08020d', propType: 'torii', featureName: 'SHURIKEN PATROL', featureDesc: 'Fast Cyber-Shurikens • +20% Score', gravityScale: 1.0, speedMult: 1.08, scoreMult: 1.2, zoneHazard: 'SHURIKEN' },
      { id: 'ancient_crypt', name: 'Ancient Crypt', subtitle: 'Tomb Monoliths & Hieroglyphs', primary: '#00e6c3', secondary: '#e6b800', accent: '#ff0077', skyTop: '#040b0f', skyBottom: '#0b2126', groundTop: '#091c21', groundBottom: '#02080a', propType: 'pyramids', featureName: 'RELIC CURSE', featureDesc: '+35% Relic Shards • Tomb Obelisks', gravityScale: 1.02, speedMult: 1.0, scoreMult: 1.25, zoneHazard: 'TOMB_OBELISK' },
      { id: 'electric_sky', name: 'Electric Skyway', subtitle: 'Tesla Pylons & High-Voltage Arcs', primary: '#22aaff', secondary: '#ffffff', accent: '#00ffea', skyTop: '#04081c', skyBottom: '#0c1b47', groundTop: '#091538', groundBottom: '#020512', propType: 'tesla', featureName: 'HIGH VOLTAGE', featureDesc: 'Crackling Tesla Arcs • +15% Speed', gravityScale: 0.96, speedMult: 1.12, scoreMult: 1.2, zoneHazard: 'TESLA_ARC' },
      { id: 'desert_ruins', name: 'Desert Ruins', subtitle: 'Dune Mirage & Sand Pillars', primary: '#ffaa00', secondary: '#ff5500', accent: '#ffe680', skyTop: '#140c03', skyBottom: '#382006', groundTop: '#2b1904', groundBottom: '#0d0701', propType: 'dunes', featureName: 'SANDSTORM GUST', featureDesc: 'Swirling Dust Devils • Sand Pillars', gravityScale: 1.0, speedMult: 1.04, scoreMult: 1.15, zoneHazard: 'DUST_DEVIL' },
      { id: 'alien_hive', name: 'Alien Hive', subtitle: 'Chitin Spires & Spore Canopies', primary: '#bb00ff', secondary: '#00ff88', accent: '#ff0088', skyTop: '#0e021a', skyBottom: '#290638', groundTop: '#1e042b', groundBottom: '#08010d', propType: 'hive', featureName: 'SPORE BOUNCE', featureDesc: 'Bouncing Bio-Spores • +20% Score', gravityScale: 0.92, speedMult: 1.03, scoreMult: 1.2, zoneHazard: 'BIO_SPORE' },
      { id: 'underwater', name: 'Underwater Abyss', subtitle: 'Bioluminescent Trench & Coral', primary: '#00ffcc', secondary: '#0088ff', accent: '#ffff33', skyTop: '#010912', skyBottom: '#031c2e', groundTop: '#021a29', groundBottom: '#01080d', propType: 'coral', featureName: 'BUOYANCY DRIFT', featureDesc: '18% Softer Gravity • Abyssal Jellyfish', gravityScale: 0.82, speedMult: 0.95, scoreMult: 1.15, zoneHazard: 'JELLYFISH' },
      { id: 'clockwork', name: 'Clockwork Factory', subtitle: 'Rotating Gears & Steam Pistons', primary: '#ff9900', secondary: '#cc7722', accent: '#ffff99', skyTop: '#120a04', skyBottom: '#2e190a', groundTop: '#241408', groundBottom: '#0a0502', propType: 'gears', featureName: 'STEAM PISTONS', featureDesc: 'Spinning Gear Saws • +20% Score', gravityScale: 1.0, speedMult: 1.05, scoreMult: 1.2, zoneHazard: 'GEAR_SAW' },
      { id: 'solar_flare', name: 'Solar Flare', subtitle: 'Coronal Loops & Prominence', primary: '#ff6600', secondary: '#ffcc00', accent: '#ffffff', skyTop: '#170601', skyBottom: '#3b1202', groundTop: '#2b0c01', groundBottom: '#0f0400', propType: 'flares', featureName: 'SOLAR OVERDRIVE', featureDesc: 'Plasma Arcs • +25% Score Multiplier', gravityScale: 0.98, speedMult: 1.10, scoreMult: 1.25, zoneHazard: 'PLASMA_ARC' },
      { id: 'shadow_realm', name: 'Shadow Realm', subtitle: 'Void Tendrils & Spectral Spires', primary: '#9d00ff', secondary: '#ff00aa', accent: '#00ffff', skyTop: '#06010d', skyBottom: '#18042b', groundTop: '#120224', groundBottom: '#04000a', propType: 'void', featureName: 'PHANTOM VEIL', featureDesc: 'Phasing Void Rifts • +25% Score', gravityScale: 0.94, speedMult: 1.06, scoreMult: 1.25, zoneHazard: 'VOID_RIFT' },
      { id: 'candy_kingdom', name: 'Candy Kingdom', subtitle: 'Peppermint Spires & Gumdrop Dunes', primary: '#ff3399', secondary: '#00eeff', accent: '#ffff00', skyTop: '#1a0518', skyBottom: '#3d0c35', groundTop: '#2e0728', groundBottom: '#0f010c', propType: 'candy', featureName: 'SUGAR RUSH', featureDesc: 'Bonus Springs & Hearts • Peppermint Saws', gravityScale: 0.92, speedMult: 1.04, scoreMult: 1.15, zoneHazard: 'PEPPERMINT_SAW' },
      { id: 'cyber_jungle', name: 'Cyber Jungle', subtitle: 'Luminescent Canopies & Bio-Vines', primary: '#00ff88', secondary: '#bb00ff', accent: '#ffff00', skyTop: '#021208', skyBottom: '#072e15', groundTop: '#052410', groundBottom: '#010a04', propType: 'jungle', featureName: 'BIO-VINE SNARE', featureDesc: 'Slide-Under Laser Vines • +20% Score', gravityScale: 0.98, speedMult: 1.03, scoreMult: 1.2, zoneHazard: 'BIO_VINE' },
      { id: 'retro_arcade', name: 'Retro 8-Bit', subtitle: 'Phosphor Green CRT Matrix', primary: '#33ff33', secondary: '#ffff33', accent: '#ffffff', skyTop: '#000800', skyBottom: '#021702', groundTop: '#011201', groundBottom: '#000500', propType: 'pixel', featureName: '8-BIT POWER', featureDesc: 'Pixel Invader Drones • +20% Score', gravityScale: 1.0, speedMult: 1.05, scoreMult: 1.2, zoneHazard: 'PIXEL_INVADER' },
      { id: 'hyper_cosmic', name: 'Hyper Cosmic', subtitle: 'Prismatic Singularity Rifts', primary: '#ff00ea', secondary: '#00e1ff', accent: '#ffe600', skyTop: '#0a0114', skyBottom: '#280538', groundTop: '#1a0229', groundBottom: '#05000a', propType: 'singularity', featureName: 'HYPER WARP', featureDesc: '+20% Speed & +35% Score • Singularity Orbs', gravityScale: 0.86, speedMult: 1.20, scoreMult: 1.35, zoneHazard: 'SINGULARITY_ORB' }
    ];

    this.selectedWorldIndex = 0;
    this.endlessCycle = false;

    this.initStars();
    this.initBuildings();
    this.initSpeedLines();
    this.initMatrixDrops();
  }

  getCurrentWorld() {
    return this.worlds[this.selectedWorldIndex];
  }

  selectWorld(index) {
    this.selectedWorldIndex = (index + this.worlds.length) % this.worlds.length;
    this.endlessCycle = false;
    return this.getCurrentWorld();
  }

  setEndlessOdyssey(enable) {
    this.endlessCycle = enable;
  }

  resize(w, h, groundY) {
    this.w = w;
    this.h = h;
    this.groundY = groundY;
    this.initBuildings();
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 70; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.65,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 2 + 1
      });
    }
  }

  initMatrixDrops() {
    this.matrixDrops = [];
    for (let i = 0; i < 28; i++) {
      this.matrixDrops.push({
        xFrac: (i + 0.5) / 28,
        y: Math.random() * 400,
        speed: 80 + Math.random() * 140,
        len: 5 + Math.floor(Math.random() * 7)
      });
    }
  }

  initBuildings() {
    this.buildings = [];
    const count = 32;
    let currX = 0;
    for (let i = 0; i < count; i++) {
      const width = Math.random() * 60 + 40;
      const height = Math.random() * 135 + 65;
      this.buildings.push({
        x: currX,
        w: width,
        h: height,
        type: i % 3,
        seed: Math.random(),
        windows: this.generateWindows(width, height)
      });
      currX += width + Math.random() * 18;
    }
    this.totalCityWidth = currX;
  }

  generateWindows(w, h) {
    const wins = [];
    const rows = Math.floor(h / 14);
    const cols = Math.floor(w / 12);
    for (let r = 2; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (Math.random() > 0.45) {
          wins.push({
            rx: c * 12 + 2,
            ry: r * 14 + 2,
            w: 4,
            h: 6,
            lit: Math.random() > 0.3
          });
        }
      }
    }
    return wins;
  }

  initSpeedLines() {
    this.speedLines = [];
    for (let i = 0; i < 12; i++) {
      this.speedLines.push({
        x: Math.random() * 1200,
        y: Math.random() * 400,
        len: Math.random() * 70 + 35,
        speed: Math.random() * 0.4 + 0.5,
        alpha: Math.random() * 0.3 + 0.1
      });
    }
  }

  update(dt, speed, distance) {
    const citySpeed = speed * 0.18;
    this.cityOffset = (this.cityOffset + citySpeed * dt) % (this.totalCityWidth || 1000);
    this.gridOffset = (this.gridOffset + speed * dt) % 60;

    if (this.endlessCycle) {
      const worldCycle = Math.floor(distance / 300);
      this.selectedWorldIndex = worldCycle % this.worlds.length;
    }

    const w = this.w || window.innerWidth;
    for (let i = 0; i < this.speedLines.length; i++) {
      const sl = this.speedLines[i];
      sl.x -= speed * sl.speed * dt;
      if (sl.x + sl.len < 0) {
        sl.x = w + Math.random() * 200;
        sl.y = Math.random() * Math.max(80, this.groundY - 40);
        sl.len = Math.random() * 100 + 50;
      }
    }

    const gY = this.groundY || 400;
    for (let i = 0; i < this.matrixDrops.length; i++) {
      const md = this.matrixDrops[i];
      md.y += md.speed * dt;
      if (md.y - md.len * 14 > gY) {
        md.y = -20;
      }
    }
  }

  renderWorldBackdrop(ctx, world, w, h, t) {
    const base = this.groundY;
    ctx.save();

    if (world.propType === 'sunset_sun' || world.propType === 'flares') {
      const sunX = w * 0.72;
      const sunY = base - 45;
      const sunR = Math.min(100, w * 0.15);
      const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
      sunGrad.addColorStop(0, world.secondary);
      sunGrad.addColorStop(1, world.primary);
      ctx.fillStyle = sunGrad;
      ctx.shadowBlur = 32;
      ctx.shadowColor = world.primary;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (world.propType === 'sunset_sun') {
        ctx.fillStyle = world.skyBottom;
        for (let y = sunY; y < sunY + sunR; y += 11) {
          ctx.fillRect(sunX - sunR, y, sunR * 2, 4);
        }
      } else {
        // Solar flare coronal loops
        ctx.strokeStyle = world.accent;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          const ang = t * 0.4 + i * 1.57;
          ctx.beginPath();
          ctx.arc(sunX + Math.cos(ang) * sunR * 0.9, sunY + Math.sin(ang) * sunR * 0.9, 26, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (world.propType === 'icebergs') {
      // Shimmering Aurora Borealis ribbons
      for (let r = 0; r < 2; r++) {
        ctx.strokeStyle = r === 0 ? world.primary : world.secondary;
        ctx.globalAlpha = 0.18;
        ctx.lineWidth = 22;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 40) {
          const y = base * (0.24 + r * 0.12) + Math.sin(x * 0.008 + t + r) * 22;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (world.propType === 'matrix') {
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = world.primary;
      for (let i = 0; i < this.matrixDrops.length; i++) {
        const md = this.matrixDrops[i];
        const mx = md.xFrac * w;
        for (let k = 0; k < md.len; k++) {
          const cy = md.y - k * 14;
          if (cy > 0 && cy < base) {
            ctx.globalAlpha = (1 - k / md.len) * 0.35;
            ctx.fillText(((i + k + Math.floor(t * 4)) % 2 === 0) ? '1' : '0', mx, cy);
          }
        }
      }
    } else if (world.propType === 'space_station' || world.propType === 'singularity') {
      const px = w * 0.74;
      const py = base * 0.32;
      const pr = Math.min(56, w * 0.085);
      ctx.strokeStyle = world.primary;
      ctx.fillStyle = world.groundTop;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = world.secondary;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.9, pr * 0.42, -0.22, 0, Math.PI * 2);
      ctx.stroke();
    } else if (world.propType === 'underwater' || world.propType === 'coral') {
      // Sunbeams filtering down through deep ocean
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = world.primary;
        ctx.globalAlpha = 0.06;
        ctx.beginPath();
        const sx = w * (0.18 + i * 0.22);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + 55, 0);
        ctx.lineTo(sx + 140, base);
        ctx.lineTo(sx - 40, base);
        ctx.closePath();
        ctx.fill();
      }
    } else if (world.propType === 'dunes') {
      // Twin desert suns
      ctx.fillStyle = world.secondary;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(w * 0.72, base * 0.35, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = world.accent;
      ctx.beginPath();
      ctx.arc(w * 0.80, base * 0.44, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  renderSilhouetteItem(ctx, world, b, bx, cityY, t) {
    const pt = world.propType;
    const by = cityY - b.h;
    ctx.fillStyle = world.groundTop;
    ctx.strokeStyle = `${world.primary}44`;
    ctx.lineWidth = 1.5;

    if (pt === 'city') {
      ctx.fillRect(bx, by, b.w, b.h);
      ctx.strokeRect(bx, by, b.w, b.h);
      ctx.fillStyle = world.primary;
      for (let j = 0; j < b.windows.length; j++) {
        const win = b.windows[j];
        if (win.lit) {
          ctx.globalAlpha = 0.22;
          ctx.fillRect(bx + win.rx, by + win.ry, win.w, win.h);
        }
      }
      ctx.globalAlpha = 1.0;
    } else if (pt === 'sunset_sun' || pt === 'dunes') {
      // Rolling mountains / desert dunes + occasional palm tree
      ctx.beginPath();
      ctx.moveTo(bx - 12, cityY);
      ctx.quadraticCurveTo(bx + b.w * 0.5, by + 10, bx + b.w + 14, cityY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (pt === 'sunset_sun' && b.type === 0) {
        const px = bx + b.w * 0.5;
        const py = by + 15;
        ctx.strokeStyle = world.secondary;
        ctx.beginPath();
        ctx.moveTo(px, cityY);
        ctx.lineTo(px, py);
        ctx.stroke();
        for (let a = -2; a <= 2; a++) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + a * 12, py - 10, px + a * 20, py + 6);
          ctx.stroke();
        }
      }
    } else if (pt === 'pipes') {
      // Toxic sewer vertical pipes & bubbling acid vats
      const pw = b.w * 0.45;
      ctx.fillRect(bx + 8, by + 20, pw, b.h - 20);
      ctx.strokeRect(bx + 8, by + 20, pw, b.h - 20);
      ctx.fillStyle = world.primary;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(bx + 4, by + 14, pw + 8, 10);
      ctx.beginPath();
      ctx.arc(bx + 8 + pw * 0.5, by + 4 - ((t * 24 + b.seed * 40) % 24), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    } else if (pt === 'matrix') {
      // Wireframe circuit monoliths
      ctx.strokeStyle = `${world.primary}55`;
      ctx.strokeRect(bx + 6, by, b.w - 12, b.h);
      ctx.fillStyle = world.primary;
      ctx.globalAlpha = 0.18;
      ctx.fillRect(bx + b.w * 0.5 - 1, by + 10, 2, b.h - 20);
      ctx.globalAlpha = 1.0;
    } else if (pt === 'volcano' || pt === 'flares') {
      // Jagged volcanic peaks with glowing magma veins
      ctx.beginPath();
      ctx.moveTo(bx - 10, cityY);
      ctx.lineTo(bx + b.w * 0.35, by + 18);
      ctx.lineTo(bx + b.w * 0.65, by + 18);
      ctx.lineTo(bx + b.w + 10, cityY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = world.primary;
      ctx.stroke();
      ctx.strokeStyle = world.secondary;
      ctx.beginPath();
      ctx.moveTo(bx + b.w * 0.5, by + 22);
      ctx.lineTo(bx + b.w * 0.42, cityY - 15);
      ctx.stroke();
    } else if (pt === 'space_station') {
      // Orbital defense trusses & radar dishes
      ctx.strokeStyle = `${world.primary}55`;
      ctx.strokeRect(bx + 10, by + 25, b.w - 20, b.h - 25);
      ctx.beginPath();
      ctx.moveTo(bx + 10, by + 25);
      ctx.lineTo(bx + b.w - 10, cityY);
      ctx.moveTo(bx + b.w - 10, by + 25);
      ctx.lineTo(bx + 10, cityY);
      ctx.stroke();
    } else if (pt === 'icebergs') {
      // Sharp crystalline glacial spires
      ctx.beginPath();
      ctx.moveTo(bx - 8, cityY);
      ctx.lineTo(bx + b.w * 0.45, by);
      ctx.lineTo(bx + b.w * 0.72, by + 35);
      ctx.lineTo(bx + b.w + 8, cityY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = world.secondary;
      ctx.stroke();
    } else if (pt === 'torii') {
      // Cyber Torii gates & pagoda silhouettes
      if (b.type === 0) {
        const px1 = bx + 10, px2 = bx + b.w - 14;
        ctx.fillStyle = world.primary;
        ctx.globalAlpha = 0.32;
        ctx.fillRect(px1, by + 25, 6, b.h - 25);
        ctx.fillRect(px2, by + 25, 6, b.h - 25);
        ctx.fillRect(bx, by + 20, b.w, 8);
        ctx.fillRect(bx + 4, by + 36, b.w - 8, 5);
        ctx.globalAlpha = 1.0;
      } else {
        ctx.fillRect(bx + 6, by + 20, b.w - 12, b.h - 20);
        ctx.strokeStyle = world.secondary;
        ctx.strokeRect(bx + 6, by + 20, b.w - 12, b.h - 20);
      }
    } else if (pt === 'pyramids') {
      // Pyramids & obelisks
      ctx.beginPath();
      ctx.moveTo(bx - 10, cityY);
      ctx.lineTo(bx + b.w * 0.5, by + 10);
      ctx.lineTo(bx + b.w + 10, cityY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pt === 'tesla') {
      // High-voltage Tesla pylons with top coils
      const cx = bx + b.w * 0.5;
      ctx.strokeStyle = world.primary;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cityY);
      ctx.lineTo(cx, by + 18);
      ctx.lineTo(cx + 10, cityY);
      ctx.stroke();
      ctx.fillStyle = world.secondary;
      ctx.beginPath();
      ctx.arc(cx, by + 14, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt === 'hive') {
      // Organic chitin spires & glowing hive pods
      ctx.beginPath();
      ctx.moveTo(bx, cityY);
      ctx.bezierCurveTo(bx + 4, by + 20, bx + b.w - 4, by + 20, bx + b.w, cityY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = world.secondary;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(bx + b.w * 0.5, by + b.h * 0.45, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    } else if (pt === 'coral') {
      // Waving kelp & bioluminescent coral fans
      ctx.strokeStyle = world.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + b.w * 0.5, cityY);
      ctx.quadraticCurveTo(bx + b.w * 0.5 + Math.sin(t * 2 + b.seed * 6) * 14, by + b.h * 0.5, bx + b.w * 0.5, by + 20);
      ctx.stroke();
      ctx.fillStyle = world.secondary;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(bx + b.w * 0.5, by + 20, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    } else if (pt === 'gears') {
      // Clockwork rotating cogs & factory towers
      const gx = bx + b.w * 0.5;
      const gy = by + b.h * 0.45;
      const gr = Math.min(28, b.w * 0.42);
      ctx.strokeStyle = world.primary;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();
      const rot = t * (b.type % 2 === 0 ? 0.8 : -0.8);
      for (let k = 0; k < 6; k++) {
        const a = rot + (Math.PI * 2 * k) / 6;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(a) * (gr - 4), gy + Math.sin(a) * (gr - 4));
        ctx.lineTo(gx + Math.cos(a) * (gr + 6), gy + Math.sin(a) * (gr + 6));
        ctx.stroke();
      }
    } else if (pt === 'void' || pt === 'singularity') {
      // Floating shattered void obelisks
      const hover = Math.sin(t * 2 + b.seed * 8) * 6;
      ctx.beginPath();
      ctx.moveTo(bx + b.w * 0.5, by + hover);
      ctx.lineTo(bx + b.w - 6, by + b.h * 0.55 + hover);
      ctx.lineTo(bx + b.w * 0.5, cityY - 14 + hover);
      ctx.lineTo(bx + 6, by + b.h * 0.55 + hover);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = world.primary;
      ctx.stroke();
    } else if (pt === 'candy') {
      // Gumdrop hills & lollipop towers
      ctx.beginPath();
      ctx.arc(bx + b.w * 0.5, cityY, b.w * 0.48, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      if (b.type === 0) {
        const lx = bx + b.w * 0.5;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(lx, cityY);
        ctx.lineTo(lx, by + 24);
        ctx.stroke();
        ctx.fillStyle = world.primary;
        ctx.beginPath();
        ctx.arc(lx, by + 20, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pt === 'jungle') {
      // Luminescent canopy trees & bio-vines
      const tx = bx + b.w * 0.5;
      ctx.fillRect(tx - 4, by + 30, 8, b.h - 30);
      ctx.fillStyle = world.groundTop;
      ctx.strokeStyle = world.primary;
      ctx.beginPath();
      ctx.arc(tx, by + 26, b.w * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pt === 'pixel') {
      // Stepped 8-bit retro pixel towers
      const stepH = Math.floor(b.h / 16) * 16;
      ctx.fillRect(bx, cityY - stepH, b.w, stepH);
      ctx.fillRect(bx + 10, cityY - stepH - 16, b.w - 20, 16);
      ctx.strokeStyle = world.primary;
      ctx.strokeRect(bx, cityY - stepH, b.w, stepH);
    }
  }

  render(ctx) {
    const w = this.w || window.innerWidth;
    const h = this.h || window.innerHeight;
    const world = this.getCurrentWorld();
    const t = Date.now() * 0.001;

    // 1. Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.groundY);
    skyGrad.addColorStop(0, world.skyTop);
    skyGrad.addColorStop(0.7, world.skyBottom);
    skyGrad.addColorStop(1, '#05030a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, this.groundY);

    // 2. Stars / Snow / Spore Particles
    ctx.save();
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const pulse = Math.sin(t * 2 * s.twinkleSpeed) * 0.3 + 0.7;
      ctx.fillStyle = world.primary;
      ctx.globalAlpha = s.alpha * pulse;
      const sx = world.propType === 'icebergs' ? ((s.x * w - t * 18) % w + w) % w : s.x * w;
      const sy = world.propType === 'icebergs' ? ((s.y * h + t * 28) % this.groundY) : s.y * h;
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    ctx.restore();

    // 3. World-Specific Atmospheric Backdrop
    this.renderWorldBackdrop(ctx, world, w, h, t);

    // 4. World-Specific Parallax Horizon Silhouettes
    ctx.save();
    const cityY = this.groundY;
    const offset = this.cityOffset;

    for (let loop = -1; loop <= 1; loop++) {
      const startX = loop * this.totalCityWidth - offset;
      if (startX + this.totalCityWidth < -200 || startX > w + 200) continue;

      for (let i = 0; i < this.buildings.length; i++) {
        const b = this.buildings[i];
        const bx = startX + b.x;
        this.renderSilhouetteItem(ctx, world, b, bx, cityY, t);
      }
    }
    ctx.restore();

    // 5. Glowing Horizon Line
    ctx.save();
    ctx.strokeStyle = world.primary;
    ctx.shadowBlur = 14;
    ctx.shadowColor = world.primary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.lineTo(w, this.groundY);
    ctx.stroke();
    ctx.restore();

    // 6. Floor / Track Perspective & Moving Grid
    ctx.save();
    const groundGrad = ctx.createLinearGradient(0, this.groundY, 0, h);
    groundGrad.addColorStop(0, world.groundTop);
    groundGrad.addColorStop(1, world.groundBottom);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, this.groundY, w, h - this.groundY);

    ctx.strokeStyle = `${world.primary}44`;
    ctx.lineWidth = 2;
    for (let x = -this.gridOffset; x < w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, this.groundY);
      ctx.lineTo(x - 50, h);
      ctx.stroke();
    }

    const bandHeights = [15, 35, 65, 110, 170];
    ctx.strokeStyle = `${world.secondary}33`;
    for (let i = 0; i < bandHeights.length; i++) {
      const by = this.groundY + bandHeights[i];
      if (by < h) {
        ctx.beginPath();
        ctx.moveTo(0, by);
        ctx.lineTo(w, by);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 7. Ambient Speed lines
    ctx.save();
    ctx.strokeStyle = world.primary;
    for (let i = 0; i < this.speedLines.length; i++) {
      const sl = this.speedLines[i];
      ctx.globalAlpha = sl.alpha;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x + sl.len, sl.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
