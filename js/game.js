import { LEVELS } from './levels.js';
import { Micrometer } from './micrometer.js';
import { ChromaticBridge } from './bridges.js';
import { Marble } from './marble.js';
import { PredatorEyeCluster } from './predator.js';
import { CHARGE_TYPES, drawChromaticRailLabels, drawChromaticRails, validateNodeNetwork } from './nodes.js';
import { clamp, dist, resolveCircleSegment } from './physics.js';

export const STAGE_W = 1200;
export const STAGE_H = 720;

export class PigmentShiftGame {
  constructor(canvas, profile, sound, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.profile = profile;
    this.sound = sound;
    this.ui = ui;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'victory' | 'gameover'
    this.currentLevelIndex = 0;
    this.level = null;

    this.dials = [];
    this.bridges = [];
    this.rails = [];
    this.platforms = [];
    this.obstacles = [];
    this.marbles = [];
    this.goals = [];
    this.predators = [];
    this.particles = [];
    this.spores = this.createBackgroundSpores(46);
    this.bgVines = this.createBackgroundVines();

    this.time = 0;
    this.levelElapsed = 0;
    this.timeRemaining = 0;
    this.danger = 0;
    this.peakDanger = 0;
    this.score = 0;
    this.marblesReleased = false;
    this.safeShiftsRemaining = null;
    this.lastShiftActive = false;
    this.nodeValidation = { valid: true, conflicts: [], activeLinks: [] };

    this.activeDragDial = null;
    this.lastFrameTime = performance.now();
    this.rafId = null;
    this.infoBannerTimer = 0;

    this.bindCanvasEvents();
    this.bindKeyboardEvents();
  }

