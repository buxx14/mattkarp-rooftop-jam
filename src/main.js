import { GAME } from './constants.js';
import { Game } from './game.js';

// Canvas setup
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

canvas.width = GAME.CANVAS_W;
canvas.height = GAME.CANVAS_H;

// Nearest-neighbor scaling to fill viewport
function resize() {
  const scaleX = window.innerWidth / GAME.CANVAS_W;
  const scaleY = window.innerHeight / GAME.CANVAS_H;
  const scale = Math.max(1, Math.floor(Math.min(scaleX, scaleY)));

  canvas.style.width = (GAME.CANVAS_W * scale) + 'px';
  canvas.style.height = (GAME.CANVAS_H * scale) + 'px';
  canvas.style.position = 'absolute';
  canvas.style.left = ((window.innerWidth - GAME.CANVAS_W * scale) / 2) + 'px';
  canvas.style.top = ((window.innerHeight - GAME.CANVAS_H * scale) / 2) + 'px';
}

window.addEventListener('resize', resize);
resize();

// Disable image smoothing for pixel-perfect rendering
ctx.imageSmoothingEnabled = false;

// Game instance
const game = new Game();

// Input handling
const keyMap = {
  'Space': 'shoot',
  'ArrowLeft': 'left',
  'ArrowRight': 'right',
  'KeyA': 'left',
  'KeyD': 'right',
  'Enter': 'confirm',
  'Escape': 'pause',
  'KeyM': 'mute',
};

document.addEventListener('keydown', (e) => {
  const action = keyMap[e.code];
  if (action) {
    e.preventDefault();
    game.handleInput(action);
  }
});

// Touch/click support
let touchStartX = 0;
canvas.addEventListener('mousedown', (e) => {
  e.preventDefault();
  game.handleInput('shoot');
});

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  touchStartX = e.touches[0].clientX;
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  if (e.changedTouches.length > 0) {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 30) {
      game.handleInput(dx > 0 ? 'right' : 'left');
    } else {
      game.handleInput('shoot');
    }
  }
}, { passive: false });

// Game loop with delta time
let lastTime = 0;

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // cap at 50ms
  lastTime = timestamp;

  // Update
  game.update(dt);

  // Clear and render
  ctx.clearRect(0, 0, GAME.CANVAS_W, GAME.CANVAS_H);
  ctx.imageSmoothingEnabled = false;
  game.render(ctx);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  requestAnimationFrame(gameLoop);
});
