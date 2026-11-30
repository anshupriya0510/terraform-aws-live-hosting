'use strict';

/* ═══════════════════════════════════════════════════════════════
   SPACE DEFENDER — game.js
   Phase 1 : Foundation   (Starfield, Player, InputHandler, Game)
   Phase 2 : Combat       (Projectile, Enemies, Spawner, Collisions)
   Phase 3 : Escalation   (State Machine, Waves, Boss, Power-ups,
                           Particles, AudioManager, Combo)
   Phase 4 : Perfection   (High Score persistence in localStorage,
                           Touch Support & drag-to-move,
                           Object Pooling & 60 FPS Performance Pass,
                           Mobile HUD polish & Celebratory Animations)
═══════════════════════════════════════════════════════════════ */

// ── CONFIG ────────────────────────────────────────────────────
const CONFIG = {
  CANVAS_WIDTH:  800,
  CANVAS_HEIGHT: 600,

  // Player
  PLAYER_MAX_SPEED:    380,
  PLAYER_ACCELERATION: 1200,
  PLAYER_FRICTION:     0.88,
  PLAYER_SIZE:         28,
  PLAYER_HEALTH:       100,

  // Starfield
  STAR_LAYERS: [
    { count: 120, speed: 18,  size: 0.8, twinklePeriod: 2.5 },
    { count:  70, speed: 42,  size: 1.5, twinklePeriod: 1.8 },
    { count:  30, speed: 90,  size: 2.6, twinklePeriod: 1.2 },
  ],

  // Engine flame
  FLAME_BASE_HEIGHT: 22,
  FLAME_FLICKER:      8,

  // HUD
  HUD: {
    score:     'hud-score',
    hiscore:   'hud-hiscore',
    health:    'hud-health',
    healthbar: 'hud-healthbar',
  },

  // ── PHASE 2 ──────────────────────────────────────────────
  LASER_SPEED:      700,
  LASER_COOLDOWN:   0.18,
  LASER_WIDTH:      4,
  LASER_HEIGHT:     18,
  LASER_DAMAGE:     1,

  DRONE_HP:    1,  DRONE_SPEED:   90,  DRONE_SIZE:   18, DRONE_POINTS:  100, DRONE_DAMAGE:   10,
  ZIGZAG_HP:   2,  ZIGZAG_SPEED: 120,  ZIGZAG_SIZE:  22, ZIGZAG_POINTS: 200, ZIGZAG_DAMAGE:  15,
  ZIGZAG_AMP: 60,  ZIGZAG_FREQ:  1.4,
  ASTEROID_HP: 3,  ASTEROID_SPEED: 55, ASTEROID_SIZE:30, ASTEROID_POINTS:150,ASTEROID_DAMAGE: 25,
  ASTEROID_ROT: 1.2, ASTEROID_SHARDS: 2,
  ASTEROID_SHARD_HP: 1, ASTEROID_SHARD_SIZE: 14, ASTEROID_SHARD_SPEED: 90,
  ASTEROID_SHARD_ROT: 2.8, ASTEROID_SHARD_POINTS: 50, ASTEROID_SHARD_DAMAGE: 12,

  SPAWN_INTERVAL_MIN: 0.9,
  SPAWN_INTERVAL_MAX: 2.2,
  SPAWN_MARGIN:       50,

  SHAKE_DURATION:      0.35,
  SHAKE_MAGNITUDE:     8,
  HIT_FLASH_DURATION:  0.25,
  POPUP_DURATION:      1.1,
  POPUP_RISE:          45,

  // ── PHASE 3 ──────────────────────────────────────────────
  LASER_COOLDOWN_RAPID: 0.07,

  ENEMY_PROJ_SPEED:  290,
  ENEMY_PROJ_DAMAGE:   8,

  // Boss
  BOSS_HP:              28,
  BOSS_SIZE:            52,
  BOSS_SPEED:           48,
  BOSS_POINTS:        2000,
  BOSS_DAMAGE:          35,
  BOSS_SHOOT_INTERVAL:  2.4,
  BOSS_WAVE_EVERY:       5,

  // Wave system
  WAVE_SPEED_SCALE:         0.12,
  WAVE_HP_SCALE:            0.20,
  WAVE_SPAWN_SCALE:         0.08,
  WAVE_SPAWN_SCALE_MIN:     0.40,
  WAVE_TRANSITION_DURATION: 3.0,
  WAVE_ENEMY_SHOOT_START:   3,
  WAVE_ZIGZAG_SHOOT_START:  5,

  // Power-ups
  POWERUP_DROP_CHANCE: 0.22,
  POWERUP_SIZE:        15,
  POWERUP_SPEED:       65,
  POWERUP_DURATION:     8,
  POWERUP_TYPES: ['RAPID_FIRE', 'SHIELD', 'TRIPLE_SHOT', 'HEALTH_PACK'],
  POWERUP_HEAL:        30,

  // Combo
  COMBO_WINDOW: 2.5,
  COMBO_MAX:    8,

  // Particles
  PARTICLE_EXPLOSION_COUNT:       16,
  PARTICLE_EXPLOSION_COUNT_LARGE: 32,
  PARTICLE_EXPLOSION_COUNT_BOSS:  44,

  // Audio
  AUDIO_MASTER_VOLUME: 0.28,

  // ── PHASE 4: PERFORMANCE & PERSISTENCE ────────────────────
  STORAGE_KEY:          'space_defender_hiscore',
  PARTICLE_CAP_DESKTOP: 280,
  PARTICLE_CAP_MOBILE:  110,
  PROJECTILE_POOL_CAP:   80,
};

// ── UTILS ─────────────────────────────────────────────────────
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rnd   = (min, max)  => min + Math.random() * (max - min);
const lerp  = (a, b, t)   => a + (b - a) * t;

function aabbOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return Math.abs(ax - bx) < (aw + bw) && Math.abs(ay - by) < (ah + bh);
}
function circleAABB(cx, cy, cr, bx, by, bw, bh) {
  const nearX = clamp(cx, bx - bw, bx + bw);
  const nearY = clamp(cy, by - bh, by + bh);
  return (cx - nearX) ** 2 + (cy - nearY) ** 2 < cr * cr;
}

// ── GameState ─────────────────────────────────────────────────
const GameState = Object.freeze({ START:'START', PLAYING:'PLAYING', PAUSED:'PAUSED', GAME_OVER:'GAME_OVER' });

// ═══════════════════════════════════════════════════════════════
//  AudioManager
// ═══════════════════════════════════════════════════════════════
class AudioManager {
  constructor() {
    this._ctx    = null;
    this._master = null;
    this.muted   = false;
  }

  _ensureCtx() {
    try {
      if (!this._ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this._ctx    = new AudioCtx();
          this._master = this._ctx.createGain();
          this._master.gain.value = CONFIG.AUDIO_MASTER_VOLUME;
          this._master.connect(this._ctx.destination);
        }
      }
      if (this._ctx && this._ctx.state === 'suspended') {
        this._ctx.resume().catch(() => {});
      }
    } catch (_) {}
    return this._ctx;
  }

  _g(vol = 1) {
    if (!this._ctx || !this._master) return null;
    const g = this._ctx.createGain();
    g.gain.value = vol;
    g.connect(this._master);
    return g;
  }

  playLaser() {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const g = this._g(0.12);
    if (!g) return;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g); osc.start(now); osc.stop(now + 0.1);
  }

  playExplosion(large = false) {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = large ? 0.55 : 0.28;
    const vol = large ? 0.5  : 0.28;
    const bufSz = Math.round(ctx.sampleRate * dur);
    const buf   = ctx.createBuffer(1, bufSz, ctx.sampleRate);
    const data  = buf.getChannelData(0);
    for (let i = 0; i < bufSz; i++) data[i] = Math.random() * 2 - 1;
    const src    = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(large ? 350 : 700, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + dur);
    const g = this._g(0);
    if (!g) return;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter); filter.connect(g);
    src.start(now); src.stop(now + dur);
  }

  playPowerUp() {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const g = this._g(0);
      if (!g) return;
      const osc = ctx.createOscillator();
      osc.type = 'sine'; osc.frequency.value = f;
      const t = now + i * 0.07;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g); osc.start(t); osc.stop(t + 0.22);
    });
  }

  playDamage() {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const g = this._g(0);
    if (!g) return;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.28);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g); osc.start(now); osc.stop(now + 0.32);
  }

  playGameOver() {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 349.23, 293.66, 220, 146.83].forEach((f, i) => {
      const g = this._g(0);
      if (!g) return;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth'; osc.frequency.value = f;
      const t = now + i * 0.3;
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g); osc.start(t); osc.stop(t + 0.5);
    });
  }

  playWaveStart(isBoss = false) {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = isBoss
      ? [220, 277.18, 329.63, 440]
      : [261.63, 329.63, 392, 523.25];
    freqs.forEach((f, i) => {
      const g = this._g(0);
      if (!g) return;
      const osc = ctx.createOscillator();
      osc.type = isBoss ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      const t = now + i * 0.09;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g); osc.start(t); osc.stop(t + 0.3);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this._master) this._master.gain.value = this.muted ? 0 : CONFIG.AUDIO_MASTER_VOLUME;
  }
}

