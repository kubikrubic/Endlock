import { inject, provide, shallowRef } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'

import type { GameSession } from '../game/core/GameSession'
import type { GameSnapshot } from '../game/types/GameSnapshot'

/**
 * Общий контекст игровой сессии.
 */
export interface GameSessionContext {
  session: ShallowRef<GameSession | null>
  snapshot: ShallowRef<GameSnapshot | null>

  attachSession(session: GameSession): void
  disposeSession(): void
}

const gameSessionKey: InjectionKey<GameSessionContext> =
  Symbol('GameSession')

/**
 * Создаёт контекст игровой сессии.
 * Вызывается родительским игровым экраном.
 */
export function provideGameSession(): GameSessionContext {
  const session = shallowRef<GameSession | null>(null)
  const snapshot = shallowRef<GameSnapshot | null>(null)

  let unsubscribe: (() => void) | null = null

  function disposeSession(): void {
    unsubscribe?.()
    unsubscribe = null

    session.value?.dispose()

    session.value = null
    snapshot.value = null
  }

  function attachSession(newSession: GameSession): void {
    if (session.value === newSession) {
      return
    }

    disposeSession()

    session.value = newSession
    snapshot.value = newSession.getSnapshot()

    unsubscribe = newSession.subscribe((newSnapshot) => {
      snapshot.value = newSnapshot
    })
  }

  const context: GameSessionContext = {
    session,
    snapshot,
    attachSession,
    disposeSession
  }

  provide(gameSessionKey, context)

  return context
}

/**
 * Получает существующий контекст игровой сессии.
 * Вызывается дочерними компонентами.
 */
export function useGameSession(): GameSessionContext {
  const context = inject(gameSessionKey)

  if (!context) {
    throw new Error('Контекст игровой сессии не создан')
  }

  return context
}