import { SHOT, HOOP, GAME } from './constants.js';
import { lerp } from './utils.js';

export class Ball {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.visible = false;
    this.inFlight = false;
    this.rotation = 0;
    this.radius = 5;

    // Arc parameters
    this.startX = 0;
    this.startY = 0;
    this.endX = 0;
    this.endY = 0;
    this.arcHeight = 0;
    this.flightTime = 0;
    this.flightDuration = SHOT.ARC_DURATION;

    // Post-shot physics
    this.vx = 0;
    this.vy = 0;
    this.bouncing = false;
    this.bounceTimer = 0;
    this.gravity = 450;
    this.bounciness = 0.55;

    // Rim rattle state
    this.rattling = false;
    this.rattleTime = 0;
    this.rattleDuration = 0;
    this.rattleAngle = 0;
    this.rattleResult = false; // true = falls in, false = falls out

    // Result
    this.shotResult = null;
    this.resultProcessed = false;
    this.onShotComplete = null;
    this.onRimHit = null; // called when ball hits rim (rattle start)

    // "Through hoop" state for rendering order
    this.throughHoop = false;
    this.belowRim = false;

    // Floor level
    this.floorY = GAME.CANVAS_H * 0.6 + 5;
  }

  shoot(fromX, fromY, meterZone, makeChance) {
    this.visible = true;
    this.inFlight = true;
    this.bouncing = false;
    this.rattling = false;
    this.flightTime = 0;
    this.rotation = 0;
    this.resultProcessed = false;
    this.throughHoop = false;
    this.belowRim = false;

    this.startX = fromX;
    this.startY = fromY - 20;

    const makes = Math.random() < makeChance;
    const hoopCenterX = HOOP.X;
    const hoopCenterY = HOOP.Y;

    if (meterZone === 'perfect') {
      this.endX = hoopCenterX;
      this.endY = hoopCenterY - 6; // arrive above rim
      this.arcHeight = 85;
      this.shotResult = makes ? 'swish' : 'rimOut';
    } else if (meterZone === 'good') {
      this.endX = hoopCenterX + (Math.random() - 0.5) * 8;
      this.endY = hoopCenterY - 4;
      this.arcHeight = 70;
      this.shotResult = makes ? 'rimIn' : 'rimOut';
    } else if (meterZone === 'late') {
      this.endX = hoopCenterX + 6;
      this.endY = hoopCenterY - 5;
      this.arcHeight = 95;
      this.shotResult = makes ? 'rimIn' : 'rimOut';
    } else if (meterZone === 'early') {
      this.endX = hoopCenterX - 8;
      this.endY = hoopCenterY;
      this.arcHeight = 50;
      this.shotResult = makes ? 'rimIn' : 'rimOut';
    } else if (meterZone === 'tooLate') {
      this.endX = HOOP.BACKBOARD_X - 3;
      this.endY = hoopCenterY - 8;
      this.arcHeight = 75;
      this.shotResult = 'brick';
    } else {
      this.endX = hoopCenterX - 25;
      this.endY = hoopCenterY + 15;
      this.arcHeight = 35;
      this.shotResult = 'airball';
    }

    this.flightDuration = SHOT.ARC_DURATION;
    this.x = this.startX;
    this.y = this.startY;
  }

  update(dt) {
    if (!this.visible) return;

    if (this.inFlight) {
      this.flightTime += dt;
      const t = Math.min(this.flightTime / this.flightDuration, 1);

      this.x = lerp(this.startX, this.endX, t);
      const linearY = lerp(this.startY, this.endY, t);
      const arcOffset = this.arcHeight * 4 * t * (1 - t);
      this.y = linearY - arcOffset;

      this.rotation += dt * 12;

      if (t >= 1) {
        this.inFlight = false;
        this._processResult();
      }
    } else if (this.rattling) {
      // Ball rattling on rim before falling in or out
      this.rattleTime += dt;
      const rattleT = this.rattleTime / this.rattleDuration;

      if (rattleT >= 1) {
        this.rattling = false;
        if (this.rattleResult) {
          // Falls through!
          this._fallThrough();
        } else {
          // Bounces out
          this._bounceOut();
        }
        return;
      }

      // Oscillate on rim
      const decay = 1 - rattleT;
      const freq = 12 + rattleT * 8;
      this.rattleAngle = Math.sin(this.rattleTime * freq) * decay * 0.5;

      // Ball sits on rim edge, rattling side to side
      const rimCenterX = HOOP.X;
      const offsetX = Math.sin(this.rattleTime * freq) * decay * (HOOP.RIM_WIDTH * 0.3);
      this.x = rimCenterX + offsetX;
      this.y = HOOP.Y - this.radius + Math.abs(Math.sin(this.rattleTime * freq * 0.5)) * 2;

      this.rotation += dt * 5 * decay;
    } else if (this.bouncing) {
      this.bounceTimer += dt;
      this.vy += this.gravity * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.rotation += this.vx * dt * 0.08;

      // Air resistance
      this.vx *= 0.998;

      // Bounce off floor
      if (this.y + this.radius >= this.floorY) {
        this.y = this.floorY - this.radius;
        this.vy = -this.vy * this.bounciness;
        this.vx *= 0.8;

        // Stop bouncing when velocity is tiny
        if (Math.abs(this.vy) < 15) {
          this.vy = 0;
          // Ball rolls to a stop
          if (Math.abs(this.vx) < 5) {
            this.vx = 0;
          }
        }
      }

      // Ball goes off-screen or sits still for too long
      if (this.x < -20 || this.x > GAME.CANVAS_W + 20 || this.bounceTimer > 3) {
        this.visible = false;
        this.bouncing = false;
      }

      // Track if ball is below rim level (for rendering order)
      this.belowRim = this.y > HOOP.Y + 5;
    }
  }

  _processResult() {
    if (this.resultProcessed) return;
    this.resultProcessed = true;

    const made = this.shotResult === 'swish' || this.shotResult === 'rimIn';

    if (this.shotResult === 'swish') {
      // Clean swish — ball drops straight through
      this.throughHoop = true;
      this._fallThrough();
      return; // _fallThrough already calls onShotComplete
    } else if (this.shotResult === 'rimIn') {
      // Rattle on rim then fall through
      this.rattling = true;
      this.rattleTime = 0;
      this.rattleDuration = 0.4 + Math.random() * 0.3;
      this.rattleResult = true;
      if (this.onRimHit) this.onRimHit();
      return;
    } else if (this.shotResult === 'rimOut') {
      // Rattle on rim then bounce out
      this.rattling = true;
      this.rattleTime = 0;
      this.rattleDuration = 0.3 + Math.random() * 0.2;
      this.rattleResult = false;
      if (this.onRimHit) this.onRimHit();
      return;
    } else if (this.shotResult === 'brick') {
      this._brickBounce();
    } else {
      // Airball — just falls
      this._airballFall();
    }

    if (this.onShotComplete) {
      this.onShotComplete(made, this.shotResult);
    }
  }

  _fallThrough() {
    // Ball drops through the net and bounces on the ground below the hoop
    this.throughHoop = true;
    this.bouncing = true;
    this.bounceTimer = 0;
    this.x = HOOP.X + (Math.random() - 0.5) * 4;
    this.y = HOOP.Y + 22; // bottom of net
    this.vx = (Math.random() - 0.5) * 20;
    this.vy = 40;

    const made = true;
    if (this.onShotComplete) {
      this.onShotComplete(made, this.shotResult);
    }
  }

  _bounceOut() {
    // Ball pops off the rim to the side
    this.bouncing = true;
    this.bounceTimer = 0;
    const side = Math.random() > 0.5 ? 1 : -1;
    this.vx = side * (40 + Math.random() * 50);
    this.vy = -60 - Math.random() * 40;
    this.belowRim = false;

    const made = false;
    if (this.onShotComplete) {
      this.onShotComplete(made, this.shotResult);
    }
  }

  _brickBounce() {
    // Hits backboard hard, bounces away
    this.bouncing = true;
    this.bounceTimer = 0;
    this.x = HOOP.BACKBOARD_X - 5;
    this.vx = -70 - Math.random() * 40;
    this.vy = -30 - Math.random() * 30;
  }

  _airballFall() {
    // Misses everything, just drops
    this.bouncing = true;
    this.bounceTimer = 0;
    this.vx = -15;
    this.vy = 10;
  }

  render(ctx, onFire) {
    if (!this.visible) return;

    // Fire trail (behind ball)
    if (onFire && this.inFlight) {
      this._renderFireTrail(ctx);
    }

    // Ball shadow on ground
    if (this.bouncing && this.y < this.floorY) {
      const shadowScale = Math.max(0.3, 1 - (this.floorY - this.y) / 150);
      ctx.fillStyle = `rgba(0,0,0,${0.15 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(this.x, this.floorY, this.radius * shadowScale * 1.2, 2 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    const r = this.radius;

    // Ball base
    ctx.fillStyle = '#e87020';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 3D shading gradient
    const shading = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    shading.addColorStop(0, 'rgba(255,190,100,0.55)');
    shading.addColorStop(0.4, 'rgba(255,140,50,0.0)');
    shading.addColorStop(1, 'rgba(120,40,0,0.35)');
    ctx.fillStyle = shading;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Seam lines
    ctx.strokeStyle = '#a04010';
    ctx.lineWidth = 0.8;
    // Vertical seam
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.15, 0, 0, r);
    ctx.stroke();
    // Horizontal seam
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, r * 0.2, r, 0);
    ctx.stroke();
    // Side curve
    ctx.beginPath();
    ctx.arc(r * 0.2, 0, r * 0.65, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.3, r * 0.3, r * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderFireTrail(ctx) {
    const trailLength = 8;
    for (let i = 1; i <= trailLength; i++) {
      const t = (this.flightTime - i * 0.025) / this.flightDuration;
      if (t < 0 || t > 1) continue;
      const tx = lerp(this.startX, this.endX, t);
      const linearY = lerp(this.startY, this.endY, t);
      const arcOffset = this.arcHeight * 4 * t * (1 - t);
      const ty = linearY - arcOffset;

      const alpha = (1 - i / trailLength) * 0.6;
      const size = (1 - i / trailLength) * 5 + 1;

      ctx.globalAlpha = alpha;

      // Flame gradient per particle
      const hue = 20 + i * 4; // orange to yellow
      ctx.fillStyle = `hsl(${hue}, 100%, ${50 + i * 3}%)`;

      ctx.beginPath();
      ctx.arc(
        tx + (Math.random() - 0.5) * 3,
        ty + (Math.random() - 0.5) * 3,
        size, 0, Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
