/**
 * Характеристики игрока, изменяемые улучшениями.
 */
export interface PlayerStats {
  moveSpeed: number
  damageMultiplier: number
  attackSpeedMultiplier: number
  defense: number
  pickupRadius: number
  bonusAttacks: number // <-- новое поле: число дополнительных атак
}
