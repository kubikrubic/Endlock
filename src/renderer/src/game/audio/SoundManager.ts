export type SoundEffectKey =
  | 'warrior_attack'
  | 'ranger_shot'
  | 'rogue_attack'
  | 'wizard_attack'
  | 'cleric_attack'
  | 'healing'
  | 'Exp'
  | 'lvl'
  | 'hit'
  | 'slayed'
  | 'score'

export type MusicTrackKey = 'forest' | 'dungeon' | 'final'

export class SoundManager {
  private readonly sfxTemplates = new Map<SoundEffectKey, HTMLAudioElement>()
  private readonly musicTracks = new Map<MusicTrackKey, HTMLAudioElement>()

  //Громкость звуков
  private readonly sfxMultipliers: Partial<Record<SoundEffectKey, number>> = {
    warrior_attack: 1.0,
    ranger_shot: 0.7,
    rogue_attack: 0.85,
    wizard_attack: 2.0,
    cleric_attack: 0.85,
    healing: 2.0,
    Exp: 1.0,
    lvl: 0.6,
    hit: 0.3,
    slayed: 2.0,
    score: 0.8
  }
  //Громкость музыки
  private readonly musicMultipliers: Partial<Record<MusicTrackKey, number>> = {
    forest: 1.0,
    dungeon: 0.9,
    final: 1.0
  }

  private currentMusicKey: MusicTrackKey | null = null
  private currentMusic: HTMLAudioElement | null = null

  //Общая громкость
  private sfxVolume = 0.7
  private musicVolume = 0.2
  private muted = false

  constructor() {
    this.registerSfx(
      'warrior_attack',
      new URL('../../assets/game/sound/Warrior_attack_sfx.ogg', import.meta.url).href
    )
    this.registerSfx(
      'ranger_shot',
      new URL('../../assets/game/sound/ranger_shot_sfx.ogg', import.meta.url).href
    )
    this.registerSfx(
      'rogue_attack',
      new URL('../../assets/game/sound/rogue_attack_sfx2.ogg', import.meta.url).href
    )
    this.registerSfx(
      'wizard_attack',
      new URL('../../assets/game/sound/wizard_attack_sfx.ogg', import.meta.url).href
    )
    this.registerSfx(
      'cleric_attack',
      new URL('../../assets/game/sound/magic_shot_sfx.ogg', import.meta.url).href
    )
    this.registerSfx(
      'healing',
      new URL('../../assets/game/sound/Healing.ogg', import.meta.url).href
    )
    this.registerSfx(
      'Exp',
      new URL('../../assets/game/sound/Score_count_S.ogg', import.meta.url).href
    )
    this.registerSfx('lvl', new URL('../../assets/game/sound/level_up.ogg', import.meta.url).href)
    this.registerSfx('hit', new URL('../../assets/game/sound/Hit_sfx.ogg', import.meta.url).href)
    this.registerSfx(
      'slayed',
      new URL('../../assets/game/sound/Slayed_sfx1.ogg', import.meta.url).href
    )
    this.registerSfx(
      'score',
      new URL('../../assets/game/sound/Score_count_S.ogg', import.meta.url).href
    )

    this.registerMusic(
      'forest',
      new URL('../../assets/game/sound/Forest_Theme.mp3', import.meta.url).href
    )
    this.registerMusic(
      'dungeon',
      new URL('../../assets/game/sound/Dungeon_Theme.ogg', import.meta.url).href
    )
    this.registerMusic(
      'final',
      new URL('../../assets/game/sound/Final_screen_theme.ogg', import.meta.url).href
    )
  }

  private registerSfx(key: SoundEffectKey, url: string): void {
    const audio = new Audio(url)
    audio.preload = 'auto'
    audio.volume = this.sfxVolume
    audio.addEventListener('error', () => {
      console.warn(`[SoundManager] Ошибка загрузки SFX "${key}" по адресу:`, url)
    })
    this.sfxTemplates.set(key, audio)
  }

  private registerMusic(key: MusicTrackKey, url: string): void {
    const audio = new Audio(url)
    audio.preload = 'auto'
    audio.loop = true
    audio.volume = this.musicVolume
    audio.addEventListener('error', () => {
      console.warn(`[SoundManager] Ошибка загрузки музыки "${key}" по адресу:`, url)
    })
    this.musicTracks.set(key, audio)
  }
  private getEffectiveSfxVolume(key: SoundEffectKey): number {
    if (this.muted) {
      return 0
    }
    const mult = this.sfxMultipliers[key] ?? 1
    return Math.max(0, Math.min(1, this.sfxVolume * mult))
  }

  private getEffectiveMusicVolume(key: MusicTrackKey): number {
    if (this.muted) {
      return 0
    }
    const mult = this.musicMultipliers[key] ?? 1
    return Math.max(0, Math.min(1, this.musicVolume * mult))
  }
  public playSfx(key: string): void {
    if (this.muted) {
      return
    }

    const typedKey = key as SoundEffectKey
    const template = this.sfxTemplates.get(typedKey)
    if (!template) {
      return
    }

    // Клонируем аудио-узел, чтобы быстрые выстрелы/удары не обрезали друг друга
    const instance = template.cloneNode(true) as HTMLAudioElement
    instance.volume = this.getEffectiveSfxVolume(typedKey)
    void instance.play().catch(() => {})
  }

  public playMusic(key: MusicTrackKey): void {
    if (this.currentMusicKey === key && this.currentMusic) {
      if (!this.muted && this.currentMusic.paused) {
        void this.currentMusic.play().catch(() => {})
      }
      return
    }

    this.stopMusic()

    const nextTrack = this.musicTracks.get(key)
    if (!nextTrack) {
      return
    }

    this.currentMusicKey = key
    this.currentMusic = nextTrack
    nextTrack.currentTime = 0
    nextTrack.volume = this.muted ? 0 : this.musicVolume
    void nextTrack.play().catch(() => {})
  }

  public pauseMusic(): void {
    this.currentMusic?.pause()
  }

  public resumeMusic(): void {
    if (this.muted || !this.currentMusic) {
      return
    }
    void this.currentMusic.play().catch(() => {})
  }

  public stopMusic(): void {
    if (this.currentMusic) {
      this.currentMusic.pause()
      this.currentMusic.currentTime = 0
    }
    this.currentMusic = null
    this.currentMusicKey = null
  }

  public setMuted(muted: boolean): void {
    this.muted = muted
    if (this.currentMusic && this.currentMusicKey) {
      this.currentMusic.volume = this.getEffectiveMusicVolume(this.currentMusicKey)
    }
  }

  public dispose(): void {
    this.stopMusic()
    this.sfxTemplates.clear()
    this.musicTracks.clear()
  }
}
