import { isPointInCone } from './physics.js';

export class PredatorEyeCluster {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.scale = config.scale || 1;
    this.mode = config.mode || 'ambient'; // 'ambient' | 'cyclic'
    this.cyclePeriod = config.cyclePeriod || 7.5;
    this.activeRatio = config.activeRatio || 0.42; // fraction of cycle eyes are open
    this.phaseOffset = config.phaseOffset || 0;

    // Optional gaze zone (Levels 3 & 4)
    this.hasGazeCone = Boolean(config.hasGazeCone);
    this.gazeBaseAngle = config.gazeAngle !== undefined ? config.gazeAngle : Math.PI * 0.5;
    this.gazeSweep = config.gazeSweep || 0.35;
    this.gazeFov = config.gazeFov || 0.32;
    this.gazeRange = config.gazeRange || 260;

    this.openness = 0.15; // 0 = camouflaged closed, 1 = wide alert
    this.state = 'dormant'; // 'dormant' | 'warning' | 'active'
    this.lookAngle = this.gazeBaseAngle;
    this.currentGazeAngle = this.gazeBaseAngle;
    this.alertIntensity = 0;
  }

  update(dt, time, dangerRatio, focusTarget) {
    if (this.mode === 'cyclic') {
      const cyclePos = ((time + this.phaseOffset) % this.cyclePeriod) / this.cyclePeriod;
      const warnStart = 1 - this.activeRatio - 0.16;
      const activeStart = 1 - this.activeRatio;

      if (cyclePos >= activeStart) {
        this.state = 'active';
        this.openness = Math.min(1, this.openness + dt * 4.5);
      } else if (cyclePos >= warnStart) {
        this.state = 'warning';
        this.openness = Math.min(0.45, Math.max(0.2, this.openness + dt * 1.5));
      } else {
        this.state = 'dormant';
        this.openness = Math.max(0.08, this.openness - dt * 3.2);
      }
    } else {
      // Ambient eyes gradually open wider as danger rises
      this.openness = 0.14 + dangerRatio * 0.86;
      this.state = dangerRatio > 0.65 ? 'active' : (dangerRatio > 0.35 ? 'warning' : 'dormant');
    }

    if (focusTarget) {
      this.lookAngle = Math.atan2(focusTarget.y - this.y, focusTarget.x - this.x);
    }
    this.currentGazeAngle = this.gazeBaseAngle + Math.sin(time * 1.15 + this.phaseOffset) * this.gazeSweep;
    this.alertIntensity = this.state === 'active' ? 1 : (this.state === 'warning' ? 0.45 : dangerRatio * 0.4);
  }

  isTargetInGaze(px, py) {
    if (!this.hasGazeCone || this.state !== 'active' || this.openness < 0.6) return false;
    return isPointInCone(px, py, this.x, this.y, this.currentGazeAngle, this.gazeFov, this.gazeRange);
  }

  draw(ctx, time, dangerRatio) {
    const s = this.scale;
    ctx.save();

    // Camouflage foliage shroud behind eyes
    ctx.fillStyle = '#071c15';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, 44 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gaze cone when active in Levels 3-4
    if (this.hasGazeCone && (this.state === 'active' || this.state === 'warning')) {
      const coneAlpha = this.state === 'active' ? 0.19 : 0.07;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.arc(
        this.x,
        this.y,
        this.gazeRange,
        this.currentGazeAngle - this.gazeFov,
        this.currentGazeAngle + this.gazeFov
      );
      ctx.closePath();
      const gGrad = ctx.createRadialGradient(this.x, this.y, 12, this.x, this.y, this.gazeRange);
      gGrad.addColorStop(0, `rgba(255, 59, 92, ${coneAlpha * 1.6})`);
      gGrad.addColorStop(1, 'rgba(255, 59, 92, 0)');
      ctx.fillStyle = gGrad;
      ctx.fill();
    }

    // Draw pair of predator eyes
    const eyeOffsets = [-15 * s, 15 * s];
    const openH = Math.max(1.5, this.openness * 10 * s);
    const irisColor = this.state === 'active'
      ? '#ff3b5c'
      : (this.state === 'warning' ? '#ffb703' : (dangerRatio > 0.5 ? '#ff7b00' : '#4ade80'));

    for (const ox of eyeOffsets) {
      const ex = this.x + ox;
      const ey = this.y;

      // Eye glow
      if (this.openness > 0.22) {
        ctx.beginPath();
        ctx.arc(ex, ey, 14 * s, 0, Math.PI * 2);
        ctx.fillStyle = this.state === 'active'
          ? `rgba(255, 59, 92, ${0.22 + 0.14 * Math.sin(time * 9)})`
          : 'rgba(255, 183, 3, 0.14)';
        ctx.fill();
      }

      // Almond eyelid outline
      ctx.beginPath();
      ctx.moveTo(ex - 11 * s, ey);
      ctx.quadraticCurveTo(ex, ey - openH, ex + 11 * s, ey);
      ctx.quadraticCurveTo(ex, ey + openH, ex - 11 * s, ey);
      ctx.closePath();
      ctx.fillStyle = irisColor;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#04100c';
      ctx.stroke();

      // Tracking vertical slit pupil
      if (this.openness > 0.25) {
        const px = ex + Math.cos(this.lookAngle) * 2.5 * s;
        const py = ey + Math.sin(this.lookAngle) * 1.5 * s;
        ctx.beginPath();
        ctx.ellipse(px, py, 1.8 * s, Math.max(2, openH * 0.72), 0, 0, Math.PI * 2);
        ctx.fillStyle = '#040908';
        ctx.fill();
      }
    }

    // State tag for cyclic predator eyes so timing feels fair & readable
    if (this.mode === 'cyclic') {
      ctx.font = '800 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = this.state === 'active'
        ? '#ff8fa3'
        : (this.state === 'warning' ? '#ffd166' : 'rgba(134, 239, 172, 0.75)');
      const label = this.state === 'active' ? 'WATCHING!' : (this.state === 'warning' ? 'AWAKENING...' : 'DORMANT');
      ctx.fillText(label, this.x, this.y + 26 * s);
    }

    ctx.restore();
  }
}
