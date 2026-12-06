import type { RangedAttackConfig } from './RangedAttackConfig'
import type { BossAttackConfig } from './BossAttackConfig'

/** Балансовые и визуальные данные разновидности противника. */
export interface EnemyDefinition {
  id: string
  name: string
  radius: number
  maxHealth: number
  moveSpeed: number
  contactDamage: number
  experienceReward: number
  isBoss: boolean
  behavior: 'chase' | 'ranged' | 'boss'
  spriteKey: string | null
  ranged?: RangedAttackConfig
  bossAttack?: BossAttackConfig
}
