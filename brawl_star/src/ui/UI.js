import { UI as U, PLAYER, CANVAS, GAME } from '../Constants.js';

export class UI {
  constructor() {
    this.killMessages = [];
  }

  addKillMessage(text) {
    this.killMessages.push({ text, timer: GAME.KILL_MSG_DURATION });
  }

  update(dt) {
    for (const msg of this.killMessages) msg.timer -= dt;
    this.killMessages = this.killMessages.filter(m => m.timer > 0);
  }

  // draw(ctx, player, aliveCount, mouseScreenPos)
  draw(ctx, player, aliveCount, mouseScreenPos) {
    // ── 1. Player HUD ─────────────────────────────────────────────────────

    // Avatar circle
    ctx.fillStyle = '#1a3a7a';
    ctx.beginPath();
    ctx.arc(35, 35, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4488ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // HP bar background
    ctx.fillStyle = '#440000';
    ctx.fillRect(U.HP_BAR_X, U.HP_BAR_Y, U.HP_BAR_WIDTH, U.HP_BAR_HEIGHT);

    // HP bar fill
    const hpRatio = Math.max(0, player.hp / player.maxHp);
    ctx.fillStyle = '#00cc44';
    ctx.fillRect(U.HP_BAR_X, U.HP_BAR_Y, U.HP_BAR_WIDTH * hpRatio, U.HP_BAR_HEIGHT);

    // HP text
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HP: ${Math.ceil(player.hp)}`, U.HP_BAR_X + U.HP_BAR_WIDTH + 6, U.HP_BAR_Y + 9);

    // Skill icon
    const skillCooldownRatio = Math.max(0, player.skillCooldown / PLAYER.SKILL_COOLDOWN);
    const skillReady = player.skillCooldown <= 0;

    ctx.beginPath();
    ctx.arc(U.SKILL_ICON_X, U.SKILL_ICON_Y, U.SKILL_ICON_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = skillReady ? '#2288ff' : '#555555';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (!skillReady) {
      // Cooldown pie overlay (grey sector over the skill icon)
      ctx.beginPath();
      ctx.moveTo(U.SKILL_ICON_X, U.SKILL_ICON_Y);
      ctx.arc(
        U.SKILL_ICON_X, U.SKILL_ICON_Y,
        U.SKILL_ICON_RADIUS,
        -Math.PI / 2,
        -Math.PI / 2 + skillCooldownRatio * Math.PI * 2
      );
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fill();

      // Countdown number
      ctx.fillStyle = '#aaaaaa';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(Math.ceil(player.skillCooldown), U.SKILL_ICON_X, U.SKILL_ICON_Y + 4);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('大招', U.SKILL_ICON_X, U.SKILL_ICON_Y + 4);
    }

    // Skill label
    ctx.fillStyle = '#cccccc';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Space', U.SKILL_ICON_X + U.SKILL_ICON_RADIUS + 6, U.SKILL_ICON_Y + 4);

    // ── 2. Alive count (top right) ────────────────────────────────────────

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`👥 存活: ${aliveCount} 人`, CANVAS.WIDTH - 20, 30);

    // ── 3. Kill messages (bottom right) ───────────────────────────────────

    const msgBaseY = CANVAS.HEIGHT - 20;
    for (let i = this.killMessages.length - 1; i >= 0; i--) {
      const msg   = this.killMessages[i];
      const alpha = Math.min(1, msg.timer / 0.5);
      const offsetY = (this.killMessages.length - 1 - i) * 24;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle   = '#ffffff';
      ctx.font        = '14px sans-serif';
      ctx.textAlign   = 'right';
      ctx.fillText(msg.text, CANVAS.WIDTH - 20, msgBaseY - offsetY);
      ctx.restore();
    }

    // ── 4. Crosshair ──────────────────────────────────────────────────────

    if (mouseScreenPos) {
      const { x, y } = mouseScreenPos;
      const size = 10, gap = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth   = 1.5;
      ctx.beginPath();
      // Horizontal arms
      ctx.moveTo(x - size, y);
      ctx.lineTo(x - gap,  y);
      ctx.moveTo(x + gap,  y);
      ctx.lineTo(x + size, y);
      // Vertical arms
      ctx.moveTo(x, y - size);
      ctx.lineTo(x, y - gap);
      ctx.moveTo(x, y + gap);
      ctx.lineTo(x, y + size);
      ctx.stroke();
    }
  }

  drawGameOver(ctx, win, player, aliveCount) {
    // Dim overlay
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

    const cx = CANVAS.WIDTH  / 2;
    const cy = CANVAS.HEIGHT / 2;

    // Result title
    ctx.font      = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = win ? '#FFD700' : '#ff4444';
    ctx.fillText(win ? '勝利！' : '淘汰！', cx, cy - 60);

    // Stats
    const minutes = Math.floor(player.surviveTime / 60);
    const seconds = Math.floor(player.surviveTime % 60);
    const timeStr = `${minutes}:${String(seconds).padStart(2, '0')}`;

    ctx.font      = '22px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`存活時間：${timeStr}`, cx, cy);
    ctx.fillText(`擊殺數：${player.kills}`, cx, cy + 32);

    if (!win) {
      ctx.fillText(`剩餘 ${aliveCount} 名敵人`, cx, cy + 64);
    }

    // Restart prompt
    ctx.font      = '18px sans-serif';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('按 R 重新開始', cx, cy + 110);
  }
}
