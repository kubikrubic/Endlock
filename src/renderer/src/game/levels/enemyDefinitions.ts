import type { EnemyDefinition } from './EnemyDefinition'
import type { RangedAttackConfig } from './RangedAttackConfig'
import type { BossAttackConfig } from './BossAttackConfig'

// TODO: баланс — все числовые параметры стартовых противников собраны здесь.
const RANGED_ATTACK_CONFIGS: Record<'archer' | 'mage', RangedAttackConfig> = {
  archer: {
    preferredDistance: 300,
    distanceTolerance: 40,
    attackRange: 450,
    attackInterval: 2.2,
    projectileSpeed: 320,
    projectileDamage: 6,
    projectileRadius: 5,
    projectileLifetime: 2.5
  },
  mage: {
    preferredDistance: 260,
    distanceTolerance: 40,
    attackRange: 420,
    attackInterval: 2.8,
    projectileSpeed: 260,
    projectileDamage: 9,
    projectileRadius: 8,
    projectileLifetime: 3
  }
}

// TODO: баланс — параметры круговых атак боссов собраны здесь.
const BOSS_ATTACK_CONFIGS: Record<'minotaur' | 'catacomb-lord', BossAttackConfig> = {
  minotaur: {
    triggerRange: 150,
    zoneRadius: 150,
    attackDuration: 1.5,
    impactFraction: 0.6,
    cooldown: 3,
    damage: 30,
    zoneColor: '#ef4444',
    debrisColors: ['#8b6b4a', '#6f5538', '#a8a29e', '#78716c'],
    debrisCount: 18,
    debrisSpeedMin: 120,
    debrisSpeedMax: 260,
    debrisLifetime: 0.7
  },
  'catacomb-lord': {
    triggerRange: 200,
    zoneRadius: 190,
    attackDuration: 1.6,
    impactFraction: 0.45,
    cooldown: 3.5,
    damage: 40,
    zoneColor: '#2dd4bf',
    debrisColors: ['#30c0a0', '#5eead4', '#2dd4bf', '#188068'],
    debrisCount: 22,
    debrisSpeedMin: 120,
    debrisSpeedMax: 260,
    debrisLifetime: 0.7
  }
}

export const ENEMY_DEFINITIONS: Record<string, EnemyDefinition> = {
  snake: {
    id: 'snake',
    name: 'Змей',
    radius: 18,
    maxHealth: 8,
    moveSpeed: 140,
    contactDamage: 4,
    experienceReward: 1,
    isBoss: false,
    behavior: 'chase',
    spriteKey: 'snake'
  },
  slime: {
    id: 'slime',
    name: 'Слизень',
    radius: 15,
    maxHealth: 14,
    moveSpeed: 90,
    contactDamage: 5,
    experienceReward: 1,
    isBoss: false,
    behavior: 'chase',
    spriteKey: 'slime_1'
  },
  orc: {
    id: 'orc',
    name: 'Орк',
    radius: 32,
    maxHealth: 45,
    moveSpeed: 80,
    contactDamage: 10,
    experienceReward: 3,
    isBoss: false,
    behavior: 'chase',
    spriteKey: 'orc_1'
  },
  archer: {
    id: 'archer',
    name: 'Лучник',
    radius: 12,
    maxHealth: 20,
    moveSpeed: 70,
    contactDamage: 4,
    experienceReward: 3,
    isBoss: false,
    behavior: 'ranged',
    spriteKey: 'ranger_1',
    ranged: RANGED_ATTACK_CONFIGS.archer
  },
  minotaur: {
    id: 'minotaur',
    name: 'Минотавр',
    radius: 96,
    maxHealth: 1500,
    moveSpeed: 70,
    contactDamage: 25,
    experienceReward: 0,
    isBoss: true,
    behavior: 'boss',
    spriteKey: 'minotaur',
    bossAttack: BOSS_ATTACK_CONFIGS.minotaur
  },
  'armored-skeleton': {
    id: 'armored-skeleton',
    name: 'Бронированный скелет',
    radius: 15,
    maxHealth: 70,
    moveSpeed: 75,
    contactDamage: 10,
    experienceReward: 4,
    isBoss: false,
    behavior: 'chase',
    spriteKey: 'skeleton'
  },
  mage: {
    id: 'mage',
    name: 'Маг',
    radius: 12,
    maxHealth: 30,
    moveSpeed: 60,
    contactDamage: 4,
    experienceReward: 4,
    isBoss: false,
    behavior: 'ranged',
    spriteKey: 'wizard_1',
    ranged: RANGED_ATTACK_CONFIGS.mage
  },
  'catacomb-lord': {
    id: 'catacomb-lord',
    name: 'Владыка Катакомб',
    radius: 56,
    maxHealth: 2500,
    moveSpeed: 65,
    contactDamage: 30,
    experienceReward: 0,
    isBoss: true,
    behavior: 'boss',
    spriteKey: 'catacomb-lord',
    bossAttack: BOSS_ATTACK_CONFIGS['catacomb-lord']
  }
}

/** Возвращает определение противника или сообщает о неизвестном идентификаторе. */
export function getEnemyDefinition(id: string): EnemyDefinition {
  const definition = ENEMY_DEFINITIONS[id]
  if (!definition) {
    throw new Error(`Неизвестный идентификатор противника: "${id}"`)
  }
  return definition
}