  createBackgroundSpores(count) {
    const palette = ['#00f5d4', '#ffb703', '#ff3d9a', '#a855f7', '#4ade80'];
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * STAGE_W,
        y: Math.random() * STAGE_H,
        r: 1.5 + Math.random() * 3.2,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2
      });
    }
    return arr;
  }

  createBackgroundVines() {
    const vines = [];
    for (let i = 0; i < 11; i++) {
      vines.push({
        x: 70 + i * 110 + (i % 2) * 24,
        len: 150 + (i % 3) * 95,
        thickness: 4 + (i % 3) * 2,
        phase: i * 0.9,
        hue: i % 2 === 0 ? '#0d3b2e' : '#134a39'
      });
    }
    return vines;
  }

  startLoop() {
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  getStageCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = STAGE_W / rect.width;
    const scaleY = STAGE_H / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  bindCanvasEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing') return;
      this.sound.ensureContext();
      const pt = this.getStageCoords(e.clientX, e.clientY);

      // Check dials
      for (let i = 0; i < this.dials.length; i++) {
        if (this.dials[i].containsPoint(pt.x, pt.y)) {
          this.selectDial(i);
          this.activeDragDial = this.dials[i];
          this.activeDragDial.beginDrag(pt.x, pt.y);
          this.canvas.setPointerCapture(e.pointerId);
          this.consumeSafeShiftIfNeeded();
          return;
        }
      }

      // Clicking near a marble dispenser before launch releases marbles
      if (!this.marblesReleased) {
        for (const m of this.marbles) {
          if (dist(pt.x, pt.y, m.spawnX, m.spawnY) < 42) {
            this.releaseOrPulse();
            return;
          }
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.state !== 'playing' || !this.activeDragDial) return;
      const pt = this.getStageCoords(e.clientX, e.clientY);
      const moved = this.activeDragDial.dragTo(pt.x, pt.y, this.profile.data.settings.sensitivity);
      if (moved > 0.005) {
        this.sound.playDialTick(this.activeDragDial.getNormalized());
        this.applyDialMovementPenalty(moved);
      }
    });

    const releaseDrag = () => {
      if (this.activeDragDial) {
        this.activeDragDial.endDrag();
        this.activeDragDial = null;
      }
    };
    this.canvas.addEventListener('pointerup', releaseDrag);
    this.canvas.addEventListener('pointercancel', releaseDrag);
  }

  bindKeyboardEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;

      if (code === 'KeyM') {
        this.ui.toggleMute();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (this.state === 'playing' || this.state === 'paused') {
          this.togglePause();
        }
        return;
      }

      if (code === 'KeyR' && (this.state === 'playing' || this.state === 'paused' || this.state === 'gameover')) {
        this.restartLevel();
        return;
      }

      if (this.state !== 'playing') return;

      if (code === 'KeyA') this.profile.keys.a = true;
      if (code === 'KeyD') this.profile.keys.d = true;
      if (code === 'ArrowLeft') {
        e.preventDefault();
        if (this.dials.length > 1) {
          this.selectDial((this.profile.selectedDialIndex - 1 + this.dials.length) % this.dials.length);
        } else {
          this.profile.keys.left = true;
        }
      }
      if (code === 'ArrowRight') {
        e.preventDefault();
        if (this.dials.length > 1) {
          this.selectDial((this.profile.selectedDialIndex + 1) % this.dials.length);
        } else {
          this.profile.keys.right = true;
        }
      }
      if (code === 'Tab' && this.dials.length > 1) {
        e.preventDefault();
        this.selectDial((this.profile.selectedDialIndex + 1) % this.dials.length);
      }
      if (code === 'ArrowUp') {
        e.preventDefault();
        this.profile.keys.up = true;
      }
      if (code === 'ArrowDown') {
        e.preventDefault();
        this.profile.keys.down = true;
      }
      if (code === 'Space') {
        e.preventDefault();
        this.releaseOrPulse();
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyA') this.profile.keys.a = false;
      if (code === 'KeyD') this.profile.keys.d = false;
      if (code === 'ArrowLeft') this.profile.keys.left = false;
      if (code === 'ArrowRight') this.profile.keys.right = false;
      if (code === 'ArrowUp') this.profile.keys.up = false;
      if (code === 'ArrowDown') this.profile.keys.down = false;
      this.lastShiftActive = false;
    });
  }

  selectDial(idx) {
    if (idx < 0 || idx >= this.dials.length) return;
    this.profile.selectedDialIndex = idx;
    this.ui.renderDialSelector(this.dials, idx);
  }

  loadLevel(levelId) {
    const idx = LEVELS.findIndex((l) => l.id === levelId);
    this.currentLevelIndex = idx >= 0 ? idx : 0;
    const cfg = LEVELS[this.currentLevelIndex];
    this.level = cfg;

    this.dials = cfg.dials.map((d) => new Micrometer(d));
    this.bridges = cfg.bridges.map((b) => new ChromaticBridge(b));
    this.rails = cfg.rails.map((r) => ({ ...r, hasConflict: false, conflictCharge: null }));
    this.platforms = cfg.platforms.map((p) => ({ ...p }));
    this.obstacles = (cfg.obstacles || []).map((o) => ({
      ...o,
      baseX: o.x,
      baseY: o.y
    }));
    this.marbles = cfg.marbles.map((m) => new Marble(m));
    this.goals = cfg.goals.map((g) => ({ ...g }));
    this.predators = cfg.predators.map((p) => new PredatorEyeCluster(p));

    this.particles = [];
    this.profile.selectedDialIndex = 0;
    this.levelElapsed = 0;
    this.timeRemaining = cfg.timeLimit;
    this.danger = 0;
    this.peakDanger = 0;
    this.score = 0;
    this.marblesReleased = false;
    this.safeShiftsRemaining = cfg.safeShiftsLimit;
    this.lastShiftActive = false;
    this.activeDragDial = null;

    // Initial bridge sync & validation
    this.syncBridges(0.016);
    this.nodeValidation = validateNodeNetwork(this.rails, this.bridges);

    this.state = 'playing';
    this.sound.startAmbience();
    this.ui.showScreen(null);
    this.ui.setGameplayVisible(true);
    this.ui.setupLevelHUD(cfg, this.dials, this.marbles);
    this.ui.showBanner(null);
  }

  restartLevel() {
    if (!this.level) return;
    this.loadLevel(this.level.id);
  }

  playNextLevel() {
    const next = LEVELS[this.currentLevelIndex + 1];
    if (next) {
      this.loadLevel(next.id);
    } else {
      this.goToMainMenu();
    }
  }

  goToMainMenu() {
    this.state = 'menu';
    this.sound.setMarbleRollSpeed(0);
    this.ui.setGameplayVisible(false);
    this.ui.showScreen('menu');
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.sound.setMarbleRollSpeed(0);
      this.ui.showScreen('pause');
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.ui.showScreen(null);
    }
  }

  releaseOrPulse() {
    if (this.state !== 'playing') return;
    this.sound.ensureContext();
    if (!this.marblesReleased) {
      this.marblesReleased = true;
      for (const m of this.marbles) {
        m.release();
      }
      this.sound.playBridgeActivate();
      this.ui.updateLaunchButton(true);
      this.showInfoBanner('Marbles launched! Adjust micrometers dynamically to guide each one.', 2.6);
    } else {
      const dial = this.dials[this.profile.selectedDialIndex];
      if (dial) {
        dial.triggerPulse();
        this.sound.playBridgeActivate();
        this.spawnBurst(dial.x, dial.y, dial.accentColor, 14);
      }
    }
  }

  showInfoBanner(msg, duration = 2.2) {
    this.infoBannerTimer = duration;
    this.ui.showBanner(msg, true);
  }

  consumeSafeShiftIfNeeded() {
    if (this.safeShiftsRemaining === null || this.safeShiftsRemaining === undefined) return;
    if (this.safeShiftsRemaining > 0) {
      this.safeShiftsRemaining -= 1;
    } else {
      this.danger = Math.min(100, this.danger + 7.5);
      this.sound.playWarning();
      this.showInfoBanner('⚠ Out of Safe Shifts! Predator alert rising!', 2.0);
    }
  }

  applyDialMovementPenalty(deltaAmount) {
    const watching = this.predators.some((p) => p.state === 'active');
    if (watching) {
      this.danger = Math.min(100, this.danger + deltaAmount * this.level.moveDangerMultiplier * 3.2);
    }
  }

  syncBridges(dt) {
    const dialMap = new Map(this.dials.map((d) => [d.id, d]));
    for (const b of this.bridges) {
      const d = dialMap.get(b.dialId);
      b.updateFromDial(d ? d.value : 0, dt, this.time);
    }
  }

  spawnBurst(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85
      });
    }
  }

  update(dt) {
    this.time += dt;

    // Ambient spores always drift gracefully
    for (const s of this.spores) {
      s.x += (s.vx + Math.sin(this.time + s.phase) * 8) * dt;
      s.y += s.vy * dt;
      if (s.y < -10) {
        s.y = STAGE_H + 10;
        s.x = Math.random() * STAGE_W;
      }
      if (s.x < -10) s.x = STAGE_W + 10;
      if (s.x > STAGE_W + 10) s.x = -10;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.state !== 'playing') return;

    this.levelElapsed += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.infoBannerTimer > 0) {
      this.infoBannerTimer = Math.max(0, this.infoBannerTimer - dt);
    }

    // 1. Handle Keyboard & Dock Rotation on Selected Dial
    const selectedDial = this.dials[this.profile.selectedDialIndex];
    let keyDir = 0;
    if (this.profile.keys.a || this.profile.keys.left || this.profile.keys.down) keyDir -= 1;
    if (this.profile.keys.d || this.profile.keys.right || this.profile.keys.up) keyDir += 1;
    if (this.ui.holdDir !== 0) keyDir = this.ui.holdDir;

    if (selectedDial && keyDir !== 0) {
      if (!this.lastShiftActive) {
        this.lastShiftActive = true;
        this.consumeSafeShiftIfNeeded();
      }
      const sens = this.profile.data.settings.sensitivity;
      const moved = selectedDial.nudge(keyDir * dt * 1.15 * sens);
      if (moved > 0.002) {
        this.sound.playDialTick(selectedDial.getNormalized());
        this.applyDialMovementPenalty(moved);
      }
    }

    for (const d of this.dials) {
      d.update(dt);
    }

    // 2. Update Moving Camouflage Obstacles
    for (const obs of this.obstacles) {
      const offset = Math.sin(this.time * obs.freq + obs.phase) * obs.amp;
      if (obs.axis === 'x') {
        obs.x = obs.baseX + offset;
      } else {
        obs.y = obs.baseY + offset;
      }
    }

    // 3. Update Bridges & Validate Energy Nodes
    this.syncBridges(dt);
    this.nodeValidation = validateNodeNetwork(this.rails, this.bridges);

    const conflictedBridgeIds = new Set();
    for (const c of this.nodeValidation.conflicts) {
      for (const e of c.entries) {
        if (e.bridgeId) conflictedBridgeIds.add(e.bridgeId);
      }
    }
    for (const b of this.bridges) {
      b.destabilized = conflictedBridgeIds.has(b.id);
    }

    if (!this.nodeValidation.valid) {
      this.danger += dt * 9.5;
      this.sound.playWarning();
      const firstConflict = this.nodeValidation.conflicts[0];
      const ch = CHARGE_TYPES[firstConflict.charge];
      this.ui.showBanner(`⚡ SHORT CIRCUIT: Two ${ch.label} (${ch.symbol}) nodes on the same rail!`, false);
    } else if (this.infoBannerTimer <= 0) {
      this.ui.showBanner(null);
    }

    // 4. Sub-stepped Marble Physics
    const subSteps = 4;
    const subDt = dt / subSteps;
    let maxSpeed = 0;

    for (let s = 0; s < subSteps; s++) {
      for (const m of this.marbles) {
        m.integrate(subDt, 540);
        if (!m.released || m.reachedGoal || m.respawnTimer > 0) continue;

        // Collide with static jungle platforms
        for (const plat of this.platforms) {
          const hit = resolveCircleSegment(m, plat, subDt);
          if (hit && hit.impactSpeed > 75) {
            this.sound.playBounce(hit.impactSpeed / 300);
          }
        }

        // Collide with calibrated bridges (destabilized bridges flicker out!)
        for (const b of this.bridges) {
          if (b.destabilized) continue;
          const hit = resolveCircleSegment(m, b.getCollisionSegment(), subDt);
          if (hit && hit.impactSpeed > 85) {
            this.sound.playBounce(hit.impactSpeed / 300);
          }
        }

        // Collide with moving camouflage obstacles
        for (const obs of this.obstacles) {
          const dx = m.x - obs.x;
          const dy = m.y - obs.y;
          const d = Math.hypot(dx, dy);
          const minDist = m.r + obs.r;
          if (d < minDist && d > 1e-4) {
            const nx = dx / d;
            const ny = dy / d;
            m.x = obs.x + nx * minDist;
            m.y = obs.y + ny * minDist;
            const vn = m.vx * nx + m.vy * ny;
            if (vn < 0) {
              m.vx -= 1.65 * vn * nx;
              m.vy -= 1.65 * vn * ny;
              this.sound.playBounce(0.75);
              this.spawnBurst(m.x, m.y, '#ff5c7c', 8);
            }
          }
        }
      }
    }

    // 5. Check Marble Trails, Abyss Fall, Gaze Zones & Goals
    for (const m of this.marbles) {
      if (m.released && !m.reachedGoal && m.respawnTimer <= 0) {
        m.updateTrail();
        maxSpeed = Math.max(maxSpeed, Math.hypot(m.vx, m.vy));

        // Check predator gaze cone exposure
        for (const p of this.predators) {
          if (p.isTargetInGaze(m.x, m.y)) {
            this.danger += dt * 7.5;
          }
        }

        // Check goal capture
        for (const g of this.goals) {
          const matchesTarget = !m.targetGoalId || m.targetGoalId === g.id;
          if (matchesTarget && dist(m.x, m.y, g.x, g.y) <= g.r + m.r * 0.45) {
            m.reachedGoal = true;
            m.vx = 0;
            m.vy = 0;
            this.score += 500;
            this.danger = Math.max(0, this.danger - 8);
            this.sound.playGoalReached();
            const ch = CHARGE_TYPES[m.charge] || CHARGE_TYPES.cyan;
            this.spawnBurst(g.x, g.y, ch.color, 26);
            this.showInfoBanner(`✨ ${ch.label} Marble reached ${g.label}!`, 2.0);
            break;
          }
        }

        // Abyss fall -> respawn cleanly with mild danger penalty
        if (m.y > STAGE_H + 45 || m.x < -50 || m.x > STAGE_W + 50) {
          m.resetToSpawn();
          this.danger += 9;
          this.sound.playWarning();
          this.showInfoBanner('Marble slipped into the canopy! Respawning at dispenser...', 1.8);
        }
      }
    }

    this.sound.setMarbleRollSpeed(maxSpeed);

    // 6. Update Predator Eyes & Ambient Danger
    const focusMarble = this.marbles.find((m) => m.released && !m.reachedGoal) || this.marbles[0];
    this.danger += this.level.ambientDangerRate * dt;
    this.danger = clamp(this.danger, 0, 100);
    this.peakDanger = Math.max(this.peakDanger, this.danger);

    const dangerRatio = this.danger / 100;
    for (const p of this.predators) {
      p.update(dt, this.time, dangerRatio, focusMarble);
    }

    // Live score preview
    const deliveredCount = this.marbles.filter((m) => m.reachedGoal).length;
    const liveScore = deliveredCount * 500 + Math.round(this.timeRemaining * 8) + Math.round((100 - this.danger) * 5);
    this.score = Math.max(0, liveScore);

    this.ui.updateHUD(this.score, this.timeRemaining, this.danger, this.marbles, this.safeShiftsRemaining);

    // 7. Win / Lose Checks
    if (this.marbles.every((m) => m.reachedGoal)) {
      this.handleVictory();
      return;
    }

    if (this.danger >= 100) {
      this.handleGameOver('Camouflaged predator eyes reached 100% alert and ambushed the network!');
      return;
    }

    if (this.timeRemaining <= 0) {
      this.handleGameOver('Time expired before all chromatic marbles reached their ports!');
    }
  }

  handleVictory() {
    this.state = 'victory';
    this.sound.setMarbleRollSpeed(0);
    this.sound.playVictory();

    const finalScore =
      this.marbles.length * 500 +
      Math.round(this.timeRemaining * 12) +
      Math.round((100 - this.peakDanger) * 8) +
      (this.safeShiftsRemaining ? this.safeShiftsRemaining * 25 : 0);

    this.score = finalScore;
    this.profile.recordLevelCompletion(this.level.id, finalScore, this.levelElapsed, LEVELS.length);

    const hasNext = this.currentLevelIndex < LEVELS.length - 1;
    this.ui.showVictory(this.level, finalScore, this.levelElapsed, this.peakDanger, hasNext);
  }

  handleGameOver(reason) {
    this.state = 'gameover';
    this.sound.setMarbleRollSpeed(0);
    this.sound.playGameOver();
    this.ui.showGameOver(reason);
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);

    // 1. Rich Chromatic Jungle Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    bg.addColorStop(0, '#04120e');
    bg.addColorStop(0.55, '#08231b');
    bg.addColorStop(1, '#04100c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Subtle radial jungle mist glow
    const mist = ctx.createRadialGradient(STAGE_W * 0.5, STAGE_H * 0.42, 40, STAGE_W * 0.5, STAGE_H * 0.45, 580);
    mist.addColorStop(0, 'rgba(0, 245, 212, 0.08)');
    mist.addColorStop(0.6, 'rgba(168, 85, 247, 0.04)');
    mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Swaying canopy vines in background
    for (const v of this.bgVines) {
      const sway = Math.sin(this.time * 0.9 + v.phase) * 18;
      ctx.beginPath();
      ctx.moveTo(v.x, 0);
      ctx.quadraticCurveTo(v.x + sway * 0.6, v.len * 0.5, v.x + sway, v.len);
      ctx.strokeStyle = v.hue;
      ctx.lineWidth = v.thickness;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Tiny bioluminescent leaves along vine
      for (let t = 0.35; t <= 0.9; t += 0.28) {
        const lx = v.x + sway * t;
        const ly = v.len * t;
        ctx.beginPath();
        ctx.ellipse(lx + 7, ly, 7, 3.2, 0.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20, 95, 70, 0.55)';
        ctx.fill();
      }
    }

    // Bioluminescent spores
    for (const s of this.spores) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(this.time * 2 + s.phase);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!this.level) return;

    // 2. Predator Eyes (nested in canopy foliage)
    const dangerRatio = this.danger / 100;
    for (const p of this.predators) {
      p.draw(ctx, this.time, dangerRatio);
    }

    // 3. Mechanical Vine Connections from Dials to Bridges
    const dialMap = new Map(this.dials.map((d) => [d.id, d]));
    for (const b of this.bridges) {
      b.drawVineConnection(ctx, dialMap.get(b.dialId), this.time);
    }

    // 4. Chromatic Rails & Node Conflict Arcs
    drawChromaticRails(ctx, this.rails, this.nodeValidation.conflicts, this.time);

    // 5. Static Jungle Stone Platforms
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.platforms) {
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.lineTo(p.x2, p.y2);
      ctx.lineWidth = p.halfThick * 2;
      ctx.strokeStyle = '#183d33';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.lineTo(p.x2, p.y2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#3ca889';
      ctx.stroke();
    }
    ctx.restore();

    // 6. Destination Chromatic Ports
    for (const g of this.goals) {
      const ch = CHARGE_TYPES[g.charge] || CHARGE_TYPES.cyan;
      const pulse = 1 + 0.08 * Math.sin(this.time * 4);
      ctx.save();
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r * pulse, 0, Math.PI * 2);
      ctx.fillStyle = ch.glow;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = '#051914';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ch.color;
      ctx.stroke();

      ctx.fillStyle = ch.core;
      ctx.font = '800 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch.symbol, g.x, g.y);

      ctx.fillStyle = ch.core;
      ctx.font = '800 11px "Segoe UI", sans-serif';
      ctx.fillText(g.label, g.x, g.y - g.r - 10);
      ctx.restore();
    }

    // 7. Calibrated Bridges
    const selectedDial = this.dials[this.profile.selectedDialIndex];
    for (const b of this.bridges) {
      b.draw(ctx, this.time, selectedDial && b.dialId === selectedDial.id);
    }

    // 7b. Rail labels rendered above platforms/bridges for crisp legibility
    drawChromaticRailLabels(ctx, this.rails);

    // 8. Moving Camouflage Obstacles (thorny chameleon pods)
    for (const obs of this.obstacles) {
      ctx.save();
      ctx.translate(obs.x, obs.y);
      ctx.rotate(this.time * 1.4);

      ctx.beginPath();
      ctx.arc(0, 0, obs.r + 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 59, 92, 0.18)';
      ctx.fill();

      // Thorny spikes
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.25) * (obs.r - 3), Math.sin(a - 0.25) * (obs.r - 3));
        ctx.lineTo(Math.cos(a) * (obs.r + 7), Math.sin(a) * (obs.r + 7));
        ctx.lineTo(Math.cos(a + 0.25) * (obs.r - 3), Math.sin(a + 0.25) * (obs.r - 3));
        ctx.closePath();
        ctx.fillStyle = '#ff5c7c';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(0, 0, obs.r - 2, 0, Math.PI * 2);
      ctx.fillStyle = '#24142b';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ff3d9a';
      ctx.stroke();
      ctx.restore();
    }

    // 9. Rolling Marbles
    for (const m of this.marbles) {
      m.draw(ctx, this.time);
    }

    // 10. Interactive Micrometer Dials
    const showGuides = this.profile.data.settings.showGuides;
    this.dials.forEach((d, idx) => {
      const dialConflict = this.bridges.some((b) => b.dialId === d.id && b.destabilized);
      d.draw(ctx, idx === this.profile.selectedDialIndex, showGuides, dialConflict, this.time);
    });

    // 11. Burst Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }
  }
}
