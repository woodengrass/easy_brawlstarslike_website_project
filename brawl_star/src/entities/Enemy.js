import { ENEMY, GAME, POWER_LEVEL, REGEN, AI_DECISION } from '../Constants.js';
import { Bullet } from './Bullet.js';
import { Collision } from '../map/Collision.js';

const STATE = {
  PATROL:  'patrol',
  ALERT:   'alert',
  CHASE:   'chase',
  ATTACK:  'attack',
  RETREAT: 'retreat',
  HIDE:    'hide',
  AMBUSH:  'ambush',
  KITE:    'kite',
};

const STATE_ICON = {
  [STATE.PATROL]:  { text: '?',  color: '#aaaaaa' },
  [STATE.ALERT]:   { text: '!',  color: '#ffff00' },
  [STATE.CHASE]:   { text: '>>',  color: '#ff8800' },
  [STATE.ATTACK]:  { text: '×',  color: '#ff2222' },
  [STATE.RETREAT]: { text: '←',  color: '#ff44ff' },
  [STATE.HIDE]:    { text: '…',  color: '#44aaff' },
  [STATE.AMBUSH]:  { text: '★',  color: '#44ff88' },
  [STATE.KITE]:    { text: '↺',  color: '#ffcc00' },
};

export class Enemy {
  constructor(x, y, index) {
    this.id     = 'enemy_' + index;
    this.x      = x;
    this.y      = y;
    this.radius = ENEMY.RADIUS;
    this.hp     = ENEMY.HP;
    this.maxHp  = ENEMY.HP;
    this.speed  = ENEMY.SPEED;
    this.color  = ENEMY.COLORS[index % ENEMY.COLORS.length];
    this.name   = ENEMY.NAMES[index % ENEMY.NAMES.length];
    this.active = true;
    this.angle  = Math.random() * Math.PI * 2;
    this.state  = STATE.PATROL;
    this.target = null;
    this.lastKnownPos      = null;
    this.fireCooldown      = Math.random() * ENEMY.FIRE_RATE;
    this.hitFlash          = 0;
    this.inBush            = false;
    this.patrolTarget      = null;
    this.patrolWait        = 0;
    this.sideDir           = 1;
    this.sideMoveTimer     = 0;
    this.retreatTimer      = 0;

    this._decisionTimer       = 0;
    this._stateChangeCooldown = 0;
    this._alertTimer          = 0;
    this._lostSightTimer      = 0;
    this._hideTimer           = 0;
    this._hideTarget          = null;
    this._ambushTimer         = 0;
    this._ambushPhase         = 0;

    this.memory = {
      knownThreats:   new Map(),  // id -> { entity, lastSeen, lastPos }
      engagedWith:    new Set(),
    };

    this.powerLevel = 0;
    this.powerCubes = 0;
    this.idleTimer  = 0;
    this.lastX      = x;
    this.lastY      = y;
    this.isIdle     = false;
  }

  addPowerCube() {
    this.powerCubes += 1;
    this.powerLevel  = Math.min(POWER_LEVEL.MAX, this.powerCubes);
    this.maxHp       = ENEMY.HP + this.powerLevel * POWER_LEVEL.HP_BONUS_PER_LEVEL;
    if (this.hp > this.maxHp) this.hp = this.maxHp;
  }

  getDamageMultiplier() {
    return 1 + this.powerLevel * POWER_LEVEL.DAMAGE_BONUS;
  }

