import { SCORING } from './constants.js';

export class Scorer {
  constructor() {
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.shotsMade = 0;
    this.shotsTotal = 0;
    this.onFire = false;
    this.heatingUp = false;
    this.lastShotTime = 0;
    this.longestFire = 0;
    this.currentFireLength = 0;

    // Per-round stats
    this.roundScores = [];
  }

  reset() {
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.shotsMade = 0;
    this.shotsTotal = 0;
    this.onFire = false;
    this.heatingUp = false;
    this.lastShotTime = 0;
    this.longestFire = 0;
    this.currentFireLength = 0;
    this.roundScores = [];
  }

  recordShot(made, basePts, currentTime, timeRemaining) {
    this.shotsTotal++;
    let pointsEarned = 0;

    if (made) {
      this.shotsMade++;
      this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;

      pointsEarned = basePts;

      // Streak bonus
      if (this.streak >= SCORING.HEATING_UP_THRESHOLD && !this.onFire) {
        pointsEarned += SCORING.STREAK_BONUS;
      }

      // Fire bonus
      if (this.onFire) {
        pointsEarned += SCORING.FIRE_BONUS;
        this.currentFireLength++;
        if (this.currentFireLength > this.longestFire) {
          this.longestFire = this.currentFireLength;
        }
      }

      // Quick shot bonus
      const timeSinceLast = currentTime - this.lastShotTime;
      if (this.lastShotTime > 0 && timeSinceLast <= SCORING.QUICK_SHOT_WINDOW) {
        pointsEarned = Math.floor(pointsEarned * SCORING.QUICK_SHOT_MULT);
      }

      // Buzzer beater
      if (timeRemaining <= SCORING.BUZZER_WINDOW) {
        pointsEarned = Math.floor(pointsEarned * SCORING.BUZZER_BEATER_MULT);
      }

      // Check fire status
      if (this.streak >= SCORING.FIRE_THRESHOLD) {
        if (!this.onFire) {
          this.onFire = true;
          this.currentFireLength = 0;
        }
      }
      this.heatingUp = this.streak >= SCORING.HEATING_UP_THRESHOLD;

      this.score += pointsEarned;
    } else {
      // Miss
      this.streak = 0;
      this.onFire = false;
      this.heatingUp = false;
      this.currentFireLength = 0;
    }

    this.lastShotTime = currentTime;
    return { pointsEarned, made };
  }

  getAnnouncement(made, shotResult, streak, wasOnFire, timeRemaining) {
    if (!made) {
      if (shotResult === 'brick') return 'BRICK!';
      if (shotResult === 'airball') return 'AIRBALL!';
      return 'MISS!';
    }

    // Priority announcements
    if (timeRemaining <= SCORING.BUZZER_WINDOW) return 'BUZZER BEATER!';
    if (streak === SCORING.FIRE_THRESHOLD) return "HE'S ON FIRE!";
    if (streak === SCORING.HEATING_UP_THRESHOLD) return 'HEATING UP!';
    if (shotResult === 'swish') return 'SWISH!';

    const position = this._currentPositionName;
    if (position === 'Half Court') return 'FROM DOWNTOWN!';
    if (position === 'Wing' || position === 'Top of Key') return 'FOR THREE!';

    return 'SCORES!';
  }

  setPositionName(name) {
    this._currentPositionName = name;
  }
}
