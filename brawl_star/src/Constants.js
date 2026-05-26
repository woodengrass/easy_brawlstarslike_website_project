export const CANVAS = {
  WIDTH: 960,
  HEIGHT: 640,
};

export const MAP = {
  COLS: 80,
  ROWS: 80,
  TILE_SIZE: 48,
  TILES: {
    GRASS: 0,
    WALL: 1,
    BUSH: 2,
    WATER: 3,
    POISON: 4,
  },
  COLORS: {
    GRASS: '#5a8a3c',
    WALL: '#6b5a4e',
    WALL_BORDER: '#4a3a2e',
    BUSH: '#2d5a1b',
    WATER: '#3a7bd5',
    POISON: 'rgba(128,0,128,0.4)',
  },
};

export const PLAYER = {
  RADIUS: 18,
  HP: 150,
  SPEED: 220,
  COLOR: '#2255cc',
  BULLET_DAMAGE: 25,
  FIRE_RATE: 0.5,
  BULLET_SPEED: 480,
  BULLET_RANGE: 400,
  BULLET_COLOR: '#FFD700',
  BULLET_RADIUS: 6,
  SKILL_COOLDOWN: 8,
  SKILL_BULLETS: 5,
  SKILL_SPREAD: 15,
  SKILL_DAMAGE: 40,
  NAME: '玩家',
};

export const ENEMY = {
  COUNT: 9,
  RADIUS: 18,
  HP: 120,
  SPEED: 180,
  BULLET_DAMAGE: 20,
  FIRE_RATE: 0.8,
  BULLET_SPEED: 400,
  BULLET_RANGE: 350,
  BULLET_RADIUS: 6,
  DETECT_RANGE: 300,
  ATTACK_RANGE: 280,
  HEAR_RANGE: 250,
  RETREAT_HP_RATIO: 0.3,
  RETREAT_HEAL_RATE: 5,
  RETREAT_HEAL_HP: 50,
  RETREAT_STAY_TIME: 4,
  SIDE_MOVE_INTERVAL: 0.8,
  PATROL_WAIT_MIN: 1,
  PATROL_WAIT_MAX: 3,
  COLORS: ['#cc2222', '#cc7722', '#cccc22', '#ff88aa',
           '#8822cc', '#22cccc', '#ffffff', '#885533', '#44cc44'],
  NAMES: ['Bot 1', 'Bot 2', 'Bot 3', 'Bot 4', 'Bot 5',
          'Bot 6', 'Bot 7', 'Bot 8', 'Bot 9'],
};

export const BULLET = {
  HIT_FLASH_DURATION: 0.1,
};

export const PARTICLE = {
  COUNT: 16,
  SPEED_MIN: 60,
  SPEED_MAX: 180,
  LIFE: 0.5,
  RADIUS: 4,
  COLOR: '#FF6600',
};

export const POISON = {
  START_DELAY: 60,
  SHRINK_INTERVAL: 10,
  DAMAGE_PER_SEC: 20,
  COLOR: 'rgba(128,0,128,0.35)',
  BORDER_COLOR: 'rgba(200,0,200,0.8)',
};

export const UI = {
  HP_BAR_WIDTH: 120,
  HP_BAR_HEIGHT: 10,
  HP_BAR_X: 70,
  HP_BAR_Y: 30,
  SKILL_ICON_X: 70,
  SKILL_ICON_Y: 60,
  SKILL_ICON_RADIUS: 18,
};

export const AI_DECISION = {
  UPDATE_INTERVAL:    0.6,
  OBSERVE_RANGE:      500,
  FIGHT_DETECT_RANGE: 300,
  AMBUSH_WAIT_TIME:   2.0,
  AMBUSH_TIMEOUT:     6.0,
  KITE_INNER_RATIO:   0.7,
  KITE_OUTER_RATIO:   0.85,
  HIDE_WAIT_TIME:     3.0,
  STATE_CHANGE_COOLDOWN: 0.3,

  STRENGTH_HP_RATIO_WEIGHT: 0.4,
  STRENGTH_LEVEL_WEIGHT:    0.4,
  STRENGTH_ABS_HP_WEIGHT:   0.2,

  FLEE_HP_THRESHOLD:          0.2,
  RETREAT_HP_THRESHOLD:       0.35,
  FIGHT_TARGET_HP_THRESHOLD:  0.5,
  AMBUSH_TARGET_HP_THRESHOLD: 0.4,
  AMBUSH_SELF_HP_THRESHOLD:   0.6,

  OVERWHELMING_RATIO: 2.5,
  STRONG_RATIO:       1.6,
  WEAK_RATIO:         0.6,
};

export const REGEN = {
  IDLE_THRESHOLD: 1.5,
  RATE: 8,
  MAX_RATIO: 0.6,
  MOVE_THRESHOLD: 5,
};

export const POWER_LEVEL = {
  MAX: 10,
  PER_CUBE: 1,
  DAMAGE_BONUS: 0.12,
  HP_BONUS_PER_LEVEL: 15,
  LABEL_COLORS: [
    '#ffffff',  // 0
    '#aaffaa',  // 1
    '#aaffaa',  // 2
    '#ffff44',  // 3
    '#ffff44',  // 4
    '#ffaa00',  // 5
    '#ffaa00',  // 6
    '#ff4444',  // 7
    '#ff4444',  // 8
    '#ff44ff',  // 9
    '#00ffff',  // 10
  ],
};

export const CRATE = {
  SIZE: 36,
  HP: 3,
  COLOR: '#8B6914',
  BORDER_COLOR: '#5a4209',
  CRACK_COLOR: '#3a2800',
  COUNT: 30,
};

export const POWER_CUBE = {
  RADIUS: 10,
  COLOR: '#00FFCC',
  GLOW_COLOR: 'rgba(0,255,200,0.3)',
  LIFETIME: 15,
  HP_BONUS: 15,
};

export const GAME = {
  ENTITY_HP_BAR_WIDTH: 36,
  ENTITY_HP_BAR_HEIGHT: 5,
  KILL_MSG_DURATION: 2,
  HIT_FLASH_DURATION: 0.3,
  SPAWN_MIN_DISTANCE: 200,
};
