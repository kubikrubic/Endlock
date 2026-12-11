import type { GameSession, GameSnapshotListener } from './GameSession'
import type { GameWorld } from './GameWorld'
import type { GameContext } from './GameContext'
import type { GameSystem } from './GameSystem'
import type { GameSnapshot } from '../types/GameSnapshot'
import type { GameEvent } from '../types/GameEvent'
import type { LevelId } from '../types/LevelId'
import type { LevelConfig } from '../levels/LevelConfig'

import { GameLoop } from './GameLoop'
import { GameEventBus } from './GameEventBus'
import { EntityIdGenerator } from './EntityIdGenerator'
import { DefaultDamageService } from './DefaultDamageService'
import { GameWorldFactory } from './GameWorldFactory'
import { createGameSnapshot } from './createGameSnapshot'

import { KeyboardInput } from '../input/KeyboardInput'
import { MovementSystem } from '../systems/MovementSystem'
import { CanvasRenderer } from '../rendering/CanvasRenderer'

import { getLevelConfig, createObstacleEntities } from '../levels'
import { WaveSpawnerSystem } from '../systems/WaveSpawnerSystem'
import { EnemyAISystem } from '../systems/EnemyAISystem'
import { EnemyBehaviorSystem } from '../systems/EnemyBehaviorSystem'
import { BossBehaviorSystem } from '../systems/BossBehaviorSystem'
import { EnemySeparationSystem } from '../systems/EnemySeparationSystem'

import { CollisionSystem } from '../systems/CollisionSystem'
import { DeathEffectSystem } from '../systems/DeathEffectSystem'
import { ProjectileLifetimeSystem } from '../systems/ProjectileLifetimeSystem'
import { CleanupSystem } from '../systems/CleanupSystem'
import { WeaponSystem } from '../weapons/WeaponSystem'
import { ProgressionSystem } from '../progression/ProgressionSystem'
import { SoundManager } from '../audio/SoundManager'
import type { Upgrade } from '../progression/Upgrade'

type PendingTransition = 'level-up' | 'victory' | 'defeat'

/**
 * Центральный компонент управления игровой сессией.
 */
export class GameEngine implements GameSession {
  private world: GameWorld | null = null
  private context: GameContext | null = null
  private levelId: LevelId | null = null
  private characterId = 'ranger_1'

  private disposed = false

  private pendingTransition: PendingTransition | null = null

  private pendingUpgrades: Upgrade[][] = []

  private readonly events = new GameEventBus()
  private readonly idGenerator = new EntityIdGenerator()

  private readonly damage = new DefaultDamageService(this.events)

  private readonly worldFactory = new GameWorldFactory(this.idGenerator)

  private readonly loop = new GameLoop((deltaTime) => this.update(deltaTime))

  private readonly listeners = new Set<GameSnapshotListener>()

  private readonly systems: GameSystem[] = []

  private spawner: WaveSpawnerSystem | null = null

  private snapshotTimer = 0
  private readonly snapshotInterval = 0.1

  private readonly sound = new SoundManager()

  private readonly input: KeyboardInput
  private readonly renderer: CanvasRenderer

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new CanvasRenderer(canvas)
    this.input = new KeyboardInput()

