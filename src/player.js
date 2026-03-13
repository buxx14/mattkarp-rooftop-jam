import { POSITIONS, GAME } from './constants.js';
import { lerp } from './utils.js';

export class Player {
  constructor() {
    this.posIndex = 0;
    this.x = POSITIONS[0].x;
    this.y = POSITIONS[0].y;
    this.targetX = this.x;
    this.targetY = this.y;
    this.moving = false;
    this.moveTimer = 0;
    this.startX = this.x;
    this.startY = this.y;

    // Animation state
    this.state = 'idle';
    this.animFrame = 0;
    this.animTimer = 0;
    this.onFire = false;
    this.fireAnimFrame = 0;
    this.fireAnimTimer = 0;

    // Dribble animation
    this.dribbleY = 0;
    this.dribbleTimer = 0;

    // Width/height
    this.w = 32;
    this.h = 48;

    // Facing direction (1 = right, -1 = left)
    this.facing = 1;
  }

  get position() {
    return POSITIONS[this.posIndex];
  }

  moveLeft() {
    if (this.moving) return false;
    if (this.posIndex > 0) {
      this.posIndex--;
      this.facing = -1;
      this._startMove();
      return true;
    }
    return false;
  }

  moveRight() {
    if (this.moving) return false;
    if (this.posIndex < POSITIONS.length - 1) {
      this.posIndex++;
      this.facing = 1;
      this._startMove();
      return true;
    }
    return false;
  }

  _startMove() {
    this.moving = true;
    this.moveTimer = 0;
    this.startX = this.x;
    this.startY = this.y;
    this.targetX = POSITIONS[this.posIndex].x;
    this.targetY = POSITIONS[this.posIndex].y;
  }

  setAnim(state) {
    if (this.state !== state) {
      this.state = state;
      this.animFrame = 0;
      this.animTimer = 0;
    }
  }

  update(dt) {
    if (this.moving) {
      this.moveTimer += dt;
      const t = Math.min(this.moveTimer / 0.3, 1);
      const ease = t * (2 - t);
      this.x = lerp(this.startX, this.targetX, ease);
      this.y = lerp(this.startY, this.targetY, ease);
      if (t >= 1) {
        this.moving = false;
        this.x = this.targetX;
        this.y = this.targetY;
      }
    }

    if (this.state === 'idle') {
      this.dribbleTimer += dt * 4;
      this.dribbleY = Math.sin(this.dribbleTimer) * 1.5;
    }

    this.animTimer += dt;
    if (this.state === 'shooting' && this.animTimer > 0.08) {
      this.animTimer = 0;
      this.animFrame++;
      if (this.animFrame >= 5) this.animFrame = 4;
    }
    if (this.state === 'celebrate' && this.animTimer > 0.12) {
      this.animTimer = 0;
      this.animFrame++;
      if (this.animFrame >= 6) this.setAnim('idle');
    }
    if (this.state === 'brick' && this.animTimer > 0.2) {
      this.animTimer = 0;
      this.animFrame++;
      if (this.animFrame >= 3) this.setAnim('idle');
    }

    if (this.onFire) {
      this.fireAnimTimer += dt;
      if (this.fireAnimTimer > 0.08) {
        this.fireAnimTimer = 0;
        this.fireAnimFrame = (this.fireAnimFrame + 1) % 6;
      }
    }
  }

  render(ctx) {
    const px = Math.round(this.x - this.w / 2);
    const py = Math.round(this.y - this.h + this.dribbleY);

    if (this.onFire) this._renderFireAura(ctx, px, py);

    ctx.save();
    // Flip sprite based on facing
    if (this.facing === -1) {
      ctx.translate(this.x, 0);
      ctx.scale(-1, 1);
      ctx.translate(-this.x, 0);
    }

    this._renderPlayer16bit(ctx, px, py);

    // Ball in hand (idle/dribble)
    if (this.state === 'idle') {
      this._renderDribbleBall(ctx, px, py);
    }

    ctx.restore();
  }

