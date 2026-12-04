import type { LevelId } from '../types/LevelId'
import type { GameSnapshot } from '../types/GameSnapshot'

export type GameSnapshotListener = (
  snapshot: GameSnapshot
) => void

/**
 * Публичный контракт управления игровой сессией.
 */
export interface GameSession {
  start(levelId: LevelId): void

  pause(): void
  resume(): void

  selectUpgrade(upgradeId: string): void
  
  stop(): void
  restart(): void

  getSnapshot(): GameSnapshot

  subscribe(listener: GameSnapshotListener): () => void

  dispose(): void
}