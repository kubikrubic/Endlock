/**
 * Генератор уникальных идентификаторов
 * сущностей в пределах игровой сессии.
 */
export class EntityIdGenerator {
  private nextId = 1

  generate(): number {
    return this.nextId++
  }

  reset(): void {
    this.nextId = 1
  }
}
