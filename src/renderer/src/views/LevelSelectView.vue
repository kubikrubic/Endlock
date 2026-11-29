<script setup lang="ts">
import { useNavigationStore } from '../stores/navigation'
import { useSessionStore } from '../stores/session'
import type { LocationOption } from '../types/session'

const navigation = useNavigationStore()
const session = useSessionStore()

const locations: LocationOption[] = [
    {
        id: 'forest',
        name: 'Лес',
        description: 'Выживи среди деревьев, скрывающих древнее зло.',
        available: true
    },
    {
        id: 'dungeon',
        name: 'Подземелье',
        description: 'Спустись во тьму и брось вызов её обитателям.',
        available: false
    }
]

function startGame(): void {
  const location = locations.find(
    item => item.id === session.selectedLocation
  )

  if (!location?.available) {
    return
  }

  session.clearResult()
  navigation.navigateTo('game')
}
</script>

<template>
  <main class="screen">
    <h1 class="screen-title">Выбор локации</h1>

    <p class="screen-subtitle">
      Где начнётся твоё испытание?
    </p>

    <div class="location-list">
      <button
        v-for="location in locations"
        :key="location.id"
        class="location-card"
        :class="{
          selected: session.selectedLocation === location.id
        }"
        :aria-pressed="session.selectedLocation === location.id"
        :disabled="!location.available"
        @click="session.selectLocation(location.id)"
      >
        <div
          class="location-preview"
          :class="location.id"
        ></div>

        <h2>{{ location.name }}</h2>

        <p>{{ location.description }}</p>

        <span class="selection-label">
          {{
            !location.available
              ? 'Скоро'
              : session.selectedLocation === location.id
                ? 'Выбрано'
                : 'Выбрать'
          }}
        </span>
      </button>
    </div>

    <div class="screen-actions">
      <button
        class="ui-button"
        @click="navigation.navigateTo('menu')"
      >
        Назад
      </button>

      <button
        class="ui-button ui-button--primary"
        :disabled="session.selectedLocation === null"
        @click="startGame"
      >
        Начать игру
      </button>
    </div>
  </main>
</template>

<style scoped>
.location-list {
  display: flex;
  gap: 24px;
  width: 100%;
  max-width: 780px;
}

.location-card {
  flex: 1;
  min-width: 0;
  padding: 12px 12px 20px;

  border: 2px solid #60444b;
  border-radius: 6px;

  background: #211d22;
  color: #e6d9c5;

  text-align: center;
  transition: 0.2s;
}

.location-card:hover {
  border-color: #a25b62;
  transform: translateY(-4px);
}

.location-card.selected {
  border-color: #c47b82;
  box-shadow: 0 0 24px #873e4855;
}

.location-preview {
  height: 180px;
  border-radius: 3px;
}

.forest {
  background: radial-gradient(
    ellipse at top,
    #4a6250,
    #101d17 85%
  );
}

.dungeon {
  background: radial-gradient(
    ellipse at top,
    #51445d,
    #151019 85%
  );
}

.location-card h2 {
  font-family: Georgia, serif;
  font-size: 28px;
  margin: 20px 0 10px;
}

.location-card p {
  min-height: 42px;
  color: #a99288;
  line-height: 1.5;
}

.selection-label {
  display: block;
  margin-top: 20px;
  font-size: 12px;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #a99288;
}

.selected .selection-label {
  color: #e2a0a6;
}

.screen-actions {
  display: flex;
  justify-content: space-between;
  width: 100%;
  max-width: 780px;
  margin-top: 32px;
}

.location-card:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  border-color: #60444b;
}
</style>