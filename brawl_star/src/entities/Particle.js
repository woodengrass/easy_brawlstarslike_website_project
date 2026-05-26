import { PARTICLE } from '../Constants.js';

export class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    const angle = Math.random() * Math.PI * 2;
    const speed = PARTICLE.SPEED_MIN + Math.random() * (PARTICLE.SPEED_MAX - PARTICLE.SPEED_MIN);
    this.vx = speed * Math.cos(angle);
    this.vy = speed * Math.sin(angle);

    this.life    = PARTICLE.LIFE;
    this.maxLife = PARTICLE.LIFE;
    this.radius  = PARTICLE.RADIUS;
    this.color   = PARTICLE.COLOR;
    this.active  = true;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.vx *= 0.92;
    this.vy *= 0.92;
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx, camera) {
    const sx = this.x - camera.x;
    const sy = this.y - camera.y;
    const alpha = Math.max(0, this.life / this.maxLife);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  static burst(x, y) {
    const particles = [];
    for (let i = 0; i < PARTICLE.COUNT; i++) {
      particles.push(new Particle(x, y));
    }
    return particles;
  }
}
