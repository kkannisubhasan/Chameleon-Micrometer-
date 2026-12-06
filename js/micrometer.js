import { clamp } from './physics.js';

export class Micrometer {
  constructor(config) {
    this.id = config.id;
    this.label = config.label || 'DIAL';
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius || 54;
    this.minVal = config.minVal !== undefined ? config.minVal : -1;
    this.maxVal = config.maxVal !== undefined ? config.maxVal : 1;
    this.value = config.initialVal !== undefined ? config.initialVal : 0;
    this.targetValue = this.value;
    this.accentColor = config.accentColor || '#00f5d4';
    this.guideZones = config.guideZones || []; // Array of { min, max, label }
    this.isDragging = false;
    this.lastPointerAngle = 0;
    this.pulseTimer = 0;
    this.deltaThisFrame = 0;
  }

  getNormalized() {
    return (this.value - this.minVal) / (this.maxVal - this.minVal || 1);
  }

  getDialAngleRad() {
    // Maps [minVal..maxVal] across [-135deg .. +135deg]
    const norm = this.getNormalized();
    return (-0.75 * Math.PI) + norm * (1.5 * Math.PI);
  }

  isInGuideZone() {
    for (const z of this.guideZones) {
      if (this.value >= z.min && this.value <= z.max) return true;
    }
    return false;
  }

  nudge(delta) {
    const prev = this.targetValue;
    this.targetValue = clamp(this.targetValue + delta, this.minVal, this.maxVal);
    return Math.abs(this.targetValue - prev);
  }

  triggerPulse() {
    this.pulseTimer = 0.55;
    // Gently snap to center of guide zone if very close
    for (const z of this.guideZones) {
      const mid = (z.min + z.max) * 0.5;
      if (Math.abs(this.targetValue - mid) < 0.08) {
        this.targetValue = mid;
        break;
      }
    }
  }

  containsPoint(px, py) {
    return Math.hypot(px - this.x, py - this.y) <= this.radius + 16;
  }

  beginDrag(px, py) {
    this.isDragging = true;
    this.lastPointerAngle = Math.atan2(py - this.y, px - this.x);
  }

  dragTo(px, py, sensitivity = 1.0) {
    if (!this.isDragging) return 0;
    const angle = Math.atan2(py - this.y, px - this.x);
    let diff = angle - this.lastPointerAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.lastPointerAngle = angle;

    const span = this.maxVal - this.minVal;
    const deltaVal = (diff / (1.35 * Math.PI)) * span * sensitivity;
    return this.nudge(deltaVal);
  }

  endDrag() {
    this.isDragging = false;
  }

  update(dt) {
    const prev = this.value;
    const followSpeed = Math.min(1, dt * 16);
    this.value = this.value + (this.targetValue - this.value) * followSpeed;
    if (Math.abs(this.targetValue - this.value) < 0.0005) {
      this.value = this.targetValue;
    }
    this.deltaThisFrame = Math.abs(this.value - prev);
    if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - dt);
    }
  }

  draw(ctx, isSelected, showGuides, hasConflict, time) {
    const { x, y, radius } = this;
    const dialAngle = this.getDialAngleRad();
    const inZone = this.isInGuideZone();

    ctx.save();

    // Active selection halo
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(x, y, radius + 11 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = hasConflict ? 'rgba(255, 59, 92, 0.7)' : 'rgba(0, 245, 212, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Pulse shockwave when Space calibration pulse fires
    if (this.pulseTimer > 0) {
      const p = 1 - this.pulseTimer / 0.55;
      ctx.beginPath();
      ctx.arc(x, y, radius + p * 36, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 245, 212, ${(1 - p) * 0.8})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Optional calibrated guide arcs along the outer bezel
    if (showGuides && this.guideZones.length > 0) {
      const span = this.maxVal - this.minVal || 1;
      for (const z of this.guideZones) {
        const a1 = (-0.75 * Math.PI) + ((z.min - this.minVal) / span) * (1.5 * Math.PI) - Math.PI * 0.5;
        const a2 = (-0.75 * Math.PI) + ((z.max - this.minVal) / span) * (1.5 * Math.PI) - Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, radius + 5, a1, a2);
        ctx.strokeStyle = inZone ? '#22c55e' : 'rgba(0, 245, 212, 0.5)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    // Outer brass casing
    const bezelGrad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 6, x, y, radius);
    bezelGrad.addColorStop(0, '#44351c');
    bezelGrad.addColorStop(0.7, '#221c12');
    bezelGrad.addColorStop(1, '#9f7531');
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = bezelGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isSelected ? '#ffe099' : '#b88738';
    ctx.stroke();

    // Vernier tick marks
    const tickCount = 24;
    for (let i = 0; i <= tickCount; i++) {
      const frac = i / tickCount;
      const ta = (-0.75 * Math.PI) + frac * (1.5 * Math.PI) - Math.PI * 0.5;
      const major = i % 4 === 0;
      const rIn = radius - (major ? 12 : 7);
      const rOut = radius - 3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ta) * rIn, y + Math.sin(ta) * rIn);
      ctx.lineTo(x + Math.cos(ta) * rOut, y + Math.sin(ta) * rOut);
      ctx.strokeStyle = major ? '#ffe5a8' : 'rgba(255, 229, 168, 0.45)';
      ctx.lineWidth = major ? 2 : 1;
      ctx.stroke();
    }

    // Inner rotating chromatic dial plate
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dialAngle);

    ctx.beginPath();
    ctx.arc(0, 0, radius - 15, 0, Math.PI * 2);
    const coreGrad = ctx.createRadialGradient(-6, -6, 2, 0, 0, radius - 15);
    coreGrad.addColorStop(0, '#174e40');
    coreGrad.addColorStop(1, '#071b16');
    ctx.fillStyle = coreGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hasConflict ? '#ff3b5c' : this.accentColor;
    ctx.stroke();

    // Grip ridges on knob
    for (let k = 0; k < 6; k++) {
      const ka = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ka) * 8, Math.sin(ka) * 8);
      ctx.lineTo(Math.cos(ka) * (radius - 20), Math.sin(ka) * (radius - 20));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Indicator pointer needle (points up in local coords -> rotated by dialAngle)
    ctx.beginPath();
    ctx.moveTo(0, -radius + 17);
    ctx.lineTo(-6, -12);
    ctx.lineTo(6, -12);
    ctx.closePath();
    ctx.fillStyle = hasConflict ? '#ff3b5c' : (inZone ? '#4ade80' : this.accentColor);
    ctx.fill();

    // Center jewel cap
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = hasConflict ? '#ff3b5c' : this.accentColor;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // Numeric degree / calibration readout below dial with crisp dark pill
    const deg = Math.round(this.value * 45);
    const labelText = `${this.label}  ${deg > 0 ? '+' : ''}${deg}°`;
    ctx.font = '800 12px "Segoe UI", sans-serif';
    const tw = ctx.measureText(labelText).width;
    const ly = y + radius + 16;
    ctx.fillStyle = 'rgba(4, 15, 12, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x - tw * 0.5 - 9, ly - 10, tw + 18, 20, 7);
    ctx.fill();
    ctx.strokeStyle = hasConflict ? 'rgba(255, 59, 92, 0.6)' : 'rgba(0, 245, 212, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = hasConflict ? '#ff8fa3' : (inZone ? '#86efac' : '#e6fff8');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, x, ly);

    ctx.restore();
  }
}
