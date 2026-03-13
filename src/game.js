import { GAME, SCORING, HOOP, POSITIONS } from './constants.js';
import { drawText } from './utils.js';
import { Player } from './player.js';
import { Ball } from './ball.js';
import { Hoop } from './hoop.js';
import { ShotMeter } from './shotmeter.js';
import { Scorer } from './scorer.js';
import { Announcer } from './announcer.js';
import { ParticleSystem } from './particles.js';
import { renderBackground, updateBackground } from './background.js';
import * as sfx from './audio/sfx.js';
import { startMusic, stopMusic, toggleMute, isMuted } from './audio/music.js';

const STATE = {
  TITLE: 'title',
  PLAYING: 'playing',
  BETWEEN_ROUNDS: 'between',
  GAME_OVER: 'gameover',
};

export class Game {
  constructor() {
    this.state = STATE.TITLE;
    this.player = new Player();
    this.ball = new Ball();
    this.hoop = new Hoop();
    this.meter = new ShotMeter();
    this.scorer = new Scorer();
    this.announcer = new Announcer();
    this.particles = new ParticleSystem();

    // Round state
    this.round = 1;
    this.roundTimer = GAME.ROUND_DURATION;
    this.betweenTimer = 0;
    this.gameTime = 0;

    // Shot state
    this.shotInProgress = false;
    this.meterActive = false;
    this.shotCooldown = 0; // timer to reset after shot completes

    // Screen shake
    this.shakeAmount = 0;
    this.shakeTimer = 0;

    // Title screen animation
    this.titleBounceY = 0;
    this.titleTimer = 0;
    this.titlePulse = 0;

    // High score
    this.highScore = parseInt(localStorage.getItem('rooftopJamHighScore') || '0');

    // Ball callbacks
    this.ball.onShotComplete = (made, result) => this._onShotComplete(made, result);
    this.ball.onRimHit = () => sfx.playRimHit();
  }

  handleInput(action) {
    sfx.resumeAudio();

    switch (this.state) {
      case STATE.TITLE:
        if (action === 'shoot' || action === 'confirm') {
          sfx.preloadClips();
          this._startGame();
          sfx.playMenuSelect();
          startMusic();
        }
        break;

      case STATE.PLAYING:
        if (action === 'shoot') {
          this._handleShot();
        } else if (action === 'left') {
          if (!this.shotInProgress) this.player.moveLeft();
        } else if (action === 'right') {
          if (!this.shotInProgress) this.player.moveRight();
        } else if (action === 'mute') {
          toggleMute();
        } else if (action === 'pause') {
          // Could add pause state
        }
        break;

      case STATE.GAME_OVER:
        if (action === 'shoot' || action === 'confirm') {
          this._startGame();
          sfx.playMenuSelect();
        } else if (action === 'pause') {
          this.state = STATE.TITLE;
          stopMusic();
        }
        break;

      case STATE.BETWEEN_ROUNDS:
        // Skip wait
        if (action === 'shoot' || action === 'confirm') {
          this._startRound();
        }
        break;
    }
  }

  _startGame() {
    this.state = STATE.PLAYING;
    this.round = 1;
    this.scorer.reset();
    this.player.posIndex = 0;
    this.player.x = POSITIONS[0].x;
    this.player.y = POSITIONS[0].y;
    this.player.setAnim('idle');
    this.player.onFire = false;
    this.shotInProgress = false;
    this.ball.visible = false;
    this.gameTime = 0;
    this._startRound();
  }

  _startRound() {
    this.state = STATE.PLAYING;
    this.roundTimer = GAME.ROUND_DURATION;
    this.shotInProgress = false;
    this.meterActive = false;
    this.shotCooldown = 0;
    this.meter.active = false;
    this.ball.visible = false;
    this.player.setAnim('idle');
  }

  _handleShot() {
    // Block input during cooldown or ball flight
    if (this.shotCooldown > 0) return;
    if (this.shotInProgress && !this.meterActive) return;

    if (!this.meterActive) {
      // Start shot — show meter
      this.meterActive = true;
      this.shotInProgress = true;
      this.meter.configure(this.round, this.scorer.onFire);
      this.meter.configureForPosition(this.player.position.meterMult);
      this.meter.start();
      this.player.setAnim('shooting');
    } else if (!this.meter.released) {
      // Release shot
      this._releaseShot();
    }
  }

