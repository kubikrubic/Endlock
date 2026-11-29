<script setup lang="ts">
import { ref, onMounted } from 'vue'

import { GameEngine } from '../game/core/GameEngine'
import type { LevelId } from '../game/types/LevelId'
import { useGameSession } from '../composables/useGameSession'

const props = defineProps<{
  levelId: LevelId
}>()

const canvas = ref<HTMLCanvasElement | null>(null)

const { attachSession } = useGameSession()

onMounted(() => {
  if (!canvas.value) {
    return
  }

  const engine = new GameEngine(canvas.value)

  attachSession(engine)
  engine.start(props.levelId)
})
</script>

<template>
  <canvas ref="canvas" class="game-canvas"></canvas>
</template>

<style scoped>
.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>