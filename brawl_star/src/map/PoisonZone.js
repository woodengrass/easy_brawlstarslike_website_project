import { POISON, MAP, CANVAS } from '../Constants.js';

const MAP_W = MAP.COLS * MAP.TILE_SIZE;
const MAP_H = MAP.ROWS * MAP.TILE_SIZE;

export class PoisonZone {
  constructor() {
    this.timer       = 0;
    this.shrinkCount = 0;
    this.margin      = 0; // tiles eaten from each edge
    this.active      = false;
  }

  update(dt, entities) {
    this.timer += dt;

    if (!this.active) {
      if (this.timer >= POISON.START_DELAY) {
        this.active = true;
        this.timer  = 0;
      }
    } else {
      if (this.timer >= POISON.SHRINK_INTERVAL) {
        this.margin++;
        this.shrinkCount++;
        this.timer = 0;
      }
    }

    // Deal damage to entities outside the safe zone
    for (const entity of entities) {
      if (!entity.active) continue;
      if (this.isInPoison(entity.x, entity.y)) {
        entity.takeDamage(POISON.DAMAGE_PER_SEC * dt);
      }
    }
  }

  isInPoison(worldX, worldY) {
    const safe = this.margin * MAP.TILE_SIZE;
    return (
      worldX < safe ||
      worldX > MAP_W - safe ||
      worldY < safe ||
      worldY > MAP_H - safe
    );
  }

  draw(ctx, camera) {
    const safe = this.margin * MAP.TILE_SIZE;

    // Safe zone boundaries in world space
    const sl = safe;
    const sr = MAP_W - safe;
    const st = safe;
    const sb = MAP_H - safe;

    // Convert to screen space
    const screenL = sl - camera.x;
    const screenR = sr - camera.x;
    const screenT = st - camera.y;
    const screenB = sb - camera.y;

    // Map edges in screen space
    const mapL = -camera.x;
    const mapR = MAP_W - camera.x;
    const mapT = -camera.y;
    const mapB = MAP_H - camera.y;

    ctx.fillStyle = POISON.COLOR;

    // Top strip
    if (screenT > mapT) {
      ctx.fillRect(mapL, mapT, MAP_W, screenT - mapT);
    }
    // Bottom strip
    if (screenB < mapB) {
      ctx.fillRect(mapL, screenB, MAP_W, mapB - screenB);
    }
    // Left strip (between safe top/bottom)
    if (screenL > mapL) {
      ctx.fillRect(mapL, screenT, screenL - mapL, screenB - screenT);
    }
    // Right strip
    if (screenR < mapR) {
      ctx.fillRect(screenR, screenT, mapR - screenR, screenB - screenT);
    }

    // Safe zone border line
    if (this.active || this.margin > 0) {
      ctx.strokeStyle = POISON.BORDER_COLOR;
      ctx.lineWidth   = 3;
      ctx.strokeRect(screenL, screenT, screenR - screenL, screenB - screenT);
    }

    // Countdown overlay (before zone activates)
    if (!this.active) {
      const remaining = Math.ceil(POISON.START_DELAY - this.timer);
      const text = `毒霧將在 ${remaining} 秒後出現`;
      const cx = CANVAS.WIDTH  / 2;
      const cy = CANVAS.HEIGHT - 36;

      ctx.font      = 'bold 16px sans-serif';
      ctx.textAlign = 'center';

      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      const tw = ctx.measureText(text).width;
      ctx.fillRect(cx - tw / 2 - 8, cy - 18, tw + 16, 26);

      ctx.fillStyle = '#dd88ff';
      ctx.fillText(text, cx, cy);
    }
  }
}
