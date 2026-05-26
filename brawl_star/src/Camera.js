import { MAP, CANVAS } from './Constants.js';

const MAP_WIDTH  = MAP.COLS * MAP.TILE_SIZE;
const MAP_HEIGHT = MAP.ROWS * MAP.TILE_SIZE;

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
  }

  update(targetX, targetY) {
    this.x = Math.max(0, Math.min(targetX - CANVAS.WIDTH  / 2, MAP_WIDTH  - CANVAS.WIDTH));
    this.y = Math.max(0, Math.min(targetY - CANVAS.HEIGHT / 2, MAP_HEIGHT - CANVAS.HEIGHT));
  }

  worldToScreen(worldX, worldY) {
    return { x: worldX - this.x, y: worldY - this.y };
  }

  screenToWorld(screenX, screenY) {
    return { x: screenX + this.x, y: screenY + this.y };
  }

  isVisible(worldX, worldY, radius = 0) {
    return (
      worldX + radius > this.x &&
      worldX - radius < this.x + CANVAS.WIDTH &&
      worldY + radius > this.y &&
      worldY - radius < this.y + CANVAS.HEIGHT
    );
  }
}
