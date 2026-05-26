import { PLAYER, GAME, POWER_LEVEL, REGEN } from '../Constants.js';
import { Bullet } from './Bullet.js';
import { Collision } from '../map/Collision.js';

export class Player {
  constructor(x, y) {
    this.id     = 'player';
    this.x      = x;
    this.y      = y;
    this.radius = PLAYER.RADIUS;
    this.hp     = PLAYER.HP;
    this.maxHp  = PLAYER.HP;
    this.speed  = PLAYER.SPEED;
    this.color  = PLAYER.COLOR;
    this.name   = PLAYER.NAME;
    this.active = true;
    this.angle  = 0;

    this.fireCooldown  = 0;
    this.skillCooldown = 0;
    this.hitFlash      = 0;
    this.inBush        = false;
    this.kills         = 0;
    this.surviveTime   = 0;
    this.powerLevel    = 0;
    this.powerCubes    = 0;
    this.idleTimer     = 0;
    this.lastX         = x;
    this.lastY         = y;
    this.isIdle        = false;
  }

  addPowerCube() {
    this.powerCubes += 1;
    this.powerLevel  = Math.min(POWER_LEVEL.MAX, this.powerCubes);
    this.maxHp       = PLAYER.HP + this.powerLevel * POWER_LEVEL.HP_BONUS_PER_LEVEL;
    if (this.hp > this.maxHp) this.hp = this.maxHp;
  }

  getDamageMultiplier() {
    return 1 + this.powerLevel * POWER_LEVEL.DAMAGE_BONUS;
  }

  // mouseWorldPos = { x, y } in world coordinates, computed by caller
  update(dt, input, map, bullets, mouseWorldPos) {
    if (!this.active) return;

    // 1. Survive time
    this.surviveTime += dt;

    // 2. Movement
    let dx = 0, dy = 0;
    if (input.isDown('KeyW') || input.isDown('ArrowUp'))    dy -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown'))  dy += 1;
    if (input.isDown('KeyA') || input.isDown('ArrowLeft'))  dx -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) dx += 1;

    if (dx !== 0 && dy !== 0) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }

    const nx = this.x + dx * this.speed * dt;
    const ny = this.y + dy * this.speed * dt;
    const pos = Collision.resolveCircleWall(map, nx, ny, this.radius);
    this.x = pos.x;
    this.y = pos.y;

    // 3. Aim
    if (mouseWorldPos) {
      this.angle = Math.atan2(mouseWorldPos.y - this.y, mouseWorldPos.x - this.x);
    }

    // 4. Shoot
    this.fireCooldown -= dt;
    if (input.isMouseDown() && this.fireCooldown <= 0) {
      bullets.push(new Bullet({
        x: this.x, y: this.y,
        angle: this.angle,
        speed: PLAYER.BULLET_SPEED,
        damage: PLAYER.BULLET_DAMAGE * this.getDamageMultiplier(),
        range: PLAYER.BULLET_RANGE,
        radius: PLAYER.BULLET_RADIUS,
        color: PLAYER.BULLET_COLOR,
        ownerId: this.id,
      }));
      this.fireCooldown = PLAYER.FIRE_RATE;
    }

    // 5. Skill — fan of PLAYER.SKILL_BULLETS bullets spaced PLAYER.SKILL_SPREAD degrees
    this.skillCooldown -= dt;
    if (input.isDown('Space') && this.skillCooldown <= 0) {
      const spreadRad = (PLAYER.SKILL_SPREAD * Math.PI) / 180;
      const half = Math.floor(PLAYER.SKILL_BULLETS / 2);
      for (let i = -half; i <= half; i++) {
        bullets.push(new Bullet({
          x: this.x, y: this.y,
          angle: this.angle + i * spreadRad,
          speed: PLAYER.BULLET_SPEED,
          damage: PLAYER.SKILL_DAMAGE * this.getDamageMultiplier(),
          range: PLAYER.BULLET_RANGE,
          radius: PLAYER.BULLET_RADIUS,
          color: PLAYER.BULLET_COLOR,
          ownerId: this.id,
        }));
      }
      this.skillCooldown = PLAYER.SKILL_COOLDOWN;
    }

    // 6. Hit flash decay
    this.hitFlash = Math.max(0, this.hitFlash - dt);

    // 7. Bush detection
    this.inBush = map.isBush(this.x, this.y);

    // 8. Idle regen
    const moved = Math.hypot(this.x - this.lastX, this.y - this.lastY);
    const spd   = moved / dt;
    if (spd < REGEN.MOVE_THRESHOLD) {
      this.idleTimer += dt;
    } else {
      this.idleTimer = 0;
    }
    this.isIdle = this.idleTimer >= REGEN.IDLE_THRESHOLD;
    const regenCap = this.maxHp * REGEN.MAX_RATIO;
    if (this.isIdle && this.hp < regenCap && this.hp > 0) {
      this.hp = Math.min(regenCap, this.hp + REGEN.RATE * dt);
    }
    this.lastX = this.x;
    this.lastY = this.y;
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = GAME.HIT_FLASH_DURATION;
    if (this.hp <= 0) {
      this.hp = 0;
      this.active = false;
    }
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  draw(ctx, camera) {
    const sx = this.x - camera.x;
    const sy = this.y - camera.y;

    ctx.save();
    if (this.inBush) ctx.globalAlpha = 0.4;

    // Body
    ctx.fillStyle = this.hitFlash > 0 ? '#ff4444' : this.color;
    ctx.beginPath();
    ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Aim direction line
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(this.angle) * 22, sy + Math.sin(this.angle) * 22);
    ctx.stroke();

    ctx.restore();

    // HP bar
    const bw = GAME.ENTITY_HP_BAR_WIDTH;
    const bh = GAME.ENTITY_HP_BAR_HEIGHT;
    const bx = sx - bw / 2;
    const by = sy - this.radius - 14;

    ctx.fillStyle = '#cc0000';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#44cc44';
    ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), bh);

    // Regen indicator (below HP bar)
    const regenCap = this.maxHp * REGEN.MAX_RATIO;
    if (this.isIdle && this.hp < regenCap && this.hp > 0) {
      const pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.005);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle   = '#44ff44';
      ctx.font        = '12px sans-serif';
      ctx.textAlign   = 'center';
      ctx.fillText('♥', sx, by + bh + 10);
      ctx.restore();
    }

    // Name label
    ctx.fillStyle = '#ffffff';
    ctx.font      = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.name, sx, by - 3);

    // Power level label (above name)
    if (this.powerLevel > 0) {
      const lvText  = `Lv.${this.powerLevel}`;
      const lvColor = POWER_LEVEL.LABEL_COLORS[this.powerLevel];
      const lvY     = by - 17;
      ctx.font      = '11px sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(lvText).width;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx - tw / 2 - 4, lvY - 11, tw + 8, 14);
      ctx.fillStyle = lvColor;
      ctx.fillText(lvText, sx, lvY);
    }
  }
}
