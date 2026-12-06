<script setup lang="ts">
import { watch, onMounted, onBeforeUnmount } from 'vue'

import GameCanvas from '../components/GameCanvas.vue'

import UpgradeSelection from '../components/UpgradeSelection.vue'

import { provideGameSession } from '../composables/useGameSession'

import { useNavigationStore } from '../stores/navigation'
import { useSessionStore } from '../stores/session'
import { useAuthStore } from '../stores/auth.js'

import { formatDuration } from '../utils/formatDuration.js'

import { saveRun } from '../services/api.js'

import type { GameSnapshot } from '../game/types/GameSnapshot'

const navigation = useNavigationStore()
const sessionStore = useSessionStore()
const auth = useAuthStore()

const {
    session,
    snapshot,
    disposeSession
} = provideGameSession()

let finished = false

function pauseGame(): void {
    session.value?.pause()
}

function resumeGame(): void {
    session.value?.resume()
}

function selectUpgrade(upgradeId: string): void {
    session.value?.selectUpgrade(upgradeId)
}

function handleKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.repeat) {
        return
    }

    if (snapshot.value?.status === 'running') {
        pauseGame()
    } else if (snapshot.value?.status === 'paused') {
        resumeGame()
    }
}

function returnToMenu(): void {
    sessionStore.resetSession()
    navigation.navigateTo('menu')
}

async function saveGameResult(
    result: GameSnapshot
): Promise<void> {
    const currentResult = sessionStore.finalSnapshot

    if (!auth.token) {
        sessionStore.setSaveStatus('guest')
        return
    }

    if (!result.levelId) {
        sessionStore.setSaveStatus('error')
        return
    }

    sessionStore.setSaveStatus('saving')

    try {
        await saveRun({
            locationId: result.levelId,
            score: result.score,
            heroLevel: result.level,
            kills: result.kills,
            duration: result.elapsedTime,
            victory: result.status === 'victory'
        }, auth.token)

        if (sessionStore.finalSnapshot === currentResult) {
            sessionStore.setSaveStatus('saved')
        }
    } catch (err) {
        if (sessionStore.finalSnapshot === currentResult) {
            sessionStore.setSaveStatus('error')
        }

        console.error(
            'Не удалось сохранить результат:',
            err
        )
    }
}

watch(snapshot, (current) => {
    if (!current || finished) {
        return
    }

    if (
        current.status !== 'victory' &&
        current.status !== 'defeat'
    ) {
        return
    }

    finished = true

    sessionStore.finishSession(current)

    void saveGameResult(current)

    navigation.navigateTo('results')
})

onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
})

onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeyDown)
    disposeSession()
})
</script>

<template>
    <main class="game-screen">
        <template v-if="sessionStore.selectedLocation">
            <GameCanvas
                :level-id="sessionStore.selectedLocation"
            />

            <div v-if="snapshot" class="game-hud">
                <div>
                    Здоровье:
                    {{ Math.ceil(snapshot.health) }}
                    / {{ snapshot.maxHealth }}
                </div>

                <div>Уровень: {{ snapshot.level }}</div>

                <div>
                    Время:
                    {{ formatDuration(snapshot.elapsedTime) }}
                </div>

                <div>Очки: {{ snapshot.score }}</div>

                <div>Убийства: {{ snapshot.kills }}</div>
            </div>

            <button
                v-if="snapshot?.status === 'running'"
                class="ui-button pause-button"
                @click="pauseGame"
            >
                Пауза (Esc)
            </button>

            <div
                v-if="snapshot?.status === 'paused'"
                class="pause-overlay"
            >
                <div class="pause-panel">
                    <h1 class="screen-title">Пауза</h1>

                    <button
                        class="ui-button ui-button--primary"
                        @click="resumeGame"
                    >
                        Продолжить
                    </button>

                    <button
                        class="ui-button"
                        @click="returnToMenu"
                    >
                        Главное меню
                    </button>
                </div>
            </div>
            <UpgradeSelection
                v-if="snapshot?.status === 'level-up'"
                :level="snapshot.level"
                :options="snapshot.upgradeOptions"
                @select="selectUpgrade"
            />
        </template>

        <div v-else class="screen">
            <h1 class="screen-title">
                Локация не выбрана
            </h1>

            <button
                class="ui-button"
                @click="navigation.navigateTo('level-select')"
            >
                Выбрать локацию
            </button>
        </div>
    </main>
</template>

<style scoped>
.game-screen {
    position: relative;
    width: 100%;
    height: 100vh;
    overflow: hidden;
}

.game-hud {
    position: absolute;
    top: 16px;
    left: 16px;

    display: flex;
    flex-direction: column;
    gap: 8px;

    padding: 16px;

    border: 1px solid #60444b;
    border-radius: 6px;

    color: #e6d9c5;
    background: rgba(17, 13, 18, 0.85);

    pointer-events: none;
}

.pause-button {
    position: absolute;
    top: 16px;
    right: 16px;
}

.pause-overlay {
    position: absolute;
    inset: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    background: rgba(0, 0, 0, 0.7);
    z-index: 10;
}

.pause-panel {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 20px;

    width: 340px;
    padding: 32px;

    border: 1px solid #60444b;
    border-radius: 6px;
    background: #211d22;
}

.pause-panel .screen-title {
    text-align: center;
    margin: 0 0 12px;
}
</style>