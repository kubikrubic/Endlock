<script setup lang="ts">
import { useNavigationStore } from './stores/navigation'
import MainMenuView from './views/MainMenuView.vue'
import LevelSelectView from './views/LevelSelectView.vue'
import ResultsView from './views/ResultsView.vue'
import AuthView from './views/AuthView.vue'
import LeaderboardView from './views/LeaderboardView.vue'
import EngineTest from './components/EngineTest.vue'

const navigation = useNavigationStore()
</script>

<template>
  <MainMenuView
    v-if="navigation.currentScreen === 'menu'"
  />

  <LevelSelectView
    v-else-if="navigation.currentScreen === 'level-select'"
  />

  <EngineTest
    v-else-if="navigation.currentScreen === 'game'"
  />

  <ResultsView
    v-else-if="navigation.currentScreen === 'results'"
  />

  <AuthView
    v-else-if="
      navigation.currentScreen === 'login' ||
      navigation.currentScreen === 'register'
    "
  />

  <LeaderboardView
    v-else-if="navigation.currentScreen === 'leaderboard'"
  />

  <main v-else>
    <h2>{{ navigation.currentScreen }}</h2>

    <button @click="navigation.navigateTo('menu')">
      Назад
    </button>
  </main>
</template>