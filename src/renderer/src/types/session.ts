export type CharacterId = 'warrior_1' | 'ranger_1' | 'cleric_1' | 'rogue_1' | 'wizard_1'

export type LocationId = 'forest' | 'dungeon'

export interface LocationOption {
  readonly id: LocationId
  readonly name: string
  readonly description: string
  readonly available: boolean
}
