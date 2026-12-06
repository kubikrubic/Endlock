/** Баланс круговой атаки босса. TODO: баланс. */
export interface BossAttackConfig {
  triggerRange: number
  zoneRadius: number
  attackDuration: number
  impactFraction: number
  cooldown: number
  damage: number
  zoneColor: string
  debrisColors: string[]
  debrisCount: number
  debrisSpeedMin: number
  debrisSpeedMax: number
  debrisLifetime: number
}
