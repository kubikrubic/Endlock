export interface SpriteAnimationConfig {
  row: number
  frames: number
  fps: number
}

export interface SpriteContentBox {
  x: number
  y: number
  width: number
  height: number
}

export interface SpriteSheetConfig {
  frameWidth: number
  frameHeight: number
  columns: number
  scale: number
  facing: 'left' | 'right'
  contentBox: SpriteContentBox
  animations: {
    idle: SpriteAnimationConfig
    move: SpriteAnimationConfig
    attack: SpriteAnimationConfig
    death: SpriteAnimationConfig
    special?: SpriteAnimationConfig
  }
}

const STANDARD_SPRITE_SCALE = 2
const MINOTAUR_SPRITE_SCALE = 3
const CATACOMB_LORD_SPRITE_SCALE = 3

const STANDARD_ANIMATIONS = {
  idle: { row: 0, frames: 10, fps: 6 },
  move: { row: 2, frames: 10, fps: 10 },
  attack: { row: 3, frames: 10, fps: 14 },
  death: { row: 4, frames: 10, fps: 14 }
}

const BOSS_ANIMATIONS = {
  ...STANDARD_ANIMATIONS,
  death: { row: 4, frames: 10, fps: 8 }
}

const MINOTAUR_ANIMATIONS = {
  ...BOSS_ANIMATIONS,
  special: { row: 1, frames: 10, fps: 10 }
}

function createStandardSheet(
  facing: 'left' | 'right',
  contentBox: SpriteContentBox
): SpriteSheetConfig {
  return {
    frameWidth: 32,
    frameHeight: 32,
    columns: 10,
    scale: STANDARD_SPRITE_SCALE,
    facing,
    contentBox,
    animations: STANDARD_ANIMATIONS
  }
}

export const PLAYER_SPRITE_KEY = 'ranger_1'

export const SPRITE_SHEETS: Record<string, SpriteSheetConfig> = {
  warrior_1: createStandardSheet('right', { x: 6, y: 0, width: 21, height: 32 }),
  snake: createStandardSheet('left', { x: 7, y: 20, width: 16, height: 12 }),
  slime_1: createStandardSheet('right', { x: 9, y: 17, width: 15, height: 15 }),
  orc_1: createStandardSheet('right', { x: 0, y: 0, width: 25, height: 32 }),
  ranger_1: createStandardSheet('right', { x: 6, y: 0, width: 26, height: 32 }),
  skeleton: createStandardSheet('right', { x: 7, y: 0, width: 20, height: 32 }),
  wizard_1: createStandardSheet('right', { x: 5, y: 0, width: 20, height: 32 }),
  cleric_1: createStandardSheet('right', { x: 6, y: 0, width: 21, height: 32 }),
  rogue_1: createStandardSheet('right', { x: 6, y: 0, width: 21, height: 32 }),
  minotaur: {
    frameWidth: 48,
    frameHeight: 48,
    columns: 10,
    scale: MINOTAUR_SPRITE_SCALE,
    facing: 'left',
    contentBox: { x: 4, y: 15, width: 36, height: 33 },
    animations: MINOTAUR_ANIMATIONS
  },
  'catacomb-lord': {
    frameWidth: 48,
    frameHeight: 48,
    columns: 10,
    scale: CATACOMB_LORD_SPRITE_SCALE,
    facing: 'left',
    contentBox: { x: 5, y: 9, width: 37, height: 31 },
    animations: BOSS_ANIMATIONS
  }
}