  _releaseShot() {
    const zone = this.meter.release();
    if (zone) {
      const makeChance = this.meter.getMakeChance(zone);
      this.ball.shoot(this.player.x, this.player.y, zone, makeChance);
    }
  }

  _moveToRandomPosition() {
    const current = this.player.posIndex;
    let next;
    do {
      next = Math.floor(Math.random() * POSITIONS.length);
    } while (next === current);
    this.player.posIndex = next;
    this.player._startMove();
  }

  _onShotComplete(made, result) {
    const pos = this.player.position;
    this.scorer.setPositionName(pos.name);
    const prevOnFire = this.scorer.onFire;
    const prevStreak = this.scorer.streak;
    const { pointsEarned } = this.scorer.recordShot(
      made, pos.pts, this.gameTime, this.roundTimer
    );

    // Announcement
    const announcement = this.scorer.getAnnouncement(
      made, result, this.scorer.streak, prevOnFire, this.roundTimer
    );

    if (made) {
      // Success effects
      this.hoop.triggerNetAnim();
      this.particles.swish(HOOP.X, HOOP.Y + 10);

      if (pointsEarned > 0) {
        this.particles.scorePopup(HOOP.X, HOOP.Y - 15, pointsEarned);
      }

      const color = result === 'swish' ? '#33ff33' : '#ffcc00';
      this.announcer.show(announcement, color);
      this.player.setAnim('celebrate');

      // Synthesized SFX
      sfx.playSwish();
      sfx.playNetRipple();

      // Voice clips — pick the most exciting applicable one
      const enteringFire = this.scorer.streak >= SCORING.FIRE_THRESHOLD && !prevOnFire;
      const isBuzzerBeater = this.roundTimer <= SCORING.BUZZER_WINDOW;
      const isThree = pos.dist === 'three';
      const isDeep = pos.dist === 'deep';
      const quickShot = this.scorer.lastShotTime > 0 &&
        (this.gameTime - this.scorer.lastShotTime) <= SCORING.QUICK_SHOT_WINDOW;

      if (enteringFire) {
        // "HE'S ON FIRE!" — top priority
        sfx.playFireIgnite();
        sfx.voiceOnFire();
        this.particles.fireBurst(this.player.x, this.player.y - 30);
      } else if (isBuzzerBeater) {
        // Buzzer beater
        sfx.voiceSlamsIt();
      } else if (isDeep) {
        // Half court bomb
        sfx.voiceKaboom();
      } else if (this.scorer.onFire && result === 'swish') {
        // Perfect shot while on fire
        sfx.voiceBoomshakalaka();
      } else if (isThree) {
        // Three pointer
        sfx.voiceFromDowntown();
      } else if (result === 'rimIn') {
        // Rattled in — dramatic
        sfx.voiceOhMy();
      } else if (pointsEarned >= 5) {
        // Big scoring shot
        sfx.voiceMonsterJam();
      } else if (result === 'swish') {
        // Clean swish
        sfx.voiceSwish();
      } else {
        // Regular make
        sfx.voiceItsGood();
      }

      if (pointsEarned >= 5 && !enteringFire) {
        sfx.playCrowdCheer();
      }
    } else {
      // Miss effects
      if (result === 'brick') {
        this.shake(4, 0.2);
        this.particles.brick(HOOP.BACKBOARD_X, HOOP.Y);
        sfx.playBrick();
        sfx.playBackboard();
        sfx.voiceRejected();
      } else if (result === 'rimOut') {
        sfx.playRimHit();
        // Only voice on rimOut sometimes to avoid spam
        if (Math.random() > 0.5) sfx.voiceRejected();
      } else if (result === 'airball') {
        sfx.voiceRejected();
      }
      this.announcer.show(announcement, '#ff3333');
      this.player.setAnim('brick');
    }

    // Update fire status
    this.player.onFire = this.scorer.onFire;

    // Start cooldown — shot state resets in update() when this expires
    this.shotCooldown = 0.6;
  }

