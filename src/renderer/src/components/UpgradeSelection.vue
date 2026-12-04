<script setup lang="ts">
import type { UpgradeOption } from '../game/types/UpgradeOption'

defineProps<{
    level: number
    options: readonly UpgradeOption[]
}>()

const emit = defineEmits<{
    select: [upgradeId: string]
}>()
</script>

<template>
    <div class="upgrade-overlay">
        <section class="upgrade-panel">
            <h1 class="screen-title">
                Новый уровень!
            </h1>

            <p class="upgrade-subtitle">
                Уровень {{ level }}. Выберите улучшение.
            </p>

            <div class="upgrade-list">
                <button
                    v-for="option in options"
                    :key="option.id"
                    class="upgrade-card"
                    @click="emit('select', option.id)"
                >
                    <h2>{{ option.name }}</h2>
                    <p>{{ option.description }}</p>
                </button>
            </div>
        </section>
    </div>
</template>

<style scoped>
.upgrade-overlay {
    position: absolute;
    inset: 0;
    z-index: 10;

    display: flex;
    align-items: center;
    justify-content: center;

    background: rgba(0, 0, 0, 0.8);
}

.upgrade-panel {
    width: min(850px, 90%);
    padding: 32px;

    border: 1px solid #60444b;
    border-radius: 6px;
    background: #211d22;

    text-align: center;
}

.upgrade-subtitle {
    color: #a99288;
    margin-bottom: 24px;
}

.upgrade-list {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
}

.upgrade-card {
    flex: 1 1 180px;
    padding: 24px;

    border: 2px solid #60444b;
    border-radius: 6px;

    background: #30252b;
    color: #e6d9c5;

    cursor: pointer;
    transition: 0.2s;
}

.upgrade-card:hover {
    border-color: #c47b82;
    background: #403039;
    transform: translateY(-4px);
}

.upgrade-card h2 {
    margin: 0 0 12px;
}

.upgrade-card p {
    margin: 0;
    color: #a99288;
    line-height: 1.5;
}
</style>