<script setup lang="ts">
import {ref, computed, watch } from "vue"
import { useNavigationStore } from '../stores/navigation'
import { useAuthStore } from '../stores/auth'
import { login, register } from '../services/api'

const navigation = useNavigationStore()
const auth = useAuthStore()

const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const loading = ref(false)

const isRegister = computed(
  () => navigation.currentScreen === 'register'
)

watch(isRegister, () => {
    password.value = ''
    confirmPassword.value = ''
    error.value = ''
})

async function submit(): Promise<void> {
    error.value = ''

    if (!username.value.trim() || !password.value) {
        error.value = 'Заполните все поля'
        return
    }

    if (isRegister.value) {
        if (password.value.length < 8) {
            error.value = 'Пароль должен содержать минимум 8 символов'
            return
        }

        if (password.value !== confirmPassword.value) {
            error.value = 'Пароли не совпадают'
            return
        }
    }

    loading.value = true

    try {
        const credentials = {
            username: username.value.trim(),
            password: password.value
        }

        const response = isRegister.value
          ? await register(credentials)
          : await login(credentials)

        auth.setAuth(response)
        navigation.navigateTo('menu')
    } catch (e) {
        error.value = e instanceof Error
          ? e.message
          : 'Не удалось выполнить запрос'
    } finally {
        loading.value = false
    }
}

function continueAsGuest(): void {
    auth.logout()
    navigation.navigateTo('menu')
}
</script>

<template>
  <main class="screen">
    <h1 class="screen-title">
      {{ isRegister ? 'Регистрация' : 'Вход' }}
    </h1>

    <p class="screen-subtitle">
      Твоя история начинается здесь
    </p>

    <form class="auth-panel" @submit.prevent="submit">
      <label>
        Имя пользователя
        <input
          v-model="username"
          type="text"
          autocomplete="username"
          :disabled="loading"
          required
        />
      </label>

      <label>
        Пароль
        <input
          v-model="password"
          type="password"
          :autocomplete="isRegister
            ? 'new-password'
            : 'current-password'"
          :disabled="loading"
          required
        />
      </label>

      <label v-if="isRegister">
        Подтверждение пароля
        <input
          v-model="confirmPassword"
          type="password"
          autocomplete="new-password"
          :disabled="loading"
          required
        />
      </label>

      <p v-if="error" class="auth-error" role="alert">
        {{ error }}
      </p>

      <button
        class="ui-button ui-button--primary"
        type="submit"
        :disabled="loading"
      >
        {{
          loading
            ? 'Подождите...'
            : isRegister
              ? 'Создать аккаунт'
              : 'Войти'
        }}
      </button>

      <button
        class="text-button"
        type="button"
        :disabled="loading"
        @click="navigation.navigateTo(
          isRegister ? 'login' : 'register'
        )"
      >
        {{
          isRegister
            ? 'Уже есть аккаунт? Войти'
            : 'Нет аккаунта? Зарегистрироваться'
        }}
      </button>

      <button
        class="ui-button"
        type="button"
        :disabled="loading"
        @click="continueAsGuest"
      >
        Продолжить как гость
      </button>
    </form>

    <button
      class="text-button back-button"
      :disabled="loading"
      @click="navigation.navigateTo('menu')"
    >
      Назад в меню
    </button>
  </main>
</template>

<style scoped>
.auth-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
  max-width: 380px;
  padding: 28px;

  background: #211d22;
  border: 1px solid #60444b;
  border-radius: 6px;
}

.auth-panel label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #a99288;
  font-size: 14px;
}

.auth-panel input {
  width: 100%;
  padding: 12px;
  background: #151218;
  color: #e6d9c5;
  border: 1px solid #60444b;
  border-radius: 4px;
  font: inherit;
}

.auth-panel input:focus {
  outline: none;
  border-color: #c47b82;
}

.auth-error {
  margin: 0;
  color: #e2a0a6;
  font-size: 14px;
}

.text-button {
  border: none;
  background: transparent;
  color: #a99288;
  padding: 8px;
}

.text-button:hover:not(:disabled) {
  color: #e6d9c5;
}

.text-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.back-button {
  margin-top: 20px;
}
</style>