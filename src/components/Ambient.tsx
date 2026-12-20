import { useEffect, useRef } from 'react'
import { matches, MOTION_OK } from '../lib/scroll'

/** Işık huzmesi + havada süzülen altın tozu ve kesilmiş saç telleri. */
export function Ambient() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const still = !matches(MOTION_OK)
    let w = 0, h = 0, raf = 0, visible = false
    const mouse = { x: 0.6, y: 0.35 }
    const eased = { ...mouse }

    const bits = Array.from({ length: window.innerWidth < 768 ? 45 : 110 }, () => ({
      x: Math.random(), y: Math.random(), z: 0.25 + Math.random() * 0.75,
      a: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.012, seed: Math.random() * 6.28, strand: Math.random() < 0.35,
    }))

    const draw = (t: number) => {
      eased.x += (mouse.x - eased.x) * 0.04
      eased.y += (mouse.y - eased.y) * 0.04
      ctx.clearRect(0, 0, w, h)
      const gx = eased.x * w, gy = eased.y * h, r = Math.max(w, h) * 0.6
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r)
      g.addColorStop(0, 'rgba(201,169,110,.17)')
      g.addColorStop(0.45, 'rgba(201,169,110,.05)')
      g.addColorStop(1, 'rgba(201,169,110,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      for (const b of bits) {
        b.y += 0.00035 * b.z
        b.x += Math.sin(t / 2600 + b.seed) * 0.00022 * b.z
        b.a += b.spin
        if (b.y > 1.03) { b.y = -0.03; b.x = Math.random() }
        const x = b.x * w + (eased.x - 0.5) * -46 * b.z
        const y = b.y * h + (eased.y - 0.5) * -30 * b.z
        const near = Math.max(0, 1 - Math.hypot(x - gx, y - gy) / (r * 0.7))
        ctx.globalAlpha = (0.12 + near * 0.6) * b.z
        ctx.beginPath()
        if (b.strand) {
          const l = 7 * b.z, dx = Math.cos(b.a) * l, dy = Math.sin(b.a) * l
          ctx.moveTo(x - dx, y - dy)
          ctx.quadraticCurveTo(x - dy * 0.6, y + dx * 0.6, x + dx, y + dy)
          ctx.strokeStyle = '#e6cf9d'
          ctx.lineWidth = 1
          ctx.stroke()
        } else {
          ctx.arc(x, y, 1.5 * b.z, 0, 6.28)
          ctx.fillStyle = '#c9a96e'
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      if (visible && !still) raf = requestAnimationFrame(draw)
    }
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 1.5)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (still) draw(0)
    }
    const move = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth
      mouse.y = e.clientY / window.innerHeight
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    // Ekrandan çıkınca çizimi durdur
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      cancelAnimationFrame(raf)
      if (visible) raf = requestAnimationFrame(draw)
    })
    io.observe(canvas)
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      visible = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [])
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />
}
