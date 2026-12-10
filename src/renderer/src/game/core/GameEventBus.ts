import type { GameEvent } from '../types/GameEvent'
import type { EventBus, GameEventListener } from './EventBus'

/**
 * Шина событий игрового ядра.
 */
export class GameEventBus implements EventBus {
  private readonly listeners = new Set<GameEventListener>()

  emit(event: GameEvent): void {
    for (const listener of [...this.listeners]) {
      listener(event)
    }
  }

  subscribe(listener: GameEventListener): () => void {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  clear(): void {
    this.listeners.clear()
  }
}
