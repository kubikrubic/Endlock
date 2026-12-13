import type { EnemyDefinition } from './EnemyDefinition'
import type { RangedAttackConfig } from './RangedAttackConfig'
import type { BossConfig, BossPhaseConfig } from './BossAttackConfig'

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
    projectileLifetime: 2.5,
    projectileKind: 'arrow'
  },
  mage: {
    preferredDistance: 260,
    distanceTolerance: 40,
    attackRange: 420,
    attackInterval: 2.8,
    projectileSpeed: 260,
    projectileDamage: 9,
    projectileRadius: 8,
    projectileLifetime: 3,
    projectileKind: 'yellow-orb',
    projectileColor: '#a78bfa'
  }
}

// TODO: баланс — параметры атак и фаз боссов собраны здесь.
const BOSS_PHASE_CONFIGS: Record<'minotaur' | 'catacomb-lord', BossPhaseConfig> = {
  minotaur: {
    healthThreshold: 0.5,
    transitionDuration: 1.2,
    speedMultiplier: 1.3,
    intervalMultiplier: 0.65,
    telegraphMultiplier: 0.8,
    zoneRadiusMultiplier: 1.15,
    auraColor: '#ef4444',
    transitionDebrisCount: 28
  },
  'catacomb-lord': {
    healthThreshold: 0.5,
    transitionDuration: 1.2,
    speedMultiplier: 1.3,
    intervalMultiplier: 0.65,
    telegraphMultiplier: 0.8,
    zoneRadiusMultiplier: 1.15,
    auraColor: '#2dd4bf',
    transitionDebrisCount: 28
  }
}

const BOSS_CONFIGS: Record<'minotaur' | 'catacomb-lord', BossConfig> = {
  minotaur: {
    debrisColors: ['#8b6b4a', '#6f5538', '#a8a29e', '#78716c'],
    attackInterval: 2.4,
    phase2: BOSS_PHASE_CONFIGS.minotaur,
    attacks: [
      {
        id: 'slam',
        kind: 'slam',
        minPhase: 1,
        weight: 3,
        cooldown: 3,
        minRange: 0,
        maxRange: 150,
        attackDuration: 1.5,
        impactFraction: 0.6,
        zoneRadius: 150,
        damage: 30,
        zoneColor: '#ef4444',
        debrisCount: 18,
        debrisSpeedMin: 120,
        debrisSpeedMax: 260,
        debrisLifetime: 0.7
      },
      {
        id: 'boulder',
        kind: 'boulder',
        minPhase: 1,
        weight: 2,
        cooldown: 4,
        minRange: 180,
        maxRange: 520,
        attackDuration: 1.3,
        releaseFraction: 0.55,
        projectileSpeed: 370,
        projectileRadius: 20,
        projectileDamage: 22,
        projectileLifetime: 3.2,
        color: '#78716c'
      },
      {
        id: 'charge',
        kind: 'charge',
        minPhase: 2,
        weight: 3,
        cooldown: 5,
        minRange: 220,
        maxRange: 650,
        telegraphDuration: 0.9,
        chargeSpeed: 560,
        chargeDistance: 480,
        damage: 35,
        stunDuration: 1.6,
        laneWidth: 96,
        laneColor: '#ef4444'
      }
    ]
  },
  'catacomb-lord': {
    debrisColors: ['#30c0a0', '#5eead4', '#2dd4bf', '#188068'],
    attackInterval: 2.6,
    phase2: BOSS_PHASE_CONFIGS['catacomb-lord'],
    attacks: [
      {
        id: 'slam',
        kind: 'slam',
        minPhase: 1,
        weight: 3,
        cooldown: 3.5,
        minRange: 0,
        maxRange: 190,
        attackDuration: 1.6,
        impactFraction: 0.45,
        zoneRadius: 190,
        damage: 40,
        zoneColor: '#2dd4bf',
        debrisCount: 22,
        debrisSpeedMin: 120,
        debrisSpeedMax: 260,
        debrisLifetime: 0.7
      },
      {
        id: 'fan',
        kind: 'fan',
        minPhase: 1,
        weight: 2,
        cooldown: 4,
        minRange: 160,
        maxRange: 600,
        attackDuration: 1.4,
        releaseFraction: 0.45,
        volleys: 2,
        volleysPhase2: 3,
        volleyInterval: 0.45,
        count: 5,
        countPhase2: 7,
        spreadDegrees: 50,
        projectileSpeed: 300,
        projectileRadius: 9,
        projectileDamage: 14,
        projectileLifetime: 2.5,
        color: '#30c0a0'
      },
      {
        id: 'summon',
        kind: 'summon',
        minPhase: 2,
        weight: 3,
        cooldown: 9,
        minRange: 0,
        maxRange: 700,
        attackDuration: 1.6,
        runeDelay: 1,
        enemyType: 'armored-skeleton',
        count: 4,
        countPhase2Multiplier: 1.5,
        ringRadius: 170,
        maxAlive: 8,
        color: '#2dd4bf'
      }
    ]
  }
}

export const ENEMY_DEFINITIONS: Record<string, EnemyDefinition> = {
  snake: {
    id: 'snake',
    name: 'Змей',
    radius: 18,
    // HP снижено после добавления оружия: слабые враги гарантированно погибают от 1 урона.
    maxHealth: 1,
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
    // HP снижено после добавления оружия: слабые враги гарантированно погибают от 1 урона.
    maxHealth: 1,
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
    // HP снижено после добавления оружия для настройки баланса.
    maxHealth: 15,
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
    // HP снижено после добавления оружия для настройки баланса.
    maxHealth: 7,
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
    maxHealth: 1000,
    moveSpeed: 70,
    contactDamage: 25,
    experienceReward: 0,
    isBoss: true,
    behavior: 'boss',
    spriteKey: 'minotaur',
    boss: BOSS_CONFIGS.minotaur
  },
  'armored-skeleton': {
    id: 'armored-skeleton',
    name: 'Бронированный скелет',
    radius: 15,
    // HP снижено после добавления оружия: слабые враги гарантированно погибают от 1 урона.
    maxHealth: 1,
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
    // HP снижено после добавления оружия для настройки баланса.
    maxHealth: 10,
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
    maxHealth: 2000,
    moveSpeed: 65,
    contactDamage: 30,
    experienceReward: 0,
    isBoss: true,
    behavior: 'boss',
    spriteKey: 'catacomb-lord',
    boss: BOSS_CONFIGS['catacomb-lord']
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
