import { randRange } from './utils.js';

class Particle {
  constructor(x, y, vx, vy, color, life, size) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.gravity = 80;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
  }

  get alpha() {
    return Math.max(0, this.life / this.maxLife);
  }

  get dead() {
    return this.life <= 0;
  }
}

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  // Swish sparkles
  swish(x, y) {
    const colors = ['#ffff00', '#ffcc00', '#ffffff', '#ffee88'];
    for (let i = 0; i < 15; i++) {
      this.particles.push(new Particle(
        x + randRange(-10, 10),
        y + randRange(-5, 5),
        randRange(-60, 60),
        randRange(-80, -20),
        colors[Math.floor(Math.random() * colors.length)],
        randRange(0.4, 0.8),
        randRange(1, 3)
      ));
    }
  }

  // Brick dust
  brick(x, y) {
    const colors = ['#aa6633', '#886644', '#664422'];
    for (let i = 0; i < 8; i++) {
      this.particles.push(new Particle(
        x + randRange(-5, 5),
        y + randRange(-5, 5),
        randRange(-50, -10),
        randRange(-40, 0),
        colors[Math.floor(Math.random() * colors.length)],
        randRange(0.3, 0.6),
        randRange(1, 2)
      ));
    }
  }

  // Fire burst
  fireBurst(x, y) {
    const colors = ['#ff4400', '#ff8800', '#ffcc00', '#ff6600'];
    for (let i = 0; i < 20; i++) {
      this.particles.push(new Particle(
        x + randRange(-8, 8),
        y + randRange(-8, 8),
        randRange(-80, 80),
        randRange(-120, -40),
        colors[Math.floor(Math.random() * colors.length)],
        randRange(0.5, 1.0),
        randRange(2, 4)
      ));
    }
  }

  // Score popup number
  scorePopup(x, y, points) {
    // This is handled separately since it's text, not a particle
    this.particles.push({
      x, y,
      vx: 0,
      vy: -30,
      text: `+${points}`,
      life: 1.0,
      maxLife: 1.0,
      gravity: 0,
      size: 10,
      color: '#ffff00',
      get alpha() { return Math.max(0, this.life / this.maxLife); },
      get dead() { return this.life <= 0; },
      update(dt) {
        this.life -= dt;
        this.y += this.vy * dt;
      },
    });
  }

  update(dt) {
    for (const p of this.particles) {
      p.update(dt);
    }
    this.particles = this.particles.filter(p => !p.dead);
  }

  render(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      if (p.text) {
        ctx.font = `bold ${p.size}px monospace`;
        ctx.fillStyle = '#000';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}
