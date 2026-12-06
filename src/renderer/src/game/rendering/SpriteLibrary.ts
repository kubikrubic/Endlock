/** Загружает игровые спрайты без блокировки и отдаёт только готовые изображения. */
export class SpriteLibrary {
  private readonly images = new Map<string, HTMLImageElement>()
  private readonly warnedKeys = new Set<string>()

  constructor(urls: Record<string, string>) {
    for (const [key, url] of Object.entries(urls)) {
      const image = new Image()
      image.addEventListener('error', () => {
        if (this.warnedKeys.has(key)) {
          return
        }
        this.warnedKeys.add(key)
        console.warn(`Не удалось загрузить спрайт "${key}" по адресу "${url}"`)
      })
      this.images.set(key, image)
      image.src = url
    }
  }

  get(key: string): HTMLImageElement | null {
    const image = this.images.get(key)
    if (!image || !image.complete || image.naturalWidth <= 0) {
      return null
    }
    return image
  }
}