    this.events.subscribe((event) => {
      this.handleEvent(event)
    })
  }

  /**
   * Запускает новую игровую сессию.
   */
  start(levelId: LevelId, characterId = 'ranger_1'): void {
    if (this.disposed) {
      return
    }

    this.pendingTransition = null

    this.pendingUpgrades = []

    const level = this.resolveLevel(levelId)
    this.renderer.setTheme(level.theme)
    this.sound.playMusic(level.theme === 'dungeon' ? 'dungeon' : 'forest')
    this.loop.stop()
    this.input.clear()
    this.idGenerator.reset()

    this.levelId = levelId
    this.characterId = characterId
    this.world = this.worldFactory.create(level, this.characterId)

    const world = this.world

    this.context = {
      world,
      events: this.events,
      damage: this.damage,
      createEntityId: () => this.idGenerator.generate(),
      getViewport: () => this.renderer.getViewport(world)
    }

    // Создаём препятствия выбранного уровня.
    this.world.obstacles = createObstacleEntities(this.context, level)

    // Создаём и инициализируем систему появления врагов.
    this.spawner = new WaveSpawnerSystem(level)
    this.spawner.reset()

    // Освобождаем ресурсы предыдущих игровых систем.
    this.disposeSystems()

    // Регистрируем системы в порядке их выполнения.

    this.systems.push(
      this.spawner,
      new EnemyAISystem(),
      new EnemyBehaviorSystem(),
      new BossBehaviorSystem(),
      new EnemySeparationSystem(),
      new MovementSystem(this.input),
      new ProjectileLifetimeSystem(),
      new CollisionSystem(),
      new WeaponSystem(),
      new ProgressionSystem(),
      new DeathEffectSystem(),
      new CleanupSystem()
    )

    this.snapshotTimer = 0
    this.world.status = 'running'

    this.renderer.render(this.world)

    this.loop.start()
    this.publishSnapshot()
  }

  /**
   * Приостанавливает игровую симуляцию.
   */
  pause(): void {
    if (this.world?.status !== 'running') {
      return
    }

    this.world.status = 'paused'
    this.sound.pauseMusic()
    this.loop.stop()
    this.input.clear()
    this.publishSnapshot()
  }

  /**
   * Продолжает приостановленную игру.
   */
  resume(): void {
    if (this.world?.status !== 'paused') {
      return
    }

    this.sound.resumeMusic()
    this.world.status = 'running'
    this.loop.start()
    this.input.clear()
    this.publishSnapshot()
  }

  /**
   * Применяет выбранное улучшение.
   * Продолжает игру после обработки всех ожидающих улучшений.
   */
  selectUpgrade(upgradeId: string): void {
    if (this.world?.status !== 'level-up') {
      return
    }

    const currentUpgrades = this.pendingUpgrades[0]

    if (currentUpgrades === undefined) {
      return
    }

    const upgrade = currentUpgrades.find(
      (item) => item.id === upgradeId
    )

    if (upgrade === undefined) {
      return
    }

    upgrade.apply(this.world.player)

    this.pendingUpgrades.shift()

    if (this.pendingUpgrades.length > 0) {
      this.publishSnapshot()
      return
    }

    this.world.status = 'running'

    this.input.clear()
    this.loop.start()
    this.publishSnapshot()
  }

  /**
   * Завершает текущую сессию.
   */
  stop(): void {
    this.pendingTransition = null

    this.pendingUpgrades = []

    this.loop.stop()
    this.input.clear()
    this.renderer.clear()
    this.sound.stopMusic()

    this.spawner?.reset()
    this.spawner = null
    this.disposeSystems()

    this.world = null
    this.context = null
    this.levelId = null
    this.snapshotTimer = 0

    this.publishSnapshot()
  }

  /**
   * Запускает текущий уровень заново.
   */
  restart(): void {
    if (this.levelId !== null) {
      this.start(this.levelId, this.characterId)
    }
  }

  getSnapshot(): GameSnapshot {
    return createGameSnapshot(
      this.world,
      this.levelId,
      this.pendingUpgrades[0] ?? []
    )
  }

  subscribe(listener: GameSnapshotListener): () => void {
    if (this.disposed) {
      return () => {}
    }

    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Окончательно освобождает ресурсы движка.
   */
  dispose(): void {
    if (this.disposed) {
      return
    }

    this.disposed = true
    this.sound.dispose()
    this.listeners.clear()
    this.stop()
    this.events.clear()

    this.input.dispose()
  }

  /**
   * Освобождает ресурсы игровых систем и очищает их список.
   */
  private disposeSystems(): void {
    for (const system of this.systems) {
      system.dispose?.()
    }

    this.systems.length = 0
  }

  /**
   * Обновляет состояние игрового мира.
   */
  private update(deltaTime: number): void {
    if (this.context === null || this.world === null || this.world.status !== 'running') {
      return
    }

    const context = this.context
    const world = this.world

    world.elapsedTime += deltaTime

    for (const system of this.systems) {
      if (this.context !== context || world.status !== 'running') {
        break
      }

      system.update(context, deltaTime)

      if (this.context !== context) {
        return
      }

      this.applyPendingTransition()
    }

    if (this.context !== context) {
      return
    }

    // Отрисовываем мир один раз после обновления всех систем.
    this.renderer.render(world)

    if (world.status !== 'running') {
      return
    }

    this.snapshotTimer += deltaTime

    if (this.snapshotTimer >= this.snapshotInterval) {
      this.snapshotTimer %= this.snapshotInterval
      this.publishSnapshot()
    }
  }

  /**
   * Обрабатывает ключевые события игровой сессии.
   */
  private handleEvent(event: GameEvent): void {
    if (this.world?.status !== 'running') {
      return
    }

    switch (event.type) {
      case 'enemy-killed':
        this.world.kills++
        this.sound.playSfx('slayed')
        break

      case 'player-damaged':
        this.sound.playSfx('hit')
        break

      case 'player-died':
        this.sound.playSfx('slayed')
        this.sound.playMusic('final')
        this.requestTransition('defeat')
        break
      case 'enemy-damaged':
        this.sound.playSfx('hit')
        break
      case 'boss-defeated':
        this.sound.playSfx('score')
        this.sound.playMusic('final')
        this.requestTransition('victory')
        break
      case 'level-up':
        this.sound.playSfx('lvl')
        if (event.upgrades.length === 0) {
          break
        }

        this.pendingUpgrades.push([...event.upgrades])
        this.requestTransition('level-up')
        break

      default: {
        const customEvent = event as { type: string; soundKey?: string }
        if (customEvent.type === 'weapon-fired' && customEvent.soundKey) {
          this.sound.playSfx(customEvent.soundKey)
        } else if (customEvent.type === 'health-picked-up') {
          this.sound.playSfx('healing')
        }
        break
      }
    }
  }
  /**
   * Запоминает переход состояния с учётом приоритета.
   */
  private requestTransition(transition: PendingTransition): void {
    const priority: Record<PendingTransition, number> = {
      'level-up': 1,
      victory: 2,
      defeat: 3
    }

    if (
      this.pendingTransition === null ||
      priority[transition] > priority[this.pendingTransition]
    ) {
      this.pendingTransition = transition
    }
  }

  /**
   * Применяет запрошенный переход после обработки событий.
   */
  private applyPendingTransition(): void {
    if (this.world === null || this.pendingTransition === null) {
      return
    }

    const transition = this.pendingTransition

    this.pendingTransition = null

    if (transition === 'level-up') {
      this.world.status = 'level-up'
      this.loop.stop()
      this.input.clear()
      this.publishSnapshot()
    } else {
      this.finish(transition)
    }
  }

  /**
   * Завершает симуляцию, сохраняя итоговое состояние.
   */
  private finish(status: 'victory' | 'defeat'): void {
    if (this.world === null) {
      return
    }

    this.pendingUpgrades = []

    this.world.status = status

    this.loop.stop()
    this.input.clear()
    this.publishSnapshot()
  }

  /**
   * Передаёт актуальный снимок подписчикам.
   */
  private publishSnapshot(): void {
    const snapshot = this.getSnapshot()

    for (const listener of [...this.listeners]) {
      listener(snapshot)
    }
  }

  /**
   * Получает конфигурацию выбранного уровня.
   */
  private resolveLevel(levelId: LevelId): LevelConfig {
    return getLevelConfig(levelId)
  }
}
