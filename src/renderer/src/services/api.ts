import type {
    AuthCredentials,
    AuthResponse
} from '../types/auth'

import type {
    RunResult,
    LeaderboardEntry,
    SaveRunResponse
} from '../types/leaderboard'

const API_URL = 'http://127.0.0.1:3000/api'

async function request<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const headers = new Headers(options.headers)

    headers.set('Content-Type', 'application/json')

    let response: Response

    try {
        response = await fetch(`${API_URL}${path}`, {
            ...options,
            headers,
            signal: AbortSignal.timeout(10000)
        })
    } catch {
        throw new Error(
            'Сервер недоступен или не отвечает'
        )
    }

    const data = await response.json()

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Ошибка запроса к серверу'
        )
    }

    return data as T
}

export function login(
    credentials: AuthCredentials
): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
    })
}

export function register(
    credentials: AuthCredentials
): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(credentials)
    })
}

export function getLeaderboard(): Promise<LeaderboardEntry[]> {
    return request<LeaderboardEntry[]>('/leaderboard')
}

export function saveRun(
    result: RunResult,
    token: string
): Promise<SaveRunResponse> {
    return request<SaveRunResponse>('/leaderboard', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(result)
    })
}