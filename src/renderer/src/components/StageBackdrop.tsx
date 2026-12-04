import { useEffect, useRef } from 'react'
import { StageTheme } from '../types/karaoke'
import { vocalEngine } from '../audio/vocalEngine'

interface StageBackdropProps {
  theme: StageTheme
  active: boolean
}

const THEME_PALETTES: Record<
  StageTheme,
  { bgTop: string; bgBottom: string; spotA: string; spotB: string; bar: string }
> = {
  'midnight-gold': {
    bgTop: '#0E0D12',
    bgBottom: '#08080A',
    spotA: 'rgba(245, 158, 11, 0.14)',
    spotB: 'rgba(244, 63, 94, 0.12)',
    bar: 'rgba(245, 158, 11, 0.42)'
  },
  'crimson-club': {
    bgTop: '#14090D',
    bgBottom: '#09080B',
    spotA: 'rgba(244, 63, 94, 0.2)',
    spotB: 'rgba(225, 29, 72, 0.14)',
    bar: 'rgba(244, 63, 94, 0.5)'
  },
  'acoustic-vinyl': {
    bgTop: '#0C1110',
    bgBottom: '#080A0A',
    spotA: 'rgba(16, 185, 129, 0.13)',
    spotB: 'rgba(245, 158, 11, 0.1)',
    bar: 'rgba(16, 185, 129, 0.38)'
  }
}

export function StageBackdrop({ theme, active }: StageBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let t = 0

    const particles = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.037 + 0.1) % 1,
      y: (i * 0.071 + 0.2) % 1,
      r: 1.2 + (i % 3) * 0.9,
      speed: 0.00025 + (i % 4) * 0.00012
    }))

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const draw = (): void => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      const pal = THEME_PALETTES[theme]
      const { micLevel, musicLevel, spectrum } = vocalEngine.getLevels()
      const energy = Math.min(1, Math.max(micLevel, musicLevel))

      t += active ? 0.014 + energy * 0.015 : 0.005

      // Base vertical stage gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, pal.bgTop)
      bg.addColorStop(1, pal.bgBottom)
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Sweeping stage spotlights
      const spotAX = w * (0.25 + Math.sin(t * 0.6) * 0.14)
      const spotAY = h * 0.15
      const gradA = ctx.createRadialGradient(spotAX, spotAY, 10, spotAX, spotAY, w * (0.48 + energy * 0.14))
      gradA.addColorStop(0, pal.spotA)
      gradA.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = gradA
      ctx.fillRect(0, 0, w, h)

      const spotBX = w * (0.75 + Math.cos(t * 0.5) * 0.14)
      const spotBY = h * 0.25
      const gradB = ctx.createRadialGradient(spotBX, spotBY, 10, spotBX, spotBY, w * (0.44 + energy * 0.16))
      gradB.addColorStop(0, pal.spotB)
      gradB.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = gradB
      ctx.fillRect(0, 0, w, h)

      // Ambient stage light motes
      ctx.fillStyle = 'rgba(244, 244, 247, 0.16)'
      for (const p of particles) {
        p.y -= p.speed * (1 + energy * 2.5)
        if (p.y < -0.02) p.y = 1.02
        const px = p.x * w + Math.sin(t + p.y * 8) * 14
        const py = p.y * h
        ctx.beginPath()
        ctx.arc(px, py, p.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Bottom audio-reactive spectrum bars
      const barCount = 32
      const gap = 6
      const barW = Math.max(4, (w - gap * (barCount + 1)) / barCount)
      ctx.fillStyle = pal.bar
      for (let i = 0; i < barCount; i++) {
        const val = spectrum[i] / 255
        const idleWave = active ? (Math.sin(t * 3 + i * 0.4) * 0.5 + 0.5) * 0.14 : 0.04
        const barH = Math.max(3, (val * 0.65 + idleWave) * h * 0.22)
        const x = gap + i * (barW + gap)
        const y = h - barH
        ctx.beginPath()
        ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0])
        ctx.fill()
      }

      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [theme, active])

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full pointer-events-none" />
}
