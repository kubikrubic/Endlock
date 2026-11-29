<script setup lang="ts">
import { useNavigationStore } from './stores/navigation'
import MainMenuView from './views/MainMenuView.vue'
import EngineTest from './components/EngineTest.vue'

const navigation = useNavigationStore()
</script>

<template>
  <MainMenuView
    v-if="navigation.currentScreen === 'menu'"
  />

  <EngineTest
    v-else-if="navigation.currentScreen === 'level-select'"
  />

  <main v-else>
    <h2>{{ navigation.currentScreen }}</h2>

    <button @click="navigation.navigateTo('menu')">
      Назад
    </button>
  </main>
</template>