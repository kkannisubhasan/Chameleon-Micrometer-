// 2D vector helpers and sub-stepped collision detection for rolling marbles

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Finds closest point on line segment AB to point P.
 * Returns { x, y, t, distSq }.
 */
export function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-8) {
    const dx = px - ax;
    const dy = py - ay;
    return { x: ax, y: ay, t: 0, distSq: dx * dx + dy * dy };
  }
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  const dx = px - cx;
  const dy = py - cy;
  return { x: cx, y: cy, t, distSq: dx * dx + dy * dy };
}

/**
 * Resolves circle collision against a thick capsule segment (e.g., bridge, wall, rail).
 * Supports surface velocity (for moving/rotating bridges) and restitution/friction.
 */
export function resolveCircleSegment(circle, seg, dt) {
  const cp = closestPointOnSegment(circle.x, circle.y, seg.x1, seg.y1, seg.x2, seg.y2);
  const combinedRadius = circle.r + (seg.halfThick || 6);

  if (cp.distSq >= combinedRadius * combinedRadius) {
    return null;
  }

  let d = Math.sqrt(cp.distSq);
  let nx = 0;
  let ny = -1;

  if (d > 1e-5) {
    nx = (circle.x - cp.x) / d;
    ny = (circle.y - cp.y) / d;
  } else {
    // Fallback normal perpendicular to segment
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len = Math.hypot(dx, dy) || 1;
    nx = dy / len;
    ny = -dx / len;
  }

  const penetration = combinedRadius - d;
  circle.x += nx * penetration;
  circle.y += ny * penetration;

  // Estimate surface velocity at contact point if segment moves or rotates
  let surfVx = seg.vx || 0;
  let surfVy = seg.vy || 0;
  if (seg.angularVel && seg.pivotX !== undefined && seg.pivotY !== undefined) {
    const rx = cp.x - seg.pivotX;
    const ry = cp.y - seg.pivotY;
    surfVx += -seg.angularVel * ry;
    surfVy += seg.angularVel * rx;
  }

  const relVx = circle.vx - surfVx;
  const relVy = circle.vy - surfVy;
  const velAlongNormal = relVx * nx + relVy * ny;

  let impactSpeed = 0;
  if (velAlongNormal < 0) {
    impactSpeed = -velAlongNormal;
    const restitution = seg.restitution !== undefined ? seg.restitution : 0.22;
    const j = -(1 + restitution) * velAlongNormal;
    circle.vx += nx * j;
    circle.vy += ny * j;

    // Frame-rate & sub-step independent rolling resistance + optional directional boost
    const tx = -ny;
    const ty = nx;
    const relVt = relVx * tx + relVy * ty;
    const friction = seg.friction !== undefined ? seg.friction : 0.985;
    const damp = Math.pow(friction, dt * 60);
    const boost = seg.boost || 0;

    const newVt = relVt * damp + boost * dt;
    const deltaVt = newVt - relVt;
    circle.vx += tx * deltaVt;
    circle.vy += ty * deltaVt;

    // Update visual rolling angular velocity from surface tangent speed
    circle.angVel = (circle.vx * tx + circle.vy * ty) / Math.max(6, circle.r);
  }

  return { nx, ny, impactSpeed, contactX: cp.x, contactY: cp.y };
}

/**
 * Checks if two segments or a point-to-segment are within threshold distance.
 */
export function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const cp = closestPointOnSegment(px, py, ax, ay, bx, by);
  return Math.sqrt(cp.distSq);
}

/**
 * Tests if point (px, py) lies inside a predator gaze cone.
 */
export function isPointInCone(px, py, originX, originY, angle, halfFov, range) {
  const dx = px - originX;
  const dy = py - originY;
  const d = Math.hypot(dx, dy);
  if (d > range) return false;
  const a = Math.atan2(dy, dx);
  let diff = a - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= halfFov;
}
