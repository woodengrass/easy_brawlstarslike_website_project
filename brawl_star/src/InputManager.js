export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false };

    this._onKeyDown = e => {
      if (e.code === 'Space') e.preventDefault();
      this.keys[e.code] = true;
    };
    this._onKeyUp = e => {
      this.keys[e.code] = false;
    };
    this._onMouseMove = e => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    };
    this._onMouseDown = () => { this.mouse.down = true; };
    this._onMouseUp   = () => { this.mouse.down = false; };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup',   this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    canvas.addEventListener('mouseup',   this._onMouseUp);
  }

  isDown(code) {
    return this.keys[code] === true;
  }

  isMouseDown() {
    return this.mouse.down;
  }

  getMousePos() {
    return { x: this.mouse.x, y: this.mouse.y };
  }

  getMouseWorldPos(camera) {
    return { x: this.mouse.x + camera.x, y: this.mouse.y + camera.y };
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup',   this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    this.canvas.removeEventListener('mouseup',   this._onMouseUp);
  }
}
