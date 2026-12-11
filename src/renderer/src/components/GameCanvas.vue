<script setup lang="ts">
import { ref, onMounted } from 'vue'

import { GameEngine } from '../game/core/GameEngine'
import type { LevelId } from '../game/types/LevelId'
import type { CharacterId } from '../stores/session'
import { useGameSession } from '../composables/useGameSession'

const props = withDefaults(
  defineProps<{
    levelId: LevelId
    characterId?: CharacterId
  }>(),
  {
    characterId: 'ranger_1'
  }
)

const canvas = ref<HTMLCanvasElement | null>(null)

const { attachSession } = useGameSession()

onMounted(() => {
  if (!canvas.value) {
    return
  }

  const engine = new GameEngine(canvas.value)

  attachSession(engine)
  engine.start(props.levelId, props.characterId ?? 'ranger_1')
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
