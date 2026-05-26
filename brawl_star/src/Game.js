import { CANVAS, GAME, ENEMY, MAP } from './Constants.js';
import { Camera }        from './Camera.js';
import { InputManager }  from './InputManager.js';
import { Map as GameMap } from './map/Map.js';
import { PoisonZone }    from './map/PoisonZone.js';
import { Player }        from './entities/Player.js';
import { Enemy }         from './entities/Enemy.js';
import { Particle }      from './entities/Particle.js';
import { Crate }         from './entities/Crate.js';
import { PowerCube }     from './entities/PowerCube.js';
import { UI }            from './ui/UI.js';
import { Scene }         from './ui/Scene.js';
import { AudioManager }  from './AudioManager.js';

export class Game {
  constructor() {
    this.canvas        = document.getElementById('gameCanvas');
    this.canvas.width  = CANVAS.WIDTH;
    this.canvas.height = CANVAS.HEIGHT;
    this.ctx           = this.canvas.getContext('2d');

    this.camera = new Camera();
    this.input  = new InputManager(this.canvas);
    this.scene  = new Scene();
    this.audio  = new AudioManager();
    this.ui     = new UI();

    this.map        = null;
    this.player     = null;
    this.enemies    = [];
    this.bullets    = [];
    this.particles  = [];
    this.crates     = [];
    this.powerCubes = [];
    this.poisonZone = null;
    this.gameOver   = false;
    this.win        = false;

    this._handleClick = this._handleClick.bind(this);
    this.canvas.addEventListener('click', this._handleClick);

    window.addEventListener('keydown', e => {
      if (e.code === 'KeyR' && this.gameOver) {
        this.scene.toGame();
        this._initGame();
      }
    });
  }

  _initGame() {
    this.map        = new GameMap();
    this.bullets    = [];
    this.particles  = [];
    this.crates     = [];
    this.powerCubes = [];
    this.gameOver   = false;
    this.win        = false;
    this.poisonZone = new PoisonZone();

    // Spawn player — 5-tile margin from edges
    const MARGIN_PX = 5 * MAP.TILE_SIZE;
    const MAP_W     = MAP.COLS * MAP.TILE_SIZE;
    const MAP_H     = MAP.ROWS * MAP.TILE_SIZE;
    let playerPos;
    for (let i = 0; i < 1000; i++) {
      const pos = this.map.getRandomWalkablePosition();
      if (pos.x > MARGIN_PX && pos.x < MAP_W - MARGIN_PX &&
          pos.y > MARGIN_PX && pos.y < MAP_H - MARGIN_PX) {
        playerPos = pos;
        break;
      }
    }
    if (!playerPos) playerPos = this.map.getRandomWalkablePosition();
    this.player = new Player(playerPos.x, playerPos.y);

    // Spawn enemies with minimum mutual distance
    this.enemies = [];
    let attempts = 0;
    while (this.enemies.length < ENEMY.COUNT && attempts < 5000) {
      attempts++;
      const pos = this.map.getRandomWalkablePosition();
      if (Math.hypot(pos.x - this.player.x, pos.y - this.player.y) < GAME.SPAWN_MIN_DISTANCE) continue;
      const tooClose = this.enemies.some(e =>
        Math.hypot(pos.x - e.x, pos.y - e.y) < GAME.SPAWN_MIN_DISTANCE
      );
      if (tooClose) continue;
      this.enemies.push(new Enemy(pos.x, pos.y, this.enemies.length));
    }

    // Spawn crates: divide map into 6×5 = 30 zones, place 1 per zone
    const ZONE_COLS = 6;
    const ZONE_ROWS = 5;
    const zoneW = MAP.COLS / ZONE_COLS;
    const zoneH = MAP.ROWS / ZONE_ROWS;

    for (let zr = 0; zr < ZONE_ROWS; zr++) {
      for (let zc = 0; zc < ZONE_COLS; zc++) {
        for (let att = 0; att < 40; att++) {
          const col = Math.min(MAP.COLS - 2, Math.floor((zc + Math.random()) * zoneW));
          const row = Math.min(MAP.ROWS - 2, Math.floor((zr + Math.random()) * zoneH));
          const tile = this.map.getTile(row, col);
          if (tile !== MAP.TILES.GRASS && tile !== MAP.TILES.BUSH) continue;
          const cx = (col + 0.5) * MAP.TILE_SIZE;
          const cy = (row + 0.5) * MAP.TILE_SIZE;
          if (Math.hypot(cx - this.player.x, cy - this.player.y) < GAME.SPAWN_MIN_DISTANCE) continue;
          this.crates.push(new Crate(cx, cy));
          break;
        }
      }
    }

    this.camera.update(this.player.x, this.player.y);
  }