  _renderDribbleBall(ctx, px, py) {
    const ballY = py + 36 + Math.abs(Math.sin(this.dribbleTimer) * 8);
    const bx = px + 24;
    // Shadow under ball
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(bx, py + 46, 5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ball
    this._drawBall16bit(ctx, bx, ballY, 5);
  }

  _drawBall16bit(ctx, x, y, r) {
    // Base orange
    ctx.fillStyle = '#e87020';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Highlight
    const hg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    hg.addColorStop(0, 'rgba(255,180,80,0.6)');
    hg.addColorStop(0.5, 'rgba(255,120,40,0.0)');
    hg.addColorStop(1, 'rgba(100,30,0,0.3)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Seam lines
    ctx.strokeStyle = '#a04010';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y - r * 0.7);
    ctx.quadraticCurveTo(x + r * 0.2, y, x - r * 0.6, y + r * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.1, y - r);
    ctx.lineTo(x + r * 0.1, y + r);
    ctx.stroke();
  }

  _renderPlayer16bit(ctx, px, py) {
    const s = this.state;
    const f = this.animFrame;

    // ---- Shadow on ground ----
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(px + 16, py + 48, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // ---- SNEAKERS ----
    // Left shoe
    const shoeColor1 = '#cc1111';
    const shoeColor2 = '#991111';
    const shoeHighlight = '#ff4444';
    const shoeSole = '#333';
    // shoe body
    ctx.fillStyle = shoeColor1;
    ctx.fillRect(px + 8, py + 43, 7, 4);
    ctx.fillRect(px + 17, py + 43, 7, 4);
    // sole
    ctx.fillStyle = shoeSole;
    ctx.fillRect(px + 7, py + 46, 8, 1);
    ctx.fillRect(px + 17, py + 46, 8, 1);
    // highlight stripe
    ctx.fillStyle = shoeHighlight;
    ctx.fillRect(px + 9, py + 44, 4, 1);
    ctx.fillRect(px + 18, py + 44, 4, 1);
    // laces
    ctx.fillStyle = '#fff';
    ctx.fillRect(px + 11, py + 43, 1, 1);
    ctx.fillRect(px + 20, py + 43, 1, 1);
    // darker edge
    ctx.fillStyle = shoeColor2;
    ctx.fillRect(px + 8, py + 45, 7, 1);
    ctx.fillRect(px + 17, py + 45, 7, 1);

    // ---- LEGS with shading ----
    const skinBase = '#d4a574';
    const skinLight = '#e0b888';
    const skinDark = '#b8865a';

    let leftLegY = py + 35;
    let rightLegY = py + 35;
    let leftLegX = px + 10;
    let rightLegX = px + 18;

    if (s === 'shooting') {
      // Slight crouch then jump
      const crouch = f < 2 ? 2 : -Math.min((f - 2) * 2, 4);
      leftLegY += crouch;
      rightLegY += crouch;
    }

    // Left leg
    ctx.fillStyle = skinBase;
    ctx.fillRect(leftLegX, leftLegY, 5, 8);
    ctx.fillStyle = skinLight;
    ctx.fillRect(leftLegX, leftLegY, 2, 8);
    ctx.fillStyle = skinDark;
    ctx.fillRect(leftLegX + 4, leftLegY, 1, 8);
    // knee detail
    ctx.fillStyle = skinDark;
    ctx.fillRect(leftLegX + 1, leftLegY + 3, 3, 1);

    // Right leg
    ctx.fillStyle = skinBase;
    ctx.fillRect(rightLegX, rightLegY, 5, 8);
    ctx.fillStyle = skinLight;
    ctx.fillRect(rightLegX, rightLegY, 2, 8);
    ctx.fillStyle = skinDark;
    ctx.fillRect(rightLegX + 4, rightLegY, 1, 8);
    ctx.fillStyle = skinDark;
    ctx.fillRect(rightLegX + 1, rightLegY + 3, 3, 1);

    // ---- SHORTS ----
    const shortsMain = '#2255bb';
    const shortsDark = '#1a4499';
    const shortsLight = '#3377dd';
    const shortsStripe = '#ffcc00';

    let shortsY = py + 27;
    ctx.fillStyle = shortsMain;
    ctx.fillRect(px + 8, shortsY, 16, 9);
    // Shading
    ctx.fillStyle = shortsLight;
    ctx.fillRect(px + 9, shortsY, 4, 8);
    ctx.fillStyle = shortsDark;
    ctx.fillRect(px + 20, shortsY + 1, 3, 7);
    // Side stripe
    ctx.fillStyle = shortsStripe;
    ctx.fillRect(px + 8, shortsY + 2, 1, 5);
    ctx.fillRect(px + 23, shortsY + 2, 1, 5);
    // Leg separation
    ctx.fillStyle = shortsDark;
    ctx.fillRect(px + 15, shortsY + 5, 2, 4);
    // Waistband
    ctx.fillStyle = shortsStripe;
    ctx.fillRect(px + 8, shortsY, 16, 1);

    // ---- JERSEY / TANK TOP ----
    const jerseyMain = '#ffffff';
    const jerseyDark = '#dddddd';
    const jerseyLight = '#ffffff';
    const jerseyTrim = '#2255bb';

    ctx.fillStyle = jerseyMain;
    ctx.fillRect(px + 8, py + 15, 16, 13);
    // Collar
    ctx.fillStyle = jerseyTrim;
    ctx.fillRect(px + 12, py + 15, 8, 2);
    // Side trim
    ctx.fillStyle = jerseyTrim;
    ctx.fillRect(px + 8, py + 15, 1, 13);
    ctx.fillRect(px + 23, py + 15, 1, 13);
    // Shading on right side
    ctx.fillStyle = jerseyDark;
    ctx.fillRect(px + 20, py + 17, 3, 10);
    // Jersey number "23"
    ctx.fillStyle = jerseyTrim;
    // "2"
    ctx.fillRect(px + 12, py + 19, 3, 1);
    ctx.fillRect(px + 14, py + 20, 1, 2);
    ctx.fillRect(px + 12, py + 22, 3, 1);
    ctx.fillRect(px + 12, py + 23, 1, 2);
    ctx.fillRect(px + 12, py + 25, 3, 1);
    // "3"
    ctx.fillRect(px + 16, py + 19, 3, 1);
    ctx.fillRect(px + 18, py + 20, 1, 2);
    ctx.fillRect(px + 16, py + 22, 3, 1);
    ctx.fillRect(px + 18, py + 23, 1, 2);
    ctx.fillRect(px + 16, py + 25, 3, 1);

    // ---- ARMS ----
    let leftArmY = py + 16;
    let rightArmY = py + 16;
    let leftArmX = px + 5;
    let rightArmX = px + 23;
    let leftArmH = 11;
    let rightArmH = 11;
    let leftArmAngle = 0;
    let rightArmAngle = 0;

    if (s === 'shooting') {
      const raise = Math.min(f * 3, 14);
      leftArmY -= raise;
      leftArmH = 12;
      rightArmY -= Math.min(f, 3);
    } else if (s === 'celebrate') {
      leftArmY -= 10 + Math.sin(f * 1.5) * 3;
      rightArmY -= 10 + Math.sin(f * 1.5 + 1) * 3;
    } else if (s === 'brick') {
      // Hands on hips / head shake
      leftArmY += 2;
      rightArmY += 2;
    }

    // Left arm
    ctx.fillStyle = skinBase;
    ctx.fillRect(leftArmX, leftArmY, 3, leftArmH);
    ctx.fillStyle = skinLight;
    ctx.fillRect(leftArmX, leftArmY, 1, leftArmH);
    ctx.fillStyle = skinDark;
    ctx.fillRect(leftArmX + 2, leftArmY, 1, leftArmH);
    // Elbow detail
    ctx.fillStyle = skinDark;
    ctx.fillRect(leftArmX, leftArmY + 5, 3, 1);
    // Hand
    ctx.fillStyle = skinLight;
    ctx.fillRect(leftArmX, leftArmY + leftArmH - 2, 3, 2);

    // Right arm
    ctx.fillStyle = skinBase;
    ctx.fillRect(rightArmX, rightArmY, 3, rightArmH);
    ctx.fillStyle = skinLight;
    ctx.fillRect(rightArmX, rightArmY, 1, rightArmH);
    ctx.fillStyle = skinDark;
    ctx.fillRect(rightArmX + 2, rightArmY, 1, rightArmH);
    ctx.fillStyle = skinDark;
    ctx.fillRect(rightArmX, rightArmY + 5, 3, 1);
    ctx.fillStyle = skinLight;
    ctx.fillRect(rightArmX, rightArmY + rightArmH - 2, 3, 2);

    // ---- NECK ----
    ctx.fillStyle = skinBase;
    ctx.fillRect(px + 13, py + 13, 6, 3);
    ctx.fillStyle = skinDark;
    ctx.fillRect(px + 13, py + 14, 6, 1);

    // ---- HEAD ----
    // Hair base (back)
    ctx.fillStyle = '#1a0e06';
    ctx.fillRect(px + 9, py + 1, 14, 6);

    // Head shape
    ctx.fillStyle = skinBase;
    ctx.fillRect(px + 10, py + 3, 12, 11);
    // Forehead highlight
    ctx.fillStyle = skinLight;
    ctx.fillRect(px + 11, py + 4, 8, 3);
    // Jaw shadow
    ctx.fillStyle = skinDark;
    ctx.fillRect(px + 11, py + 12, 10, 2);
    // Chin
    ctx.fillStyle = skinBase;
    ctx.fillRect(px + 13, py + 13, 6, 1);

    // ---- HEADBAND ----
    ctx.fillStyle = '#ee2222';
    ctx.fillRect(px + 9, py + 3, 14, 3);
    // Headband highlight
    ctx.fillStyle = '#ff5555';
    ctx.fillRect(px + 10, py + 3, 10, 1);
    // Headband shadow
    ctx.fillStyle = '#aa1111';
    ctx.fillRect(px + 9, py + 5, 14, 1);
    // Headband tail (back of head)
    ctx.fillStyle = '#ee2222';
    ctx.fillRect(px + 22, py + 4, 4, 2);
    ctx.fillRect(px + 24, py + 5, 3, 2);

    // ---- HAIR on top ----
    ctx.fillStyle = '#1a0e06';
    ctx.fillRect(px + 10, py, 12, 3);
    ctx.fillStyle = '#2a1a0a';
    ctx.fillRect(px + 11, py + 1, 10, 2);
    // Hair highlight
    ctx.fillStyle = '#3a2a16';
    ctx.fillRect(px + 13, py + 1, 5, 1);

    // ---- FACE ----
    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(px + 12, py + 7, 3, 3);
    ctx.fillRect(px + 17, py + 7, 3, 3);
    // Pupils
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(px + 13, py + 8, 2, 2);
    ctx.fillRect(px + 18, py + 8, 2, 2);
    // Pupil highlight
    ctx.fillStyle = '#fff';
    ctx.fillRect(px + 13, py + 8, 1, 1);
    ctx.fillRect(px + 18, py + 8, 1, 1);
    // Eyebrows
    ctx.fillStyle = '#1a0e06';
    ctx.fillRect(px + 12, py + 6, 3, 1);
    ctx.fillRect(px + 17, py + 6, 3, 1);

    // Nose
    ctx.fillStyle = skinDark;
    ctx.fillRect(px + 15, py + 9, 2, 2);
    ctx.fillStyle = skinLight;
    ctx.fillRect(px + 15, py + 9, 1, 1);

    // Mouth / expression
    if (s === 'celebrate') {
      // Big grin
      ctx.fillStyle = '#fff';
      ctx.fillRect(px + 13, py + 12, 6, 2);
      ctx.fillStyle = '#cc3333';
      ctx.fillRect(px + 14, py + 13, 4, 1);
    } else if (s === 'brick') {
      // Frown
      ctx.fillStyle = '#222';
      ctx.fillRect(px + 14, py + 12, 4, 1);
      ctx.fillStyle = skinDark;
      ctx.fillRect(px + 13, py + 11, 1, 1);
      ctx.fillRect(px + 18, py + 11, 1, 1);
    } else {
      // Neutral/determined
      ctx.fillStyle = '#b06050';
      ctx.fillRect(px + 14, py + 11, 4, 1);
    }

    // ---- Ear ----
    ctx.fillStyle = skinBase;
    ctx.fillRect(px + 9, py + 7, 1, 3);
    ctx.fillStyle = skinDark;
    ctx.fillRect(px + 9, py + 8, 1, 1);
  }

  _renderFireAura(ctx, px, py) {
    const t = Date.now() / 1000;
    const fireColors = [
      ['#ff2200', '#ff6600', '#ffaa00'],
      ['#ff4400', '#ff8800', '#ffcc00'],
      ['#ff3300', '#ff7700', '#ffbb00'],
    ];
    const palette = fireColors[this.fireAnimFrame % fireColors.length];

    ctx.save();
    // Outer glow
    ctx.globalAlpha = 0.15 + Math.sin(t * 8) * 0.05;
    const glow = ctx.createRadialGradient(px + 16, py + 24, 5, px + 16, py + 24, 35);
    glow.addColorStop(0, '#ff880044');
    glow.addColorStop(1, '#ff440000');
    ctx.fillStyle = glow;
    ctx.fillRect(px - 20, py - 10, 72, 68);

    // Fire wisps
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 8; i++) {
      const fx = px + 4 + Math.sin(t * 3 + i * 0.9) * 5 + (i % 4) * 7;
      const baseY = py + 44;
      const fy = baseY - Math.abs(Math.sin(t * 4 + i * 1.3)) * (18 + i * 3);
      const fw = 3 + Math.sin(t * 5 + i * 2) * 1.5;
      const fh = 6 + Math.sin(t * 3.5 + i) * 3;

      // Gradient flame wisp
      const fg = ctx.createLinearGradient(fx, fy + fh, fx, fy - fh);
      fg.addColorStop(0, palette[0]);
      fg.addColorStop(0.5, palette[1]);
      fg.addColorStop(1, palette[2]);
      ctx.fillStyle = fg;

      ctx.beginPath();
      ctx.moveTo(fx, fy + fh);
      ctx.quadraticCurveTo(fx - fw, fy, fx, fy - fh);
      ctx.quadraticCurveTo(fx + fw, fy, fx, fy + fh);
      ctx.fill();
    }
    ctx.restore();
  }
}
