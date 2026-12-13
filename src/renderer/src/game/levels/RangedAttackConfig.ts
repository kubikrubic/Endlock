/** Параметры дистанции, перезарядки и снаряда для дальней атаки. */
export interface RangedAttackConfig {
  preferredDistance: number
  distanceTolerance: number
  attackRange: number
  attackInterval: number
  projectileSpeed: number
  projectileDamage: number
  projectileRadius: number
  projectileLifetime: number
  projectileKind?: 'arrow' | 'slash-wave' | 'yellow-orb' | 'laser'
  projectileColor?: string
}
