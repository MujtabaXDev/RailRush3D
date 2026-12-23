// Rail Rush 3D — Core Configuration, Balanced Pacing & Progression Data
window.RailRush = window.RailRush || {};

window.RailRush.CONFIG = {
  // Track & lane geometry
  LANE_WIDTH: 3.0,
  LANES: [-3.0, 0, 3.0],
  TRACK_LENGTH: 260,
  SEGMENT_LENGTH: 40,
  NUM_SEGMENTS: 8,

  // Comfortable, progressive speed curve
  BASE_SPEED: 19.0,
  MAX_SPEED: 42.0,
  SPEED_ACCEL: 0.22,

  // Tuned, forgiving jump & roll physics
  GRAVITY: 42.0,
  JUMP_VELOCITY: 16.8,        // Apex ~3.36m — clears hurdles & lets you vault onto 2.85m train roofs!
  SUPER_JUMP_VELOCITY: 23.5,  // Apex ~6.5m — massive super-sneaker leap!
  FAST_FALL_VELOCITY: -34.0,
  LANE_SWITCH_SPEED: 17.0,
  ROLL_DURATION: 0.78,
  PLAYER_HEIGHT: 1.82,
  PLAYER_ROLL_HEIGHT: 0.76,
  TRAIN_HEIGHT: 2.85,
  TRAIN_WIDTH: 2.52,

  // Power-up base durations (seconds)
  POWERUP_DURATIONS: {
    jetpack: 9.0,
    magnet: 12.0,
    sneakers: 12.0,
    multiplier: 12.0,
    hoverboard: 22.0
  },

  UPGRADE_MAX_LEVEL: 5,
  UPGRADE_COSTS: [250, 600, 1200, 2200, 3800],
  UPGRADE_BONUS_SEC: 2.2,

  SCORE_PER_METER: 1.2,
  COIN_VALUE: 1,
  NEAR_MISS_BONUS: 120,
  STUMBLE_WINDOW: 5.5,

  CHARACTERS: [
    {
      id: 'jake',
      name: 'JAX',
      tagline: 'Street Runner',
      cost: 0,
      hoodie: 0x0ea5e9,
      pants: 0x1e3a5f,
      cap: 0xef4444,
      shoes: 0xfacc15,
      accent: 0x38bdf8,
      skin: 0xf4c29f,
      hair: 0x3b2314,
      trail: 0x00e5ff
    },
    {
      id: 'nova',
      name: 'NOVA',
      tagline: 'Cyber Skater',
      cost: 400,
      hoodie: 0xec4899,
      pants: 0x312e81,
      cap: 0x00f5d4,
      shoes: 0xffffff,
      accent: 0xf472b6,
      skin: 0xe8b490,
      hair: 0x6d28d9,
      trail: 0xff007f
    },
    {
      id: 'blaze',
      name: 'BLAZE',
      tagline: 'Neon Ninja',
      cost: 900,
      hoodie: 0x1e293b,
      pants: 0x0f172a,
      cap: 0xf97316,
      shoes: 0xfb923c,
      accent: 0xff6b00,
      skin: 0xd9a07b,
      hair: 0x111827,
      trail: 0xff6b00
    },
    {
      id: 'rex',
      name: 'APEX-9',
      tagline: 'Chrome Runner',
      cost: 1800,
      hoodie: 0x14b8a6,
      pants: 0x1e1b4b,
      cap: 0xfbbf24,
      shoes: 0xf43f5e,
      accent: 0x5eead4,
      skin: 0xcbd5e1,
      hair: 0x475569,
      trail: 0x80ffdb
    }
  ],

  BOARDS: [
    { id: 'classic', name: 'NEON PULSE', cost: 0, primary: 0x00f5d4, secondary: 0xff007f, glow: 0x00f5d4 },
    { id: 'solar', name: 'SOLAR FLARE', cost: 500, primary: 0xff9f1c, secondary: 0xff3b30, glow: 0xffbe0b },
    { id: 'violet', name: 'HYPER VIOLET', cost: 1000, primary: 0x9b5de5, secondary: 0x00bbf9, glow: 0xc77dff },
    { id: 'gold', name: 'MIDAS LUX', cost: 2000, primary: 0xffd700, secondary: 0x1a1a2e, glow: 0xffe66d }
  ],

  MISSIONS: [
    { id: 'coins_50', desc: 'Collect 50 coins in one run', type: 'runCoins', target: 50 },
    { id: 'jump_15', desc: 'Jump 15 times in one run', type: 'runJumps', target: 15 },
    { id: 'score_2500', desc: 'Reach 2,500 score in one run', type: 'runScore', target: 2500 },
    { id: 'roll_10', desc: 'Slide 10 times in one run', type: 'runRolls', target: 10 },
    { id: 'nearmiss_3', desc: 'Get 3 Close Calls in one run', type: 'runNearMiss', target: 3 },
    { id: 'coins_150', desc: 'Collect 150 coins in one run', type: 'runCoins', target: 150 },
    { id: 'score_8000', desc: 'Reach 8,000 score in one run', type: 'runScore', target: 8000 },
    { id: 'powerup_3', desc: 'Grab 3 power-ups in one run', type: 'runPowerups', target: 3 },
    { id: 'score_20000', desc: 'Reach 20,000 score in one run', type: 'runScore', target: 20000 }
  ]
};

window.RailRush.Storage = {
  KEY: 'rail_rush_3d_save_v1',
  defaults() {
    return {
      highScore: 0,
      totalCoins: 250,
      hoverboards: 5,
      unlockedCharacters: ['jake'],
      selectedCharacter: 'jake',
      unlockedBoards: ['classic'],
      selectedBoard: 'classic',
      upgrades: { jetpack: 0, magnet: 0, sneakers: 0, multiplier: 0 },
      missionIndex: 0,
      baseMultiplier: 1,
      soundEnabled: true,
      musicEnabled: true
    };
  },
  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return this.defaults();
      const parsed = JSON.parse(raw);
      const def = this.defaults();
      return {
        ...def,
        ...parsed,
        upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) }
      };
    } catch (e) {
      return this.defaults();
    }
  },
  save(data) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(data));
    } catch (e) {
      // ignore storage errors
    }
  }
};
