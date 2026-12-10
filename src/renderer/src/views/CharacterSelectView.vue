<script setup lang="ts">
import CharacterPortraitCanvas from '../components/CharacterPortraitCanvas.vue'
import { useNavigationStore } from '../stores/navigation'
import { useSessionStore, type CharacterId } from '../stores/session'

interface CharacterCardItem {
  readonly id: CharacterId
  readonly name: string
  readonly weaponLabel: string
  readonly description: string
  readonly accentColor: string
  readonly spriteUrl: string
}

const navigation = useNavigationStore()
const session = useSessionStore()

const characters: readonly CharacterCardItem[] = [
  {
    id: 'warrior_1',
    name: 'Warrior',
    weaponLabel: 'Ударная волна меча',
    description: 'Ближний бой с широкой волной клинка',
    accentColor: '#c45c5c',
    spriteUrl: new URL('../assets/game/characters/warrior_1.png', import.meta.url).href
  },
  {
    id: 'ranger_1',
    name: 'Ranger',
    weaponLabel: 'Стрелы',
    description: 'Точные выстрелы на дальней дистанции',
    accentColor: '#5ea86a',
    spriteUrl: new URL('../assets/game/characters/ranger_1.png', import.meta.url).href
  },
  {
    id: 'cleric_1',
    name: 'Cleric',
    weaponLabel: 'Жёлтые снаряды',
    description: 'Светлые заряды средней дальности',
    accentColor: '#d4b24c',
    spriteUrl: new URL('../assets/game/characters/cleric_1.png', import.meta.url).href
  },
  {
    id: 'rogue_1',
    name: 'Rogue',
    weaponLabel: 'Тройная короткая атака',
    description: 'Три быстрых удара в малом радиусе',
    accentColor: '#9b6bc2',
    spriteUrl: new URL('../assets/game/characters/rogue_1.png', import.meta.url).href
  },
  {
    id: 'wizard_1',
    name: 'Wizard',
    weaponLabel: 'Лазер',
    description: 'Мощный энергетический луч',
    accentColor: '#5898c9',
    spriteUrl: new URL('../assets/game/characters/wizard_1.png', import.meta.url).href
  }
]

function pickCharacter(id: CharacterId): void {
  session.selectCharacter(id)
}

function goToLevelSelect(): void {
  navigation.navigateTo('level-select')
}
</script>

<template>
  <main class="screen">
    <h1 class="screen-title">Выбор героя</h1>

    <p class="screen-subtitle">Выбери персонажа и его стиль атаки</p>

    <div class="character-list">
      <button
        v-for="item in characters"
        :key="item.id"
        type="button"
        class="character-card"
        :class="{ selected: session.selectedCharacter === item.id }"
        :aria-pressed="session.selectedCharacter === item.id"
        :style="{ '--accent': item.accentColor }"
        @click="pickCharacter(item.id)"
      >
        <div class="character-preview">
          <CharacterPortraitCanvas
            :src="item.spriteUrl"
            :cols="10"
            :rows="5"
            :col-index="0"
            :row-index="0"
            :size="96"
          />
        </div>

        <h2>{{ item.name }}</h2>
        <div class="character-divider" />
        <span class="character-weapon">{{ item.weaponLabel }}</span>
        <p>{{ item.description }}</p>

        <span class="selection-label">
          {{ session.selectedCharacter === item.id ? 'Выбрано' : 'Выбрать' }}
        </span>
      </button>
    </div>

    <div class="screen-actions">
      <button type="button" class="ui-button" @click="navigation.navigateTo('menu')">Назад</button>

      <button type="button" class="ui-button ui-button--primary" @click="goToLevelSelect">
        Далее
      </button>
    </div>
  </main>
</template>

<style scoped>
.character-list {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
  width: 100%;
  max-width: 1120px;
}

.character-card {
  min-width: 0;
  padding: 14px 12px 18px;
  border: 2px solid #60444b;
  border-radius: 6px;
  background: #211d22;
  color: #e6d9c5;
  text-align: center;
  cursor: pointer;
  transition: 0.2s;
}

.character-card:hover {
  border-color: #a25b62;
  transform: translateY(-4px);
}

.character-card.selected {
  border-color: var(--accent);
  box-shadow: 0 0 24px #873e4855;
}

.character-preview {
  height: 128px;
  border-radius: 4px;
  background: #171318;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.character-card h2 {
  font-family: Georgia, serif;
  font-size: 22px;
  margin: 14px 0 8px;
}

.character-divider {
  width: 48px;
  height: 2px;
  margin: 0 auto 10px;
  background: var(--accent);
}

.character-weapon {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #e6d9c5;
  margin-bottom: 6px;
}

.character-card p {
  min-height: 38px;
  margin: 0;
  font-size: 13px;
  color: #a99288;
  line-height: 1.4;
}

.selection-label {
  display: block;
  margin-top: 14px;
  font-size: 11px;
  letter-spacing: 2.5px;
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
  max-width: 1120px;
  margin-top: 28px;
}

@media (max-width: 980px) {
  .character-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