  update(dt, map, bullets, allEntities, powerCubes = []) {
    if (!this.active) return;

    this.fireCooldown         = Math.max(0, this.fireCooldown - dt);
    this.hitFlash             = Math.max(0, this.hitFlash - dt);
    this._stateChangeCooldown = Math.max(0, this._stateChangeCooldown - dt);

    this._decisionTimer -= dt;
    if (this._decisionTimer <= 0) {
      this._makeDecision(allEntities, map);
      this._decisionTimer = AI_DECISION.UPDATE_INTERVAL;
    }

    // Decay old threat memories
    const now = Date.now() / 1000;
    for (const [id, threat] of this.memory.knownThreats) {
      if (now - threat.lastSeen > 10) this.memory.knownThreats.delete(id);
    }

    let vx = 0, vy = 0;

    switch (this.state) {

      // ── PATROL ────────────────────────────────────────────────────────────
      case STATE.PATROL: {
        const nearBullet = bullets.some(b =>
          b.active && b.ownerId !== this.id &&
          this._distTo(b.x, b.y) < ENEMY.HEAR_RANGE
        );
        if (nearBullet) {
          this._changeState(STATE.ALERT);
          this._alertTimer = 0;
          break;
        }

        // Seek nearest power cube within 150px
        let nearestCube = null;
        let nearestCubeDist = 150;
        for (const cube of powerCubes) {
          if (!cube.active) continue;
          const d = this._distTo(cube.x, cube.y);
          if (d < nearestCubeDist) {
            nearestCubeDist = d;
            nearestCube     = cube;
          }
        }
        if (nearestCube) {
          this.patrolTarget = { x: nearestCube.x, y: nearestCube.y };
        }

        if (!this.patrolTarget || this._distTo(this.patrolTarget.x, this.patrolTarget.y) < 16) {
          if (this.patrolWait > 0) {
            this.patrolWait -= dt;
          } else {
            this.patrolTarget = map.getRandomWalkablePosition();
            this.patrolWait = ENEMY.PATROL_WAIT_MIN +
              Math.random() * (ENEMY.PATROL_WAIT_MAX - ENEMY.PATROL_WAIT_MIN);
          }
        } else {
          const dx  = this.patrolTarget.x - this.x;
          const dy  = this.patrolTarget.y - this.y;
          const len = Math.hypot(dx, dy) || 1;
          vx = (dx / len) * this.speed * 0.5;
          vy = (dy / len) * this.speed * 0.5;
          this.angle = Math.atan2(dy, dx);
        }
        break;
      }

      // ── ALERT ─────────────────────────────────────────────────────────────
      case STATE.ALERT: {
        this.angle += 2 * dt;
        this._alertTimer += dt;
        if (this._alertTimer >= 1.5) {
          this._changeState(STATE.PATROL);
        }
        break;
      }

      // ── CHASE ─────────────────────────────────────────────────────────────
      case STATE.CHASE: {
        if (!this.target || !this.target.active) {
          this.target = null;
          this._changeState(STATE.PATROL);
          break;
        }

        if (this.target.inBush) {
          this.lastKnownPos = { x: this.target.x, y: this.target.y };
          const dx   = this.lastKnownPos.x - this.x;
          const dy   = this.lastKnownPos.y - this.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 24) {
            this.target = null;
            this._changeState(STATE.PATROL);
          } else {
            vx = (dx / (dist || 1)) * this.speed;
            vy = (dy / (dist || 1)) * this.speed;
            this.angle = Math.atan2(dy, dx);
          }
          break;
        }

        const dx   = this.target.x - this.x;
        const dy   = this.target.y - this.y;
        const dist = Math.hypot(dx, dy);
        const los  = Collision.hasLineOfSight(map, this.x, this.y, this.target.x, this.target.y);

        if (los) {
          this._lostSightTimer = 0;
          this.lastKnownPos = { x: this.target.x, y: this.target.y };
          this.angle = Math.atan2(dy, dx);
          if (dist <= ENEMY.ATTACK_RANGE) {
            this._changeState(STATE.ATTACK);
            this.sideMoveTimer = ENEMY.SIDE_MOVE_INTERVAL;
            break;
          }
        } else {
          this._lostSightTimer += dt;
          if (this._lostSightTimer >= 3) {
            this.target = null;
            this._changeState(STATE.PATROL);
            this._lostSightTimer = 0;
            break;
          }
          if (this.lastKnownPos) {
            const ldx  = this.lastKnownPos.x - this.x;
            const ldy  = this.lastKnownPos.y - this.y;
            const llen = Math.hypot(ldx, ldy) || 1;
            vx = (ldx / llen) * this.speed;
            vy = (ldy / llen) * this.speed;
            this.angle = Math.atan2(ldy, ldx);
          }
          break;
        }

        vx = (dx / (dist || 1)) * this.speed;
        vy = (dy / (dist || 1)) * this.speed;
        break;
      }

      // ── ATTACK ────────────────────────────────────────────────────────────
      case STATE.ATTACK: {
        if (!this.target || !this.target.active) {
          this.target = null;
          this._changeState(STATE.PATROL);
          break;
        }

        const dx   = this.target.x - this.x;
        const dy   = this.target.y - this.y;
        const dist = Math.hypot(dx, dy);
        const los  = Collision.hasLineOfSight(map, this.x, this.y, this.target.x, this.target.y);

        if (dist > ENEMY.ATTACK_RANGE || !los) {
          this._changeState(STATE.CHASE);
          break;
        }

        this.angle = Math.atan2(dy, dx);
        this.lastKnownPos = { x: this.target.x, y: this.target.y };
        this.memory.engagedWith.add(this.target.id);

        if (this.fireCooldown <= 0) {
          this._shoot(bullets);
          this.fireCooldown = ENEMY.FIRE_RATE;
        }

        this.sideMoveTimer -= dt;
        if (this.sideMoveTimer <= 0) {
          this.sideDir       = -this.sideDir;
          this.sideMoveTimer = ENEMY.SIDE_MOVE_INTERVAL;
        }
        const perp = this.angle + Math.PI / 2;
        vx = Math.cos(perp) * this.speed * 0.6 * this.sideDir;
        vy = Math.sin(perp) * this.speed * 0.6 * this.sideDir;
        break;
      }

      // ── RETREAT ───────────────────────────────────────────────────────────
      case STATE.RETREAT: {
        if (this.inBush) {
          this.retreatTimer += dt;
          this.heal(ENEMY.RETREAT_HEAL_RATE * dt);
          if (this.retreatTimer >= ENEMY.RETREAT_STAY_TIME && this.hp > this.maxHp * 0.5) {
            this._changeState(STATE.PATROL);
            this.target = null;
          }
        } else {
          const fromX = this.lastKnownPos ? this.lastKnownPos.x : this.x;
          const fromY = this.lastKnownPos ? this.lastKnownPos.y : this.y;
          const dx  = this.x - fromX;
          const dy  = this.y - fromY;
          const len = Math.hypot(dx, dy) || 1;
          vx = (dx / len) * this.speed * 1.2;
          vy = (dy / len) * this.speed * 1.2;
          this.angle = Math.atan2(vy, vx);
        }
        break;
      }

      // ── HIDE ──────────────────────────────────────────────────────────────
      case STATE.HIDE: {
        this._hideTimer += dt;

        if (this._hideTimer >= AI_DECISION.HIDE_WAIT_TIME) {
          const threat = this.target;
          const stillVisible = threat && threat.active &&
            Collision.hasLineOfSight(map, this.x, this.y, threat.x, threat.y);
          if (!stillVisible) {
            this._changeState(STATE.PATROL);
            this._hideTarget = null;
            break;
          }
          // Still visible — find new cover
          this._hideTarget = this._findHidePosition(map, threat);
          this._hideTimer  = 0;
        }

        if (this._hideTarget) {
          const dx   = this._hideTarget.x - this.x;
          const dy   = this._hideTarget.y - this.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 16) {
            this._hideTarget = null;
          } else {
            vx = (dx / dist) * this.speed * 1.1;
            vy = (dy / dist) * this.speed * 1.1;
            this.angle = Math.atan2(dy, dx);
          }
        } else if (this.target && this.target.active) {
          this._hideTarget = this._findHidePosition(map, this.target);
        }
        break;
      }

