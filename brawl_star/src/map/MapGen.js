import { MAP } from '../Constants.js';

const { ROWS, COLS, TILES } = MAP;
const CENTER_R1 = 35, CENTER_C1 = 35;
const CENTER_R2 = 44, CENTER_C2 = 44;

export class MapGen {
  generate() {
    const grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(TILES.GRASS));

    this._buildBorder(grid);
    this._buildSymmetricWalls(grid);
    this._buildCornerRooms(grid);
    this._buildWater(grid);
    this._buildBushes(grid);
    this._clearCenter(grid);

    return grid;
  }

  // ── border ────────────────────────────────────────────────────────────────

  _buildBorder(grid) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (r < 2 || r >= ROWS - 2 || c < 2 || c >= COLS - 2) {
          grid[r][c] = TILES.WALL;
        }
      }
    }
  }

  // ── symmetric walls ───────────────────────────────────────────────────────

  _buildSymmetricWalls(grid) {
    const halfCols = Math.floor(COLS / 2);
    let placed = 0;
    let attempts = 0;

    while (placed < 20 && attempts < 2000) {
      attempts++;
      const isWide = Math.random() < 0.5;
      const rSpan  = isWide ? 2 : 3;
      const cSpan  = isWide ? 3 : 2;

      const r = 2 + Math.floor(Math.random() * (ROWS - 4 - rSpan));
      const c = 2 + Math.floor(Math.random() * (halfCols - 2 - cSpan));

      if (!this._rectClear(grid, r, c, rSpan, cSpan)) continue;
      if (this._rectOverlapsCenter(r, c, rSpan, cSpan))  continue;

      const mirror = COLS - 1 - (c + cSpan - 1);
      if (!this._rectClear(grid, r, mirror, rSpan, cSpan)) continue;

      this._setRect(grid, r, c,      rSpan, cSpan, TILES.WALL);
      this._setRect(grid, r, mirror, rSpan, cSpan, TILES.WALL);
      placed++;
    }
  }

  _rectClear(grid, r, c, rows, cols) {
    for (let dr = 0; dr < rows; dr++) {
      for (let dc = 0; dc < cols; dc++) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return false;
        if (grid[nr][nc] === TILES.WALL) return false;
      }
    }
    return true;
  }

  _rectOverlapsCenter(r, c, rows, cols) {
    return !(r + rows - 1 < CENTER_R1 || r > CENTER_R2 ||
             c + cols - 1 < CENTER_C1 || c > CENTER_C2);
  }

  // ── corner rooms ──────────────────────────────────────────────────────────

  _buildCornerRooms(grid) {
    // Each room: [startR, startC, entranceR, entranceC]
    const rooms = [
      { r: 3, c: 3,           entR: 5,          entC: 9  },  // top-left,  entrance right
      { r: 3, c: COLS - 9,    entR: 5,          entC: COLS - 10 }, // top-right, entrance left
      { r: ROWS - 9, c: 3,    entR: ROWS - 6,   entC: 9  },  // bot-left,  entrance right
      { r: ROWS - 9, c: COLS - 9, entR: ROWS - 6, entC: COLS - 10 }, // bot-right, entrance left
    ];

    for (const { r, c, entR, entC } of rooms) {
      // Fill 6x6 with grass first
      this._setRect(grid, r, c, 6, 6, TILES.GRASS);
      // Walls around perimeter
      for (let dr = 0; dr < 6; dr++) {
        for (let dc = 0; dc < 6; dc++) {
          if (dr === 0 || dr === 5 || dc === 0 || dc === 5) {
            grid[r + dr][c + dc] = TILES.WALL;
          }
        }
      }
      // Entrance
      if (entR >= 0 && entR < ROWS && entC >= 0 && entC < COLS) {
        grid[entR][entC] = TILES.GRASS;
      }
    }
  }

  // ── water ─────────────────────────────────────────────────────────────────

  _buildWater(grid) {
    let placed = 0;
    let attempts = 0;

    while (placed < 20 && attempts < 2000) {
      attempts++;
      const r = 2 + Math.floor(Math.random() * (ROWS - 6));
      const c = 2 + Math.floor(Math.random() * (COLS - 6));

      if (this._isCenterArea(r, c) || this._isCenterArea(r + 1, c + 1)) continue;

      let ok = true;
      for (let dr = 0; dr < 2 && ok; dr++) {
        for (let dc = 0; dc < 2 && ok; dc++) {
          const nr = r + dr, nc = c + dc;
          if (grid[nr][nc] !== TILES.GRASS) ok = false;
        }
      }
      if (!ok) continue;

      this._setRect(grid, r, c, 2, 2, TILES.WATER);
      placed++;
    }
  }

  // ── bushes ────────────────────────────────────────────────────────────────

  _buildBushes(grid) {
    let placed = 0;
    let attempts = 0;

    while (placed < 80 && attempts < 5000) {
      attempts++;
      const r = 2 + Math.floor(Math.random() * (ROWS - 4));
      const c = 2 + Math.floor(Math.random() * (COLS - 4));
      if (grid[r][c] === TILES.GRASS) {
        grid[r][c] = TILES.BUSH;
        placed++;
      }
    }
  }

  // ── clear center ──────────────────────────────────────────────────────────

  _clearCenter(grid) {
    this._setRect(grid, CENTER_R1, CENTER_C1,
      CENTER_R2 - CENTER_R1 + 1,
      CENTER_C2 - CENTER_C1 + 1,
      TILES.GRASS);
  }

  // ── helpers ───────────────────────────────────────────────────────────────

  _setRect(grid, r, c, rows, cols, tile) {
    for (let dr = 0; dr < rows; dr++) {
      for (let dc = 0; dc < cols; dc++) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
          grid[nr][nc] = tile;
        }
      }
    }
  }

  _isSafe(grid, r, c, margin = 2) {
    return r >= margin && r < ROWS - margin && c >= margin && c < COLS - margin;
  }

  _isCenterArea(r, c) {
    return r >= CENTER_R1 && r <= CENTER_R2 && c >= CENTER_C1 && c <= CENTER_C2;
  }
}
