import type { GameWorld } from '../core/GameWorld'

export interface GroundZone {
  x: number
  y: number
  radius: number
  startTime: number
  impactTime: number
  color: string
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
  shockwaves: Shockwave[]
  debris: Debris[]
  deaths: DeathEffect[]
}

const MAX_DEATH_EFFECTS = 120

const worldEffects = new WeakMap<GameWorld, WorldEffects>()

export function getWorldEffects(world: GameWorld): WorldEffects {
  let effects = worldEffects.get(world)
  if (!effects) {
    effects = { groundZones: [], shockwaves: [], debris: [], deaths: [] }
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
): void {
  getWorldEffects(world).groundZones.push({
    x,
    y,
    radius,
    startTime,
    impactTime,
    color
  })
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
  effects.groundZones = effects.groundZones.filter((zone) => time < zone.impactTime + 0.25)
  effects.shockwaves = effects.shockwaves.filter(
    (shockwave) => time < shockwave.startTime + shockwave.duration
  )
  effects.debris = effects.debris.filter((debris) => time < debris.startTime + debris.lifetime)
  effects.deaths = effects.deaths.filter(
    (death) => time < death.startTime + death.duration + death.holdTime + death.fadeTime
  )
}
