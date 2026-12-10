import type { GameWorld } from '../core/GameWorld'

export interface GroundZone {
  x: number
  y: number
  radius: number
  startTime: number
  impactTime: number
  color: string
  cancelled: boolean
}

export interface ChargeLane {
  x: number
  y: number
  angle: number
  length: number
  width: number
  color: string
  startTime: number
  endTime: number
  cancelled: boolean
}

export interface SummonRune {
  x: number
  y: number
  startTime: number
  spawnTime: number
  color: string
  cancelled: boolean
}

export interface ProjectileImpact {
  x: number
  y: number
  angle: number
  spriteKey: string
  startTime: number
  duration: number
}

export interface Shockwave {
  x: number
  y: number
  maxRadius: number
  startTime: number
  duration: number
  color: string
}

export interface Debris {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  arcHeight: number
  color: string
  startTime: number
  lifetime: number
}

export interface DeathEffect {
  id: number
  x: number
  y: number
  radius: number
  spriteKey: string
  direction: 'left' | 'right'
  startTime: number
  duration: number
  holdTime: number
  fadeTime: number
}

export interface WorldEffects {
  groundZones: GroundZone[]
  lanes: ChargeLane[]
  runes: SummonRune[]
  impacts: ProjectileImpact[]
  shockwaves: Shockwave[]
  debris: Debris[]
  deaths: DeathEffect[]
}

const MAX_DEATH_EFFECTS = 120

const worldEffects = new WeakMap<GameWorld, WorldEffects>()

export function getWorldEffects(world: GameWorld): WorldEffects {
  let effects = worldEffects.get(world)
  if (!effects) {
    effects = {
      groundZones: [],
      lanes: [],
      runes: [],
      impacts: [],
      shockwaves: [],
      debris: [],
      deaths: []
    }
    worldEffects.set(world, effects)
  }
  return effects
}

export function addGroundZone(
  world: GameWorld,
  x: number,
  y: number,
  radius: number,
  startTime: number,
  impactTime: number,
  color: string
): GroundZone {
  const zone = {
    x,
    y,
    radius,
    startTime,
    impactTime,
    color,
    cancelled: false
  }
  getWorldEffects(world).groundZones.push(zone)
  return zone
}

export function cancelGroundZone(zone: GroundZone): void {
  zone.cancelled = true
}

export function addChargeLane(world: GameWorld, lane: ChargeLane): ChargeLane {
  getWorldEffects(world).lanes.push(lane)
  return lane
}

export function addSummonRune(world: GameWorld, rune: SummonRune): SummonRune {
  getWorldEffects(world).runes.push(rune)
  return rune
}

export function addProjectileImpact(world: GameWorld, impact: ProjectileImpact): void {
  getWorldEffects(world).impacts.push(impact)
}

export function cancelChargeLane(lane: ChargeLane): void {
  lane.cancelled = true
}

export function addShockwave(
  world: GameWorld,
  x: number,
  y: number,
  maxRadius: number,
  startTime: number,
  duration: number,
  color: string
): void {
  getWorldEffects(world).shockwaves.push({
    x,
    y,
    maxRadius,
    startTime,
    duration,
    color
  })
}

export function addDebris(world: GameWorld, debris: Debris): void {
  getWorldEffects(world).debris.push(debris)
}

export function addDeathEffect(world: GameWorld, effect: DeathEffect): void {
  const deaths = getWorldEffects(world).deaths
  deaths.push(effect)
  if (deaths.length > MAX_DEATH_EFFECTS) {
    deaths.splice(0, deaths.length - MAX_DEATH_EFFECTS)
  }
}

export function pruneExpiredEffects(world: GameWorld, time: number): void {
  const effects = getWorldEffects(world)
  effects.groundZones = effects.groundZones.filter(
    (zone) => !zone.cancelled && time < zone.impactTime + 0.25
  )
  effects.lanes = effects.lanes.filter((lane) => !lane.cancelled && time < lane.endTime)
  effects.runes = effects.runes.filter((rune) => !rune.cancelled && time < rune.spawnTime + 0.4)
  effects.impacts = effects.impacts.filter((impact) => time < impact.startTime + impact.duration)
  effects.shockwaves = effects.shockwaves.filter(
    (shockwave) => time < shockwave.startTime + shockwave.duration
  )
  effects.debris = effects.debris.filter((debris) => time < debris.startTime + debris.lifetime)
  effects.deaths = effects.deaths.filter(
    (death) => time < death.startTime + death.duration + death.holdTime + death.fadeTime
  )
}
