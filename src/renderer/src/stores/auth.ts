import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, AuthResponse } from '../types/auth'

export const useAuthStore = defineStore('auth', () => {
    const user = ref<User | null>(null)
    const token = ref<string | null>(null)

    const isAuthenticated = computed(
        () => user.value !== null && token.value !== null
    )

    function setAuth(response: AuthResponse): void {
        user.value = response.user
        token.value = response.token
    }

    function logout(): void {
        user.value = null
        token.value = null
    }

    return {
        user,
        token,
        isAuthenticated,
        setAuth,
        logout
    }
})