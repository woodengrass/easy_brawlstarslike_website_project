import { CRATE } from '../Constants.js';

export class Crate {
  constructor(x, y) {
    this.x      = x;
    this.y      = y;
    this.size   = CRATE.SIZE;
    this.hp     = CRATE.HP;
    this.maxHp  = CRATE.HP;
    this.active = true;
    this.id     = 'crate_' + Math.random().toString(36).slice(2);
  }

  takeDamage() {
    this.hp -= 1;
    if (this.hp <= 0) {
      this.hp     = 0;
      this.active = false;
      return true; // destroyed
    }
    return false;
  }

  draw(ctx, camera) {
    if (!this.active) return;

    const sx = this.x - camera.x;
    const sy = this.y - camera.y;
    const s  = this.size;
    const hs = s / 2;

    // Background fill with rounded corners
    ctx.fillStyle = CRATE.COLOR;
    this._roundRect(ctx, sx - hs, sy - hs, s, s, 4);
    ctx.fill();

    // Outer border
    ctx.strokeStyle = CRATE.BORDER_COLOR;
    ctx.lineWidth   = 2;
    ctx.stroke();

    // Cross stripes (wooden plank pattern)
    ctx.save();
    ctx.strokeStyle = CRATE.BORDER_COLOR;
    ctx.lineWidth   = 3;
    ctx.lineCap     = 'round';

    ctx.beginPath();
    ctx.moveTo(sx - hs + 5, sy);
    ctx.lineTo(sx + hs - 5, sy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(sx, sy - hs + 5);
    ctx.lineTo(sx, sy + hs - 5);
    ctx.stroke();

    ctx.restore();

    // Cracks — shown when damaged
    if (this.hp < this.maxHp) {
      ctx.save();
      ctx.strokeStyle = CRATE.CRACK_COLOR;
      ctx.lineWidth   = 1.5;
      ctx.lineCap     = 'round';

      // Crack 1: top-left quadrant diagonal
      ctx.beginPath();
      ctx.moveTo(sx - hs + 4, sy - hs + 4);
      ctx.lineTo(sx - 3,      sy + 5);
      ctx.stroke();

      if (this.hp === 1) {
        // Crack 2: top-right quadrant diagonal
        ctx.beginPath();
        ctx.moveTo(sx + hs - 4, sy - hs + 4);
        ctx.lineTo(sx + 5,      sy + hs - 4);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y,     x + w, y + r,     r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h,     x, y + h - r,     r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y,         x + r, y,          r);
    ctx.closePath();
  }
}