// ═══════════════════════════════════════════════════════════════
//  Particle + ParticleSystem (Object Pooled)
// ═══════════════════════════════════════════════════════════════
class Particle {
  constructor(x, y, vx, vy, color, life, size) {
    this.reset(x, y, vx, vy, color, life, size);
  }
  reset(x, y, vx, vy, color, life, size) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.color = color;
    this.life = life; this.maxLife = life;
    this.size = size;
    this.dead = false;
  }
  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.vy += 55 * dt;
    this.vx *= (1 - 1.2 * dt);
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
  draw(ctx) {
    const a = Math.max(0, this.life / this.maxLife);
    const r = this.size * a;
    if (r < 0.3) return;
    ctx.save();
    ctx.globalAlpha   = a;
    ctx.shadowColor   = this.color;
    ctx.shadowBlur    = r * 2.5;
    ctx.fillStyle     = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class ParticleSystem {
  constructor() {
    this.particles = [];
    this._pool     = [];
    this.maxActive = CONFIG.PARTICLE_CAP_DESKTOP;
  }

  _acquire(x, y, vx, vy, color, life, size) {
    if (this.particles.length >= this.maxActive) {
      if (this.particles.length > 0) {
        const p = this.particles.shift();
        p.reset(x, y, vx, vy, color, life, size);
        this.particles.push(p);
      }
      return;
    }
    if (this._pool.length > 0) {
      const p = this._pool.pop();
      p.reset(x, y, vx, vy, color, life, size);
      this.particles.push(p);
    } else {
      this.particles.push(new Particle(x, y, vx, vy, color, life, size));
    }
  }

  spawnExplosion(x, y, color, count) {
    const actualCount = Math.min(count, Math.max(4, this.maxActive - this.particles.length));
    for (let i = 0; i < actualCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = rnd(55, 240);
      this._acquire(x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        color, rnd(0.28, 0.85), rnd(1.5, 5));
    }
  }

  spawnMuzzleFlash(x, y) {
    for (let i = 0; i < 4; i++) {
      this._acquire(x + rnd(-3, 3), y,
        rnd(-25, 25), rnd(-90, -20),
        '#00f5ff', rnd(0.06, 0.16), rnd(1, 3));
    }
  }

  spawnEngineTrail(x, y) {
    this._acquire(x + rnd(-5, 5), y,
      rnd(-8, 8), rnd(28, 72),
      Math.random() < 0.5 ? '#ff7700' : '#00f5ff',
      rnd(0.08, 0.26), rnd(1, 3));
  }

  spawnShieldAbsorb(x, y) {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this._acquire(x, y,
        Math.cos(a) * rnd(40, 120), Math.sin(a) * rnd(40, 120),
        '#00f5ff', rnd(0.1, 0.3), rnd(1.5, 3.5));
    }
  }

  update(dt) {
    const active = [];
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.update(dt);
      if (p.dead) {
        if (this._pool.length < this.maxActive) this._pool.push(p);
      } else {
        active.push(p);
      }
    }
    this.particles = active;
  }

  draw(ctx) {
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].draw(ctx);
    }
  }

  clear() {
    while (this.particles.length > 0 && this._pool.length < this.maxActive) {
      this._pool.push(this.particles.pop());
    }
    this.particles.length = 0;
  }
}

// ═══════════════════════════════════════════════════════════════
//  InputHandler (Keyboard, Touch buttons & Drag-to-move)
// ═══════════════════════════════════════════════════════════════
class InputHandler {
  constructor(canvas) {
    this._keys        = new Set();
    this._justPressed = new Set();
    this._onDown = this._onDown.bind(this);
    this._onUp   = this._onUp.bind(this);
    window.addEventListener('keydown', this._onDown);
    window.addEventListener('keyup',   this._onUp);

    // Touch controls
    this.canvas       = canvas;
    this._touchLeft   = false;
    this._touchRight  = false;
    this._touchFire   = false;
    this._isDragging  = false;
    this._dragTargetX = null;
    this._dragTargetY = null;

    this._bindTouchControls();
    if (canvas) this._bindCanvasDrag();
  }

  _onDown(e) {
    if (!this._keys.has(e.code)) this._justPressed.add(e.code);
    this._keys.add(e.code);
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) {
      e.preventDefault();
    }
  }

  _onUp(e) { this._keys.delete(e.code); }

  _bindTouchControls() {
    const leftBtn  = document.getElementById('touch-left');
    const rightBtn = document.getElementById('touch-right');
    const fireBtn  = document.getElementById('touch-fire');

    const markTouch = () => {
      if (document.body && !document.body.classList.contains('has-touch')) {
        document.body.classList.add('has-touch');
      }
    };

    const attach = (el, onStart, onEnd) => {
      if (!el) return;
      const startHandler = (e) => {
        e.preventDefault(); e.stopPropagation();
        markTouch(); onStart();
        el.classList.add('active');
      };
      const endHandler = (e) => {
        e.preventDefault(); e.stopPropagation();
        onEnd();
        el.classList.remove('active');
      };
      el.addEventListener('pointerdown', startHandler);
      el.addEventListener('pointerup',   endHandler);
      el.addEventListener('pointercancel', endHandler);
      el.addEventListener('pointerleave', endHandler);
    };

    attach(leftBtn,  () => { this._touchLeft = true; },  () => { this._touchLeft = false; });
    attach(rightBtn, () => { this._touchRight = true; }, () => { this._touchRight = false; });
    attach(fireBtn,  () => { this._touchFire = true; },  () => { this._touchFire = false; });
  }

  _bindCanvasDrag() {
    const cvs = this.canvas;
    const updateTarget = (e) => {
      const rect = cvs.getBoundingClientRect();
      const scaleX = CONFIG.CANVAS_WIDTH  / rect.width;
      const scaleY = CONFIG.CANVAS_HEIGHT / rect.height;
      this._dragTargetX = (e.clientX - rect.left) * scaleX;
      this._dragTargetY = (e.clientY - rect.top)  * scaleY;
    };

    cvs.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        if (document.body && !document.body.classList.contains('has-touch')) {
          document.body.classList.add('has-touch');
        }
        this._isDragging = true;
        updateTarget(e);
        try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    cvs.addEventListener('pointermove', (e) => {
      if (this._isDragging) updateTarget(e);
    });

    const stopDrag = (e) => {
      this._isDragging = false;
      this._dragTargetX = null;
      this._dragTargetY = null;
      try { cvs.releasePointerCapture(e.pointerId); } catch (_) {}
    };

    cvs.addEventListener('pointerup', stopDrag);
    cvs.addEventListener('pointercancel', stopDrag);
  }

  isDown(code)       { return this._keys.has(code); }
  justPressed(code)  { return this._justPressed.has(code); }
  clearJustPressed() { this._justPressed.clear(); }

  get dx() {
    const kx = (this.isDown('ArrowLeft')||this.isDown('KeyA') ? -1:0) + (this.isDown('ArrowRight')||this.isDown('KeyD') ? 1:0);
    const tx = (this._touchLeft ? -1:0) + (this._touchRight ? 1:0);
    return clamp(kx + tx, -1, 1);
  }

  get dy() {
    return (this.isDown('ArrowUp')||this.isDown('KeyW') ? -1:0) + (this.isDown('ArrowDown')||this.isDown('KeyS') ? 1:0);
  }

  get firing() {
    return this.isDown('Space') || this._touchFire;
  }

  get isDragging()  { return this._isDragging; }
  get dragTargetX() { return this._dragTargetX; }
  get dragTargetY() { return this._dragTargetY; }

  destroy() {
    window.removeEventListener('keydown', this._onDown);
    window.removeEventListener('keyup',   this._onUp);
  }
}

// ═══════════════════════════════════════════════════════════════
//  Star + Starfield
// ═══════════════════════════════════════════════════════════════
class Star {
  constructor(layerCfg, W, H) {
    this.cfg = layerCfg; this.w = W; this.h = H;
    this.reset(true);
  }
  reset(randomY = false) {
    this.x = rnd(0, this.w);
    this.y = randomY ? rnd(0, this.h) : -2;
    this.phase = rnd(0, Math.PI * 2);
  }
  update(dt) {
    this.y += this.cfg.speed * dt;
    if (this.y > this.h + 2) this.reset(false);
  }
  draw(ctx, t) {
    const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t / this.cfg.twinklePeriod + this.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.cfg.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

class Starfield {
  constructor(W, H) {
    this.stars = [];
    CONFIG.STAR_LAYERS.forEach(cfg => {
      for (let i = 0; i < cfg.count; i++) this.stars.push(new Star(cfg, W, H));
    });
  }
  update(dt) { this.stars.forEach(s => s.update(dt)); }
  draw(ctx, t) { this.stars.forEach(s => s.draw(ctx, t)); }
}

// ═══════════════════════════════════════════════════════════════
//  Projectile (Player laser, Object Pooled)
// ═══════════════════════════════════════════════════════════════
class Projectile {
  constructor(x, y) {
    this.reset(x, y);
  }
  reset(x, y) {
    this.x = x; this.y = y;
    this.vy   = -CONFIG.LASER_SPEED;
    this.dead = false;
    this._glowT = Math.random() * Math.PI * 2;
  }
  update(dt) {
    this.y += this.vy * dt;
    this._glowT += dt * 8;
    if (this.y < -CONFIG.LASER_HEIGHT) this.dead = true;
  }
  draw(ctx) {
    const W = CONFIG.LASER_WIDTH, H = CONFIG.LASER_HEIGHT;
    const glow = 8 + 4 * Math.sin(this._glowT);
    ctx.save();
    const grad = ctx.createLinearGradient(this.x, this.y - H/2, this.x, this.y + H/2);
    grad.addColorStop(0,   'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(0,245,255,1)');
    grad.addColorStop(1,   'rgba(0,100,255,0)');
    ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = glow;
    ctx.fillStyle = grad;
    const rx = this.x - W/2, ry = this.y - H/2, r = W/2;
    ctx.beginPath();
    ctx.moveTo(rx+r, ry); ctx.lineTo(rx+W-r, ry);
    ctx.quadraticCurveTo(rx+W, ry, rx+W, ry+r);
    ctx.lineTo(rx+W, ry+H-r); ctx.quadraticCurveTo(rx+W, ry+H, rx+W-r, ry+H);
    ctx.lineTo(rx+r, ry+H); ctx.quadraticCurveTo(rx, ry+H, rx, ry+H-r);
    ctx.lineTo(rx, ry+r); ctx.quadraticCurveTo(rx, ry, rx+r, ry);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = glow*2; ctx.globalAlpha = 0.3; ctx.fillStyle = '#00f5ff'; ctx.fill();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.restore();
  }
  get hw() { return CONFIG.LASER_WIDTH  / 2; }
  get hh() { return CONFIG.LASER_HEIGHT / 2; }
}

// ═══════════════════════════════════════════════════════════════
//  Enemy base
// ═══════════════════════════════════════════════════════════════
class Enemy {
  constructor(x, y, hp, size, points, damage) {
    this.x = x; this.y = y;
    this.hp = hp; this.maxHp = hp;
    this.size = size; this.points = points; this.damage = damage;
    this.dead = false;
    this._hitFlash    = 0;
    this._shootCooldown = rnd(3, 8);
  }
  hit(dmg) {
    this.hp -= dmg; this._hitFlash = 0.1;
    if (this.hp <= 0) this.dead = true;
  }
  _applyHitFlash(ctx) {
    if (this._hitFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (this._hitFlash / 0.1) * 0.55;
    }
  }
  _resetComposite(ctx) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
}

// ── Drone ─────────────────────────────────────────────────────
class Drone extends Enemy {
  constructor(x, y) {
    super(x, y, CONFIG.DRONE_HP, CONFIG.DRONE_SIZE, CONFIG.DRONE_POINTS, CONFIG.DRONE_DAMAGE);
    this.vy = CONFIG.DRONE_SPEED;
    this._bodyT = 0;
  }
  update(dt) {
    this.y += this.vy * dt; this._bodyT += dt;
    this._hitFlash    = Math.max(0, this._hitFlash - dt);
    this._shootCooldown -= dt;
    if (this.y > CONFIG.CANVAS_HEIGHT + this.size + 20) this.dead = true;
  }
  draw(ctx) {
    const s = this.size, pulse = 0.7 + 0.3 * Math.sin(this._bodyT * 6);
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.shadowColor = '#ff00ff'; ctx.shadowBlur = 14 * pulse;
    const bg = ctx.createRadialGradient(0,0,1,0,0,s);
    bg.addColorStop(0,'#ff40ff'); bg.addColorStop(0.5,'#990099'); bg.addColorStop(1,'#330033');
    ctx.beginPath(); ctx.ellipse(0,0,s,s*0.45,0,0,Math.PI*2); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = `rgba(255,0,255,${0.6*pulse})`; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0,-s*0.25,s*0.4,s*0.3,0,Math.PI,0);
    ctx.fillStyle = 'rgba(255,100,255,0.55)'; ctx.fill();
    ctx.beginPath(); ctx.arc(0,s*0.1,s*0.22,0,Math.PI*2);
    ctx.fillStyle = '#00f5ff'; ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 8; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s*0.7,0); ctx.lineTo(-s*1.2,s*0.3); ctx.lineTo(-s*0.6,s*0.2);
    ctx.moveTo(s*0.7,0);  ctx.lineTo(s*1.2,s*0.3);  ctx.lineTo(s*0.6,s*0.2);
    ctx.strokeStyle = '#ff00ff'; ctx.lineWidth = 1.5; ctx.stroke();
    this._applyHitFlash(ctx);
    if (this._hitFlash > 0) { ctx.beginPath(); ctx.ellipse(0,0,s,s*0.45,0,0,Math.PI*2); ctx.fillStyle='#fff'; ctx.fill(); }
    this._resetComposite(ctx); ctx.shadowBlur = 0; ctx.restore();
  }
}

