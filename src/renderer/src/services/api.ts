import type {
    AuthCredentials,
    AuthResponse
} from '../types/auth'

const API_URL = 'http://127.0.0.1:3000/api'

async function request<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const headers = new Headers(options.headers)

    headers.set('Content-Type', 'application/json')

    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers
    })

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