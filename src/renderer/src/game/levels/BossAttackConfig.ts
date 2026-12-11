/** Общие параметры одной атаки босса. */
export interface BossAttackBase {
  id: string
  minPhase: 1 | 2
  weight: number
  cooldown: number
  minRange: number
  maxRange: number
}

export interface SlamAttackConfig extends BossAttackBase {
  kind: 'slam'
  attackDuration: number
  impactFraction: number
  zoneRadius: number
  damage: number
  zoneColor: string
  debrisCount: number
  debrisSpeedMin: number
  debrisSpeedMax: number
  debrisLifetime: number
}

export interface BoulderAttackConfig extends BossAttackBase {
  kind: 'boulder'
  attackDuration: number
  releaseFraction: number
  projectileSpeed: number
  projectileRadius: number
  projectileDamage: number
  projectileLifetime: number
  color: string
}

export interface ChargeAttackConfig extends BossAttackBase {
  kind: 'charge'
  telegraphDuration: number
  chargeSpeed: number
  chargeDistance: number
  damage: number
  stunDuration: number
  laneWidth: number
  laneColor: string
}

export interface FanAttackConfig extends BossAttackBase {
  kind: 'fan'
  attackDuration: number
  releaseFraction: number
  volleys: number
  volleysPhase2: number
  volleyInterval: number
  count: number
  countPhase2: number
  spreadDegrees: number
  projectileSpeed: number
  projectileRadius: number
  projectileDamage: number
  projectileLifetime: number
  color: string
}

export interface SummonAttackConfig extends BossAttackBase {
  kind: 'summon'
  attackDuration: number
  runeDelay: number
  enemyType: string
  count: number
  countPhase2Multiplier: number
  ringRadius: number
  maxAlive: number
  color: string
}

export type BossAttackConfig =
  SlamAttackConfig | BoulderAttackConfig | ChargeAttackConfig | FanAttackConfig | SummonAttackConfig

export interface BossPhaseConfig {
  healthThreshold: number
  transitionDuration: number
  speedMultiplier: number
  intervalMultiplier: number
  telegraphMultiplier: number
  zoneRadiusMultiplier: number
  auraColor: string
  transitionDebrisCount: number
}

export interface BossConfig {
  attackInterval: number
  debrisColors: string[]
  attacks: BossAttackConfig[]
  phase2: BossPhaseConfig
}
