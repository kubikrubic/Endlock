export interface ProjectileSpriteConfig {
  assetKey: string
  frameWidth: number
  frameHeight: number
  pivotX: number
  pivotY: number
  scale: number
  rotation: 'velocity' | 'spin'
  spinSpeed?: number
  flight: {
    frames: number[]
    fps: number
  }
  impact?: {
    frames: number[]
    fps: number
  }
}

export const PROJECTILE_SPRITES: Record<string, ProjectileSpriteConfig> = {
  fire: {
    assetKey: 'proj-fire',
    frameWidth: 53,
    frameHeight: 35,
    pivotX: 32,
    pivotY: 16,
    scale: 1,
    rotation: 'velocity',
    flight: { frames: [0, 1, 2, 3], fps: 12 },
    impact: { frames: [4, 5, 6, 7], fps: 14 }
  },
  boulder: {
    assetKey: 'proj-boulder',
    frameWidth: 24,
    frameHeight: 22,
    pivotX: 12,
    pivotY: 11,
    scale: 2,
    rotation: 'spin',
    spinSpeed: 7,
    flight: { frames: [0], fps: 1 }
  }
}