// ── ZigzagFighter ─────────────────────────────────────────────
class ZigzagFighter extends Enemy {
  constructor(x, y) {
    super(x, y, CONFIG.ZIGZAG_HP, CONFIG.ZIGZAG_SIZE, CONFIG.ZIGZAG_POINTS, CONFIG.ZIGZAG_DAMAGE);
    this.startX = x;
    this.vy     = CONFIG.ZIGZAG_SPEED;
    this.phase  = rnd(0, Math.PI * 2);
    this._age   = 0;
  }
  update(dt) {
    this._age += dt; this.y += this.vy * dt;
    this.x = clamp(this.startX + Math.sin(this._age * CONFIG.ZIGZAG_FREQ * Math.PI * 2 + this.phase) * CONFIG.ZIGZAG_AMP,
                   this.size + 10, CONFIG.CANVAS_WIDTH - this.size - 10);
    this._hitFlash = Math.max(0, this._hitFlash - dt);
    this._shootCooldown -= dt;
    if (this.y > CONFIG.CANVAS_HEIGHT + this.size + 20) this.dead = true;
  }
  draw(ctx) {
    const s = this.size;
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 12;
    const g = ctx.createLinearGradient(0,-s,0,s);
    g.addColorStop(0,'#ffe066'); g.addColorStop(0.5,'#ff8800'); g.addColorStop(1,'#662200');
    ctx.beginPath();
    ctx.moveTo(0, s); ctx.lineTo(-s*0.8,-s*0.6); ctx.lineTo(-s*0.3,-s*0.3);
    ctx.lineTo(0,-s); ctx.lineTo(s*0.3,-s*0.3);  ctx.lineTo(s*0.8,-s*0.6);
    ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,179,0,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s*0.8,-s*0.6); ctx.lineTo(-s*1.2,-s*0.2);
    ctx.moveTo(s*0.8,-s*0.6);  ctx.lineTo(s*1.2,-s*0.2);
    ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 1.5; ctx.shadowColor = '#00f5ff'; ctx.stroke();
    this._applyHitFlash(ctx);
    if (this._hitFlash > 0) { ctx.beginPath(); ctx.moveTo(0,s); ctx.lineTo(-s*0.8,-s*0.6); ctx.lineTo(s*0.8,-s*0.6); ctx.closePath(); ctx.fillStyle='#fff'; ctx.fill(); }
    this._resetComposite(ctx); ctx.shadowBlur = 0; ctx.restore();
  }
}

// ── Asteroid ──────────────────────────────────────────────────
class Asteroid extends Enemy {
  constructor(x, y, isShard = false) {
    const hp     = isShard ? CONFIG.ASTEROID_SHARD_HP     : CONFIG.ASTEROID_HP;
    const size   = isShard ? CONFIG.ASTEROID_SHARD_SIZE   : CONFIG.ASTEROID_SIZE;
    const points = isShard ? CONFIG.ASTEROID_SHARD_POINTS : CONFIG.ASTEROID_POINTS;
    const damage = isShard ? CONFIG.ASTEROID_SHARD_DAMAGE : CONFIG.ASTEROID_DAMAGE;
    super(x, y, hp, size, points, damage);
    this.isShard = isShard;
    this.vy      = isShard ? CONFIG.ASTEROID_SHARD_SPEED  : CONFIG.ASTEROID_SPEED;
    this.vx      = isShard ? rnd(-70, 70) : rnd(-12, 12);
    this.rotSpd  = (isShard ? CONFIG.ASTEROID_SHARD_ROT   : CONFIG.ASTEROID_ROT) * (Math.random() < 0.5 ? 1 : -1);
    this.angle   = rnd(0, Math.PI * 2);
    this.radius  = size * 0.95;

    const numPts = isShard ? 6 : 9;
    this.verts = [];
    for (let i = 0; i < numPts; i++) {
      const a = (i / numPts) * Math.PI * 2;
      const r = size * rnd(0.72, 1.18);
      this.verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
  }
  update(dt) {
    this.x += this.vx * dt; this.y += this.vy * dt; this.angle += this.rotSpd * dt;
    this._hitFlash = Math.max(0, this._hitFlash - dt);
    if (this.y > CONFIG.CANVAS_HEIGHT + this.size + 30) this.dead = true;
    if (this.x < -this.size - 20 || this.x > CONFIG.CANVAS_WIDTH + this.size + 20) this.dead = true;
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle);
    ctx.shadowColor = '#ff6600'; ctx.shadowBlur = this.isShard ? 6 : 10;
    const g = ctx.createRadialGradient(0,0,1,0,0,this.size);
    g.addColorStop(0,'#4a3020'); g.addColorStop(0.6,'#2a1a10'); g.addColorStop(1,'#140c06');
    ctx.beginPath();
    ctx.moveTo(this.verts[0].x, this.verts[0].y);
    for (let i = 1; i < this.verts.length; i++) ctx.lineTo(this.verts[i].x, this.verts[i].y);
    ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,120,40,0.6)'; ctx.lineWidth = this.isShard ? 1 : 1.5; ctx.stroke();
    if (!this.isShard) {
      ctx.beginPath(); ctx.arc(-this.size*0.25,-this.size*0.2,this.size*0.18,0,Math.PI*2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,100,30,0.3)'; ctx.stroke();
    }
    this._applyHitFlash(ctx);
    if (this._hitFlash > 0) {
      ctx.beginPath(); ctx.moveTo(this.verts[0].x, this.verts[0].y);
      for (let i = 1; i < this.verts.length; i++) ctx.lineTo(this.verts[i].x, this.verts[i].y);
      ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    }
    this._resetComposite(ctx); ctx.shadowBlur = 0; ctx.restore();
  }
}

// ── BossEnemy ─────────────────────────────────────────────────
class BossEnemy extends Enemy {
  constructor(waveNum) {
    const level = Math.floor(waveNum / CONFIG.BOSS_WAVE_EVERY);
    const hp    = Math.round(CONFIG.BOSS_HP * (1 + (level-1)*0.5));
    super(CONFIG.CANVAS_WIDTH/2, -CONFIG.BOSS_SIZE-10, hp, CONFIG.BOSS_SIZE, CONFIG.BOSS_POINTS, CONFIG.BOSS_DAMAGE);
    this.vy          = CONFIG.BOSS_SPEED;
    this.vx          = 0;
    this._targetY    = 108;
    this.hovering    = false;
    this._oscillateT = 0;
    this._shootTimer = CONFIG.BOSS_SHOOT_INTERVAL * 0.5;
    this.radius      = CONFIG.BOSS_SIZE * 0.95;
  }

  get readyToShoot() {
    if (this._shootTimer <= 0) {
      this._shootTimer = CONFIG.BOSS_SHOOT_INTERVAL;
      return true;
    }
    return false;
  }

  update(dt) {
    if (!this.hovering) {
      this.y += this.vy * dt;
      if (this.y >= this._targetY) { this.y = this._targetY; this.hovering = true; }
    } else {
      this._oscillateT += dt;
      this.x = CONFIG.CANVAS_WIDTH/2 + Math.sin(this._oscillateT*0.38)*270;
    }
    this._hitFlash    = Math.max(0, this._hitFlash - dt);
    this._shootTimer -= dt;
  }

