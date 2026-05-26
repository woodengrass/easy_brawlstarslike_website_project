import { MAP, CANVAS } from '../Constants.js';
import { MapGen } from './MapGen.js';

const { ROWS, COLS, TILE_SIZE, TILES, COLORS } = MAP;

export class Map {
  constructor() {
    const gen = new MapGen();
    this.grid = gen.generate();
    this.tileSize = TILE_SIZE;
  }

  getTile(row, col) {
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return TILES.WALL;
    return this.grid[row][col];
  }

  getTileAt(worldX, worldY) {
    const col = Math.floor(worldX / this.tileSize);
    const row = Math.floor(worldY / this.tileSize);
    return this.getTile(row, col);
  }

  isWalkable(worldX, worldY) {
    const t = this.getTileAt(worldX, worldY);
    return t !== TILES.WALL && t !== TILES.WATER;
  }

  isWall(worldX, worldY) {
    return this.getTileAt(worldX, worldY) === TILES.WALL;
  }

  isWater(worldX, worldY) {
    return this.getTileAt(worldX, worldY) === TILES.WATER;
  }

  isBush(worldX, worldY) {
    return this.getTileAt(worldX, worldY) === TILES.BUSH;
  }

  getRandomWalkablePosition() {
    const margin = 3;
    let attempts = 0;
    while (attempts < 10000) {
      const row = margin + Math.floor(Math.random() * (ROWS - margin * 2));
      const col = margin + Math.floor(Math.random() * (COLS - margin * 2));
      if (this.grid[row][col] !== TILES.WALL && this.grid[row][col] !== TILES.WATER) {
        return {
          x: (col + 0.5) * this.tileSize,
          y: (row + 0.5) * this.tileSize,
        };
      }
      attempts++;
    }
    // Fallback to map center
    return {
      x: (COLS / 2) * this.tileSize,
      y: (ROWS / 2) * this.tileSize,
    };
  }

  draw(ctx, camera) {
    const ts = this.tileSize;

    const colStart = Math.max(0, Math.floor(camera.x / ts));
    const colEnd   = Math.min(COLS - 1, Math.floor((camera.x + CANVAS.WIDTH)  / ts));
    const rowStart = Math.max(0, Math.floor(camera.y / ts));
    const rowEnd   = Math.min(ROWS - 1, Math.floor((camera.y + CANVAS.HEIGHT) / ts));

    for (let r = rowStart; r <= rowEnd; r++) {
      for (let c = colStart; c <= colEnd; c++) {
        const tile = this.grid[r][c];
        const sx = c * ts - camera.x;
        const sy = r * ts - camera.y;

        switch (tile) {
          case TILES.GRASS:
            ctx.fillStyle = COLORS.GRASS;
            ctx.fillRect(sx, sy, ts, ts);
            break;

          case TILES.WALL:
            ctx.fillStyle = COLORS.WALL;
            ctx.fillRect(sx, sy, ts, ts);
            ctx.strokeStyle = COLORS.WALL_BORDER;
            ctx.lineWidth = 2;
            ctx.strokeRect(sx + 1, sy + 1, ts - 2, ts - 2);
            break;

          case TILES.BUSH:
            ctx.fillStyle = COLORS.GRASS;
            ctx.fillRect(sx, sy, ts, ts);
            ctx.fillStyle = COLORS.BUSH;
            ctx.fillRect(sx, sy, ts, ts);
            break;

          case TILES.WATER:
            ctx.fillStyle = COLORS.WATER;
            ctx.fillRect(sx, sy, ts, ts);
            break;

          case TILES.POISON:
            ctx.fillStyle = COLORS.GRASS;
            ctx.fillRect(sx, sy, ts, ts);
            ctx.fillStyle = COLORS.POISON;
            ctx.fillRect(sx, sy, ts, ts);
            break;

          default:
            ctx.fillStyle = COLORS.GRASS;
            ctx.fillRect(sx, sy, ts, ts);
        }
      }
    }
  }
}
