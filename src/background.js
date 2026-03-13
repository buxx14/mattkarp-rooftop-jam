import { GAME, COLORS } from './constants.js';
import { randInt, randRange } from './utils.js';

const distantBuildings = [];
const midBuildings = [];
let clouds = [];
let stars = [];

function init() {
  // Stars
  stars = [];
  for (let i = 0; i < 30; i++) {
    stars.push({
      x: randRange(0, GAME.CANVAS_W),
      y: randRange(2, 35),
      size: randRange(0.5, 1.5),
      twinkle: randRange(0, Math.PI * 2),
      speed: randRange(1.5, 4),
    });
  }

  // Distant skyline silhouettes
  distantBuildings.length = 0;
  let dx = -10;
  while (dx < GAME.CANVAS_W + 40) {
    const w = randInt(12, 45);
    const h = randInt(35, 105);
    const hasSpire = Math.random() > 0.85;
    const spireH = hasSpire ? randInt(10, 30) : 0;
    const hasAntenna = !hasSpire && Math.random() > 0.8;
    distantBuildings.push({ x: dx, w, h, spireH, hasAntenna });
    dx += w + randInt(1, 6);
  }

  // Mid-distance buildings
  midBuildings.length = 0;
  let mx = -5;
  while (mx < GAME.CANVAS_W + 40) {
    const w = randInt(22, 60);
    const h = randInt(25, 75);
    const windows = [];
    const winW = 3;
    const winH = 4;
    for (let wy = 6; wy < h - 8; wy += 7) {
      for (let wx = 4; wx < w - 5; wx += 6) {
        windows.push({
          x: wx, y: wy,
          lit: Math.random() > 0.35,
          color: Math.random() > 0.5 ? '#ffdd77' : '#ffe8a0',
          warmth: randRange(0.6, 1.0),
        });
      }
    }
    const brickTone = randInt(0, 2); // 0=brown, 1=red, 2=grey
    midBuildings.push({ x: mx, w, h, windows, brickTone });
    mx += w + randInt(0, 4);
  }

  // Clouds
  clouds = [];
  for (let i = 0; i < 6; i++) {
    const puffs = [];
    const numPuffs = randInt(2, 5);
    for (let p = 0; p < numPuffs; p++) {
      puffs.push({
        ox: p * randRange(8, 16) - numPuffs * 5,
        oy: randRange(-3, 3),
        rx: randRange(10, 22),
        ry: randRange(4, 9),
      });
    }
    clouds.push({
      x: randRange(-40, GAME.CANVAS_W + 40),
      y: randRange(6, 50),
      speed: randRange(0.03, 0.12),
      puffs,
      alpha: randRange(0.06, 0.14),
    });
  }
}

init();

let flickerTimer = 0;

export function updateBackground(dt) {
  for (const c of clouds) {
    c.x += c.speed;
    if (c.x > GAME.CANVAS_W + 80) c.x = -80;
  }

  flickerTimer += dt;
  if (flickerTimer > 0.4) {
    flickerTimer = 0;
    for (const b of midBuildings) {
      for (const w of b.windows) {
        if (Math.random() < 0.04) w.lit = !w.lit;
      }
    }
  }
}

