<script setup lang="ts">
import { onBeforeUnmount } from 'vue'

import GameCanvas from './GameCanvas.vue'
import { provideGameSession } from '../composables/useGameSession'

import { useNavigationStore } from '../stores/navigation'

const {
  session,
  snapshot,
  disposeSession
} = provideGameSession()

function togglePause(): void {
  if (snapshot.value?.status === 'paused') {
    session.value?.resume()
  } else {
    session.value?.pause()
  }
}

const navigation = useNavigationStore()

onBeforeUnmount(() => {
  disposeSession()
})
</script>

<template>
  <div class="engine-test">
    <GameCanvas level-id="forest" />

    <div class="debug-panel">
      <strong>ENDLOCK — Engine Test</strong>

      <div>Статус: {{ snapshot?.status }}</div>
      <div>Здоровье: {{ snapshot?.health }}</div>
      <div>Время: {{ snapshot?.elapsedTime.toFixed(1) }} с</div>

      <button @click="togglePause">
        Пауза / Продолжить
      </button>

      <button @click="session?.restart()">
        Перезапустить
      </button>

      <button @click="navigation.navigateTo('menu')">
        В главное меню
      </button>

      <small>Управление: WASD или стрелки</small>
    </div>
  </div>
</template>

<style scoped>
.engine-test {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.debug-panel {
  position: absolute;
  top: 16px;
  left: 16px;

  display: flex;
  flex-direction: column;
  gap: 8px;

  padding: 16px;
  border-radius: 8px;

  color: white;
  background: rgba(0, 0, 0, 0.75);
}

button {
  padding: 8px;
  cursor: pointer;
}
</style>