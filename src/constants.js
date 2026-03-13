export const GAME = {
  CANVAS_W: 480,
  CANVAS_H: 270,
  FPS: 60,
  ROUND_DURATION: 60,
  ROUNDS_PER_GAME: 3,
  BETWEEN_ROUND_DELAY: 10,
};

export const METER = {
  BASE_SPEED: 2.5,
  SWEET_SPOT_CENTER: 0.625,
  SWEET_SPOT_WIDTH: 0.15,
  FIRE_SWEET_SPOT_MULT: 2.0,
  FIRE_SPEED_MULT: 0.8,
  ROUND_SPEED_SCALE: 0.15,
  ROUND_SPOT_SCALE: 0.10,
};

export const SCORING = {
  PAINT_PTS: 2,
  MIDRANGE_PTS: 2,
  THREE_PTS: 3,
  HALFCOURT_PTS: 5,
  FIRE_BONUS: 2,
  STREAK_BONUS: 1,
  QUICK_SHOT_MULT: 1.5,
  QUICK_SHOT_WINDOW: 2.0,
  BUZZER_BEATER_MULT: 2.0,
  BUZZER_WINDOW: 3.0,
  FIRE_THRESHOLD: 3,
  HEATING_UP_THRESHOLD: 2,
};

export const SHOT = {
  ARC_DURATION: 0.8,
  PERFECT_MAKE_CHANCE: 0.92,
  GOOD_MAKE_CHANCE: 0.50,
  LATE_MAKE_CHANCE: 0.40,
};

export const COLORS = {
  SKY_TOP: '#1a0533',
  SKY_BOTTOM: '#ff6b35',
  COURT: '#8b7d6b',
  METER_COLD: '#ff3333',
  METER_WARM: '#ffcc00',
  METER_HOT: '#33ff33',
  FIRE: '#ff4400',
  TEXT: '#ffffff',
  TEXT_SHADOW: '#000000',
};

// Court positions: x coordinate, distance tier, base points, meter speed multiplier
export const POSITIONS = [
  { name: 'Paint',       x: 280, y: 210, dist: 'close',  pts: 2, meterMult: 1.0  },
  { name: 'Elbow',       x: 230, y: 200, dist: 'mid',    pts: 2, meterMult: 1.15 },
  { name: 'Wing',        x: 170, y: 215, dist: 'three',  pts: 3, meterMult: 1.3  },
  { name: 'Top of Key',  x: 240, y: 230, dist: 'three',  pts: 3, meterMult: 1.3  },
  { name: 'Half Court',  x: 100, y: 220, dist: 'deep',   pts: 5, meterMult: 1.7  },
];

export const HOOP = {
  X: 370,
  Y: 130,
  RIM_WIDTH: 28,
  BACKBOARD_X: 395,
  BACKBOARD_Y: 100,
  BACKBOARD_H: 50,
};
