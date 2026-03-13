import { HOOP, GAME } from './constants.js';

export class Hoop {
  constructor() {
    this.netFrame = 0;
    this.netAnimTimer = 0;
    this.netAnimating = false;
    this.netSwayAmount = 0; // decays over time
  }

  triggerNetAnim() {
    this.netAnimating = true;
    this.netFrame = 0;
    this.netAnimTimer = 0;
    this.netSwayAmount = 1.0;
  }

  update(dt) {
    if (this.netAnimating) {
      this.netAnimTimer += dt;
      if (this.netAnimTimer > 0.06) {
        this.netAnimTimer = 0;
        this.netFrame++;
        if (this.netFrame >= 12) {
          this.netAnimating = false;
          this.netFrame = 0;
        }
      }
      // Decay the sway
      this.netSwayAmount = Math.max(0, 1.0 - this.netFrame / 12);
    }
  }

  // Render back part of hoop (behind ball)
  renderBack(ctx) {
    const { X, Y, RIM_WIDTH, BACKBOARD_X, BACKBOARD_Y, BACKBOARD_H } = HOOP;
    const roofY = GAME.CANVAS_H * 0.6;

    // ---- POLE ----
    const poleX = BACKBOARD_X + 1;
    const poleW = 5;
    // Main pole
    const poleGrad = ctx.createLinearGradient(poleX, 0, poleX + poleW, 0);
    poleGrad.addColorStop(0, '#aaaaaa');
    poleGrad.addColorStop(0.3, '#cccccc');
    poleGrad.addColorStop(0.7, '#999999');
    poleGrad.addColorStop(1, '#777777');
    ctx.fillStyle = poleGrad;
    ctx.fillRect(poleX, BACKBOARD_Y + BACKBOARD_H, poleW, roofY - BACKBOARD_Y - BACKBOARD_H + 8);

    // Pole bolts
    ctx.fillStyle = '#666';
    ctx.fillRect(poleX + 1, roofY + 2, 3, 2);

    // Bracket arm connecting pole to backboard
    ctx.fillStyle = '#888';
    ctx.fillRect(BACKBOARD_X - 4, BACKBOARD_Y + BACKBOARD_H - 3, poleW + 6, 3);
    ctx.fillStyle = '#666';
    ctx.fillRect(BACKBOARD_X - 4, BACKBOARD_Y + BACKBOARD_H - 1, poleW + 6, 1);

    // ---- BACKBOARD ----
    // Plywood texture
    const bbX = BACKBOARD_X - 3;
    const bbW = 10;
    const bbGrad = ctx.createLinearGradient(bbX, BACKBOARD_Y, bbX, BACKBOARD_Y + BACKBOARD_H);
    bbGrad.addColorStop(0, '#d4c4a8');
    bbGrad.addColorStop(0.3, '#c8b898');
    bbGrad.addColorStop(0.6, '#bca880');
    bbGrad.addColorStop(1, '#b09878');
    ctx.fillStyle = bbGrad;
    ctx.fillRect(bbX, BACKBOARD_Y, bbW, BACKBOARD_H);
    // Wood grain lines
    ctx.strokeStyle = 'rgba(100,70,40,0.15)';
    ctx.lineWidth = 0.5;
    for (let gy = BACKBOARD_Y + 3; gy < BACKBOARD_Y + BACKBOARD_H; gy += 4) {
      ctx.beginPath();
      ctx.moveTo(bbX, gy + Math.sin(gy * 0.5) * 1);
      ctx.lineTo(bbX + bbW, gy + Math.sin(gy * 0.5 + 2) * 1);
      ctx.stroke();
    }
    // Edge/frame
    ctx.strokeStyle = '#8a7a6a';
    ctx.lineWidth = 1;
    ctx.strokeRect(bbX, BACKBOARD_Y, bbW, BACKBOARD_H);
    // Shooter's square
    ctx.strokeStyle = '#dd3333';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bbX + 1, BACKBOARD_Y + 14, bbW - 2, 18);
    // Highlight on backboard top edge
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(bbX + 1, BACKBOARD_Y + 1, bbW - 2, 2);

    // ---- RIM (back half — behind ball) ----
    // Rim is seen from a slight angle, so back part is slightly higher
    const rimBack = Y - 2;
    ctx.fillStyle = '#cc4422';
    ctx.fillRect(X - RIM_WIDTH / 2 + 2, rimBack, RIM_WIDTH - 4, 2);

