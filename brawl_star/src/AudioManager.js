export class AudioManager {
  constructor() {
    this.ctx     = new (window.AudioContext || window.webkitAudioContext)();
    this.enabled = true;
  }

  _play(type, frequency, duration, volume = 0.3, startOffset = 0) {
    if (!this.enabled) return;

    const t   = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);

    gain.gain.setValueAtTime(volume, t);
    gain.gain.linearRampToValueAtTime(0, t + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + duration);
  }

  playShoot() {
    if (!this.enabled) return;
    const t    = this.ctx.currentTime;
    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.linearRampToValueAtTime(220, t + 0.08);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.08);
  }

  playHit() {
    this._play('sawtooth', 180, 0.12, 0.2);
  }

  playDeath() {
    this._play('sawtooth', 120, 0.3, 0.4, 0);
    this._play('sine',      60, 0.4, 0.3, 0.1);
  }

  playSkill() {
    this._play('square', 660, 0.15, 0.25, 0);
    this._play('square', 880, 0.1,  0.2,  0.1);
  }

  playVictory() {
    const notes = [262, 330, 392, 523];
    notes.forEach((freq, i) => {
      this._play('sine', freq, 0.25, 0.3, i * 0.18);
    });
  }

  playPowerUp() {
    this._play('sine', 440, 0.06, 0.2,  0);
    this._play('sine', 660, 0.06, 0.2,  0.06);
    this._play('sine', 880, 0.1,  0.25, 0.12);
  }

  resume() {
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
  }
}