  draw(ctx) {
    const s = this.size, pulse = 0.65 + 0.35*Math.sin(this._oscillateT*3);
    ctx.save(); ctx.translate(this.x, this.y);

    ctx.shadowColor = '#ff0040'; ctx.shadowBlur = 22*pulse;
    const hg = ctx.createLinearGradient(0,-s,0,s);
    hg.addColorStop(0,'#1a0010'); hg.addColorStop(0.4,'#500028'); hg.addColorStop(1,'#1a0010');

    ctx.beginPath();
    ctx.moveTo(0,-s*0.35);
    ctx.lineTo( s*0.28,-s*0.5); ctx.lineTo( s*1.85,-s*0.18);
    ctx.lineTo( s*1.85, s*0.28); ctx.lineTo( s*1.0,  s*0.58);
    ctx.lineTo( s*0.3,  s*0.48); ctx.lineTo(0,       s*0.65);
    ctx.lineTo(-s*0.3,  s*0.48); ctx.lineTo(-s*1.0,  s*0.58);
    ctx.lineTo(-s*1.85, s*0.28); ctx.lineTo(-s*1.85,-s*0.18);
    ctx.lineTo(-s*0.28,-s*0.5);
    ctx.closePath(); ctx.fillStyle=hg; ctx.fill();
    ctx.strokeStyle=`rgba(255,0,64,${0.65*pulse})`; ctx.lineWidth=2; ctx.stroke();

    const cg = ctx.createRadialGradient(0,0,2,0,0,s*0.42);
    cg.addColorStop(0,'rgba(255,80,80,0.95)'); cg.addColorStop(0.5,'rgba(220,0,60,0.55)');
    cg.addColorStop(1,'rgba(80,0,20,0)');
    ctx.shadowBlur=28*pulse; ctx.fillStyle=cg;
    ctx.beginPath(); ctx.arc(0,0,s*0.42,0,Math.PI*2); ctx.fill();

    ctx.strokeStyle=`rgba(255,100,100,${0.5*pulse})`; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(0,0,s*0.6,0,Math.PI*2); ctx.stroke();

    [-s*1.35,-s*0.8,s*0.8,s*1.35].forEach(wx => {
      ctx.beginPath(); ctx.arc(wx,s*0.08,7,0,Math.PI*2);
      ctx.fillStyle=`rgba(255,60,60,${0.85*pulse})`; ctx.shadowBlur=12; ctx.fill();
      ctx.beginPath(); ctx.arc(wx,s*0.08,3,0,Math.PI*2);
      ctx.fillStyle=`rgba(255,200,200,${pulse})`; ctx.fill();
    });

    [-s*0.28,0,s*0.28].forEach(ex => {
      const eg = ctx.createRadialGradient(ex,-s*0.42,0,ex,-s*0.42,14);
      eg.addColorStop(0,`rgba(255,80,0,${pulse})`); eg.addColorStop(1,'rgba(255,0,0,0)');
      ctx.fillStyle=eg; ctx.beginPath(); ctx.arc(ex,-s*0.52,14,0,Math.PI*2); ctx.fill();
    });

    this._drawHPBar(ctx, s);

    if (this._hitFlash > 0) {
      ctx.globalAlpha = (this._hitFlash/0.1)*0.45;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0,0,s*1.9,s*0.75,0,0,Math.PI*2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

    ctx.shadowBlur=0; ctx.restore();
  }

  _drawHPBar(ctx, s) {
    const bw = s*3.6, bh = 8;
    const bx = -bw/2, by = -s - 22;
    const pct = Math.max(0, this.hp / this.maxHp);

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(bx-1, by-1, bw+2, bh+2);

    const fg = ctx.createLinearGradient(bx, by, bx+bw, by);
    fg.addColorStop(0,'#ff0040'); fg.addColorStop(1,'#ff5500');
    ctx.shadowColor='#ff2255'; ctx.shadowBlur=8;
    ctx.fillStyle=fg; ctx.fillRect(bx, by, bw*pct, bh);

    ctx.textAlign='center'; ctx.font=`bold 9px Orbitron, sans-serif`;
    ctx.fillStyle='rgba(255,140,140,0.9)'; ctx.shadowBlur=4;
    ctx.fillText(`BOSS  ${this.hp} / ${this.maxHp}`, 0, by-4);
    ctx.shadowBlur=0;
  }
}

// ═══════════════════════════════════════════════════════════════
//  EnemyProjectile (Object Pooled)
// ═══════════════════════════════════════════════════════════════
class EnemyProjectile {
  constructor(x, y, vxOffset = 0) {
    this.reset(x, y, vxOffset);
  }
  reset(x, y, vxOffset = 0) {
    this.x = x; this.y = y;
    this.vx = vxOffset; this.vy = CONFIG.ENEMY_PROJ_SPEED;
    this.dead = false;
    this._t = 0;
  }
  update(dt) {
    this.x += this.vx*dt; this.y += this.vy*dt; this._t += dt*10;
    if (this.y > CONFIG.CANVAS_HEIGHT+20) this.dead=true;
  }
  draw(ctx) {
    ctx.save();
    ctx.shadowColor = '#ff3300'; ctx.shadowBlur = 10;
    const g = ctx.createLinearGradient(this.x, this.y-10, this.x, this.y+10);
    g.addColorStop(0,'#ffffff'); g.addColorStop(0.4,'#ff4400'); g.addColorStop(1,'#aa0000');
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, 3, 9, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur=0; ctx.restore();
  }
  get hw() { return 4; }
  get hh() { return 9; }
}

// ═══════════════════════════════════════════════════════════════
//  PowerUp
// ═══════════════════════════════════════════════════════════════
class PowerUp {
  constructor(x, y, type) {
    this.x    = x; this.y = y;
    this.type = type;
    this.vy   = CONFIG.POWERUP_SPEED;
    this.dead = false;
    this._t   = rnd(0, Math.PI*2);
    this.size = CONFIG.POWERUP_SIZE;
  }
  update(dt) {
    this.y += this.vy * dt; this._t += dt*3;
    if (this.y > CONFIG.CANVAS_HEIGHT + 25) this.dead = true;
  }
  draw(ctx) {
    const s = this.size, pulse = 0.8 + 0.2*Math.sin(this._t*4);
    const colors = {
      RAPID_FIRE:  { c:'#ffb300', icon:'⚡' },
      SHIELD:      { c:'#00f5ff', icon:'🛡' },
      TRIPLE_SHOT: { c:'#00ff88', icon:'⟨⟩' },
      HEALTH_PACK: { c:'#ff3377', icon:'♥' },
    };
    const def = colors[this.type] || { c:'#ffffff', icon:'?' };
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.shadowColor = def.c; ctx.shadowBlur = 14 * pulse;
    ctx.fillStyle   = 'rgba(5,1,15,0.75)';
    ctx.strokeStyle = def.c; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0,0,s,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.textAlign    = 'center'; ctx.textBaseline = 'middle';
    ctx.font         = `bold ${s*0.9}px sans-serif`;
    ctx.fillStyle    = def.c;
    ctx.fillText(def.icon, 0, 1);
    ctx.shadowBlur = 0; ctx.restore();
  }
  get hw() { return this.size; }
  get hh() { return this.size; }
}

// ═══════════════════════════════════════════════════════════════
//  WaveBanner & WaveManager
// ═══════════════════════════════════════════════════════════════
class WaveBanner {
  constructor(waveNum, isBoss) {
    this.waveNum = waveNum; this.isBoss = isBoss;
    this.time = 0; this.duration = 2.4; this.dead = false;
  }
  update(dt) {
    this.time += dt;
    if (this.time >= this.duration) this.dead = true;
  }
  draw(ctx, W, H) {
    const p = this.time / this.duration;
    let alpha = 1, scale = 1;
    if (p < 0.22) {
      const t = p / 0.22;
      alpha = t; scale = 0.7 + 0.3 * t;
    } else if (p > 0.78) {
      const t = (p - 0.78) / 0.22;
      alpha = 1 - t; scale = 1 + 0.18 * t;
    }
    ctx.save(); ctx.translate(W/2, H*0.38); ctx.scale(scale, scale);
    ctx.globalAlpha  = alpha;
    ctx.textAlign    = 'center'; ctx.textBaseline = 'middle';
    ctx.font         = `900 ${this.isBoss ? 42 : 36}px Orbitron, sans-serif`;
    ctx.shadowColor  = this.isBoss ? '#ff0040' : '#00f5ff';
    ctx.shadowBlur   = 32;
    ctx.fillStyle    = this.isBoss ? '#ff2255' : '#00f5ff';
    const text = this.isBoss ? `WARNING: BOSS WAVE ${this.waveNum}` : `WAVE ${this.waveNum}`;
    ctx.fillText(text, 0, 0);
    ctx.font = `bold 12px Orbitron, sans-serif`; ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.shadowBlur = 8;
    ctx.fillText(this.isBoss ? 'HEAVY ENGAGEMENT' : 'HOSTILES INBOUND', 0, 36);
    ctx.restore();
  }
}

class WaveManager {
  constructor() {
    this.waveNum     = 1;
    this.state       = 'ACTIVE';
    this.timer       = 0;
    this.spawnTimer  = 0.4;
    this.spawnCount  = 0;
    this.spawnQuota  = this._calcQuota(1);
    this.bossSpawned = false;
  }

  _calcQuota(wave) { return Math.min(6 + wave * 3, 30); }

  get isBossWave() { return this.waveNum % CONFIG.BOSS_WAVE_EVERY === 0; }

  update(dt, enemyCount, game) {
    if (this.state === 'ACTIVE') {
      if (this.isBossWave) {
        if (this.bossSpawned && enemyCount === 0) {
          this.state = 'TRANSITION'; this.timer = CONFIG.WAVE_TRANSITION_DURATION;
        }
      } else {
        if (this.spawnCount >= this.spawnQuota && enemyCount === 0) {
          this.state = 'TRANSITION'; this.timer = CONFIG.WAVE_TRANSITION_DURATION;
        }
      }
    } else if (this.state === 'TRANSITION') {
      this.timer -= dt;
      if (this.timer <= 0) this._startNextWave(game);
    }
  }

