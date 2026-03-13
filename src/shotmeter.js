import { METER } from './constants.js';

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
    this.glowTimer = 0;

    // Arc meter geometry
    this.arcRadius = 38;
    this.arcThickness = 7;
    this.startAngle = Math.PI * 0.85;  // bottom-left
    this.endAngle = Math.PI * 0.15;    // bottom-right (wraps over top)
    this.totalSweep = Math.PI * 1.7;   // how much of a circle the arc covers

    // Result flash
    this.flashTimer = 0;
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
    this.flashTimer = 0;
  }

  release() {
    if (!this.active || this.released) return null;
    this.released = true;
    this.releaseValue = this.value;
    this.showResult = true;
    this.resultTimer = 0;
    this.flashTimer = 0;
    return this.getZone();
  }

  getZone() {
    const v = this.releaseValue;
    const ssCenter = this.sweetSpotCenter;
    const ssHalf = this.sweetSpotWidth / 2;

    if (v < 0.15) return 'tooEarly';
    if (v < 0.35) return 'early';
    if (v >= ssCenter - ssHalf && v <= ssCenter + ssHalf) return 'perfect';
    if (v < ssCenter - ssHalf) return 'good';
    if (v < 0.88) return 'late';
    return 'tooLate';
  }

  getMakeChance(zone) {
    switch (zone) {
      case 'perfect': return 0.95;
      case 'good': return 0.60;
      case 'late': return 0.45;
      case 'early': return 0.20;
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
        this.release();
      }
    }

    if (this.showResult) {
      this.resultTimer += dt;
      this.flashTimer += dt;
      if (this.resultTimer > 1.0) {
        this.active = false;
        this.showResult = false;
      }
    }

    this.glowTimer += dt;
  }

  // Convert a 0-1 value to an angle on the arc
  _valueToAngle(v) {
    return this.startAngle - v * this.totalSweep;
  }

  render(ctx, playerX, playerY) {
    if (!this.active) return;

    // Center the arc above the player
    const cx = playerX;
    const cy = playerY - 18;
    const r = this.arcRadius;
    const thick = this.arcThickness;

    ctx.save();

    // ---- Outer shadow/border ----
    ctx.lineWidth = thick + 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, this._valueToAngle(1), this._valueToAngle(0));
    ctx.stroke();

    // ---- Draw zone arcs ----
    const ssCenter = this.sweetSpotCenter;
    const ssHalf = this.sweetSpotWidth / 2;

    const zones = [
      { from: 0,                to: 0.15,              color: '#cc2222' },   // too early
      { from: 0.15,             to: 0.35,              color: '#dd6622' },   // early
      { from: 0.35,             to: ssCenter - ssHalf,  color: '#ddaa22' },   // good
      { from: ssCenter - ssHalf, to: ssCenter + ssHalf, color: '#22cc44' },   // perfect
      { from: ssCenter + ssHalf, to: 0.88,              color: '#ddaa22' },   // late
      { from: 0.88,             to: 1.0,               color: '#cc2222' },   // too late
    ];

    ctx.lineWidth = thick;
    ctx.lineCap = 'butt';
    for (const z of zones) {
      ctx.strokeStyle = z.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, this._valueToAngle(z.to), this._valueToAngle(z.from));
      ctx.stroke();
    }

    // ---- Sweet spot glow pulse ----
    const glowPulse = 0.3 + Math.sin(this.glowTimer * 7) * 0.2;
    ctx.lineWidth = thick + 6;
    ctx.strokeStyle = `rgba(50, 255, 80, ${glowPulse})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, this._valueToAngle(ssCenter + ssHalf), this._valueToAngle(ssCenter - ssHalf));
    ctx.stroke();

    // ---- Inner edge highlight ----
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(cx, cy, r - thick / 2 - 1, this._valueToAngle(1), this._valueToAngle(0));
    ctx.stroke();

    // ---- Tick marks at zone boundaries ----
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    const tickValues = [0.15, 0.35, ssCenter - ssHalf, ssCenter + ssHalf, 0.88];
    for (const tv of tickValues) {
      const a = this._valueToAngle(tv);
      const inner = r - thick / 2 - 2;
      const outer = r + thick / 2 + 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }

    // ---- Cursor (sweeping needle) ----
    if (!this.released) {
      const curAngle = this._valueToAngle(this.value);
      const needleInner = r - thick / 2 - 4;
      const needleOuter = r + thick / 2 + 5;

      // Needle glow
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(curAngle) * needleInner, cy + Math.sin(curAngle) * needleInner);
      ctx.lineTo(cx + Math.cos(curAngle) * needleOuter, cy + Math.sin(curAngle) * needleOuter);
      ctx.stroke();

      // Needle core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(curAngle) * needleInner, cy + Math.sin(curAngle) * needleInner);
      ctx.lineTo(cx + Math.cos(curAngle) * needleOuter, cy + Math.sin(curAngle) * needleOuter);
      ctx.stroke();

      // Dot at needle tip
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(curAngle) * needleOuter, cy + Math.sin(curAngle) * needleOuter, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Trail behind needle (fading arc showing where it's been)
      if (this.value > 0.02) {
        const trailGrad = ctx.createConicGradient(this._valueToAngle(this.value), cx, cy);
        // We need to fill from current back to start
        ctx.lineWidth = thick - 2;
        ctx.globalAlpha = 0.15;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, r, this._valueToAngle(this.value), this._valueToAngle(0));
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // ---- Release marker ----
    if (this.released && this.showResult) {
      const relAngle = this._valueToAngle(this.releaseValue);
      const zone = this.getZone();

      // Flash effect
      const flashAlpha = this.flashTimer < 0.15 ? (1 - this.flashTimer / 0.15) * 0.5 : 0;
      if (flashAlpha > 0) {
        ctx.globalAlpha = flashAlpha;
        ctx.lineWidth = thick + 12;
        ctx.strokeStyle = zone === 'perfect' ? '#33ff33' : '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, r, this._valueToAngle(Math.min(1, this.releaseValue + 0.03)),
                              this._valueToAngle(Math.max(0, this.releaseValue - 0.03)));
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Release marker line
      const markerInner = r - thick / 2 - 5;
      const markerOuter = r + thick / 2 + 6;

      // Pulsing marker
      const pulse = 1 + Math.sin(this.resultTimer * 10) * 0.15;
      ctx.strokeStyle = zone === 'perfect' ? '#33ff33' : zone === 'good' || zone === 'late' ? '#ffcc00' : '#ff4444';
      ctx.lineWidth = 3 * pulse;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(relAngle) * markerInner, cy + Math.sin(relAngle) * markerInner);
      ctx.lineTo(cx + Math.cos(relAngle) * markerOuter, cy + Math.sin(relAngle) * markerOuter);
      ctx.stroke();

      // Diamond marker at release point
      const dx = cx + Math.cos(relAngle) * (r + thick / 2 + 9);
      const dy = cy + Math.sin(relAngle) * (r + thick / 2 + 9);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(dx, dy - 4);
      ctx.lineTo(dx + 3, dy);
      ctx.lineTo(dx, dy + 4);
      ctx.lineTo(dx - 3, dy);
      ctx.closePath();
      ctx.fill();

      // Result label
      const labels = {
        perfect: 'PERFECT',
        good: 'GOOD',
        late: 'LATE',
        early: 'EARLY',
        tooEarly: 'AIR',
        tooLate: 'BRICK',
      };
      const labelColors = {
        perfect: '#33ff33',
        good: '#ffcc00',
        late: '#ff8833',
        early: '#ff8833',
        tooEarly: '#ff3333',
        tooLate: '#ff3333',
      };

      // Position label inside the arc
      const fadeIn = Math.min(1, this.resultTimer / 0.1);
      const fadeOut = this.resultTimer > 0.7 ? 1 - (this.resultTimer - 0.7) / 0.3 : 1;
      ctx.globalAlpha = fadeIn * fadeOut;

      const labelSize = zone === 'perfect' ? 11 : 9;
      ctx.font = `bold ${labelSize}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Shadow
      ctx.fillStyle = '#000';
      ctx.fillText(labels[zone], cx + 1, cy + 1);
      // Text
      ctx.fillStyle = labelColors[zone];
      ctx.fillText(labels[zone], cx, cy);

      ctx.globalAlpha = 1;
    }

    // ---- Center dot ----
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
