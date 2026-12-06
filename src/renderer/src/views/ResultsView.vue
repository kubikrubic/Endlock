<script setup lang="ts">
import { computed } from 'vue'
import { useNavigationStore } from '../stores/navigation'
import { useSessionStore } from '../stores/session'
import { formatDuration } from '../utils/formatDuration'

const navigation = useNavigationStore()
const session = useSessionStore()

const result = computed(() => session.finalSnapshot)

const saveMessage = computed(() => {
    switch (session.saveStatus) {
        case 'saving':
            return 'Сохранение результата...'
        case 'saved':
            return 'Результат сохранён в таблице лидеров'
        case 'error':
            return 'Не удалось подтвердить сохранение результата'
        case 'guest':
            return 'Результаты гостевых игр не сохраняются'
        default:
            return ''
     }
})

const isVictory = computed(
    () => result.value?.status === 'victory'
)

const locationName = computed(() => {
    switch (session.selectedLocation) {
        case 'forest':
            return 'Лес'
        case 'dungeon':
            return 'Подземелье'
        default:
            return 'Неизвестно'
    }
})

function returnToMenu():void {
    session.resetSession()
    navigation.navigateTo('menu')
}

function playAgain(): void {
    session.clearResult()
    navigation.navigateTo('level-select')
}
</script>

<template>
  <main class="screen">
    <template v-if="result">
      <h1
        class="screen-title result-title"
        :class="{ victory: isVictory }"
      >
        {{ isVictory ? 'Победа' : 'Поражение' }}
      </h1>

      <p class="screen-subtitle">
        {{
          isVictory
            ? 'Ты сумел пережить тьму!'
            : 'Тьма оказалась сильнее...'
        }}
      </p>

      <div class="result-panel">
        <div class="score-block">
          <span>Итоговый счёт</span>
          <strong>{{ result.score }}</strong>
        </div>

        <div class="result-grid">
          <div class="stat">
            <span>Локация</span>
            <strong>{{ locationName }}</strong>
          </div>

          <div class="stat">
            <span>Время выживания</span>
            <strong>{{ formatDuration(result.elapsedTime) }}</strong>
          </div>

          <div class="stat">
            <span>Уровень героя</span>
            <strong>{{ result.level }}</strong>
          </div>

          <div class="stat">
            <span>Уничтожено врагов</span>
            <strong>{{ result.kills }}</strong>
          </div>
        </div>
      </div>

      <p
          class="save-status"
          :class="session.saveStatus"
          role="status"
      >
          {{ saveMessage }}
      </p>    

      <div class="result-actions">
        <button
          class="ui-button"
          @click="returnToMenu"
        >
          Главное меню
        </button>

        <button
          class="ui-button ui-button--primary"
          @click="playAgain"
        >
          Играть снова
        </button>
      </div>
    </template>

    <template v-else>
      <h1 class="screen-title">Нет результатов</h1>

      <p class="screen-subtitle">
        Игровая сессия ещё не завершена.
      </p>

      <button
        class="ui-button"
        @click="returnToMenu"
      >
        Главное меню
      </button>
    </template>
  </main>
</template>

<style scoped>
.result-title {
  color: #c47b82;
}

.result-title.victory {
  color: #d4b878;
  text-shadow: 0 0 20px #a58a48;
}

.result-panel {
  width: 100%;
  max-width: 560px;
  padding: 28px;

  border: 1px solid #60444b;
  border-radius: 6px;
  background: #211d22;
}

.score-block {
  display: flex;
  flex-direction: column;
  align-items: center;

  padding-bottom: 24px;
  border-bottom: 1px solid #60444b;
}

.score-block span,
.stat span {
  color: #a99288;
  font-size: 14px;
}

.score-block strong {
  margin-top: 10px;
  font-family: Georgia, serif;
  font-size: 56px;
}

.result-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 28px;
  margin-top: 24px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.stat strong {
  font-size: 24px;
}

.result-actions {
  display: flex;
  gap: 16px;
  margin-top: 16px;
}

.save-status {
    margin: 16px 0 0;
    min-height: 20px;

    font-size: 14px;
    text-align: center;
    color: #a99288;
}

.save-status.saved {
    color: #8fbf91;
}

.save-status.error {
    color: #e38b8b;
}
</style>