  shake(amount, duration) {
    this.shakeAmount = amount;
    this.shakeTimer = duration;
  }

  update(dt) {
    this.gameTime += dt;

    switch (this.state) {
      case STATE.TITLE:
        this.titleTimer += dt;
        this.titleBounceY = Math.abs(Math.sin(this.titleTimer * 3)) * 15;
        this.titlePulse = Math.sin(this.titleTimer * 2) * 0.1 + 0.9;
        updateBackground(dt);
        break;

      case STATE.PLAYING:
        // Round timer
        this.roundTimer -= dt;
        if (this.roundTimer <= 0) {
          this.roundTimer = 0;
          this._endRound();
          return;
        }

        this.player.update(dt);
        this.ball.update(dt);
        this.hoop.update(dt);
        this.meter.update(dt);
        this.announcer.update(dt);
        this.particles.update(dt);
        updateBackground(dt);

        // Handle meter auto-release (filled to top without player pressing)
        if (this.meterActive && this.meter.released && !this.ball.inFlight && !this.ball.bouncing && this.shotCooldown <= 0) {
          // Meter auto-released but ball was never shot — fire it now
          if (!this.ball.visible) {
            const zone = this.meter.getZone();
            const makeChance = this.meter.getMakeChance(zone);
            this.ball.shoot(this.player.x, this.player.y, zone, makeChance);
          }
        }

        // Shot cooldown — reset state so player can shoot again
        if (this.shotCooldown > 0) {
          this.shotCooldown -= dt;
          if (this.shotCooldown <= 0) {
            this.shotCooldown = 0;
            this.shotInProgress = false;
            this.meterActive = false;
            this.player.setAnim('idle');

            // Auto-move to a random different position after each shot
            this._moveToRandomPosition();
          }
        }

        // Screen shake
        if (this.shakeTimer > 0) {
          this.shakeTimer -= dt;
          if (this.shakeTimer <= 0) this.shakeAmount = 0;
        }
        break;

      case STATE.BETWEEN_ROUNDS:
        this.betweenTimer -= dt;
        if (this.betweenTimer <= 0) {
          this._startRound();
        }
        this.announcer.update(dt);
        break;

      case STATE.GAME_OVER:
        this.titleTimer += dt;
        this.announcer.update(dt);
        this.particles.update(dt);
        break;
    }
  }

  _endRound() {
    sfx.playBuzzer();

    if (this.round >= GAME.ROUNDS_PER_GAME) {
      this._endGame();
    } else {
      this.round++;
      this.state = STATE.BETWEEN_ROUNDS;
      this.betweenTimer = GAME.BETWEEN_ROUND_DELAY;
      this.announcer.show(`ROUND ${this.round}!`, '#ffcc00', 2);
      this.shotInProgress = false;
      this.meterActive = false;
      this.ball.visible = false;
      // Final round hype
      if (this.round === GAME.ROUNDS_PER_GAME) {
        sfx.voiceOvertime();
      }
    }
  }

  _endGame() {
    this.state = STATE.GAME_OVER;
    this.titleTimer = 0;

    // Check high score
    if (this.scorer.score > this.highScore) {
      this.highScore = this.scorer.score;
      localStorage.setItem('rooftopJamHighScore', String(this.highScore));
      this.announcer.show('NEW HIGH SCORE!', '#ffff00', 3);
      sfx.voiceMonsterJam();
    }

    stopMusic();
  }

  render(ctx) {
    const W = GAME.CANVAS_W;
    const H = GAME.CANVAS_H;

    ctx.save();

    // Screen shake
    if (this.shakeAmount > 0) {
      const sx = (Math.random() - 0.5) * this.shakeAmount * 2;
      const sy = (Math.random() - 0.5) * this.shakeAmount * 2;
      ctx.translate(sx, sy);
    }

    switch (this.state) {
      case STATE.TITLE:
        this._renderTitle(ctx, W, H);
        break;
      case STATE.PLAYING:
        this._renderGame(ctx, W, H);
        break;
      case STATE.BETWEEN_ROUNDS:
        this._renderBetweenRounds(ctx, W, H);
        break;
      case STATE.GAME_OVER:
        this._renderGameOver(ctx, W, H);
        break;
    }

    ctx.restore();
  }

