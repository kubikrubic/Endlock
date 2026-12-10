<script setup lang="ts">
import { useNavigationStore } from './stores/navigation'
import MainMenuView from './views/MainMenuView.vue'
import CharacterSelectView from './views/CharacterSelectView.vue'
import LevelSelectView from './views/LevelSelectView.vue'
import ResultsView from './views/ResultsView.vue'
import AuthView from './views/AuthView.vue'
import LeaderboardView from './views/LeaderboardView.vue'
import GameView from './views/GameView.vue'
import WindowControls from './components/WindowControls.vue'

const navigation = useNavigationStore()
</script>

<template>
  <div
    class="window-drag-region"
    :class="{
      'window-drag-region--game': navigation.currentScreen === 'game'
    }"
  ></div>

  <WindowControls v-if="navigation.currentScreen !== 'game'" />

  <MainMenuView v-if="navigation.currentScreen === 'menu'" />

  <CharacterSelectView v-else-if="navigation.currentScreen === 'character-select'" />

  <LevelSelectView v-else-if="navigation.currentScreen === 'level-select'" />

  <GameView v-else-if="navigation.currentScreen === 'game'" />

  <ResultsView v-else-if="navigation.currentScreen === 'results'" />

  <AuthView
    v-else-if="navigation.currentScreen === 'login' || navigation.currentScreen === 'register'"
  />

  <LeaderboardView v-else-if="navigation.currentScreen === 'leaderboard'" />

  <main v-else>
    <h2>{{ navigation.currentScreen }}</h2>

    <button type="button" @click="navigation.navigateTo('menu')">Назад</button>
  </main>
</template>
