import { MAP } from '../Constants.js';

const TS = MAP.TILE_SIZE;

export class Collision {
  // Returns true if the tile blocks movement (wall or water)
  static _isBlocking(map, x, y) {
    return map.isWall(x, y) || map.isWater(x, y);
  }

  // ── circle vs wall/water ──────────────────────────────────────────────────

  static circleVsWall(map, x, y, radius) {
    const diag = radius * Math.SQRT1_2;
    let nx = x, ny = y;

    // Cardinal probes — axis-aligned resolution
    if (Collision._isBlocking(map, nx, ny - radius)) {
      const row = Math.floor((ny - radius) / TS);
      ny = (row + 1) * TS + radius;
    }
    if (Collision._isBlocking(map, nx, ny + radius)) {
      const row = Math.floor((ny + radius) / TS);
      ny = row * TS - radius;
    }
    if (Collision._isBlocking(map, nx - radius, ny)) {
      const col = Math.floor((nx - radius) / TS);
      nx = (col + 1) * TS + radius;
    }
    if (Collision._isBlocking(map, nx + radius, ny)) {
      const col = Math.floor((nx + radius) / TS);
      nx = col * TS - radius;
    }

    // Diagonal probes — push away from tile centre
    const corners = [[-diag, -diag], [diag, -diag], [-diag, diag], [diag, diag]];
    for (const [dx, dy] of corners) {
      const px = nx + dx, py = ny + dy;
      if (Collision._isBlocking(map, px, py)) {
        const col = Math.floor(px / TS);
        const row = Math.floor(py / TS);
        const tcx = (col + 0.5) * TS;
        const tcy = (row + 0.5) * TS;
        const ex   = nx - tcx;
        const ey   = ny - tcy;
        const dist = Math.hypot(ex, ey) || 1;
        const needed = radius + TS * 0.5;
        if (dist < needed) {
          const over = needed - dist;
          nx += (ex / dist) * over;
          ny += (ey / dist) * over;
        }
      }
    }

    return { x: nx, y: ny };
  }

  // ── circle vs circle ──────────────────────────────────────────────────────

  static circleVsCircle(x1, y1, r1, x2, y2, r2) {
    return Math.hypot(x2 - x1, y2 - y1) < r1 + r2;
  }

  // ── line vs wall (bullets — water does NOT block) ─────────────────────────

  static lineVsWall(map, x1, y1, x2, y2, steps = 20) {
    for (let i = 0; i <= steps; i++) {
      const t  = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (map.isWall(px, py)) {
        return { x: px, y: py, hitType: 'wall' };
      }
    }
    return null;
  }

  // ── line of sight (water transparent, only walls block) ───────────────────

  static hasLineOfSight(map, x1, y1, x2, y2) {
    return Collision.lineVsWall(map, x1, y1, x2, y2, 30) === null;
  }

  // ── alias ─────────────────────────────────────────────────────────────────

  static resolveCircleWall(map, x, y, radius) {
    return Collision.circleVsWall(map, x, y, radius);
  }
}
