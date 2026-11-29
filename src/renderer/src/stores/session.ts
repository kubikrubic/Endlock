import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { LocationId } from '../types/session'
import type { GameSnapshot } from '../game/types/GameSnapshot'

export const useSessionStore = defineStore('session', () => {
    const selectedLocation = ref<LocationId | null>(null)
    const finalSnapshot = ref<GameSnapshot | null>(null)

    function selectLocation(location : LocationId): void {
        selectedLocation.value = location
    }

    function finishSession(snapshot: GameSnapshot): void {
        finalSnapshot.value = { ...snapshot }
    }

    function resetSession(): void {
        selectedLocation.value = null
        finalSnapshot.value = null
    }

    function clearResult(): void {
        finalSnapshot.value = null
    }

    return {
        selectedLocation,
        finalSnapshot,
        selectLocation,
        finishSession,
        clearResult,
        resetSession
    }
})