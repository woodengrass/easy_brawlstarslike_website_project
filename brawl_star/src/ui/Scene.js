import { CANVAS } from '../Constants.js';

export const SCENE = { START: 'start', GAME: 'game', OVER: 'over' };

export class Scene {
  constructor() {
    this.current       = SCENE.START;
    this.startButton   = { x: CANVAS.WIDTH / 2, y: 360, w: 160, h: 50 };
    this.restartButton = { x: CANVAS.WIDTH / 2, y: 420, w: 160, h: 50 };
  }

  isStart() { return this.current === SCENE.START; }
  isGame()  { return this.current === SCENE.GAME;  }
  isOver()  { return this.current === SCENE.OVER;  }

  toGame()  { this.current = SCENE.GAME;  }
  toOver()  { this.current = SCENE.OVER;  }
  toStart() { this.current = SCENE.START; }

  drawStart(ctx) {
    const cx = CANVAS.WIDTH  / 2;
    const cy = CANVAS.HEIGHT / 2;

    // Background
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

    // Decorative glow behind title
    const grad = ctx.createRadialGradient(cx, cy - 80, 20, cx, cy - 80, 200);
    grad.addColorStop(0, 'rgba(255,200,0,0.15)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

    // Title
    ctx.font      = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFD700';
    ctx.fillText('荒野亂鬥', cx, cy - 100);

    // Subtitle
    ctx.font      = '24px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('生死鬥模式', cx, cy - 52);

    // Tagline
    ctx.font      = '16px sans-serif';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('最後存活者獲勝', cx, cy - 18);

    // Start button
    this._drawButton(ctx, this.startButton, '#1a3a8a', '#4488ff', '開始遊戲');

    // Controls hint
    ctx.font      = '13px sans-serif';
    ctx.fillStyle = '#777777';
    ctx.fillText('WASD 移動  |  滑鼠瞄準  |  左鍵射擊  |  Space 大招', cx, cy + 230);
  }

  handleClick(mouseX, mouseY) {
    if (this.isStart() && this._isInButton(this.startButton, mouseX, mouseY)) {
      return 'start';
    }
    if (this.isOver() && this._isInButton(this.restartButton, mouseX, mouseY)) {
      return 'restart';
    }
    return null;
  }

  _isInButton(btn, mx, my) {
    return (
      mx > btn.x - btn.w / 2 && mx < btn.x + btn.w / 2 &&
      my > btn.y - btn.h / 2 && my < btn.y + btn.h / 2
    );
  }

  _drawButton(ctx, btn, bgColor, borderColor, label) {
    const x = btn.x - btn.w / 2;
    const y = btn.y - btn.h / 2;
    const r = 10; // corner radius

    // Background (rounded rect)
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + btn.w - r, y);
    ctx.arcTo(x + btn.w, y,           x + btn.w, y + r,         r);
    ctx.lineTo(x + btn.w, y + btn.h - r);
    ctx.arcTo(x + btn.w, y + btn.h,   x + btn.w - r, y + btn.h, r);
    ctx.lineTo(x + r, y + btn.h);
    ctx.arcTo(x,       y + btn.h,     x, y + btn.h - r,          r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x,       y,             x + r, y,                   r);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = borderColor;
    ctx.lineWidth   = 2;
    ctx.stroke();

    // Label
    ctx.fillStyle = '#ffffff';
    ctx.font      = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, btn.x, btn.y + 7);
  }
}
