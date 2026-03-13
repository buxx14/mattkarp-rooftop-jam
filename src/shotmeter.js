import { METER, COLORS } from './constants.js';

export class ShotMeter {
  constructor() {
    this.active = false;
    this.value = 0; // 0 to 1
    this.speed = METER.BASE_SPEED;
    this.sweetSpotCenter = METER.SWEET_SPOT_CENTER;
    this.sweetSpotWidth = METER.SWEET_SPOT_WIDTH;
    this.released = false;
    this.releaseValue = 0;
    this.showResult = false;
    this.resultTimer = 0;

    // Visual
    this.height = 64;
    this.width = 8;
    this.glowTimer = 0;
  }

  configure(round, onFire) {
    const roundScale = (round - 1) * METER.ROUND_SPEED_SCALE;
    const roundSpot = (round - 1) * METER.ROUND_SPOT_SCALE;

    this.speed = METER.BASE_SPEED * (1 + roundScale);
    this.sweetSpotWidth = METER.SWEET_SPOT_WIDTH * (1 - roundSpot);

    if (onFire) {
      this.sweetSpotWidth *= METER.FIRE_SWEET_SPOT_MULT;
      this.speed *= METER.FIRE_SPEED_MULT;
    }
  }

  configureForPosition(meterMult) {
    this.speed *= meterMult;
  }

  start() {
    this.active = true;
    this.value = 0;
    this.released = false;
    this.showResult = false;
  }

  release() {
    if (!this.active || this.released) return null;
    this.released = true;
    this.releaseValue = this.value;
    this.showResult = true;
    this.resultTimer = 0;
    return this.getZone();
  }

  getZone() {
    const v = this.releaseValue;
    const ssCenter = this.sweetSpotCenter;
    const ssHalf = this.sweetSpotWidth / 2;

    if (v < 0.20) return 'tooEarly';
    if (v < 0.40) return 'early';
    if (v >= ssCenter - ssHalf && v <= ssCenter + ssHalf) return 'perfect';
    if (v < ssCenter - ssHalf) return 'good';
    if (v < 0.85) return 'late';
    return 'tooLate';
  }

  getMakeChance(zone) {
    switch (zone) {
      case 'perfect': return 0.92;
      case 'good': return 0.50;
      case 'late': return 0.40;
      case 'early': return 0.15;
      case 'tooEarly': return 0;
      case 'tooLate': return 0;
      default: return 0;
    }
  }

  update(dt) {
    if (!this.active) return;

    if (!this.released) {
      this.value += this.speed * dt;
      if (this.value >= 1) {
        this.value = 1;
        // Auto-release at top
        this.release();
      }
    }

    if (this.showResult) {
      this.resultTimer += dt;
      if (this.resultTimer > 0.8) {
        this.active = false;
        this.showResult = false;
      }
    }

    this.glowTimer += dt;
  }

  render(ctx, playerX, playerY) {
    if (!this.active) return;

    const meterX = playerX + 22;
    const meterY = playerY - this.height - 10;

    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(meterX - 1, meterY - 1, this.width + 2, this.height + 2);

    // Zone colors (bottom to top)
    const ssCenter = this.sweetSpotCenter;
    const ssHalf = this.sweetSpotWidth / 2;

    // Draw zone backgrounds
    this._drawZone(ctx, meterX, meterY, 0, 0.20, COLORS.METER_COLD);
    this._drawZone(ctx, meterX, meterY, 0.20, 0.40, '#ff8833');
    this._drawZone(ctx, meterX, meterY, 0.40, ssCenter - ssHalf, COLORS.METER_WARM);
    this._drawZone(ctx, meterX, meterY, ssCenter - ssHalf, ssCenter + ssHalf, COLORS.METER_HOT);
    this._drawZone(ctx, meterX, meterY, ssCenter + ssHalf, 0.85, COLORS.METER_WARM);
    this._drawZone(ctx, meterX, meterY, 0.85, 1.0, COLORS.METER_COLD);

    // Sweet spot glow
    const glowAlpha = 0.3 + Math.sin(this.glowTimer * 6) * 0.15;
    ctx.fillStyle = `rgba(51, 255, 51, ${glowAlpha})`;
    const ssTop = meterY + this.height * (1 - (ssCenter + ssHalf));
    const ssHeight = this.height * this.sweetSpotWidth;
    ctx.fillRect(meterX - 2, ssTop, this.width + 4, ssHeight);

    // Fill indicator (current position)
    if (!this.released) {
      const fillH = this.height * this.value;
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(meterX, meterY + this.height - fillH, this.width, fillH);

      // Cursor line
      const cursorY = meterY + this.height * (1 - this.value);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(meterX - 2, cursorY - 1, this.width + 4, 2);
    }

    // Release marker
    if (this.released && this.showResult) {
      const relY = meterY + this.height * (1 - this.releaseValue);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(meterX - 3, relY - 1, this.width + 6, 3);

      // Zone label
      const zone = this.getZone();
      const labels = {
        perfect: 'PERFECT!',
        good: 'GOOD',
        late: 'LATE',
        early: 'EARLY',
        tooEarly: 'AIR!',
        tooLate: 'BRICK!',
      };
      const labelColors = {
        perfect: '#33ff33',
        good: '#ffcc00',
        late: '#ff8833',
        early: '#ff8833',
        tooEarly: '#ff3333',
        tooLate: '#ff3333',
      };
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = '#000';
      ctx.fillText(labels[zone], meterX + this.width + 4, relY + 3);
      ctx.fillStyle = labelColors[zone];
      ctx.fillText(labels[zone], meterX + this.width + 3, relY + 2);
    }

    // Border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(meterX, meterY, this.width, this.height);
  }

  _drawZone(ctx, meterX, meterY, from, to, color) {
    const y = meterY + this.height * (1 - to);
    const h = this.height * (to - from);
    ctx.fillStyle = color;
    ctx.fillRect(meterX, y, this.width, h);
  }
}
