<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useNavigationStore } from '../stores/navigation'
import { getLeaderboard } from '../services/api'
import type { LeaderboardEntry } from '../types/leaderboard'
import { formatDuration } from '../utils/formatDuration'

const navigation = useNavigationStore()

const entries = ref<LeaderboardEntry[]>([])
const loading = ref(false)
const error = ref('')

async function loadLeaderboard(): Promise<void> {
    if (loading.value) return

    loading.value = true
    error.value = ''

    try {
        entries.value = await getLeaderboard()
    } catch (err) {
        error.value = err instanceof Error
            ? err.message
            : 'Не удалось загрузить таблицу лидеров'
    } finally {
        loading.value = false
    }
}

function getLocationName(locationId: string): string {
    switch (locationId) {
        case 'forest':
            return 'Лес'
        case 'dungeon':
            return 'Подземелье'
        default:
            return locationId
    }
}

onMounted(loadLeaderboard)
</script>

<template>
    <main class="screen leaderboard-screen">
        <h1 class="screen-title">Таблица лидеров</h1>

        <p class="screen-subtitle">
            Лучшие из тех, кто бросил вызов тьме
        </p>

        <div class="leaderboard-panel">
            <p v-if="loading" class="status-message">
                Загрузка результатов...
            </p>

            <p
                v-else-if="error"
                class="status-message error-message"
                role="alert"
            >
                {{ error }}
            </p>

            <p
                v-else-if="entries.length === 0"
                class="status-message"
            >
                Пока нет ни одного прохождения.
                Стань первым!
            </p>

            <div v-else class="table-container">
                <table class="leaderboard-table">
                    <thead>
                        <tr>
                            <th>Место</th>
                            <th>Игрок</th>
                            <th>Локация</th>
                            <th>Очки</th>
                            <th>Уровень</th>
                            <th>Убийства</th>
                            <th>Время</th>
                            <th>Исход</th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr
                            v-for="(entry, index) in entries"
                            :key="entry.id"
                            :class="{ 'top-rank': index < 3 }"
                        >
                            <td>{{ index + 1 }}</td>
                            <td>{{ entry.username }}</td>
                            <td>
                                {{ getLocationName(entry.locationId) }}
                            </td>
                            <td class="score">
                                {{ entry.score }}
                            </td>
                            <td>{{ entry.heroLevel }}</td>
                            <td>{{ entry.kills }}</td>
                            <td>{{ formatDuration(entry.duration) }}</td>
                            <td
                                :class="entry.victory
                                    ? 'victory'
                                    : 'defeat'"
                            >
                                {{ entry.victory
                                    ? 'Победа'
                                    : 'Поражение' }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div class="leaderboard-actions">
            <button
                class="ui-button"
                :disabled="loading"
                @click="loadLeaderboard"
            >
                Обновить
            </button>

            <button
                class="ui-button"
                @click="navigation.navigateTo('menu')"
            >
                Главное меню
            </button>
        </div>
    </main>
</template>

<style scoped>
.leaderboard-panel {
    width: 100%;
    max-width: 1050px;
    min-height: 200px;
    background: #171218;
    border: 1px solid #60444b;
    border-radius: 6px;
    overflow: hidden;
}

.table-container {
    max-height: 420px;
    overflow: auto;
}

.leaderboard-table {
    width: 100%;
    border-collapse: collapse;
    text-align: center;
    white-space: nowrap;
}

.leaderboard-table th {
    position: sticky;
    top: 0;
    padding: 16px 12px;
    background: #302129;
    color: #bca49a;
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 1px;
}

.leaderboard-table td {
    padding: 14px 12px;
    border-bottom: 1px solid #35262e;
}

.leaderboard-table tbody tr:hover {
    background: #261c23;
}

.top-rank {
    color: #d9b875;
}

.score {
    font-weight: bold;
}

.victory {
    color: #83b88a;
}

.defeat {
    color: #c47777;
}

.status-message {
    padding: 64px 24px;
    text-align: center;
    color: #a99288;
}

.error-message {
    color: #df8b8b;
}

.leaderboard-actions {
    display: flex;
    gap: 16px;
    margin-top: 24px;
}
</style>