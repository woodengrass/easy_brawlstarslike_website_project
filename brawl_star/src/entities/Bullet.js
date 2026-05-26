import { BULLET } from '../Constants.js';
import { Collision } from '../map/Collision.js';

export class Bullet {
  constructor({ x, y, angle, speed, damage, range, radius, color, ownerId }) {
    this.x       = x;
    this.y       = y;
    this.angle   = angle;
    this.speed   = speed;
    this.damage  = damage;
    this.range   = range;
    this.radius  = radius;
    this.color   = color;
    this.ownerId = ownerId;

    this.vx = speed * Math.cos(angle);
    this.vy = speed * Math.sin(angle);

    this.distanceTraveled = 0;
    this.active   = true;
    this.hitFlash = 0;
    this.hitX     = x;
    this.hitY     = y;
  }

  update(dt, map) {
    if (!this.active) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      return;
    }

    const dx = this.vx * dt;
    const dy = this.vy * dt;

    const hit = Collision.lineVsWall(map, this.x, this.y, this.x + dx, this.y + dy);
    if (hit && hit.hitType === 'wall') {
      this.hitX     = hit.x;
      this.hitY     = hit.y;
      this.hitFlash = BULLET.HIT_FLASH_DURATION;
      this.active   = false;
      return;
    }

    this.x += dx;
    this.y += dy;
    this.distanceTraveled += Math.hypot(dx, dy);

    if (this.distanceTraveled >= this.range) {
      this.active = false;
    }

    this.hitFlash = Math.max(0, this.hitFlash - dt);
  }

  checkHit(entity) {
    if (!this.active) return false;
    if (!entity.active) return false;
    if (entity.id === this.ownerId) return false;

    if (Collision.circleVsCircle(this.x, this.y, this.radius, entity.x, entity.y, entity.radius)) {
      entity.takeDamage(this.damage, this.x, this.y);
      this.hitX     = this.x;
      this.hitY     = this.y;
      this.hitFlash = BULLET.HIT_FLASH_DURATION;
      this.active   = false;
      return true;
    }
    return false;
  }

  draw(ctx, camera) {
    if (this.active) {
      const sx = this.x - camera.x;
      const sy = this.y - camera.y;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.hitFlash > 0) {
      const fx = this.hitX - camera.x;
      const fy = this.hitY - camera.y;
      const alpha = this.hitFlash / BULLET.HIT_FLASH_DURATION;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fx, fy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
