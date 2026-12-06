export type LocationId = 'forest' | 'dungeon'

export interface LocationOption {
    id: LocationId
    name: string
    description: string
    available: boolean
}