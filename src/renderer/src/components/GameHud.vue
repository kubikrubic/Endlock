<script setup lang="ts">
import { computed } from 'vue'
import type { GameSnapshot } from '../game/types/GameSnapshot'
import { formatDuration } from '../utils/formatDuration'

const props = defineProps<{
  snapshot: GameSnapshot
}>()

function getPercent(value: number, max: number): number {
  if (max <= 0) return 0

  return Math.max(0, Math.min(100, (value / max) * 100))
}

const healthPercent = computed(() =>
  getPercent(props.snapshot.health, props.snapshot.maxHealth)
)

const experiencePercent = computed(() =>
  getPercent(
    props.snapshot.experience,
    props.snapshot.experienceToNextLevel
  )
)
</script>

<template>
  <div class="game-hud">
    <div class="stat-label">
      <span>Здоровье</span>
      <span>
        {{ Math.ceil(snapshot.health) }} / {{ snapshot.maxHealth }}
      </span>
    </div>

    <div class="progress-bar health-bar">
      <div
        class="health-fill"
        :style="{ width: healthPercent + '%' }"
      ></div>
    </div>

    <div class="stat-label">
      <span>Уровень {{ snapshot.level }}</span>
      <span>
        {{ snapshot.experience }} / {{ snapshot.experienceToNextLevel }}
      </span>
    </div>

    <div class="progress-bar experience-bar">
      <div
        class="experience-fill"
        :style="{ width: experiencePercent + '%' }"
      ></div>
    </div>

    <div class="statistics">
      <div>
        <span>Очки</span>
        <strong>{{ snapshot.score }}</strong>
      </div>

      <div>
        <span>Убийства</span>
        <strong>{{ snapshot.kills }}</strong>
      </div>
    </div>
  </div>

  <div class="game-timer">
    <span>Время</span>
    <strong>{{ formatDuration(snapshot.elapsedTime) }}</strong>
  </div>
</template>

<style scoped>
.game-hud,
.game-timer {
  position: absolute;
  top: 16px;

  padding: 14px;

  border: 1px solid #60444b;
  border-radius: 6px;

  color: #e6d9c5;
  background: rgba(17, 13, 18, 0.9);

  pointer-events: none;
}

.game-hud {
  left: 16px;
  width: 240px;

  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}

.progress-bar {
  overflow: hidden;
  border-radius: 3px;
}

.health-bar {
  height: 12px;
  background: #492b32;
}

.health-fill {
  height: 100%;
  background: #b65b60;
}

.experience-bar {
  height: 8px;
  background: #3a3449;
}

.experience-fill {
  height: 100%;
  background: #a18ac8;
}

.health-fill,
.experience-fill {
  transition: width 0.1s linear;
}

.statistics {
  display: grid;
  grid-template-columns: 1fr 1fr;

  margin-top: 4px;
  padding-top: 10px;

  border-top: 1px solid #60444b;
}

.statistics > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.statistics span,
.game-timer span {
  color: #b8a69d;
  font-size: 12px;
}

.statistics strong {
  font-size: 20px;
}

.game-timer {
  left: 50%;
  transform: translateX(-50%);

  min-width: 100px;

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.game-timer strong {
  font-size: 24px;
  font-variant-numeric: tabular-nums;
}
</style>