  _renderTitle(ctx, W, H) {
    const parallax = Math.sin(this.titleTimer * 0.5) * 5;
    renderBackground(ctx, parallax);

    // Darken overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, 0, W, H);

    // Title text
    ctx.save();
    ctx.translate(W / 2, 50);
    ctx.scale(this.titlePulse, this.titlePulse);
    drawText(ctx, "MATT KARP'S", 0, 0, 18, '#ff8833', 'center');
    drawText(ctx, 'ROOFTOP JAM', 0, 22, 24, '#ffcc00', 'center');
    ctx.restore();

    // Bouncing basketball
    const ballX = W / 2;
    const ballY = 130 - this.titleBounceY;
    // Shadow
    const shadowScale = 1 - this.titleBounceY / 30;
    ctx.fillStyle = `rgba(0,0,0,${0.25 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(ballX, 138, 8 * shadowScale + 2, 2.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ball with 16-bit shading
    ctx.fillStyle = '#e87020';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 8, 0, Math.PI * 2);
    ctx.fill();
    const bGrad = ctx.createRadialGradient(ballX - 2, ballY - 2, 1, ballX, ballY, 8);
    bGrad.addColorStop(0, 'rgba(255,190,100,0.5)');
    bGrad.addColorStop(0.5, 'rgba(255,140,50,0.0)');
    bGrad.addColorStop(1, 'rgba(120,40,0,0.3)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(ballX, ballY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a04010';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(ballX, ballY - 8);
    ctx.quadraticCurveTo(ballX + 2, ballY, ballX, ballY + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ballX - 8, ballY);
    ctx.quadraticCurveTo(ballX, ballY + 2, ballX + 8, ballY);
    ctx.stroke();

    // Press space
    const blink = Math.sin(this.titleTimer * 4) > 0;
    if (blink) {
      drawText(ctx, 'PRESS SPACE TO PLAY', W / 2, 165, 10, '#ffffff', 'center');
    }

    // High score
    drawText(ctx, `HIGH SCORE: ${this.highScore}`, W / 2, 200, 10, '#aaaaaa', 'center');

    // Controls hint
    drawText(ctx, 'ARROWS: MOVE  SPACE: SHOOT  M: MUTE', W / 2, 240, 7, '#666666', 'center');
  }

  _renderGame(ctx, W, H) {
    const parallax = (this.player.posIndex - 2) * 3;
    renderBackground(ctx, parallax);

    // Position markers on court
    for (let i = 0; i < POSITIONS.length; i++) {
      const p = POSITIONS[i];
      const isCurrent = i === this.player.posIndex;
      if (isCurrent) {
        // Glowing marker for current position
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 12, 12, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(p.x - 8, p.y + 11, 16, 2);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(p.x - 6, p.y + 11, 12, 1);
      }
    }

    // Render layers in correct depth order:
    // 1. Hoop back (pole, backboard, back rim, back net)
    this.hoop.renderBack(ctx);

    // 2. Ball (when it's at/above rim level or going through hoop)
    const ballAboveRim = this.ball.visible && !this.ball.belowRim;
    if (ballAboveRim) {
      this.ball.render(ctx, this.scorer.onFire);
    }

    // 3. Hoop front (front rim, front net — in front of ball when going through)
    this.hoop.renderFront(ctx);

    // 4. Ball (when bouncing below rim — in front of net)
    if (this.ball.visible && this.ball.belowRim) {
      this.ball.render(ctx, this.scorer.onFire);
    }

    // 5. Player
    this.player.render(ctx);

    // Shot meter
    this.meter.render(ctx, this.player.x, this.player.y - this.player.h);

    // Particles
    this.particles.render(ctx);

    // Announcements
    this.announcer.render(ctx);

    // HUD
    this._renderHUD(ctx, W);
  }

  _renderHUD(ctx, W) {
    // Score
    drawText(ctx, `SCORE: ${this.scorer.score}`, 8, 6, 12, '#ffffff');

    // Timer
    const secs = Math.ceil(this.roundTimer);
    const timerColor = secs <= 10 ? (Math.sin(this.gameTime * 8) > 0 ? '#ff3333' : '#ffffff') : '#ffffff';
    const mins = Math.floor(secs / 60);
    const secStr = String(secs % 60).padStart(2, '0');
    drawText(ctx, `${mins}:${secStr}`, W / 2, 6, 14, timerColor, 'center');

    // Round
    drawText(ctx, `ROUND ${this.round}/${GAME.ROUNDS_PER_GAME}`, W - 8, 6, 10, '#ffffff', 'right');

    // Streak flames
    if (this.scorer.streak >= 1) {
      let streakText = '';
      for (let i = 0; i < Math.min(this.scorer.streak, 10); i++) {
        streakText += '*';
      }
      const streakColor = this.scorer.onFire ? '#ff4400' : '#ffcc00';
      drawText(ctx, streakText, 8, 22, 10, streakColor);

      if (this.scorer.onFire) {
        drawText(ctx, 'ON FIRE!', 8, 34, 8, '#ff4400');
      } else if (this.scorer.heatingUp) {
        drawText(ctx, 'HEATING UP', 8, 34, 8, '#ffcc00');
      }
    }

    // Position name
    drawText(ctx, this.player.position.name, W / 2, 258, 7, '#aaaaaa', 'center');

    // Mute indicator
    if (isMuted()) {
      drawText(ctx, 'MUTED', W - 8, 258, 7, '#666666', 'right');
    }
  }

  _renderBetweenRounds(ctx, W, H) {
    renderBackground(ctx, 0);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, W, H);

    drawText(ctx, `ROUND ${this.round - 1} COMPLETE!`, W / 2, 40, 16, '#ffcc00', 'center');

    const stats = [
      `SCORE: ${this.scorer.score}`,
      `SHOTS: ${this.scorer.shotsMade}/${this.scorer.shotsTotal}`,
      `STREAK: ${this.scorer.bestStreak}`,
    ];
    stats.forEach((s, i) => {
      drawText(ctx, s, W / 2, 80 + i * 20, 12, '#ffffff', 'center');
    });

    drawText(ctx, `ROUND ${this.round} STARTING...`, W / 2, 170, 12, '#aaaaaa', 'center');
    drawText(ctx, `${Math.ceil(this.betweenTimer)}`, W / 2, 195, 18, '#ffffff', 'center');

    drawText(ctx, 'PRESS SPACE TO SKIP', W / 2, 240, 8, '#666666', 'center');

    this.announcer.render(ctx);
  }

  _renderGameOver(ctx, W, H) {
    renderBackground(ctx, 0);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, W, H);

    drawText(ctx, 'GAME OVER', W / 2, 30, 22, '#ff3333', 'center');

    drawText(ctx, `FINAL SCORE: ${this.scorer.score}`, W / 2, 70, 16, '#ffffff', 'center');

    const pct = this.scorer.shotsTotal > 0
      ? Math.round(this.scorer.shotsMade / this.scorer.shotsTotal * 100)
      : 0;
    const stats = [
      `SHOTS: ${this.scorer.shotsMade}/${this.scorer.shotsTotal} (${pct}%)`,
      `BEST STREAK: ${this.scorer.bestStreak}`,
      `LONGEST FIRE: ${this.scorer.longestFire} shots`,
    ];
    stats.forEach((s, i) => {
      drawText(ctx, s, W / 2, 100 + i * 18, 10, '#cccccc', 'center');
    });

    if (this.scorer.score >= this.highScore && this.scorer.score > 0) {
      const pulse = Math.sin(this.titleTimer * 4) * 0.3 + 0.7;
      ctx.globalAlpha = pulse;
      drawText(ctx, 'NEW HIGH SCORE!', W / 2, 165, 14, '#ffff00', 'center');
      ctx.globalAlpha = 1;
    }

    const blink = Math.sin(this.titleTimer * 4) > 0;
    if (blink) {
      drawText(ctx, 'SPACE TO RETRY', W / 2, 200, 10, '#ffffff', 'center');
    }
    drawText(ctx, 'ESC FOR MENU', W / 2, 220, 8, '#888888', 'center');

    this.announcer.render(ctx);
    this.particles.render(ctx);
  }
}
