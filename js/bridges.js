import { drawEnergyNode } from './nodes.js';

export class ChromaticBridge {
  constructor(config) {
    this.id = config.id;
    this.dialId = config.dialId;
    this.type = config.type || 'rotate'; // 'rotate' | 'slide'
    this.baseX = config.x;
    this.baseY = config.y;
    this.length = config.length || 200;
    this.halfThick = config.halfThick || 9;
    this.baseAngle = config.baseAngle || 0; // radians
    this.angleRange = config.angleRange || 0.55; // radians per unit dial value
    this.slideX = config.slideX || 0;
    this.slideY = config.slideY || 0;
    this.ratio = config.ratio !== undefined ? config.ratio : 1; // +1 or -1
    this.color = config.color || '#00f5d4';
    this.boost = config.boost || 0;

    // Optional automatic mechanical drift/oscillation (Level 2+)
    this.oscAmp = config.oscAmp || 0;
    this.oscFreq = config.oscFreq || 1.2;
    this.oscPhase = config.oscPhase || 0;

    // Attached energy nodes: [{ pos: -1..1 (fraction of half-length), charge: 'cyan'|'amber'|... }]
    this.attachedNodes = config.nodes || [];

    // Live computed segment endpoints & velocities
    this.x = this.baseX;
    this.y = this.baseY;
    this.angle = this.baseAngle;
    this.x1 = this.baseX - this.length * 0.5;
    this.y1 = this.baseY;
    this.x2 = this.baseX + this.length * 0.5;
    this.y2 = this.baseY;
    this.vx = 0;
    this.vy = 0;
    this.angularVel = 0;
    this.destabilized = false;
  }

  updateFromDial(dialValue, dt, time) {
    const prevX = this.x;
    const prevY = this.y;
    const prevAngle = this.angle;

    const v = dialValue * this.ratio;
    const osc = this.oscAmp ? Math.sin(time * this.oscFreq + this.oscPhase) * this.oscAmp : 0;

    if (this.type === 'rotate') {
      this.x = this.baseX;
      this.y = this.baseY;
      this.angle = this.baseAngle + v * this.angleRange + osc;
    } else if (this.type === 'slide') {
      this.x = this.baseX + v * this.slideX + Math.cos(this.baseAngle) * osc * 20;
      this.y = this.baseY + v * this.slideY + osc * 22;
      this.angle = this.baseAngle;
    }

    const half = this.length * 0.5;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);

    this.x1 = this.x - cos * half;
    this.y1 = this.y - sin * half;
    this.x2 = this.x + cos * half;
    this.y2 = this.y + sin * half;

    if (dt > 1e-5) {
      this.vx = (this.x - prevX) / dt;
      this.vy = (this.y - prevY) / dt;
      this.angularVel = (this.angle - prevAngle) / dt;
    } else {
      this.vx = 0;
      this.vy = 0;
      this.angularVel = 0;
    }
  }

  getCollisionSegment() {
    return {
      x1: this.x1,
      y1: this.y1,
      x2: this.x2,
      y2: this.y2,
      halfThick: this.halfThick,
      vx: this.vx,
      vy: this.vy,
      angularVel: this.angularVel,
      pivotX: this.x,
      pivotY: this.y,
      boost: this.boost,
      friction: 0.992,
      restitution: 0.18
    };
  }

  getNodeWorldPositions() {
    const half = this.length * 0.5;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    return this.attachedNodes.map((n) => {
      const distFromCenter = n.pos * half;
      return {
        charge: n.charge,
        x: this.x + cos * distFromCenter,
        y: this.y + sin * distFromCenter,
        touchRadius: n.touchRadius || 34
      };
    });
  }

  drawVineConnection(ctx, dial, time) {
    if (!dial) return;
    ctx.save();
    const mx = (dial.x + this.x) * 0.5;
    const my = Math.max(dial.y, this.y) + 42;

    ctx.beginPath();
    ctx.moveTo(dial.x, dial.y);
    ctx.quadraticCurveTo(mx, my, this.x, this.y);
    ctx.strokeStyle = this.destabilized ? 'rgba(255, 59, 92, 0.32)' : 'rgba(24, 102, 76, 0.72)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Animated energy pulse flowing from dial to bridge
    ctx.setLineDash([10, 14]);
    ctx.lineDashOffset = -time * 55;
    ctx.beginPath();
    ctx.moveTo(dial.x, dial.y);
    ctx.quadraticCurveTo(mx, my, this.x, this.y);
    ctx.strokeStyle = this.destabilized ? '#ff5c7c' : dial.accentColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, time, isControlledBySelectedDial) {
    ctx.save();

    // If destabilized due to identical node conflict, flicker & show warning outline
    const flicker = this.destabilized ? (0.45 + 0.35 * Math.sin(time * 24)) : 1;
    ctx.globalAlpha = flicker;

    // Outer bridge glow
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x1, this.y1);
    ctx.lineTo(this.x2, this.y2);
    ctx.lineWidth = this.halfThick * 2 + 10;
    ctx.strokeStyle = this.destabilized
      ? 'rgba(255, 59, 92, 0.25)'
      : (isControlledBySelectedDial ? 'rgba(0, 245, 212, 0.22)' : 'rgba(0, 245, 212, 0.1)');
    ctx.stroke();

    // Main bridge body (mechanical brass & emerald deck)
    ctx.beginPath();
    ctx.moveTo(this.x1, this.y1);
    ctx.lineTo(this.x2, this.y2);
    ctx.lineWidth = this.halfThick * 2;
    ctx.strokeStyle = this.destabilized ? '#591625' : '#123b31';
    ctx.stroke();

    // Glowing deck surface inlay
    ctx.beginPath();
    ctx.moveTo(this.x1, this.y1);
    ctx.lineTo(this.x2, this.y2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = this.destabilized ? '#ff3b5c' : this.color;
    ctx.stroke();

    // Dashed warning pattern if destabilized
    if (this.destabilized) {
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(this.x1, this.y1);
      ctx.lineTo(this.x2, this.y2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffd1dc';
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Center mechanical pivot gear
    ctx.beginPath();
    ctx.arc(this.x, this.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#d49d42';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#241a0a';
    ctx.stroke();

    // Attached chromatic energy nodes
    for (const np of this.getNodeWorldPositions()) {
      drawEnergyNode(ctx, np.x, np.y, np.charge, 10, time, this.destabilized);
    }

    ctx.restore();
  }
}
