import { useEffect, useRef } from 'react'
import { figures } from '../lib/figures'

const COLORS = ['card', 'ink', 'draft', 'redline']
const ENTRANCE_SECONDS = 1.6
const POINTER_IDLE_MS = 2500
// Moment shown when motion is off: every drawing is mid-action here.
const STILL_SECONDS = 2

// Canvas drawing that fills its positioned parent. Runs only while on screen
// and renders a single still frame when the user prefers reduced motion.
const ProjectFigure = ({ name }) => {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const draw = figures[name]()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let colors
    let frame = 0
    let elapsed = 0
    let previous = 0
    let pointer = null
    let pointerAt = 0
    let onScreen = false

    const render = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const { width, height } = canvas
      if (!width || !height) return
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width / ratio, height / ratio)
      const progress = reduced.matches ? 1 : Math.min(elapsed / ENTRANCE_SECONDS, 1)
      draw(ctx, {
        w: width / ratio,
        h: height / ratio,
        t: reduced.matches ? STILL_SECONDS : elapsed,
        p: 1 - (1 - progress) ** 3,
        pointer: performance.now() - pointerAt < POINTER_IDLE_MS ? pointer : null,
        colors,
      })
    }

    const tick = (now) => {
      // The first frame's timestamp can predate `previous`.
      elapsed += Math.min(Math.max(now - previous, 0) / 1000, 0.05)
      previous = now
      render()
      frame = requestAnimationFrame(tick)
    }

    const update = () => {
      cancelAnimationFrame(frame)
      if (reduced.matches) render()
      else if (onScreen) {
        previous = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    const readColors = () => {
      const style = getComputedStyle(canvas)
      colors = Object.fromEntries(
        COLORS.map((color) => [color, style.getPropertyValue(`--${color}`).trim()]),
      )
      render()
    }

    const onPointer = (event) => {
      if (event.pointerType === 'touch' || !onScreen) return
      const box = canvas.getBoundingClientRect()
      pointer = {
        x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
        y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
      }
      pointerAt = performance.now()
    }

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(canvas.clientWidth * ratio)
      canvas.height = Math.round(canvas.clientHeight * ratio)
      render()
    })
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      update()
    })
    const theme = new MutationObserver(readColors)

    readColors()
    resize.observe(canvas)
    visibility.observe(canvas)
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    reduced.addEventListener('change', update)
    window.addEventListener('pointermove', onPointer, { passive: true })

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      visibility.disconnect()
      theme.disconnect()
      reduced.removeEventListener('change', update)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [name])

  return <canvas ref={ref} className='project-figure' aria-hidden='true' />
}

export default ProjectFigure