    // ---- NET (behind ball) ----
    this._renderNetBack(ctx, X, Y + 1, RIM_WIDTH);
  }

  // Render front part of hoop (in front of ball)
  renderFront(ctx) {
    const { X, Y, RIM_WIDTH } = HOOP;

    // ---- RIM (front half) ----
    // Rim tube with shading
    const rimGrad = ctx.createLinearGradient(X - RIM_WIDTH / 2, Y - 2, X - RIM_WIDTH / 2, Y + 3);
    rimGrad.addColorStop(0, '#ff7744');
    rimGrad.addColorStop(0.4, '#ff5522');
    rimGrad.addColorStop(1, '#cc3311');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(X - RIM_WIDTH / 2, Y - 1, RIM_WIDTH, 4);

    // Rim connectors (hooks that hold net)
    ctx.fillStyle = '#aa3311';
    for (let i = 0; i < 5; i++) {
      const hx = X - RIM_WIDTH / 2 + 3 + i * (RIM_WIDTH - 6) / 4;
      ctx.fillRect(hx, Y + 2, 2, 2);
    }

    // Rim end caps (3D look)
    ctx.fillStyle = '#ff6633';
    ctx.beginPath();
    ctx.arc(X - RIM_WIDTH / 2, Y + 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dd4422';
    ctx.beginPath();
    ctx.arc(X - RIM_WIDTH / 2, Y + 1, 2.5, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#ff6633';
    ctx.beginPath();
    ctx.arc(X + RIM_WIDTH / 2, Y + 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dd4422';
    ctx.beginPath();
    ctx.arc(X + RIM_WIDTH / 2, Y + 1, 2.5, 0, Math.PI);
    ctx.fill();

    // Rim highlight line
    ctx.fillStyle = 'rgba(255,200,150,0.3)';
    ctx.fillRect(X - RIM_WIDTH / 2 + 3, Y - 1, RIM_WIDTH - 6, 1);

    // ---- NET (front half) ----
    this._renderNetFront(ctx, X, Y + 3, RIM_WIDTH);
  }

  _renderNetBack(ctx, cx, topY, width) {
    const netHeight = 20;
    const segments = 6;
    const segWidth = width / segments;

    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 0.8;

    for (let i = 0; i <= segments; i++) {
      const topX = cx - width / 2 + i * segWidth;
      const bottomX = cx - width / 5 + (i / segments) * (width * 0.4);
      let wave = 0;
      if (this.netAnimating) {
        wave = Math.sin(this.netFrame * 0.7 + i * 1.0) * 4 * this.netSwayAmount;
      }

      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        (topX + bottomX) / 2 + wave,
        topY + netHeight * 0.5,
        bottomX + wave * 0.4,
        topY + netHeight
      );
      ctx.stroke();
    }

    // Horizontal threads
    for (let row = 0; row < 3; row++) {
      const t = (row + 1) / 4;
      const y = topY + netHeight * t;
      const nw = width * (1 - t * 0.6);
      let wave = this.netAnimating ? Math.sin(this.netFrame * 0.7 + row) * 2 * this.netSwayAmount : 0;
      ctx.beginPath();
      ctx.moveTo(cx - nw / 2 + wave, y);
      ctx.lineTo(cx + nw / 2 + wave, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  _renderNetFront(ctx, cx, topY, width) {
    const netHeight = 20;
    const segments = 6;
    const segWidth = width / segments;

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.75;

    for (let i = 0; i <= segments; i++) {
      const topX = cx - width / 2 + i * segWidth;
      const bottomX = cx - width / 5 + (i / segments) * (width * 0.4);
      let wave = 0;
      if (this.netAnimating) {
        wave = Math.sin(this.netFrame * 0.7 + i * 1.0 + 0.5) * 4 * this.netSwayAmount;
      }

      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.bezierCurveTo(
        topX + wave * 0.5, topY + netHeight * 0.3,
        (topX + bottomX) / 2 + wave, topY + netHeight * 0.6,
        bottomX + wave * 0.3, topY + netHeight
      );
      ctx.stroke();
    }

    // Horizontal net threads
    for (let row = 0; row < 4; row++) {
      const t = (row + 1) / 5;
      const y = topY + netHeight * t;
      const nw = width * (1 - t * 0.6);
      let wave = this.netAnimating ? Math.sin(this.netFrame * 0.7 + row + 0.5) * 2.5 * this.netSwayAmount : 0;

      ctx.beginPath();
      ctx.moveTo(cx - nw / 2 + wave, y);
      ctx.lineTo(cx + nw / 2 + wave, y);
      ctx.stroke();
    }

    // Net bottom gather point
    const bottomW = width * 0.25;
    let bWave = this.netAnimating ? Math.sin(this.netFrame * 0.5) * 2 * this.netSwayAmount : 0;
    ctx.beginPath();
    ctx.moveTo(cx - bottomW + bWave, topY + netHeight);
    ctx.lineTo(cx + bottomW + bWave, topY + netHeight);
    ctx.stroke();

    ctx.globalAlpha = 1;
  }
}
