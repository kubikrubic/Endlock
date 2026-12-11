import type { Enemy } from '../entities/Enemy'

interface EnemyAttack {
  startTime: number
  duration: number
  animation: 'attack' | 'special'
}

export interface EnemyAttackProgress extends EnemyAttack {
  progress: number
}

const enemyAttacks = new WeakMap<Enemy, EnemyAttack>()

export function markEnemyAttack(
  enemy: Enemy,
  startTime: number,
  duration: number,
  animation: 'attack' | 'special' = 'attack'
): void {
  enemyAttacks.set(enemy, { startTime, duration, animation })
}

export function getEnemyAttack(enemy: Enemy, time: number): EnemyAttackProgress | null {
  const attack = enemyAttacks.get(enemy)
  if (!attack || time >= attack.startTime + attack.duration) {
    return null
  }

  const progress = Math.max(0, Math.min(1, (time - attack.startTime) / attack.duration))
  return { ...attack, progress }
}
