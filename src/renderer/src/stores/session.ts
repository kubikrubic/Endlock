import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { LocationId } from '../types/session'
import type { GameSnapshot } from '../game/types/GameSnapshot'

type SaveStatus =
    | 'idle'
    | 'saving'
    | 'saved'
    | 'error'
    | 'guest'

export const useSessionStore = defineStore('session', () => {
    const selectedLocation = ref<LocationId | null>(null)
    const finalSnapshot = ref<GameSnapshot | null>(null)
    const saveStatus = ref<SaveStatus>('idle')

    function setSaveStatus(status: SaveStatus): void {
        saveStatus.value = status
    }

    function selectLocation(location : LocationId): void {
        selectedLocation.value = location
    }

    function finishSession(snapshot: GameSnapshot): void {
        finalSnapshot.value = { ...snapshot }
        saveStatus.value = 'idle'
    }

    function resetSession(): void {
        selectedLocation.value = null
        clearResult()
    }

    function clearResult(): void {
        finalSnapshot.value = null
        saveStatus.value = 'idle'
    }

    return {
        selectedLocation,
        finalSnapshot,
        saveStatus,
        setSaveStatus,
        selectLocation,
        finishSession,
        clearResult,
        resetSession
    }
})