import { GAME } from './constants.js';
import { drawText } from './utils.js';

export class Announcer {
  constructor() {
    this.messages = []; // { text, timer, duration, color, scale }
  }

  show(text, color = '#ffffff', duration = 1.5) {
    this.messages.push({
      text,
      timer: 0,
      duration,
      color,
      scale: 0,
    });
  }

  update(dt) {
    for (const msg of this.messages) {
      msg.timer += dt;
      // Scale up quickly then hold
      if (msg.timer < 0.15) {
        msg.scale = (msg.timer / 0.15) * 1.2;
      } else if (msg.timer < 0.25) {
        msg.scale = 1.2 - ((msg.timer - 0.15) / 0.1) * 0.2;
      } else {
        msg.scale = 1;
      }
    }
    // Remove expired
    this.messages = this.messages.filter(m => m.timer < m.duration);
  }

  render(ctx) {
    const cx = GAME.CANVAS_W / 2;

    for (let i = 0; i < this.messages.length; i++) {
      const msg = this.messages[i];
      const fadeStart = msg.duration - 0.4;
      let alpha = 1;
      if (msg.timer > fadeStart) {
        alpha = 1 - (msg.timer - fadeStart) / 0.4;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, 100 + i * 28);
      ctx.scale(msg.scale, msg.scale);

      // Size based on importance
      let size = 16;
      if (msg.text === "HE'S ON FIRE!" || msg.text === 'BUZZER BEATER!') {
        size = 22;
      } else if (msg.text === 'SWISH!' || msg.text === 'FROM DOWNTOWN!') {
        size = 18;
      }

      drawText(ctx, msg.text, 0, -size / 2, size, msg.color, 'center');

      ctx.restore();
    }
  }
}