      // ── AMBUSH ────────────────────────────────────────────────────────────
      case STATE.AMBUSH: {
        if (!this.target || !this.target.active) {
          this._changeState(STATE.PATROL);
          break;
        }

        this._ambushTimer += dt;

        if (this._ambushTimer >= AI_DECISION.AMBUSH_TIMEOUT) {
          this._changeState(STATE.CHASE);
          break;
        }

        const dx   = this.target.x - this.x;
        const dy   = this.target.y - this.y;
        const dist = Math.hypot(dx, dy);

        if (this._ambushPhase === 0) {
          // Observe — creep closer but stay out of range
          if (this._ambushTimer >= AI_DECISION.AMBUSH_WAIT_TIME) {
            this._ambushPhase = 1;
          }
          if (dist > ENEMY.ATTACK_RANGE) {
            vx = (dx / (dist || 1)) * this.speed * 0.6;
            vy = (dy / (dist || 1)) * this.speed * 0.6;
          }
        } else {
          // Strike phase — attack when target HP is low enough
          const targetHpRatio = this.target.hp / this.target.maxHp;
          if (targetHpRatio <= AI_DECISION.AMBUSH_TARGET_HP_THRESHOLD) {
            this._changeState(STATE.ATTACK);
            break;
          }
          // Keep repositioning while waiting
          const los = Collision.hasLineOfSight(map, this.x, this.y, this.target.x, this.target.y);
          if (los && dist <= ENEMY.ATTACK_RANGE) {
            this.angle = Math.atan2(dy, dx);
          } else if (dist > ENEMY.ATTACK_RANGE) {
            vx = (dx / (dist || 1)) * this.speed * 0.6;
            vy = (dy / (dist || 1)) * this.speed * 0.6;
          }
        }
        break;
      }

