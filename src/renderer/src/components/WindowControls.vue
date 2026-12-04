<script setup lang="ts">
function minimizeWindow(): void {
  window.api.minimizeWindow()
}

function closeWindow(): void {
  window.api.closeWindow()
}
</script>

<template>
  <div class="window-controls">
    <button
      title="Свернуть"
      aria-label="Свернуть окно"
      @click="minimizeWindow"
    >
      −
    </button>

    <button
      title="Закрыть игру"
      aria-label="Закрыть игру"
      @click="closeWindow"
    >
      ×
    </button>
  </div>
</template>

<style scoped>
.window-controls {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 1001;

  display: flex;
  gap: 8px;

  -webkit-app-region: no-drag;
}

.window-controls button {
  width: 40px;
  height: 36px;

  border: 1px solid #60444b;
  border-radius: 4px;

  background: #261c23;
  color: #e6d9c5;

  font-size: 20px;
  transition: 0.2s;

  -webkit-app-region: no-drag;
}

.window-controls button:hover {
  background: #873e48;
  border-color: #c47b82;
}
</style>