  update(dt) {
    if (this.scene.isStart() || this.scene.isOver()) return;
    if (!this.player) return;

    const allEntities   = [this.player, ...this.enemies];
    const mouseWorldPos = this.input.getMouseWorldPos(this.camera);

    // 1. Player
    if (this.player.active) {
      this.player.update(dt, this.input, this.map, this.bullets, mouseWorldPos);
    }

    // 2. Enemies — snapshot active flags for kill detection
    const prevActive = this.enemies.map(e => e.active);
    for (const enemy of this.enemies) {
      if (enemy.active) enemy.update(dt, this.map, this.bullets, allEntities, this.powerCubes);
    }

    // 3. Bullets — entity hits, then crate hits
    for (const bullet of this.bullets) {
      bullet.update(dt, this.map);

      if (bullet.active) {
        for (const entity of allEntities) {
          if (bullet.checkHit(entity)) {
            this.particles.push(...Particle.burst(entity.x, entity.y));
            this.audio.playHit();
            break;
          }
        }
      }

      if (bullet.active) {
        for (const crate of this.crates) {
          if (!crate.active) continue;
          if (this._bulletHitsCrate(bullet, crate)) {
            bullet.active = false;
            this.particles.push(...Particle.burst(crate.x, crate.y));
            this.audio.playHit();
            const destroyed = crate.takeDamage();
            if (destroyed) {
              this.powerCubes.push(new PowerCube(crate.x, crate.y));
            }
            break;
          }
        }
      }
    }
    this.bullets = this.bullets.filter(b => b.active || b.hitFlash > 0);

    // 4. PowerCubes — update, then collection
    for (const cube of this.powerCubes) cube.update(dt);
    this.powerCubes = this.powerCubes.filter(c => c.active);

    if (this.player.active) {
      for (const cube of this.powerCubes) {
        if (!cube.active) continue;
        if (Math.hypot(this.player.x - cube.x, this.player.y - cube.y) <
            this.player.radius + cube.radius) {
          this.player.addPowerCube();
          cube.active = false;
          this.ui.addKillMessage('能量升級！Lv.' + this.player.powerLevel);
          this.audio.playPowerUp();
        }
      }
    }

    for (const enemy of this.enemies) {
      if (!enemy.active) continue;
      for (const cube of this.powerCubes) {
        if (!cube.active) continue;
        if (Math.hypot(enemy.x - cube.x, enemy.y - cube.y) <
            enemy.radius + cube.radius) {
          enemy.addPowerCube();
          cube.active = false;
        }
      }
    }

    // 5. Particles
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter(p => p.active);

    // 6. Poison zone
    this.poisonZone.update(dt, allEntities);

    // 7. Camera
    if (this.player.active) this.camera.update(this.player.x, this.player.y);

    // 8. UI timer
    this.ui.update(dt);

    // 9. Kill detection
    for (let i = 0; i < this.enemies.length; i++) {
      if (prevActive[i] && !this.enemies[i].active) {
        this.ui.addKillMessage(`擊殺 ${this.enemies[i].name}！`);
        this.audio.playDeath();
        if (this.player.active) this.player.kills++;
      }
    }

    // 10. Win / lose checks
    if (!this.player.active && !this.gameOver) {
      this.gameOver = true;
      this.win      = false;
      this.scene.toOver();
    }
    if (this.enemies.every(e => !e.active) && !this.gameOver) {
      this.gameOver = true;
      this.win      = true;
      this.scene.toOver();
      this.audio.playVictory();
    }
  }

  draw() {
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

    if (this.scene.isStart()) {
      this.scene.drawStart(this.ctx);
      return;
    }

    if (!this.player) return;

    // World-space layer
    this.map.draw(this.ctx, this.camera);
    this.poisonZone.draw(this.ctx, this.camera);
    this.crates.forEach(c => c.active && c.draw(this.ctx, this.camera));
    this.powerCubes.forEach(p => p.active && p.draw(this.ctx, this.camera));
    this.particles.forEach(p => p.draw(this.ctx, this.camera));
    this.bullets.forEach(b => b.draw(this.ctx, this.camera));
    this.enemies.forEach(e => { if (e.active) e.draw(this.ctx, this.camera); });
    if (this.player.active) this.player.draw(this.ctx, this.camera);

    // Screen-space HUD
    const aliveCount = this.enemies.filter(e => e.active).length + (this.player.active ? 1 : 0);
    this.ui.draw(this.ctx, this.player, aliveCount, this.input.getMousePos());

    // Game-over overlay
    if (this.scene.isOver()) {
      const aliveEnemies = this.enemies.filter(e => e.active).length;
      this.ui.drawGameOver(this.ctx, this.win, this.player, aliveEnemies);
    }
  }

  _bulletHitsCrate(bullet, crate) {
    const hs    = crate.size / 2;
    const nearX = Math.max(crate.x - hs, Math.min(bullet.x, crate.x + hs));
    const nearY = Math.max(crate.y - hs, Math.min(bullet.y, crate.y + hs));
    return Math.hypot(bullet.x - nearX, bullet.y - nearY) < bullet.radius;
  }

  _handleClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    this.audio.resume();
    const action = this.scene.handleClick(x, y);
    if (action === 'start' || action === 'restart') {
      this.scene.toGame();
      this._initGame();
    }
  }

  start() {
    let lastTime = performance.now();
    const loop = (timestamp) => {
      const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
      lastTime = timestamp;
      this.update(dt);
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