      // ── KITE ──────────────────────────────────────────────────────────────
      case STATE.KITE: {
        if (!this.target || !this.target.active) {
          this.target = null;
          this._changeState(STATE.PATROL);
          break;
        }

        const dx   = this.target.x - this.x;
        const dy   = this.target.y - this.y;
        const dist = Math.hypot(dx, dy);
        const los  = Collision.hasLineOfSight(map, this.x, this.y, this.target.x, this.target.y);

        if (!los) {
          this._changeState(STATE.CHASE);
          break;
        }

        this.angle = Math.atan2(dy, dx);
        this.lastKnownPos = { x: this.target.x, y: this.target.y };

        const innerRange = ENEMY.ATTACK_RANGE * AI_DECISION.KITE_INNER_RATIO;
        const outerRange = ENEMY.ATTACK_RANGE * AI_DECISION.KITE_OUTER_RATIO;

        if (dist < innerRange) {
          // Too close — back up
          vx = -(dx / (dist || 1)) * this.speed;
          vy = -(dy / (dist || 1)) * this.speed;
        } else if (dist > outerRange) {
          // Too far — close in slowly
          vx = (dx / (dist || 1)) * this.speed * 0.5;
          vy = (dy / (dist || 1)) * this.speed * 0.5;
        } else {
          // In kite band — strafe while shooting
          this.sideMoveTimer -= dt;
          if (this.sideMoveTimer <= 0) {
            this.sideDir       = -this.sideDir;
            this.sideMoveTimer = ENEMY.SIDE_MOVE_INTERVAL;
          }
          const perp = this.angle + Math.PI / 2;
          vx = Math.cos(perp) * this.speed * 0.8 * this.sideDir;
          vy = Math.sin(perp) * this.speed * 0.8 * this.sideDir;
        }

        if (this.fireCooldown <= 0) {
          this._shoot(bullets);
          this.fireCooldown = ENEMY.FIRE_RATE;
        }
        break;
      }
    }

    // Move and resolve walls
    const pos = Collision.resolveCircleWall(map, this.x + vx * dt, this.y + vy * dt, this.radius);
    this.x = pos.x;
    this.y = pos.y;

    this.inBush = map.isBush(this.x, this.y);

    // Idle regen
    const moved = Math.hypot(this.x - this.lastX, this.y - this.lastY);
    if (moved / dt < REGEN.MOVE_THRESHOLD) {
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

  _makeDecision(allEntities, map) {
    const now = Date.now() / 1000;

    // Observe surroundings and update threat memory
    for (const entity of allEntities) {
      if (entity === this || !entity.active) continue;
      if (entity.id && entity.id.startsWith('enemy_')) continue;
      if (entity.inBush) continue;

      const dist = this._distTo(entity.x, entity.y);
      if (dist >= AI_DECISION.OBSERVE_RANGE) continue;

      const los = Collision.hasLineOfSight(map, this.x, this.y, entity.x, entity.y);
      if (los || dist < AI_DECISION.FIGHT_DETECT_RANGE) {
        this.memory.knownThreats.set(entity.id, {
          entity,
          lastSeen: now,
          lastPos:  { x: entity.x, y: entity.y },
        });
      }
    }

    // Immediate survival: flee if critically low
    const hpRatio = this.hp / this.maxHp;
    if (hpRatio <= AI_DECISION.FLEE_HP_THRESHOLD) {
      this._changeState(STATE.RETREAT, true);
      this.retreatTimer = 0;
      return;
    }

    // Wounded: seek cover
    if (hpRatio <= AI_DECISION.RETREAT_HP_THRESHOLD && this.state !== STATE.RETREAT && this.state !== STATE.HIDE) {
      const hidePos = this._findHidePosition(map, this.target);
      if (hidePos) {
        this._changeState(STATE.HIDE);
        this._hideTarget = hidePos;
        this._hideTimer  = 0;
      } else {
        this._changeState(STATE.RETREAT, true);
        this.retreatTimer = 0;
      }
      return;
    }

    // Score and pick best target
    let bestTarget = null;
    let bestScore  = -Infinity;
    for (const [, threat] of this.memory.knownThreats) {
      const score = this._scoreTarget(threat.entity, map);
      if (score > bestScore) {
        bestScore  = score;
        bestTarget = threat.entity;
      }
    }

    if (!bestTarget) {
      if (this.state !== STATE.PATROL && this.state !== STATE.ALERT && this.state !== STATE.RETREAT) {
        this._changeState(STATE.PATROL);
      }
      return;
    }

    this.target = bestTarget;
    const myStrength     = this._calcStrength(this);
    const targetStrength = this._calcStrength(bestTarget);
    const ratio          = myStrength / (targetStrength || 0.01);

    const dist = this._distTo(bestTarget.x, bestTarget.y);
    const los  = Collision.hasLineOfSight(map, this.x, this.y, bestTarget.x, bestTarget.y);

    if (ratio >= AI_DECISION.OVERWHELMING_RATIO) {
      // Dominant — charge directly
      if (los && dist <= ENEMY.ATTACK_RANGE) {
        this._changeState(STATE.ATTACK);
      } else {
        this._changeState(STATE.CHASE);
      }
    } else if (ratio >= AI_DECISION.STRONG_RATIO) {
      // Strong — kite at distance
      if (los) {
        this._changeState(STATE.KITE);
      } else {
        this._changeState(STATE.CHASE);
      }
    } else if (ratio <= AI_DECISION.WEAK_RATIO) {
      // Weak — ambush or hide
      if (this._isGoodAmbushOpportunity(bestTarget)) {
        this._changeState(STATE.AMBUSH);
        this._ambushTimer = 0;
        this._ambushPhase = 0;
      } else {
        const hidePos = this._findHidePosition(map, bestTarget);
        if (hidePos) {
          this._changeState(STATE.HIDE);
          this._hideTarget = hidePos;
          this._hideTimer  = 0;
        } else {
          this._changeState(STATE.RETREAT, true);
          this.retreatTimer = 0;
        }
      }
    } else {
      // Evenly matched — normal fight
      if (los && dist <= ENEMY.ATTACK_RANGE) {
        this._changeState(STATE.ATTACK);
      } else {
        this._changeState(STATE.CHASE);
      }
    }
  }

  _changeState(newState, bypassDebounce = false) {
    if (newState === this.state) return;
    if (newState !== STATE.RETREAT && !bypassDebounce && this._stateChangeCooldown > 0) return;

    this.state = newState;
    // AMBUSH requires staying in state longer before next change
    this._stateChangeCooldown = newState === STATE.AMBUSH ? 1.0 : AI_DECISION.STATE_CHANGE_COOLDOWN;
  }

  _calcStrength(entity) {
    const hpRatio = entity.hp / entity.maxHp;
    const level   = (entity.powerLevel || 0) / POWER_LEVEL.MAX;
    const absHp   = entity.hp / 300; // 300 = approx max possible HP (Lv10)
    return (
      hpRatio * AI_DECISION.STRENGTH_HP_RATIO_WEIGHT +
      level   * AI_DECISION.STRENGTH_LEVEL_WEIGHT    +
      absHp   * AI_DECISION.STRENGTH_ABS_HP_WEIGHT
    );
  }

  _scoreTarget(entity, map) {
    if (!entity || !entity.active) return -Infinity;
    const dist    = this._distTo(entity.x, entity.y);
    const hpRatio = entity.hp / entity.maxHp;
    const los     = Collision.hasLineOfSight(map, this.x, this.y, entity.x, entity.y);
    let score = 0;
    score -= dist / 100;
    score -= hpRatio * 2;
    if (los) score += 1.5;
    if (this.memory.engagedWith.has(entity.id)) score += 0.5;
    return score;
  }

  _isGoodAmbushOpportunity(target) {
    if (!target || !target.active) return false;
    return (
      target.hp / target.maxHp <= AI_DECISION.AMBUSH_TARGET_HP_THRESHOLD &&
      this.hp   / this.maxHp   >= AI_DECISION.AMBUSH_SELF_HP_THRESHOLD
    );
  }

  _findHidePosition(map, threat) {
    if (!threat) return null;
    const awayAngle = Math.atan2(this.y - threat.y, this.x - threat.x);
    for (let i = 0; i < 16; i++) {
      const a    = awayAngle + (Math.random() - 0.5) * Math.PI * 0.75;
      const dist = 80 + Math.random() * 120;
      const tx   = this.x + Math.cos(a) * dist;
      const ty   = this.y + Math.sin(a) * dist;
      if (map.isWalkable(tx, ty) && !Collision.hasLineOfSight(map, tx, ty, threat.x, threat.y)) {
        return { x: tx, y: ty };
      }
    }
    return null;
  }

  _findTarget(allEntities, map) {
    let best     = null;
    let bestDist = ENEMY.DETECT_RANGE;
    for (const entity of allEntities) {
      if (entity === this || !entity.active) continue;
      if (entity.id && entity.id.startsWith('enemy_')) continue;
      if (entity.inBush) continue;
      const dist = this._distTo(entity.x, entity.y);
      if (dist < bestDist && Collision.hasLineOfSight(map, this.x, this.y, entity.x, entity.y)) {
        best     = entity;
        bestDist = dist;
      }
    }
    return best;
  }

  _shoot(bullets) {
    bullets.push(new Bullet({
      x:       this.x,
      y:       this.y,
      angle:   this.angle,
      speed:   ENEMY.BULLET_SPEED,
      damage:  ENEMY.BULLET_DAMAGE * this.getDamageMultiplier(),
      range:   ENEMY.BULLET_RANGE,
      radius:  ENEMY.BULLET_RADIUS,
      color:   this.color,
      ownerId: this.id,
    }));
  }

  _distTo(tx, ty) {
    return Math.hypot(tx - this.x, ty - this.y);
  }

  takeDamage(amount, sourceX, sourceY) {
    this.hp -= amount;
    this.hitFlash = GAME.HIT_FLASH_DURATION;

    if (sourceX !== undefined && sourceY !== undefined) {
      this.lastKnownPos = { x: sourceX, y: sourceY };
      // Force immediate re-decision when hit while passive
      if (this.state === STATE.PATROL || this.state === STATE.ALERT || this.state === STATE.HIDE) {
        this._decisionTimer = 0;
      }
    }

    if (this.hp <= 0) {
      this.hp     = 0;
      this.active = false;
    }
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  draw(ctx, camera) {
    if (this.inBush) return;

    const sx = this.x - camera.x;
    const sy = this.y - camera.y;

    // Body
    ctx.fillStyle = this.hitFlash > 0 ? '#ff4444' : this.color;
    ctx.beginPath();
    ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Direction line
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(this.angle) * 22, sy + Math.sin(this.angle) * 22);
    ctx.stroke();

    // HP bar
    const bw = GAME.ENTITY_HP_BAR_WIDTH;
    const bh = GAME.ENTITY_HP_BAR_HEIGHT;
    const bx = sx - bw / 2;
    const by = sy - this.radius - 14;

    ctx.fillStyle = '#cc0000';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#44cc44';
    ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), bh);

    // Regen indicator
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

    let topLabelY = by - 3;

    // Power level label
    if (this.powerLevel > 0) {
      const lvText  = `Lv.${this.powerLevel}`;
      const lvColor = POWER_LEVEL.LABEL_COLORS[this.powerLevel];
      const lvY     = by - 17;
      topLabelY     = lvY;
      ctx.font      = '11px sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(lvText).width;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx - tw / 2 - 4, lvY - 11, tw + 8, 14);
      ctx.fillStyle = lvColor;
      ctx.fillText(lvText, sx, lvY);
    }

    // State icon (above level/name label)
    const icon = STATE_ICON[this.state];
    if (icon) {
      const iconY = topLabelY - 14;
      ctx.font      = '12px sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(icon.text).width;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - tw / 2 - 4, iconY - 11, tw + 8, 14);
      ctx.fillStyle = icon.color;
      ctx.fillText(icon.text, sx, iconY);
    }
  }
}
