import { CHARGE_TYPES } from './nodes.js';
import { clamp } from './physics.js';

export class Marble {
  constructor(config) {
    this.id = config.id;
    this.spawnX = config.x;
    this.spawnY = config.y;
    this.x = config.x;
    this.y = config.y;
    this.r = config.r || 13;
    this.vx = config.vx || 0;
    this.vy = config.vy || 0;
    this.initialVx = config.vx || 0;
    this.initialVy = config.vy || 0;
    this.charge = config.charge || 'cyan';
    this.targetGoalId = config.targetGoalId || null; // null = any goal, or specific goal ID
    this.angle = 0;
    this.angVel = 0;

    this.released = false;
    this.reachedGoal = false;
    this.respawnTimer = 0;
    this.trail = [];
    this.goalAnim = 0;
  }

  release() {
    if (this.reachedGoal || this.released) return;
    this.released = true;
    this.vx = this.initialVx;
    this.vy = this.initialVy;
  }

  resetToSpawn() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.angVel = 0;
    this.trail = [];
    this.respawnTimer = 0.55;
    this.released = true;
  }

  updateTrail() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 14) {
      this.trail.shift();
    }
  }

  integrate(dt, gravity = 560) {
    if (this.reachedGoal) {
      this.goalAnim = Math.min(1, this.goalAnim + dt * 2.5);
      return;
    }
    if (!this.released) return;

    if (this.respawnTimer > 0) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.respawnTimer = 0;
        this.vx = this.initialVx;
        this.vy = this.initialVy;
      }
      return;
    }

    this.vy += gravity * dt;

    // Gentle air drag & speed cap so physics remains crisp and predictable
    this.vx *= Math.pow(0.996, dt * 60);
    this.vy *= Math.pow(0.998, dt * 60);
    this.vx = clamp(this.vx, -580, 580);
    this.vy = clamp(this.vy, -580, 580);

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.angVel * dt;
  }

  draw(ctx, time) {
    const ch = CHARGE_TYPES[this.charge] || CHARGE_TYPES.cyan;

    ctx.save();
    if (this.reachedGoal) {
      const s = 1 - this.goalAnim;
      if (s <= 0.02) {
        ctx.restore();
        return;
      }
      ctx.globalAlpha = s;
    }

    // Dispenser cradle halo before release
    if (!this.released) {
      ctx.beginPath();
      ctx.arc(this.spawnX, this.spawnY, this.r + 8 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = ch.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Respawning shimmer
    if (this.respawnTimer > 0) {
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time * 20);
    }

    // Motion trail
    if (this.released && this.trail.length > 1) {
      for (let i = 0; i < this.trail.length; i++) {
        const pt = this.trail[i];
        const frac = (i + 1) / this.trail.length;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, this.r * 0.55 * frac, 0, Math.PI * 2);
        ctx.fillStyle = ch.glow;
        ctx.globalAlpha = frac * 0.32;
        ctx.fill();
      }
      ctx.globalAlpha = this.respawnTimer > 0 ? 0.6 : 1;
    }

    // Marble drop shadow / glow
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r + 5, 0, Math.PI * 2);
    ctx.fillStyle = ch.glow;
    ctx.fill();

    // Marble sphere
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(
      this.x - this.r * 0.35,
      this.y - this.r * 0.35,
      1.5,
      this.x,
      this.y,
      this.r
    );
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.42, ch.color);
    grad.addColorStop(1, '#091f1a');
    ctx.fillStyle = grad;
    ctx.fill();

    // Rolling inner swirl lines
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.beginPath();
    ctx.arc(0, 0, this.r * 0.58, 0.2, Math.PI * 0.95);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Charge emblem
    ctx.fillStyle = '#03130f';
    ctx.font = '900 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.symbol, 0, 0.5);
    ctx.restore();

    ctx.restore();
  }
}
