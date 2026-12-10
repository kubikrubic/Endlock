import type { Projectile } from '../entities/Projectile'

export interface ProjectileStyle {
  color: string
  sprite?: string
}

const projectileStyles = new WeakMap<Projectile, ProjectileStyle>()

export function setProjectileStyle(projectile: Projectile, style: ProjectileStyle): void {
  projectileStyles.set(projectile, style)
}

export function getProjectileStyle(projectile: Projectile): ProjectileStyle | undefined {
  return projectileStyles.get(projectile)
}