export function renderBackground(ctx, parallaxOffset) {
  const W = GAME.CANVAS_W;
  const H = GAME.CANVAS_H;
  const po = parallaxOffset || 0;

  // ---- LAYER 0: SKY ----
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  skyGrad.addColorStop(0, '#0d0221');
  skyGrad.addColorStop(0.15, '#1a0533');
  skyGrad.addColorStop(0.35, '#3d1a6e');
  skyGrad.addColorStop(0.55, '#8b2e4f');
  skyGrad.addColorStop(0.75, '#cc5533');
  skyGrad.addColorStop(0.9, '#ff7b35');
  skyGrad.addColorStop(1, '#ffaa55');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H * 0.62);

  // Stars (only in upper sky)
  for (const s of stars) {
    const twinkle = Math.sin(Date.now() / 1000 * s.speed + s.twinkle);
    const alpha = 0.3 + twinkle * 0.3;
    if (alpha > 0.1) {
      ctx.fillStyle = `rgba(255,240,220,${alpha})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.size), Math.ceil(s.size));
    }
  }

  // Clouds with puffs
  for (const c of clouds) {
    ctx.globalAlpha = c.alpha;
    const cGrad = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 30);
    cGrad.addColorStop(0, '#ffccaa');
    cGrad.addColorStop(1, 'rgba(255,150,100,0)');
    ctx.fillStyle = cGrad;
    for (const p of c.puffs) {
      ctx.beginPath();
      ctx.ellipse(c.x + p.ox, c.y + p.oy, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // ---- LAYER 1: DISTANT SKYLINE ----
  const distY = H * 0.35;
  for (const b of distantBuildings) {
    const bx = b.x + po * 0.08;
    // Building body — dark silhouette with subtle gradient
    const bGrad = ctx.createLinearGradient(bx, distY - b.h, bx, distY + 15);
    bGrad.addColorStop(0, '#120a22');
    bGrad.addColorStop(1, '#1e1035');
    ctx.fillStyle = bGrad;
    ctx.fillRect(bx, distY - b.h, b.w, b.h + 15);

    // Spire
    if (b.spireH > 0) {
      ctx.fillStyle = '#120a22';
      ctx.beginPath();
      ctx.moveTo(bx + b.w * 0.35, distY - b.h);
      ctx.lineTo(bx + b.w * 0.5, distY - b.h - b.spireH);
      ctx.lineTo(bx + b.w * 0.65, distY - b.h);
      ctx.fill();
    }
    // Antenna
    if (b.hasAntenna) {
      ctx.fillStyle = '#120a22';
      ctx.fillRect(bx + b.w * 0.5 - 0.5, distY - b.h - 15, 1, 15);
      // Blinking light
      if (Math.sin(Date.now() / 500 + bx) > 0.3) {
        ctx.fillStyle = '#ff3333';
        ctx.fillRect(bx + b.w * 0.5 - 1, distY - b.h - 16, 2, 2);
      }
    }
    // Faint window dots
    for (let wy = 6; wy < b.h - 5; wy += 7) {
      for (let wx = 3; wx < b.w - 3; wx += 5) {
        if (Math.random() > 0.7) {
          ctx.fillStyle = 'rgba(255,200,100,0.12)';
          ctx.fillRect(bx + wx, distY - b.h + wy, 2, 2);
        }
      }
    }
  }

  // ---- LAYER 2: MID BUILDINGS ----
  const midY = H * 0.47;
  const brickColors = [
    ['#4a3020', '#3d2518', '#553828'], // brown brick
    ['#5a2828', '#4d2020', '#6a3535'], // red brick
    ['#484848', '#3d3d3d', '#555555'], // grey concrete
  ];

  for (const b of midBuildings) {
    const bx = b.x + po * 0.25;
    const [bMain, bDark, bLight] = brickColors[b.brickTone];

    // Building body with gradient
    const buildGrad = ctx.createLinearGradient(bx, midY - b.h, bx + b.w, midY - b.h);
    buildGrad.addColorStop(0, bLight);
    buildGrad.addColorStop(0.5, bMain);
    buildGrad.addColorStop(1, bDark);
    ctx.fillStyle = buildGrad;
    ctx.fillRect(bx, midY - b.h, b.w, b.h + 25);

    // Brick row lines
    ctx.strokeStyle = `rgba(0,0,0,0.08)`;
    ctx.lineWidth = 0.5;
    for (let row = midY - b.h + 4; row < midY + 10; row += 4) {
      ctx.beginPath();
      ctx.moveTo(bx, row);
      ctx.lineTo(bx + b.w, row);
      ctx.stroke();
    }

    // Rooftop edge / ledge
    ctx.fillStyle = bDark;
    ctx.fillRect(bx - 1, midY - b.h, b.w + 2, 3);
    ctx.fillStyle = bLight;
    ctx.fillRect(bx, midY - b.h, b.w, 1);

    // Windows with warm glow
    for (const w of b.windows) {
      if (w.lit) {
        // Window glow
        ctx.fillStyle = `rgba(255,220,120,${0.08 * w.warmth})`;
        ctx.fillRect(bx + w.x - 2, midY - b.h + w.y - 2, 7, 8);
        // Window pane
        ctx.fillStyle = w.color;
        ctx.globalAlpha = w.warmth * 0.8;
        ctx.fillRect(bx + w.x, midY - b.h + w.y, 3, 4);
        ctx.globalAlpha = 1;
        // Window frame
        ctx.fillStyle = bDark;
        ctx.fillRect(bx + w.x - 0.5, midY - b.h + w.y - 0.5, 4, 0.5);
        ctx.fillRect(bx + w.x + 1.5, midY - b.h + w.y, 0.5, 4);
      } else {
        ctx.fillStyle = '#0a0808';
        ctx.fillRect(bx + w.x, midY - b.h + w.y, 3, 4);
      }
    }
  }

  // ---- LAYER 3: ROOFTOP ----
  const roofY = H * 0.6;

  // Parapet wall
  const wallGrad = ctx.createLinearGradient(0, roofY - 8, 0, roofY + 6);
  wallGrad.addColorStop(0, '#6a5a48');
  wallGrad.addColorStop(0.3, '#5a4a38');
  wallGrad.addColorStop(0.6, '#4a3a28');
  wallGrad.addColorStop(1, '#3d3020');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, roofY - 8, W, 14);
  // Wall cap
  ctx.fillStyle = '#706050';
  ctx.fillRect(0, roofY - 9, W, 2);
  // Wall mortar lines
  ctx.strokeStyle = 'rgba(0,0,0,0.1)';
  ctx.lineWidth = 0.5;
  for (let wx = 0; wx < W; wx += 12) {
    ctx.beginPath();
    ctx.moveTo(wx, roofY - 7);
    ctx.lineTo(wx, roofY + 5);
    ctx.stroke();
  }

  // Roof surface
  const roofGrad = ctx.createLinearGradient(0, roofY + 5, 0, H);
  roofGrad.addColorStop(0, '#7a6e60');
  roofGrad.addColorStop(0.3, '#8b7d6b');
  roofGrad.addColorStop(1, '#9a8c7a');
  ctx.fillStyle = roofGrad;
  ctx.fillRect(0, roofY + 5, W, H - roofY - 5);

  // Tar patches and texture
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  ctx.fillRect(50, roofY + 20, 40, 25);
  ctx.fillRect(200, roofY + 30, 35, 20);
  ctx.fillRect(340, roofY + 15, 25, 30);

  // Subtle surface lines
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 0.5;
  for (let i = roofY + 12; i < H; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(W, i + (Math.sin(i * 0.3) * 2));
    ctx.stroke();
  }

  // Court lines
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(W * 0.78, roofY + 40, 80, Math.PI * 0.55, Math.PI * 1.1);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W * 0.55, roofY + 5);
  ctx.lineTo(W * 0.55, H);
  ctx.stroke();
  // Key/paint area
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.strokeRect(W * 0.62, roofY + 5, W * 0.18, H - roofY - 5);

  // ---- ROOFTOP PROPS ----

  // Water tower (16-bit upgrade)
  _drawWaterTower(ctx, 425, roofY);

  // AC unit
  _drawACUnit(ctx, 18, roofY + 7);

  // Second smaller AC unit
  _drawACUnit(ctx, 55, roofY + 12, 0.7);

  // Chain-link fence (left)
  _drawFence(ctx, 0, roofY, 20);

  // Graffiti tag
  ctx.fillStyle = 'rgba(220,50,50,0.15)';
  ctx.font = 'bold 6px monospace';
  ctx.fillText('JAM', 70, roofY + 50);
}

function _drawWaterTower(ctx, x, roofY) {
  // Legs
  const legColor1 = '#4a3a28';
  const legColor2 = '#3a2a18';
  ctx.fillStyle = legColor1;
  ctx.fillRect(x + 3, roofY - 8, 3, 16);
  ctx.fillRect(x + 18, roofY - 8, 3, 16);
  ctx.fillStyle = legColor2;
  ctx.fillRect(x + 5, roofY - 8, 1, 16);
  ctx.fillRect(x + 20, roofY - 8, 1, 16);
  // Cross brace
  ctx.strokeStyle = legColor1;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 4, roofY);
  ctx.lineTo(x + 20, roofY - 6);
  ctx.stroke();

  // Tank body
  const tankGrad = ctx.createLinearGradient(x, 0, x + 24, 0);
  tankGrad.addColorStop(0, '#6a5a44');
  tankGrad.addColorStop(0.3, '#7a6a52');
  tankGrad.addColorStop(0.7, '#5a4a36');
  tankGrad.addColorStop(1, '#4a3a28');
  ctx.fillStyle = tankGrad;
  ctx.fillRect(x, roofY - 32, 24, 25);

  // Metal bands
  ctx.fillStyle = '#555';
  ctx.fillRect(x, roofY - 30, 24, 1);
  ctx.fillRect(x, roofY - 20, 24, 1);
  ctx.fillRect(x, roofY - 12, 24, 1);

  // Cone top
  ctx.fillStyle = '#5a4a36';
  ctx.beginPath();
  ctx.moveTo(x - 1, roofY - 32);
  ctx.lineTo(x + 12, roofY - 44);
  ctx.lineTo(x + 25, roofY - 32);
  ctx.fill();
  ctx.fillStyle = '#6a5a44';
  ctx.beginPath();
  ctx.moveTo(x - 1, roofY - 32);
  ctx.lineTo(x + 12, roofY - 44);
  ctx.lineTo(x + 12, roofY - 32);
  ctx.fill();

  // Cap
  ctx.fillStyle = '#666';
  ctx.fillRect(x + 10, roofY - 46, 4, 3);
}

function _drawACUnit(ctx, x, y, scale = 1) {
  const w = Math.round(20 * scale);
  const h = Math.round(14 * scale);

  // Body with gradient
  const acGrad = ctx.createLinearGradient(x, y, x, y + h);
  acGrad.addColorStop(0, '#888');
  acGrad.addColorStop(0.5, '#777');
  acGrad.addColorStop(1, '#666');
  ctx.fillStyle = acGrad;
  ctx.fillRect(x, y, w, h);

  // Vent slats
  ctx.fillStyle = '#555';
  for (let sy = 2; sy < h - 2; sy += 3) {
    ctx.fillRect(x + 2, y + sy, w - 4, 1);
  }

  // Top edge highlight
  ctx.fillStyle = '#999';
  ctx.fillRect(x, y, w, 1);

  // Side shadow
  ctx.fillStyle = '#555';
  ctx.fillRect(x + w - 1, y + 1, 1, h - 1);
}

function _drawFence(ctx, x, roofY, width) {
  const fenceH = 28;
  const top = roofY - fenceH;

  // Posts
  ctx.fillStyle = '#888';
  ctx.fillRect(x, top, 2, fenceH + 8);
  ctx.fillRect(x + width - 2, top, 2, fenceH + 8);

  // Top rail
  ctx.fillStyle = '#999';
  ctx.fillRect(x, top, width, 2);

  // Chain-link pattern (diagonal hatching)
  ctx.strokeStyle = 'rgba(170,170,170,0.25)';
  ctx.lineWidth = 0.5;
  for (let d = -fenceH; d < width + fenceH; d += 4) {
    ctx.beginPath();
    ctx.moveTo(x + d, top + 2);
    ctx.lineTo(x + d + fenceH, top + fenceH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + d + fenceH, top + 2);
    ctx.lineTo(x + d, top + fenceH);
    ctx.stroke();
  }
}
