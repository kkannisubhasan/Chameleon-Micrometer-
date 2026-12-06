import { pointToSegmentDist } from './physics.js';

export const CHARGE_TYPES = {
  cyan: {
    id: 'cyan',
    label: 'Volt',
    symbol: '+',
    color: '#00f5d4',
    glow: 'rgba(0, 245, 212, 0.55)',
    core: '#d9fff8'
  },
  amber: {
    id: 'amber',
    label: 'Solar',
    symbol: '▲',
    color: '#ffb703',
    glow: 'rgba(255, 183, 3, 0.55)',
    core: '#fff4d2'
  },
  magenta: {
    id: 'magenta',
    label: 'Plasma',
    symbol: '◆',
    color: '#ff3d9a',
    glow: 'rgba(255, 61, 154, 0.55)',
    core: '#ffd9ec'
  },
  violet: {
    id: 'violet',
    label: 'Void',
    symbol: '★',
    color: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.55)',
    core: '#f1e2ff'
  }
};

export function drawEnergyNode(ctx, x, y, chargeId, radius = 11, time = 0, isConflict = false) {
  const ch = CHARGE_TYPES[chargeId] || CHARGE_TYPES.cyan;
  const pulse = 1 + 0.12 * Math.sin(time * 5 + x * 0.05);

  ctx.save();
  // Outer aura
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.65 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = isConflict ? 'rgba(255, 59, 92, 0.45)' : ch.glow;
  ctx.fill();

  // Orb body
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 1, x, y, radius);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, ch.color);
  grad.addColorStop(1, '#091a16');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = isConflict ? 2.8 : 1.8;
  ctx.strokeStyle = isConflict ? '#ff3b5c' : ch.core;
  ctx.stroke();

  // Charge symbol for accessibility & clarity
  ctx.fillStyle = '#04120e';
  ctx.font = `900 ${Math.round(radius * 1.05)}px "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch.symbol, x, y + 0.5);
  ctx.restore();
}

/**
 * Validates all chromatic rails against bridge-mounted energy nodes.
 * Rule: Two identically charged nodes must never touch the same rail.
 * Returns { valid: boolean, conflicts: Array<{ rail, charge, positions }>, activeLinks: Array }
 */
export function validateNodeNetwork(rails, bridges) {
  const conflicts = [];
  const activeLinks = [];

  for (const rail of rails) {
    // Gather fixed nodes already anchored on this rail
    const chargesOnRail = [];
    for (const fixedNode of rail.nodes || []) {
      chargesOnRail.push({
        charge: fixedNode.charge,
        x: fixedNode.x,
        y: fixedNode.y,
        source: 'rail'
      });
    }

    // Check bridge-mounted nodes touching this rail
    for (const bridge of bridges) {
      const bridgeNodes = bridge.getNodeWorldPositions();
      for (const bn of bridgeNodes) {
        const d = pointToSegmentDist(bn.x, bn.y, rail.x1, rail.y1, rail.x2, rail.y2);
        const touchRange = bn.touchRadius || 32;
        if (d <= touchRange) {
          chargesOnRail.push({
            charge: bn.charge,
            x: bn.x,
            y: bn.y,
            source: 'bridge',
            bridgeId: bridge.id
          });
          activeLinks.push({
            railId: rail.id,
            bridgeId: bridge.id,
            x1: bn.x,
            y1: bn.y,
            x2: (rail.x1 + rail.x2) * 0.5,
            y2: (rail.y1 + rail.y2) * 0.5,
            charge: bn.charge
          });
        }
      }
    }

    // Group by charge type on this rail
    const byCharge = {};
    for (const entry of chargesOnRail) {
      if (!byCharge[entry.charge]) byCharge[entry.charge] = [];
      byCharge[entry.charge].push(entry);
    }

    rail.hasConflict = false;
    rail.conflictCharge = null;
    for (const [charge, entries] of Object.entries(byCharge)) {
      if (entries.length >= 2) {
        rail.hasConflict = true;
        rail.conflictCharge = charge;
        conflicts.push({
          rail,
          charge,
          entries
        });
      }
    }
  }

  return {
    valid: conflicts.length === 0,
    conflicts,
    activeLinks
  };
}

export function drawChromaticRails(ctx, rails, conflicts, time) {
  ctx.save();
  for (const rail of rails) {
    const conflict = rail.hasConflict;

    // Rail glow aura
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rail.x1, rail.y1);
    ctx.lineTo(rail.x2, rail.y2);
    ctx.lineWidth = conflict ? 16 : 12;
    ctx.strokeStyle = conflict
      ? `rgba(255, 59, 92, ${0.35 + 0.25 * Math.sin(time * 14)})`
      : 'rgba(0, 245, 212, 0.16)';
    ctx.stroke();

    // Metallic rail core
    ctx.beginPath();
    ctx.moveTo(rail.x1, rail.y1);
    ctx.lineTo(rail.x2, rail.y2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = conflict ? '#ff3b5c' : (rail.color || '#2ce6c0');
    ctx.stroke();

    // Inner bright filament
    ctx.beginPath();
    ctx.moveTo(rail.x1, rail.y1);
    ctx.lineTo(rail.x2, rail.y2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = conflict ? '#ffd4dc' : '#bafff2';
    ctx.stroke();

    // Fixed rail energy nodes
    for (const node of rail.nodes || []) {
      drawEnergyNode(
        ctx,
        node.x,
        node.y,
        node.charge,
        11,
        time,
        conflict && rail.conflictCharge === node.charge
      );
    }
  }

  // Draw jagged electric arc between conflicting identical nodes
  for (const c of conflicts) {
    if (c.entries.length >= 2) {
      const a = c.entries[0];
      const b = c.entries[1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const steps = 6;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const jx = (a.x + (b.x - a.x) * t) + Math.sin(time * 35 + i * 7) * 8;
        const jy = (a.y + (b.y - a.y) * t) + Math.cos(time * 30 + i * 5) * 8;
        ctx.lineTo(jx, jy);
      }
      ctx.lineTo(b.x, b.y);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#ff5c7c';
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawChromaticRailLabels(ctx, rails) {
  ctx.save();
  for (const rail of rails) {
    if (!rail.label) continue;
    const conflict = rail.hasConflict;
    const mx = (rail.x1 + rail.x2) * 0.5;
    const my = (rail.y1 + rail.y2) * 0.5 + 20;
    ctx.font = '800 10px "Segoe UI", sans-serif';
    const tw = ctx.measureText(rail.label).width;
    ctx.fillStyle = 'rgba(4, 15, 12, 0.88)';
    ctx.beginPath();
    ctx.roundRect(mx - tw * 0.5 - 7, my - 9, tw + 14, 18, 6);
    ctx.fill();
    ctx.fillStyle = conflict ? '#ff9db0' : 'rgba(205, 255, 244, 0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rail.label, mx, my);
  }
  ctx.restore();
}
