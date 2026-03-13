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

    this.state = 'idle';
    this.animFrame = 0;
    this.animTimer = 0;
    this.onFire = false;
    this.fireAnimFrame = 0;
    this.fireAnimTimer = 0;

    this.dribbleY = 0;
    this.dribbleTimer = 0;
    this.breathTimer = 0;

    this.w = 32;
    this.h = 52;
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

    this.breathTimer += dt;

    if (this.state === 'idle') {
      this.dribbleTimer += dt * 4.5;
      this.dribbleY = Math.sin(this.dribbleTimer) * 1.2;
    }

    this.animTimer += dt;
    if (this.state === 'shooting' && this.animTimer > 0.07) {
      this.animTimer = 0;
      this.animFrame++;
      if (this.animFrame >= 6) this.animFrame = 5;
    }
    if (this.state === 'celebrate' && this.animTimer > 0.1) {
      this.animTimer = 0;
      this.animFrame++;
      if (this.animFrame >= 8) this.setAnim('idle');
    }
    if (this.state === 'brick' && this.animTimer > 0.18) {
      this.animTimer = 0;
      this.animFrame++;
      if (this.animFrame >= 4) this.setAnim('idle');
    }

    if (this.onFire) {
      this.fireAnimTimer += dt;
      if (this.fireAnimTimer > 0.07) {
        this.fireAnimTimer = 0;
        this.fireAnimFrame = (this.fireAnimFrame + 1) % 8;
      }
    }
  }

  render(ctx) {
    const px = Math.round(this.x - this.w / 2);
    const py = Math.round(this.y - this.h + this.dribbleY);

    if (this.onFire) this._renderFireAura(ctx, px, py);

    ctx.save();
    if (this.facing === -1) {
      ctx.translate(this.x, 0);
      ctx.scale(-1, 1);
      ctx.translate(-this.x, 0);
    }

    this._renderBody(ctx, px, py);

    if (this.state === 'idle') {
      this._renderDribbleBall(ctx, px, py);
    }

    ctx.restore();
  }

  _renderDribbleBall(ctx, px, py) {
    const ballY = py + 40 + Math.abs(Math.sin(this.dribbleTimer) * 8);
    const bx = px + 25;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(bx, py + 50, 5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    this._drawBall(ctx, bx, ballY, 5);
  }

  _drawBall(ctx, x, y, r) {
    ctx.fillStyle = '#e07020';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    const hg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    hg.addColorStop(0, 'rgba(255,180,90,0.55)');
    hg.addColorStop(0.45, 'rgba(230,120,40,0.0)');
    hg.addColorStop(1, 'rgba(80,25,0,0.4)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9a3810';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.15, y, x, y + r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.quadraticCurveTo(x, y + r * 0.15, x + r, y);
    ctx.stroke();
  }

  _renderBody(ctx, px, py) {
    const s = this.state;
    const f = this.animFrame;
    const breath = Math.sin(this.breathTimer * 2.5) * 0.5;

    // Skin palette
    const skin = '#c8956c';
    const skinHi = '#daa878';
    const skinSh = '#a67850';
    const skinDk = '#8a6040';

    // Jersey palette
    const jerseyBase = '#f0f0f0';
    const jerseyShade = '#d8d8d8';
    const jerseyDark = '#c0c0c0';
    const jerseyTrim = '#1848a0';
    const jerseyTrimLt = '#2860c0';

    // Shorts palette
    const shortsBase = '#1848a0';
    const shortsLt = '#2860c0';
    const shortsDk = '#103880';
    const shortsStripe = '#f0c820';

    // Shoe palette
    const shoeBase = '#cc1818';
    const shoeLt = '#e83030';
    const shoeDk = '#981010';
    const shoeSole = '#2a2a2a';

    // Body offset for shooting jump
    let bodyOff = 0;
    if (s === 'shooting') {
      bodyOff = f < 2 ? 1 : -Math.min((f - 1) * 2.5, 6);
    }

    // ---- GROUND SHADOW ----
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(px + 16, py + 52, 14, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const by = py + bodyOff; // body y with jump offset

    // ---- SHOES ----
    this._drawShoe(ctx, px + 7, by + 47, 8, 5, shoeBase, shoeLt, shoeDk, shoeSole);
    this._drawShoe(ctx, px + 17, by + 47, 8, 5, shoeBase, shoeLt, shoeDk, shoeSole);

    // ---- LEGS ----
    // Socks
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(px + 9, by + 44, 6, 4);
    ctx.fillRect(px + 18, by + 44, 6, 4);
    ctx.fillStyle = jerseyTrim;
    ctx.fillRect(px + 9, by + 44, 6, 1);
    ctx.fillRect(px + 18, by + 44, 6, 1);

    // Leg skin
    const legGrad1 = ctx.createLinearGradient(px + 9, 0, px + 15, 0);
    legGrad1.addColorStop(0, skinHi);
    legGrad1.addColorStop(0.6, skin);
    legGrad1.addColorStop(1, skinSh);
    ctx.fillStyle = legGrad1;
    ctx.fillRect(px + 9, by + 38, 6, 7);

    const legGrad2 = ctx.createLinearGradient(px + 18, 0, px + 24, 0);
    legGrad2.addColorStop(0, skinHi);
    legGrad2.addColorStop(0.6, skin);
    legGrad2.addColorStop(1, skinSh);
    ctx.fillStyle = legGrad2;
    ctx.fillRect(px + 18, by + 38, 6, 7);

    // Knee highlights
    ctx.fillStyle = skinHi;
    ctx.fillRect(px + 10, by + 39, 3, 1);
    ctx.fillRect(px + 19, by + 39, 3, 1);

    // ---- SHORTS ----
    const shortsGrad = ctx.createLinearGradient(px + 7, 0, px + 26, 0);
    shortsGrad.addColorStop(0, shortsLt);
    shortsGrad.addColorStop(0.5, shortsBase);
    shortsGrad.addColorStop(1, shortsDk);
    ctx.fillStyle = shortsGrad;
    ctx.fillRect(px + 7, by + 28, 19, 11);

    // Shorts leg separation
    ctx.fillStyle = shortsDk;
    ctx.fillRect(px + 15, by + 34, 2, 5);

    // Waistband
    ctx.fillStyle = shortsStripe;
    ctx.fillRect(px + 7, by + 28, 19, 2);

    // Side stripes
    ctx.fillStyle = shortsStripe;
    ctx.fillRect(px + 7, by + 30, 1, 8);
    ctx.fillRect(px + 25, by + 30, 1, 8);

    // Shorts hem highlight
    ctx.fillStyle = shortsLt;
    ctx.fillRect(px + 8, by + 38, 7, 1);
    ctx.fillRect(px + 18, by + 38, 7, 1);

    // ---- JERSEY ----
    const torsoGrad = ctx.createLinearGradient(px + 7, 0, px + 26, 0);
    torsoGrad.addColorStop(0, jerseyBase);
    torsoGrad.addColorStop(0.4, jerseyBase);
    torsoGrad.addColorStop(0.8, jerseyShade);
    torsoGrad.addColorStop(1, jerseyDark);
    ctx.fillStyle = torsoGrad;
    ctx.fillRect(px + 7, by + 15, 19, 14 + breath);

    // Side panels
    ctx.fillStyle = jerseyTrim;
    ctx.fillRect(px + 7, by + 16, 2, 12);
    ctx.fillRect(px + 24, by + 16, 2, 12);

    // Collar
    ctx.fillStyle = jerseyTrim;
    // V-neck shape
    ctx.beginPath();
    ctx.moveTo(px + 11, by + 15);
    ctx.lineTo(px + 16, by + 19);
    ctx.lineTo(px + 21, by + 15);
    ctx.lineTo(px + 22, by + 15);
    ctx.lineTo(px + 22, by + 16);
    ctx.lineTo(px + 16, by + 20);
    ctx.lineTo(px + 10, by + 16);
    ctx.lineTo(px + 10, by + 15);
    ctx.fill();

    // Number "23" with proper font-like rendering
    ctx.fillStyle = jerseyTrim;
    // "2"
    ctx.fillRect(px + 11, by + 21, 4, 1);
    ctx.fillRect(px + 14, by + 22, 1, 2);
    ctx.fillRect(px + 11, by + 24, 4, 1);
    ctx.fillRect(px + 11, by + 25, 1, 2);
    ctx.fillRect(px + 11, by + 27, 4, 1);
    // "3"
    ctx.fillRect(px + 17, by + 21, 4, 1);
    ctx.fillRect(px + 20, by + 22, 1, 2);
    ctx.fillRect(px + 17, by + 24, 4, 1);
    ctx.fillRect(px + 20, by + 25, 1, 2);
    ctx.fillRect(px + 17, by + 27, 4, 1);

    // Armhole shadow
    ctx.fillStyle = jerseyDark;
    ctx.fillRect(px + 7, by + 15, 1, 4);
    ctx.fillRect(px + 25, by + 15, 1, 4);

    // ---- ARMS ----
    let lArmX = px + 3, lArmY = by + 15, lArmH = 14;
    let rArmX = px + 25, rArmY = by + 15, rArmH = 14;
    let lHandY = 0, rHandY = 0;

    if (s === 'shooting') {
      const raise = Math.min(f * 3.5, 18);
      lArmY -= raise;
      lArmH = 14;
      rArmY -= Math.min(f * 1.5, 5);
    } else if (s === 'celebrate') {
      const wave = Math.sin(f * 0.8) * 4;
      lArmY -= 14 + wave;
      rArmY -= 14 - wave;
    } else if (s === 'brick') {
      lArmY += 3;
      rArmY += 3;
      lArmH = 10;
      rArmH = 10;
    }

    // Left arm
    this._drawArm(ctx, lArmX, lArmY, 4, lArmH, skin, skinHi, skinSh, skinDk);
    // Right arm
    this._drawArm(ctx, rArmX, rArmY, 4, rArmH, skin, skinHi, skinSh, skinDk);

    // Shoulder caps (jersey sleeve edges)
    ctx.fillStyle = jerseyBase;
    ctx.fillRect(px + 5, by + 15, 3, 3);
    ctx.fillRect(px + 24, by + 15, 3, 3);
    ctx.fillStyle = jerseyTrim;
    ctx.fillRect(px + 5, by + 17, 3, 1);
    ctx.fillRect(px + 24, by + 17, 3, 1);

    // ---- NECK ----
    const neckGrad = ctx.createLinearGradient(px + 13, 0, px + 19, 0);
    neckGrad.addColorStop(0, skinHi);
    neckGrad.addColorStop(0.5, skin);
    neckGrad.addColorStop(1, skinSh);
    ctx.fillStyle = neckGrad;
    ctx.fillRect(px + 13, by + 12, 7, 4);
    // Neck shadow
    ctx.fillStyle = skinDk;
    ctx.fillRect(px + 13, by + 14, 7, 1);

    // ---- HEAD ----
    const headY = by;

    // Hair back
    ctx.fillStyle = '#0e0806';
    ctx.beginPath();
    ctx.ellipse(px + 16, headY + 5, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head shape (rounded)
    const headGrad = ctx.createRadialGradient(px + 14, headY + 5, 1, px + 16, headY + 6, 9);
    headGrad.addColorStop(0, skinHi);
    headGrad.addColorStop(0.5, skin);
    headGrad.addColorStop(1, skinSh);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(px + 16, headY + 7, 7, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jaw / chin (slightly narrower)
    ctx.fillStyle = skin;
    ctx.fillRect(px + 12, headY + 11, 9, 3);
    ctx.fillStyle = skinSh;
    ctx.fillRect(px + 12, headY + 13, 9, 1);

    // ---- HEADBAND ----
    ctx.fillStyle = '#dd1818';
    ctx.fillRect(px + 8, headY + 3, 17, 3);
    // Headband gradient
    const hbGrad = ctx.createLinearGradient(0, headY + 3, 0, headY + 6);
    hbGrad.addColorStop(0, '#ff3838');
    hbGrad.addColorStop(0.5, '#dd1818');
    hbGrad.addColorStop(1, '#aa1010');
    ctx.fillStyle = hbGrad;
    ctx.fillRect(px + 8, headY + 3, 17, 3);
    // Headband Nike-ish swoosh detail
    ctx.fillStyle = '#ff6060';
    ctx.fillRect(px + 12, headY + 4, 5, 1);
    // Headband tail
    ctx.fillStyle = '#dd1818';
    ctx.fillRect(px + 24, headY + 3, 5, 2);
    ctx.fillRect(px + 27, headY + 4, 3, 2);
    ctx.fillStyle = '#aa1010';
    ctx.fillRect(px + 24, headY + 5, 5, 1);

    // Hair on top
    ctx.fillStyle = '#0e0806';
    ctx.fillRect(px + 9, headY, 14, 4);
    ctx.fillRect(px + 10, headY - 1, 12, 2);
    // Hair highlight
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(px + 12, headY, 7, 2);

    // ---- FACE ----
    // Eyes — larger, more expressive
    // Eye whites
    ctx.fillStyle = '#fff';
    ctx.fillRect(px + 11, headY + 7, 4, 3);
    ctx.fillRect(px + 17, headY + 7, 4, 3);

    // Iris
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(px + 12, headY + 7, 3, 3);
    ctx.fillRect(px + 18, headY + 7, 3, 3);

    // Pupil
    ctx.fillStyle = '#111';
    ctx.fillRect(px + 13, headY + 8, 2, 2);
    ctx.fillRect(px + 19, headY + 8, 2, 2);

    // Eye highlights
    ctx.fillStyle = '#fff';
    ctx.fillRect(px + 13, headY + 7, 1, 1);
    ctx.fillRect(px + 19, headY + 7, 1, 1);

    // Eyebrows — expressive based on state
    ctx.fillStyle = '#0e0806';
    if (s === 'shooting') {
      // Focused — furrowed
      ctx.fillRect(px + 11, headY + 6, 4, 1);
      ctx.fillRect(px + 17, headY + 6, 4, 1);
      ctx.fillRect(px + 11, headY + 5, 1, 1);
      ctx.fillRect(px + 20, headY + 5, 1, 1);
    } else if (s === 'celebrate') {
      // Raised — surprised/happy
      ctx.fillRect(px + 11, headY + 5, 4, 1);
      ctx.fillRect(px + 17, headY + 5, 4, 1);
    } else if (s === 'brick') {
      // Angry/frustrated
      ctx.fillRect(px + 12, headY + 5, 3, 1);
      ctx.fillRect(px + 18, headY + 5, 3, 1);
      ctx.fillRect(px + 11, headY + 6, 1, 1);
      ctx.fillRect(px + 20, headY + 6, 1, 1);
    } else {
      // Normal
      ctx.fillRect(px + 11, headY + 6, 4, 1);
      ctx.fillRect(px + 17, headY + 6, 4, 1);
    }

    // Nose
    ctx.fillStyle = skinSh;
    ctx.fillRect(px + 15, headY + 10, 2, 2);
    ctx.fillStyle = skinHi;
    ctx.fillRect(px + 15, headY + 10, 1, 1);

    // Mouth
    if (s === 'celebrate') {
      // Open smile
      ctx.fillStyle = '#fff';
      ctx.fillRect(px + 13, headY + 12, 6, 2);
      ctx.fillStyle = '#c03030';
      ctx.fillRect(px + 14, headY + 13, 4, 1);
      // Cheek highlights
      ctx.fillStyle = skinHi;
      ctx.fillRect(px + 10, headY + 11, 2, 1);
      ctx.fillRect(px + 20, headY + 11, 2, 1);
    } else if (s === 'brick') {
      // Grimace
      ctx.fillStyle = '#333';
      ctx.fillRect(px + 13, headY + 13, 6, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(px + 14, headY + 13, 4, 1);
    } else if (s === 'shooting') {
      // Determined / gritting
      ctx.fillStyle = skinDk;
      ctx.fillRect(px + 14, headY + 12, 4, 1);
    } else {
      // Relaxed
      ctx.fillStyle = '#a06050';
      ctx.fillRect(px + 14, headY + 12, 4, 1);
    }

    // Ears
    ctx.fillStyle = skin;
    ctx.fillRect(px + 8, headY + 7, 2, 3);
    ctx.fillStyle = skinDk;
    ctx.fillRect(px + 8, headY + 8, 1, 1);

    // Stubble shadow on jaw (subtle)
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(px + 11, headY + 12, 10, 2);
  }

  _drawShoe(ctx, x, y, w, h, base, light, dark, sole) {
    // Sole
    ctx.fillStyle = sole;
    ctx.fillRect(x - 1, y + h - 1, w + 1, 2);
    // Main shoe body with gradient
    const sg = ctx.createLinearGradient(x, y, x, y + h);
    sg.addColorStop(0, light);
    sg.addColorStop(0.5, base);
    sg.addColorStop(1, dark);
    ctx.fillStyle = sg;
    ctx.fillRect(x, y, w, h - 1);
    // Toe cap
    ctx.fillStyle = light;
    ctx.fillRect(x + w - 2, y + 1, 2, h - 2);
    // Swoosh
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 1, y + 2, 4, 1);
    // Lace area
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 2, y, 2, 1);
  }

  _drawArm(ctx, x, y, w, h, base, light, shade, dark) {
    // Upper arm with gradient
    const ag = ctx.createLinearGradient(x, 0, x + w, 0);
    ag.addColorStop(0, light);
    ag.addColorStop(0.5, base);
    ag.addColorStop(1, shade);
    ctx.fillStyle = ag;
    ctx.fillRect(x, y, w, h);

    // Elbow crease
    ctx.fillStyle = shade;
    ctx.fillRect(x, y + Math.floor(h * 0.45), w, 1);

    // Muscle definition (subtle)
    ctx.fillStyle = light;
    ctx.fillRect(x + 1, y + 2, w - 2, 1);

    // Wristband
    ctx.fillStyle = '#dd1818';
    ctx.fillRect(x, y + h - 3, w, 2);
    ctx.fillStyle = '#ff3838';
    ctx.fillRect(x, y + h - 3, w, 1);

    // Hand
    const handGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    handGrad.addColorStop(0, light);
    handGrad.addColorStop(1, base);
    ctx.fillStyle = handGrad;
    ctx.fillRect(x, y + h - 1, w + 1, 3);
    // Fingers
    ctx.fillStyle = base;
    ctx.fillRect(x + 1, y + h + 2, w - 1, 1);
  }

  _renderFireAura(ctx, px, py) {
    const t = Date.now() / 1000;
    ctx.save();

    // Outer heat distortion glow
    ctx.globalAlpha = 0.12 + Math.sin(t * 6) * 0.05;
    const glow = ctx.createRadialGradient(px + 16, py + 26, 4, px + 16, py + 26, 40);
    glow.addColorStop(0, '#ff8800');
    glow.addColorStop(0.5, '#ff440044');
    glow.addColorStop(1, '#ff220000');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(px + 16, py + 30, 36, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fire wisps — more of them, smoother
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 10; i++) {
      const phase = t * (3 + i * 0.3) + i * 1.1;
      const fx = px + 2 + Math.sin(phase) * 6 + (i % 5) * 6;
      const baseY = py + 48;
      const rise = Math.abs(Math.sin(t * (3.5 + i * 0.4) + i * 1.6));
      const fy = baseY - rise * (16 + i * 3.5);
      const fw = 2.5 + Math.sin(t * 5 + i * 2) * 1.5;
      const fh = 5 + Math.sin(t * 3.5 + i) * 3 + rise * 4;

      const palettes = [
        ['#ff1800', '#ff6000', '#ffa800'],
        ['#ff3000', '#ff8000', '#ffd000'],
        ['#ff2000', '#ff7000', '#ffbb00'],
      ];
      const pal = palettes[this.fireAnimFrame % palettes.length];

      const fg = ctx.createLinearGradient(fx, fy + fh, fx, fy - fh);
      fg.addColorStop(0, pal[0]);
      fg.addColorStop(0.4, pal[1]);
      fg.addColorStop(1, pal[2]);
      ctx.fillStyle = fg;

      ctx.globalAlpha = 0.4 + rise * 0.25;
      ctx.beginPath();
      ctx.moveTo(fx, fy + fh);
      ctx.bezierCurveTo(fx - fw * 1.2, fy + fh * 0.3, fx - fw, fy - fh * 0.3, fx, fy - fh);
      ctx.bezierCurveTo(fx + fw, fy - fh * 0.3, fx + fw * 1.2, fy + fh * 0.3, fx, fy + fh);
      ctx.fill();
    }

    // Ember particles
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) {
      const ex = px + 6 + Math.sin(t * 2 + i * 3) * 12 + i * 5;
      const ey = py + 10 - Math.abs(Math.sin(t * 1.5 + i * 2.5)) * 30;
      const es = 1 + Math.sin(t * 4 + i) * 0.5;
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(ex, ey, es, es);
    }

    ctx.restore();
  }
}
