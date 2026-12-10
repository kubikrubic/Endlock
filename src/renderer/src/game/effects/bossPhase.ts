import type { Enemy } from '../entities/Enemy'

const bossPhases = new WeakMap<Enemy, 1 | 2>()

export function setBossPhase(boss: Enemy, phase: 1 | 2): void {
  bossPhases.set(boss, phase)
}

export function getBossPhase(boss: Enemy): 1 | 2 {
  return bossPhases.get(boss) ?? 1
}
