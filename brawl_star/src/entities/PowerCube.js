import { POWER_CUBE } from '../Constants.js';

export class PowerCube {
  constructor(x, y) {
    this.x        = x;
    this.y        = y;
    this.radius   = POWER_CUBE.RADIUS;
    this.active   = true;
    this.lifetime = POWER_CUBE.LIFETIME;
    this.bobTimer = 0;
  }

  update(dt) {
    if (!this.active) return;
    this.lifetime -= dt;
    this.bobTimer  += dt;
    if (this.lifetime <= 0) {
      this.active = false;
    }
  }

  // Returns true if the entity picks this up
  collect(entity) {
    if (!this.active || !entity.active) return false;
    const dist = Math.hypot(entity.x - this.x, entity.y - this.y);
    if (dist < entity.radius + this.radius) {
      entity.maxHp += POWER_CUBE.HP_BONUS;
      entity.heal(POWER_CUBE.HP_BONUS);
      this.active = false;
      return true;
    }
    return false;
  }

  draw(ctx, camera) {
    if (!this.active) return;

    const sx  = this.x - camera.x;
    const bob = Math.sin(this.bobTimer * 3) * 3;
    const sy  = this.y - camera.y + bob;

    // Fade out during last 3 seconds of lifetime
    const alpha = Math.min(1, this.lifetime / 3);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Outer glow ring
    ctx.fillStyle = POWER_CUBE.GLOW_COLOR;
    ctx.beginPath();
    ctx.arc(sx, sy, this.radius + 6, 0, Math.PI * 2);
    ctx.fill();

    // Core with glow shadow
    ctx.shadowBlur  = 14;
    ctx.shadowColor = POWER_CUBE.COLOR;
    ctx.fillStyle   = POWER_CUBE.COLOR;
    ctx.beginPath();
    ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner specular highlight
    ctx.shadowBlur  = 0;
    ctx.fillStyle   = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(
      sx - this.radius * 0.28,
      sy - this.radius * 0.28,
      this.radius * 0.38,
      0, Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  }
}
