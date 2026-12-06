import type { LocationId } from './session'

export interface RunResult {
    locationId: LocationId
    score: number
    heroLevel: number
    kills: number
    duration: number
    victory: boolean
}

export interface LeaderboardEntry extends RunResult {
    id: number
    username: string
    createdAt: string
}

export interface SaveRunResponse {
    id: number
    message: string
}