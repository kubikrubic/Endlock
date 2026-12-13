import type { RangedAttackConfig } from './RangedAttackConfig'
import type { BossConfig } from './BossAttackConfig'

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
  oneHitKill?: boolean
  ranged?: RangedAttackConfig
  boss?: BossConfig
}