  _startNextWave(game) {
    this.waveNum++;
    this.state       = 'ACTIVE';
    this.spawnCount  = 0;
    this.spawnQuota  = this._calcQuota(this.waveNum);
    this.bossSpawned = false;
    this.spawnTimer  = 0.6;
    game.waveBanner  = new WaveBanner(this.waveNum, this.isBossWave);
    game.audioManager.playWaveStart(this.isBossWave);
  }

  trySpawn(dt) {
    if (this.state !== 'ACTIVE') return null;
    if (this.isBossWave) {
      if (!this.bossSpawned) {
        this.bossSpawned = true;
        return new BossEnemy(this.waveNum);
      }
      return null;
    }
    if (this.spawnCount >= this.spawnQuota) return null;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return null;

    const rateScale  = Math.max(CONFIG.WAVE_SPAWN_SCALE_MIN, 1 - (this.waveNum - 1) * CONFIG.WAVE_SPAWN_SCALE);
    this.spawnTimer  = rnd(CONFIG.SPAWN_INTERVAL_MIN, CONFIG.SPAWN_INTERVAL_MAX) * rateScale;
    this.spawnCount++;

    const W = CONFIG.CANVAS_WIDTH, margin = CONFIG.SPAWN_MARGIN;
    const x = rnd(margin, W - margin), y = -35;
    const r = Math.random();
    const hpBoost = Math.floor((this.waveNum - 1) * CONFIG.WAVE_HP_SCALE);
    const spdScale = 1 + (this.waveNum - 1) * CONFIG.WAVE_SPEED_SCALE;

    let e;
    if (r < 0.45) {
      e = new Drone(x, y);
      e.hp += hpBoost; e.vy *= spdScale;
    } else if (r < 0.78) {
      e = new ZigzagFighter(x, y);
      e.hp += hpBoost; e.vy *= spdScale;
    } else {
      e = new Asteroid(x, y);
      e.hp += hpBoost; e.vy *= spdScale;
    }
    return e;
  }
}

// ═══════════════════════════════════════════════════════════════
//  ScorePopup
// ═══════════════════════════════════════════════════════════════
class ScorePopup {
  constructor(x, y, text) {
    this.x = x; this.y = y; this.startY = y;
    this.text = text; this.time = 0; this.dead = false;
  }
  update(dt) {
    this.time += dt;
    const p = this.time / CONFIG.POPUP_DURATION;
    this.y = this.startY - p * CONFIG.POPUP_RISE;
    if (this.time >= CONFIG.POPUP_DURATION) this.dead = true;
  }
  draw(ctx) {
    const a = 1 - this.time / CONFIG.POPUP_DURATION;
    ctx.save();
    ctx.globalAlpha  = Math.max(0, a);
    ctx.font         = 'bold 13px Orbitron, sans-serif';
    ctx.fillStyle    = '#00f5ff';
    ctx.shadowColor  = '#00f5ff';
    ctx.shadowBlur   = 8;
    ctx.textAlign    = 'center';
    ctx.fillText(this.text, this.x, this.y);
    ctx.shadowBlur = 0; ctx.restore();
  }
}

// ═══════════════════════════════════════════════════════════════
//  Player
// ═══════════════════════════════════════════════════════════════
class Player {
  constructor(canvasW, canvasH) {
    this.cw = canvasW; this.ch = canvasH;
    this.x  = canvasW / 2;
    this.y  = canvasH - 75;
    this.vx = 0; this.vy = 0;
    this.health = CONFIG.PLAYER_HEALTH;
    this._flameH = CONFIG.FLAME_BASE_HEIGHT;
    this._flameT = 0;
    this._tiltAngle = 0;
    this._laserCooldown = 0;
  }

  onResize(cw, ch) { this.cw = cw; this.ch = ch; }

  update(dt, input, activePowerUps, laserPool) {
    const s = CONFIG.PLAYER_SIZE;
    const accel = CONFIG.PLAYER_ACCELERATION, maxSp = CONFIG.PLAYER_MAX_SPEED;
    let ix = input.dx, iy = input.dy;

    // Smooth drag-to-move integration
    if (input.isDragging && input.dragTargetX !== null) {
      const targetX = clamp(input.dragTargetX, s, this.cw - s);
      const targetY = clamp(input.dragTargetY, s, this.ch - s);
      const diffX = targetX - this.x;
      const diffY = targetY - this.y;
      const dist = Math.hypot(diffX, diffY);
      if (dist > 3) {
        const dragSpeed = Math.min(dist * 14, maxSp * 1.15);
        this.vx = (diffX / dist) * dragSpeed;
        this.vy = (diffY / dist) * dragSpeed;
        ix = diffX > 8 ? 1 : (diffX < -8 ? -1 : 0);
      } else {
        this.vx *= 0.5; this.vy *= 0.5;
      }
    } else {
      this.vx += ix*accel*dt; this.vy += iy*accel*dt;
      this.vx *= Math.pow(CONFIG.PLAYER_FRICTION, dt*60);
      this.vy *= Math.pow(CONFIG.PLAYER_FRICTION, dt*60);
      const spd = Math.hypot(this.vx,this.vy);
      if (spd > maxSp) { this.vx=(this.vx/spd)*maxSp; this.vy=(this.vy/spd)*maxSp; }
    }

    this.x += this.vx*dt; this.y += this.vy*dt;
    this.x = clamp(this.x, s, this.cw-s);
    this.y = clamp(this.y, s, this.ch-s);

    this._tiltAngle = lerp(this._tiltAngle, ix*0.28, 8*dt);
    this._flameT += dt;
    this._flameH = CONFIG.FLAME_BASE_HEIGHT + Math.sin(this._flameT*22)*CONFIG.FLAME_FLICKER;

    // Shooting
    this._laserCooldown = Math.max(0, this._laserCooldown-dt);
    const bolts = [];
    const wantsFire = input.firing || input.isDragging;
    if (wantsFire && this._laserCooldown === 0) {
      const cool = (activePowerUps && activePowerUps.RAPID_FIRE > 0)
                   ? CONFIG.LASER_COOLDOWN_RAPID : CONFIG.LASER_COOLDOWN;
      this._laserCooldown = cool;

      const spawnBolt = (bx, by) => {
        if (laserPool && laserPool.length > 0) {
          const p = laserPool.pop();
          p.reset(bx, by);
          return p;
        }
        return new Projectile(bx, by);
      };

      if (activePowerUps && activePowerUps.TRIPLE_SHOT > 0) {
        bolts.push(spawnBolt(this.x-16, this.y-s));
        bolts.push(spawnBolt(this.x,    this.y-s));
        bolts.push(spawnBolt(this.x+16, this.y-s));
      } else {
        bolts.push(spawnBolt(this.x, this.y-s));
      }
    }
    return bolts;
  }

  draw(ctx, activePowerUps) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this._tiltAngle);
    this._drawEngine(ctx);
    this._drawBody(ctx);
    this._drawCockpit(ctx);
    this._drawWings(ctx);
    this._drawAccents(ctx);
    if (activePowerUps && activePowerUps.SHIELD > 0) this._drawShield(ctx, activePowerUps.SHIELD);
    ctx.restore();
  }

  _drawBody(ctx) {
    const s = CONFIG.PLAYER_SIZE;
    const g = ctx.createLinearGradient(0,-s,0,s*0.6);
    g.addColorStop(0,'#1a2060'); g.addColorStop(0.4,'#0d3060'); g.addColorStop(1,'#05010f');
    ctx.shadowColor='#00f5ff'; ctx.shadowBlur=18;
    ctx.beginPath(); ctx.moveTo(0,-s);
    ctx.bezierCurveTo(s*0.25,-s*0.3,s*0.55,s*0.1,s*0.4,s*0.6);
    ctx.lineTo(s*0.15,s*0.5); ctx.lineTo(0,s*0.7); ctx.lineTo(-s*0.15,s*0.5);
    ctx.lineTo(-s*0.4,s*0.6);
    ctx.bezierCurveTo(-s*0.55,s*0.1,-s*0.25,-s*0.3,0,-s);
    ctx.closePath(); ctx.fillStyle=g; ctx.fill();
    ctx.strokeStyle='rgba(0,245,255,0.55)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.shadowBlur=0;
  }

  _drawWings(ctx) {
    const s = CONFIG.PLAYER_SIZE;
    const wL = ctx.createLinearGradient(-s*2,0,0,0);
    wL.addColorStop(0,'rgba(0,100,180,0.4)'); wL.addColorStop(1,'rgba(0,160,255,0.75)');
    ctx.beginPath(); ctx.moveTo(-s*0.4,s*0.1); ctx.lineTo(-s*1.6,s*0.55);
    ctx.lineTo(-s*1.1,s*0.65); ctx.lineTo(-s*0.35,s*0.55); ctx.closePath();
    ctx.fillStyle=wL; ctx.fill(); ctx.strokeStyle='rgba(0,245,255,0.4)'; ctx.lineWidth=1; ctx.stroke();

    const wR = ctx.createLinearGradient(s*2,0,0,0);
    wR.addColorStop(0,'rgba(0,100,180,0.4)'); wR.addColorStop(1,'rgba(0,160,255,0.75)');
    ctx.beginPath(); ctx.moveTo(s*0.4,s*0.1); ctx.lineTo(s*1.6,s*0.55);
    ctx.lineTo(s*1.1,s*0.65); ctx.lineTo(s*0.35,s*0.55); ctx.closePath();
    ctx.fillStyle=wR; ctx.fill(); ctx.strokeStyle='rgba(0,245,255,0.4)'; ctx.lineWidth=1; ctx.stroke();
  }

  _drawCockpit(ctx) {
    const s = CONFIG.PLAYER_SIZE;
    const cg = ctx.createLinearGradient(0,-s*0.5,0,s*0.1);
    cg.addColorStop(0,'rgba(0,245,255,0.9)'); cg.addColorStop(0.6,'rgba(0,160,255,0.6)'); cg.addColorStop(1,'rgba(0,40,120,0.3)');
    ctx.beginPath(); ctx.ellipse(0,-s*0.2,s*0.18,s*0.32,0,0,Math.PI*2);
    ctx.fillStyle=cg; ctx.shadowColor='#00f5ff'; ctx.shadowBlur=12; ctx.fill();
    ctx.shadowBlur=0;
  }

  _drawEngine(ctx) {
    const s = CONFIG.PLAYER_SIZE, fh = this._flameH;
    const og = ctx.createLinearGradient(0,s*0.6,0,s*0.6+fh*1.5);
    og.addColorStop(0,'rgba(255,200,0,0.9)'); og.addColorStop(0.4,'rgba(255,80,0,0.7)'); og.addColorStop(1,'rgba(255,0,50,0)');
    ctx.shadowColor='#ff6600'; ctx.shadowBlur=14;
    ctx.beginPath(); ctx.moveTo(-s*0.15,s*0.65);
    ctx.quadraticCurveTo(0,s*0.6+fh*1.5,s*0.15,s*0.65); ctx.fillStyle=og; ctx.fill();
    const ig = ctx.createLinearGradient(0,s*0.6,0,s*0.6+fh*0.8);
    ig.addColorStop(0,'rgba(0,245,255,0.95)'); ig.addColorStop(0.5,'rgba(0,180,255,0.7)'); ig.addColorStop(1,'rgba(0,100,255,0)');
    ctx.shadowColor='#00f5ff'; ctx.shadowBlur=10;
    ctx.beginPath(); ctx.moveTo(-s*0.08,s*0.65);
    ctx.quadraticCurveTo(0,s*0.6+fh*0.8,s*0.08,s*0.65); ctx.fillStyle=ig; ctx.fill();
    ctx.shadowBlur=0;
  }

  _drawAccents(ctx) {
    const s = CONFIG.PLAYER_SIZE;
    ctx.shadowColor='#ff00ff'; ctx.shadowBlur=6; ctx.strokeStyle='rgba(255,0,255,0.75)'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(-s*0.28,-s*0.1); ctx.lineTo(-s*0.28,s*0.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s*0.28,-s*0.1);  ctx.lineTo(s*0.28,s*0.35);  ctx.stroke();
    ctx.shadowBlur=0;
  }

  _drawShield(ctx, shieldTime) {
    const s = CONFIG.PLAYER_SIZE * 1.6;
    const pulse = 0.75 + 0.25 * Math.sin(this._flameT * 6);
    ctx.save();
    ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 18 * pulse;
    ctx.strokeStyle = `rgba(0,245,255,${0.65*pulse})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(0,245,255,${0.08*pulse})`; ctx.fill();
    ctx.restore();
  }

  get hw() { return CONFIG.PLAYER_SIZE * 0.9; }
  get hh() { return CONFIG.PLAYER_SIZE * 0.9; }
}

