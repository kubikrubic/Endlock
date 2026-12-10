<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    src: string
    cols?: number
    rows?: number
    colIndex?: number
    rowIndex?: number
    size?: number
  }>(),
  {
    cols: 10,
    rows: 5,
    colIndex: 0,
    rowIndex: 0,
    size: 96
  }
)

const canvasRef = ref<HTMLCanvasElement | null>(null)
const imageEl = ref<HTMLImageElement | null>(null)

function draw(): void {
  const canvas = canvasRef.value
  const img = imageEl.value
  if (!canvas || !img || !img.complete || img.naturalWidth === 0) {
    return
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  const sw = img.naturalWidth / props.cols
  const sh = img.naturalHeight / props.rows
  const sx = props.colIndex * sw
  const sy = props.rowIndex * sh

  canvas.width = props.size
  canvas.height = props.size

  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
}

function loadImage(): void {
  const img = new Image()
  img.onload = () => {
    imageEl.value = img
    draw()
  }
  img.src = props.src
}

onMounted(loadImage)
watch(
  () => [props.src, props.cols, props.rows, props.colIndex, props.rowIndex, props.size],
  () => {
    if (imageEl.value && imageEl.value.src === props.src) {
      draw()
    } else {
      loadImage()
    }
  }
)
</script>

<template>
  <canvas ref="canvasRef" class="character-sprite" :aria-label="undefined" />
</template>

<style scoped>
.character-sprite {
  display: block;
  image-rendering: pixelated;
}
</style>
