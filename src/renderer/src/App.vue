<script setup lang="ts">
import { useNavigationStore } from './stores/navigation'
import MainMenuView from './views/MainMenuView.vue'
import LevelSelectView from './views/LevelSelectView.vue'
import ResultsView from './views/ResultsView.vue'
import AuthView from './views/AuthView.vue'

const navigation = useNavigationStore()
</script>

<template>
  <MainMenuView
    v-if="navigation.currentScreen === 'menu'"
  />

  <LevelSelectView
    v-else-if="navigation.currentScreen === 'level-select'"
  />

  <ResultsView
    v-else-if="navigation.currentScreen === 'results'"
  />

  <AuthView
    v-else-if="
      navigation.currentScreen === 'login' ||
      navigation.currentScreen == 'register'
    "
  />

  <main v-else>
    <h2>{{ navigation.currentScreen }}</h2>

    <button @click="navigation.navigateTo('menu')">
      Назад
    </button>
  </main>
</template>