// ═══════════════════════════════════════════════════════════════
//  Game
// ═══════════════════════════════════════════════════════════════
class Game {
  constructor() {
    this.canvas  = document.getElementById('gameCanvas');
    this.ctx     = this.canvas.getContext('2d');
    this.wrapper = document.getElementById('game-wrapper');

    // HUD elements
    this.hudScore     = document.getElementById(CONFIG.HUD.score);
    this.hudHiScore   = document.getElementById(CONFIG.HUD.hiscore);
    this.hudHealth    = document.getElementById(CONFIG.HUD.health);
    this.hudHealthBar = document.getElementById(CONFIG.HUD.healthbar);
    this.hudWave      = document.getElementById('hud-wave');
    this.hudPowerups  = document.getElementById('hud-powerups');
    this.hudMute      = document.getElementById('hud-mute');

    // Overlay elements
    this.overlayStart    = document.getElementById('overlay-start');
    this.overlayPause    = document.getElementById('overlay-pause');
    this.overlayGameover = document.getElementById('overlay-gameover');
    this.startHiscore    = document.getElementById('start-hiscore');
    this.pauseScore      = document.getElementById('pause-score');
    this.pauseWave       = document.getElementById('pause-wave');
    this.goScore         = document.getElementById('go-score');
    this.goHiscore       = document.getElementById('go-hiscore');
    this.goWave          = document.getElementById('go-wave');
    this.goKills         = document.getElementById('go-kills');
    this.goNewHiscore    = document.getElementById('go-new-hiscore');

    // Core state & persistent high score
    this.state         = GameState.START;
    this.score         = 0;
    this.hiScore       = this._loadHiScore();
    this._isNewHiScore = false;
    this.time          = 0;
    this._lastTs       = null;

    // Gameplay state
    this.combo          = 1;
    this.comboTimer     = 0;
    this.killCount      = 0;
    this.activePowerUps = { RAPID_FIRE:0, SHIELD:0, TRIPLE_SHOT:0 };

    // Collections
    this.projectiles      = [];
    this.enemies          = [];
    this.enemyProjectiles = [];
    this.powerUps         = [];
    this.popups           = [];

    // Object pools (Phase 4 performance pass)
    this._laserPool     = [];
    this._enemyProjPool = [];

    // Subsystems
    this.input         = new InputHandler(this.canvas);
    this.audioManager  = new AudioManager();
    this.particles     = new ParticleSystem();
    this.starfield     = null;
    this.player        = null;
    this.waveManager   = null;
    this.waveBanner    = null;

    // Screen effects
    this._shakeTimer = 0;
    this._shakeMag   = 0;
    this._hitFlash   = 0;
    this._bgGrad     = null;

    this._newEnemyBuffer   = null;
    this._newPowerUpBuffer = null;

    this._init();
  }

  _loadHiScore() {
    try {
      const storage = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
      const val = storage ? storage.getItem(CONFIG.STORAGE_KEY) : localStorage.getItem(CONFIG.STORAGE_KEY);
      return val ? Math.max(0, parseInt(val, 10) || 0) : 0;
    } catch (e) {
      console.warn('localStorage read error:', e);
      return 0;
    }
  }

  _saveHiScore(val) {
    try {
      const storage = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
      if (storage) {
        storage.setItem(CONFIG.STORAGE_KEY, String(val));
      } else {
        localStorage.setItem(CONFIG.STORAGE_KEY, String(val));
      }
    } catch (e) {
      console.warn('localStorage write error:', e);
    }
  }

  _init() {
    this.canvas.width  = CONFIG.CANVAS_WIDTH;
    this.canvas.height = CONFIG.CANVAS_HEIGHT;

    // Mobile / low-end performance tuning
    const isMobile = ('ontouchstart' in window) ||
                     (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
                     (window.innerWidth < 768);
    this.particles.maxActive = isMobile ? CONFIG.PARTICLE_CAP_MOBILE : CONFIG.PARTICLE_CAP_DESKTOP;

    this._scaleToViewport();

    const W = CONFIG.CANVAS_WIDTH, H = CONFIG.CANVAS_HEIGHT;
    this.starfield   = new Starfield(W, H);
    this.player      = new Player(W, H);
    this.waveManager = new WaveManager();

    this._syncOverlays();
    this._updateHUD();

    // Click anywhere on START overlay or canvas to start
    if (this.overlayStart) {
      this.overlayStart.addEventListener('click', () => {
        if (this.state === GameState.START) this.resume();
      });
    }

    // Auto-pause on blur
    this._onBlur = () => { if (this.state === GameState.PLAYING) this._setState(GameState.PAUSED); };
    window.addEventListener('blur', this._onBlur);

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);

    this._raf = requestAnimationFrame(this._loop.bind(this));
  }

  _scaleToViewport() {
    const W = CONFIG.CANVAS_WIDTH, H = CONFIG.CANVAS_HEIGHT;
    const hasTouch = (document.body && document.body.classList.contains('has-touch')) ||
                     ('ontouchstart' in window) || (window.innerWidth < 640);
    const winW = window.innerWidth || 800;
    const winH = window.innerHeight || 600;
    const maxW = winW * 0.96;
    const maxH = Math.max(300, winH * (hasTouch ? 0.65 : 0.74));
    const scale = Math.max(0.35, Math.min(maxW / W, maxH / H, 1.45));
    const dW = Math.max(280, Math.round(W * scale)), dH = Math.max(210, Math.round(H * scale));
    this.canvas.style.width   = `${dW}px`;
    this.canvas.style.height  = `${dH}px`;
    this.wrapper.style.width  = `${dW}px`;
    this.wrapper.style.height = `${dH}px`;
    this._bgGrad = this._makeBgGrad();
  }

  _makeBgGrad() {
    const W = CONFIG.CANVAS_WIDTH, H = CONFIG.CANVAS_HEIGHT, ctx = this.ctx;
    const g = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.hypot(W, H)*0.6);
    g.addColorStop(0,   '#0b1030');
    g.addColorStop(0.55,'#06082a');
    g.addColorStop(1,   '#05010f');
    return g;
  }

  _onResize() {
    this._scaleToViewport();
    if (this.player) this.player.onResize(CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
  }

  // ── State machine ─────────────────────────────────────────
  _setState(newState, forceReset = false) {
    const prev = this.state;
    this.state = newState;

    const needsReset = forceReset ||
      (newState === GameState.PLAYING && (prev === GameState.START || prev === GameState.GAME_OVER));

    if (needsReset) this._resetGame();

    if (newState === GameState.GAME_OVER) {
      this._updateGameOverScreen();
      this.audioManager.playGameOver();
    }

    if (newState === GameState.PAUSED && this.pauseScore) {
      this.pauseScore.textContent = `Score: ${String(this.score).padStart(6,'0')}`;
      this.pauseWave.textContent  = `Wave: ${this.waveManager.waveNum}`;
    }

    this._syncOverlays();
  }

  _syncOverlays() {
    const H = 'overlay-hidden';
    this.overlayStart.classList.toggle(H,    this.state !== GameState.START);
    this.overlayPause.classList.toggle(H,    this.state !== GameState.PAUSED);
    this.overlayGameover.classList.toggle(H, this.state !== GameState.GAME_OVER);
    if (this.startHiscore) this.startHiscore.textContent = String(this.hiScore).padStart(6,'0');
  }

  _resetGame() {
    this.score = 0; this.time = 0;
    this.combo = 1; this.comboTimer = 0; this.killCount = 0;
    this._isNewHiScore = false;
    this.activePowerUps = { RAPID_FIRE:0, SHIELD:0, TRIPLE_SHOT:0 };

    this.projectiles.forEach(p => { if (this._laserPool.length < CONFIG.PROJECTILE_POOL_CAP) this._laserPool.push(p); });
    this.enemyProjectiles.forEach(p => { if (this._enemyProjPool.length < CONFIG.PROJECTILE_POOL_CAP) this._enemyProjPool.push(p); });

    this.projectiles = []; this.enemies = [];
    this.enemyProjectiles = []; this.powerUps = []; this.popups = [];
    this.particles.clear(); this.waveBanner = null;
    this._shakeTimer = 0; this._hitFlash = 0;

    const W = CONFIG.CANVAS_WIDTH, H = CONFIG.CANVAS_HEIGHT;
    this.player      = new Player(W, H);
    this.waveManager = new WaveManager();
    this.waveBanner  = new WaveBanner(1, false);
    this.audioManager.playWaveStart(false);

    if (this.goNewHiscore) this.goNewHiscore.classList.add('hidden');
    this._updateHUD();
  }

  resume()  { this.audioManager._ensureCtx(); this._setState(GameState.PLAYING); }
  restart() { this.audioManager._ensureCtx(); this._setState(GameState.PLAYING, true); }
  toggleMute() { this.audioManager.toggleMute(); this._updateMuteBtn(); }

  // ── Main loop ─────────────────────────────────────────────
  _loop(ts) {
    if (this._lastTs === null) this._lastTs = ts;
    const rawDt = (ts - this._lastTs) / 1000;
    this._lastTs = ts;
    const dt = Math.min(rawDt, 0.05);
    this.time += dt;

    this._update(dt);
    this._draw();
    this.input.clearJustPressed();

    this._raf = requestAnimationFrame(this._loop.bind(this));
  }

  // ── Update ────────────────────────────────────────────────
  _update(dt) {
    this._processInput();
    this.starfield.update(dt);

    if (this.state !== GameState.PLAYING) return;

    // Combo timer
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) { this.combo = 1; this.comboTimer = 0; }
    }

    // Power-up durations
    for (const key of ['RAPID_FIRE','SHIELD','TRIPLE_SHOT']) {
      if (this.activePowerUps[key] > 0) this.activePowerUps[key] -= dt;
      if (this.activePowerUps[key] < 0) this.activePowerUps[key] = 0;
    }

    // Player update & fire
    const bolts = this.player.update(dt, this.input, this.activePowerUps, this._laserPool);
    if (bolts.length > 0) {
      this.projectiles.push(...bolts);
      this.particles.spawnMuzzleFlash(this.player.x, this.player.y - CONFIG.PLAYER_SIZE);
      this.audioManager.playLaser();
    }

    // Engine trail
    this.particles.spawnEngineTrail(this.player.x, this.player.y + CONFIG.PLAYER_SIZE * 0.65);

    // Waves & spawner
    this.waveManager.update(dt, this.enemies.length, this);
    const newEnemy = this.waveManager.trySpawn(dt);
    if (newEnemy) this.enemies.push(newEnemy);

    // Update game objects
    this.projectiles.forEach(p => p.update(dt));
    this.enemyProjectiles.forEach(p => p.update(dt));
    this.powerUps.forEach(p => p.update(dt));
    this.popups.forEach(p => p.update(dt));
    this.particles.update(dt);
    if (this.waveBanner) {
      this.waveBanner.update(dt);
      if (this.waveBanner.dead) this.waveBanner = null;
    }

    // Enemy updates & firing
    for (const enemy of this.enemies) {
      enemy.update(dt);
      this._tryEnemyShoot(enemy, dt);
    }

    // Collisions
    this._newEnemyBuffer   = [];
    this._newPowerUpBuffer = [];
    this._resolveCollisions();
    this._checkEnemyProjectiles();
    this._checkPowerUpCollections();
    this.enemies.push(...this._newEnemyBuffer);
    this.powerUps.push(...this._newPowerUpBuffer);
    this._newEnemyBuffer = this._newPowerUpBuffer = null;

    // Screen effects
    this._shakeTimer = Math.max(0, this._shakeTimer - dt);
    this._hitFlash   = Math.max(0, this._hitFlash   - dt);

    // Object pool cleanup & reaping
    const activeProjectiles = [];
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.dead) {
        if (this._laserPool.length < CONFIG.PROJECTILE_POOL_CAP) this._laserPool.push(p);
      } else {
        activeProjectiles.push(p);
      }
    }
    this.projectiles = activeProjectiles;

    const activeEnemyProjectiles = [];
    for (let i = 0; i < this.enemyProjectiles.length; i++) {
      const p = this.enemyProjectiles[i];
      if (p.dead) {
        if (this._enemyProjPool.length < CONFIG.PROJECTILE_POOL_CAP) this._enemyProjPool.push(p);
      } else {
        activeEnemyProjectiles.push(p);
      }
    }
    this.enemyProjectiles = activeEnemyProjectiles;

    this.enemies  = this.enemies.filter(e => !e.dead);
    this.powerUps = this.powerUps.filter(p => !p.dead);
    this.popups   = this.popups.filter(p => !p.dead);

    this._updateHUD();

    // Game over condition
    if (this.player.health <= 0) {
      this.player.health = 0;
      this._setState(GameState.GAME_OVER);
    }
  }

  _processInput() {
    const inp = this.input;

    if (inp.justPressed('Space') || inp.justPressed('Enter')) {
      if (this.state === GameState.START) {
        this.resume();
      } else if (this.state === GameState.GAME_OVER) {
        this.restart();
      } else if (this.state === GameState.PAUSED) {
        this.resume();
      }
    }

    if (inp.justPressed('KeyP') || inp.justPressed('Escape')) {
      if      (this.state === GameState.PLAYING) this._setState(GameState.PAUSED);
      else if (this.state === GameState.PAUSED)  this.resume();
    }

    if (inp.justPressed('KeyR') && (this.state === GameState.PAUSED || this.state === GameState.GAME_OVER)) {
      this.restart();
    }

    if (inp.justPressed('KeyM')) {
      this.toggleMute();
    }
  }

  _spawnEnemyProj(x, y, vxOffset = 0) {
    if (this._enemyProjPool.length > 0) {
      const p = this._enemyProjPool.pop();
      p.reset(x, y, vxOffset);
      return p;
    }
    return new EnemyProjectile(x, y, vxOffset);
  }

  _tryEnemyShoot(enemy, dt) {
    if (enemy instanceof BossEnemy) {
      if (enemy.hovering && enemy.readyToShoot) {
        const ey = enemy.y + enemy.size*0.35;
        this.enemyProjectiles.push(this._spawnEnemyProj(enemy.x-70, ey, -25));
        this.enemyProjectiles.push(this._spawnEnemyProj(enemy.x,    ey,   0));
        this.enemyProjectiles.push(this._spawnEnemyProj(enemy.x+70, ey,  25));
      }
      return;
    }
    if (enemy instanceof Asteroid) return;

    const wn = this.waveManager.waveNum;
    if (wn < CONFIG.WAVE_ENEMY_SHOOT_START) return;
    if (enemy instanceof ZigzagFighter && wn < CONFIG.WAVE_ZIGZAG_SHOOT_START) return;
    if (enemy.y < 60) return;

    enemy._shootCooldown -= dt;
    if (enemy._shootCooldown <= 0) {
      enemy._shootCooldown = rnd(3.5, 7);
      if (Math.random() < 0.45) {
        this.enemyProjectiles.push(this._spawnEnemyProj(enemy.x, enemy.y + enemy.size * 0.5));
      }
    }
  }

  // ── Collisions ───────────────────────────────────────────
  _resolveCollisions() {
    const p = this.player, pw = p.hw, ph = p.hh;

    for (const enemy of this.enemies) {
      if (enemy.dead) continue;

      for (const bolt of this.projectiles) {
        if (bolt.dead) continue;
        const isCircular = enemy instanceof Asteroid || enemy instanceof BossEnemy;
        const hit = isCircular
          ? circleAABB(enemy.x, enemy.y, enemy.radius||enemy.size, bolt.x, bolt.y, bolt.hw, bolt.hh)
          : aabbOverlap(enemy.x, enemy.y, enemy.size, enemy.size, bolt.x, bolt.y, bolt.hw, bolt.hh);
        if (hit) {
          bolt.dead = true;
          enemy.hit(CONFIG.LASER_DAMAGE);
          if (enemy.dead) this._onEnemyKilled(enemy);
        }
      }

      if (enemy.dead) continue;

      const isCircular = enemy instanceof Asteroid || enemy instanceof BossEnemy;
      const playerHit = isCircular
        ? circleAABB(enemy.x, enemy.y, enemy.radius||enemy.size, p.x, p.y, pw, ph)
        : aabbOverlap(enemy.x, enemy.y, enemy.size, enemy.size, p.x, p.y, pw, ph);

      if (playerHit) {
        enemy.dead = true;
        if (this.activePowerUps.SHIELD > 0) {
          this.activePowerUps.SHIELD = Math.max(0, this.activePowerUps.SHIELD - 2);
          this.particles.spawnShieldAbsorb(p.x, p.y);
          this._shakeTimer = 0.12; this._shakeMag = CONFIG.SHAKE_MAGNITUDE * 0.4;
        } else {
          p.health -= enemy.damage;
          this._hitFlash   = CONFIG.HIT_FLASH_DURATION;
          this._shakeTimer = CONFIG.SHAKE_DURATION;
          this._shakeMag   = CONFIG.SHAKE_MAGNITUDE;
          this.audioManager.playDamage();
        }
      }
    }
  }

  _checkEnemyProjectiles() {
    const p = this.player, pw = p.hw, ph = p.hh;
    for (const proj of this.enemyProjectiles) {
      if (proj.dead) continue;
      if (!aabbOverlap(proj.x, proj.y, proj.hw, proj.hh, p.x, p.y, pw, ph)) continue;
      proj.dead = true;
      if (this.activePowerUps.SHIELD > 0) {
        this.activePowerUps.SHIELD = Math.max(0, this.activePowerUps.SHIELD - 1);
        this.particles.spawnShieldAbsorb(proj.x, proj.y);
      } else {
        p.health -= CONFIG.ENEMY_PROJ_DAMAGE;
        this._hitFlash   = CONFIG.HIT_FLASH_DURATION * 0.6;
        this._shakeTimer = CONFIG.SHAKE_DURATION * 0.4;
        this._shakeMag   = CONFIG.SHAKE_MAGNITUDE * 0.5;
        this.audioManager.playDamage();
        this.particles.spawnExplosion(proj.x, proj.y, '#ff4400', 5);
      }
    }
  }

  _checkPowerUpCollections() {
    const p = this.player, pw = p.hw * 1.3, ph = p.hh * 1.3;
    for (const pu of this.powerUps) {
      if (pu.dead) continue;
      if (!aabbOverlap(pu.x, pu.y, pu.hw, pu.hh, p.x, p.y, pw, ph)) continue;
      pu.dead = true;
      this.audioManager.playPowerUp();
      const color = { RAPID_FIRE:'#ffb300', SHIELD:'#00f5ff', TRIPLE_SHOT:'#00ff88', HEALTH_PACK:'#ff5599' }[pu.type] || '#ffffff';
      this.particles.spawnExplosion(pu.x, pu.y, color, 8);

      if (pu.type === 'HEALTH_PACK') {
        p.health = Math.min(CONFIG.PLAYER_HEALTH, p.health + CONFIG.POWERUP_HEAL);
        this.popups.push(new ScorePopup(pu.x, pu.y, `+${CONFIG.POWERUP_HEAL} HP`));
      } else {
        this.activePowerUps[pu.type] = CONFIG.POWERUP_DURATION;
        const labels = { RAPID_FIRE:'RAPID FIRE', SHIELD:'SHIELD', TRIPLE_SHOT:'TRIPLE SHOT' };
        this.popups.push(new ScorePopup(pu.x, pu.y, labels[pu.type] || pu.type));
      }
    }
  }

  _onEnemyKilled(enemy) {
    if (this.comboTimer > 0) {
      this.combo = Math.min(this.combo + 1, CONFIG.COMBO_MAX);
    } else {
      this.combo = 1;
    }
    this.comboTimer = CONFIG.COMBO_WINDOW;

    const pts = enemy.points * this.combo;
    this.score += pts;

    // High score persistence check
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      this._isNewHiScore = true;
      this._saveHiScore(this.hiScore);
    }

    this.killCount++;

    const popupTxt = this.combo > 1 ? `+${pts} (${this.combo}✕)` : `+${pts}`;
    this.popups.push(new ScorePopup(enemy.x, enemy.y, popupTxt));

    const eColors = { Drone:'#ff44ff', ZigzagFighter:'#ffaa00', Asteroid:'#ff6600', BossEnemy:'#ff0040' };
    const eColor = eColors[enemy.constructor.name] || '#ffffff';
    const eCnt = enemy instanceof BossEnemy ? CONFIG.PARTICLE_EXPLOSION_COUNT_BOSS
               : enemy instanceof Asteroid  ? CONFIG.PARTICLE_EXPLOSION_COUNT_LARGE
               : CONFIG.PARTICLE_EXPLOSION_COUNT;
    this.particles.spawnExplosion(enemy.x, enemy.y, eColor, eCnt);
    this.audioManager.playExplosion(enemy instanceof BossEnemy || (enemy instanceof Asteroid && !enemy.isShard));

    if (enemy instanceof Asteroid && !enemy.isShard) {
      for (let i = 0; i < CONFIG.ASTEROID_SHARDS; i++) {
        this._newEnemyBuffer.push(new Asteroid(
          enemy.x + rnd(-enemy.size*0.5, enemy.size*0.5),
          enemy.y + rnd(-enemy.size*0.5, enemy.size*0.5),
          true
        ));
      }
    }

    if (enemy instanceof BossEnemy) {
      ['RAPID_FIRE', 'SHIELD'].forEach((t, i) => {
        this._newPowerUpBuffer.push(new PowerUp(enemy.x + (i*2 - 1)*35, enemy.y + 20, t));
      });
    } else if (Math.random() < CONFIG.POWERUP_DROP_CHANCE) {
      const t = CONFIG.POWERUP_TYPES[Math.floor(Math.random() * CONFIG.POWERUP_TYPES.length)];
      this._newPowerUpBuffer.push(new PowerUp(enemy.x, enemy.y, t));
    }
  }

  // ── Draw ──────────────────────────────────────────────────
  _draw() {
    const ctx = this.ctx, W = CONFIG.CANVAS_WIDTH, H = CONFIG.CANVAS_HEIGHT;

    const shaking = this._shakeTimer > 0;
    if (shaking) {
      const mag = this._shakeMag * (this._shakeTimer / CONFIG.SHAKE_DURATION);
      ctx.save(); ctx.translate(rnd(-mag, mag), rnd(-mag, mag));
    }

    ctx.fillStyle = this._bgGrad; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

    this.starfield.draw(ctx, this.time);
    this.enemyProjectiles.forEach(p => p.draw(ctx));
    this.enemies.forEach(e => e.draw(ctx));
    this.projectiles.forEach(p => p.draw(ctx));

    if (this.state !== GameState.GAME_OVER) {
      this.player.draw(ctx, this.activePowerUps);
    }

    this.powerUps.forEach(p => p.draw(ctx));
    this.particles.draw(ctx);
    this.popups.forEach(p => p.draw(ctx));

    if (this.waveBanner) this.waveBanner.draw(ctx, W, H);

    this._drawCanvasHUD(ctx, W, H);
    this._drawVignette(ctx, W, H);

    if (this._hitFlash > 0) {
      ctx.fillStyle = `rgba(255,0,0,${(this._hitFlash/CONFIG.HIT_FLASH_DURATION)*0.36})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (shaking) ctx.restore();
  }

  _drawCanvasHUD(ctx, W, H) {
    if (this.combo > 1 && this.state === GameState.PLAYING) {
      const fade = this.comboTimer < 0.5 ? this.comboTimer / 0.5 : 1;
      ctx.save();
      ctx.globalAlpha   = fade;
      ctx.textAlign     = 'center';
      ctx.textBaseline  = 'middle';
      ctx.font          = `bold 20px Orbitron, sans-serif`;
      ctx.shadowColor   = '#ffb300';
      ctx.shadowBlur    = 16;
      ctx.fillStyle     = '#ffe066';
      ctx.fillText(`${this.combo}✕  COMBO!`, W/2, H - 45);
      ctx.restore();
    }
  }

  _drawVignette(ctx, W, H) {
    const g = ctx.createLinearGradient(0, H*0.7, 0, H);
    g.addColorStop(0,'rgba(255,0,255,0)'); g.addColorStop(1,'rgba(255,0,255,0.07)');
    ctx.fillStyle = g; ctx.fillRect(0, H*0.7, W, H*0.3);
    const v = ctx.createRadialGradient(W/2, H/2, H*0.3, W/2, H/2, Math.hypot(W, H)*0.55);
    v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,'rgba(0,0,0,0.5)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  // ── HUD ───────────────────────────────────────────────────
  _updateHUD() {
    const p = this.player, hp = Math.max(0, p.health);
    if (this.hudScore)     this.hudScore.textContent     = String(this.score).padStart(6,'0');
    if (this.hudHiScore)   this.hudHiScore.textContent   = String(this.hiScore).padStart(6,'0');
    if (this.hudHealth)    this.hudHealth.textContent    = `${Math.round(hp)} / ${CONFIG.PLAYER_HEALTH}`;
    if (this.hudHealthBar) this.hudHealthBar.style.width = `${(hp/CONFIG.PLAYER_HEALTH)*100}%`;
    if (this.hudWave)      this.hudWave.textContent      = String(this.waveManager.waveNum).padStart(2,'0');
    this._updatePowerUpHUD();
    this._updateMuteBtn();
  }

  _updatePowerUpHUD() {
    if (!this.hudPowerups) return;
    this.hudPowerups.innerHTML = '';
    const defs = {
      RAPID_FIRE:  { label:'⚡', color:'#ffb300' },
      SHIELD:      { label:'🛡', color:'#00f5ff' },
      TRIPLE_SHOT: { label:'⟨⟩', color:'#00ff88' },
    };
    for (const [key, def] of Object.entries(defs)) {
      const rem = this.activePowerUps[key];
      if (rem <= 0) continue;
      const pct = (rem / CONFIG.POWERUP_DURATION) * 100;
      const el = document.createElement('div');
      el.className = 'powerup-hud-item';
      el.innerHTML = `
        <span style="font-size:12px;line-height:1">${def.label}</span>
        <div style="width:34px;height:4px;border-radius:2px;background:rgba(255,255,255,0.1)">
          <div style="width:${pct}%;height:100%;border-radius:2px;background:${def.color};box-shadow:0 0 6px ${def.color};transition:width 0.1s"></div>
        </div>`;
      this.hudPowerups.appendChild(el);
    }
  }

  _updateMuteBtn() {
    if (this.hudMute) this.hudMute.textContent = this.audioManager.muted ? '🔇' : '🔊';
  }

  _updateGameOverScreen() {
    if (this.goScore)   this.goScore.textContent   = String(this.score).padStart(6,'0');
    if (this.goHiscore) this.goHiscore.textContent  = String(this.hiScore).padStart(6,'0');
    if (this.goWave)    this.goWave.textContent      = String(this.waveManager.waveNum);
    if (this.goKills)   this.goKills.textContent     = String(this.killCount);
    if (this.startHiscore) this.startHiscore.textContent = String(this.hiScore).padStart(6,'0');

    // New high score celebratory badge
    if (this.goNewHiscore) {
      if (this._isNewHiScore) {
        this.goNewHiscore.classList.remove('hidden');
      } else {
        this.goNewHiscore.classList.add('hidden');
      }
    }
  }
}

// ── Bootstrap ─────────────────────────────────────────────────
function bootstrapGame() {
  if (!window._game) {
    try {
      window._game = new Game();
    } catch (err) {
      console.error('Failed to initialize Space Defender:', err);
    }
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootstrapGame);
} else {
  bootstrapGame();
}
