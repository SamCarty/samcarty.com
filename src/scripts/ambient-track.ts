interface Point {
  x: number
  y: number
}

interface MaskBox {
  left: number
  top: number
  right: number
  bottom: number
}

interface StationMarker {
  x: number
  y: number
  isOpen: boolean
}

interface TrackGeometry {
  axisX: number
  startY: number
  endY: number
  railHalfGap: number
  sleeperSpacing: number
  stationRadius: number
  stations: StationMarker[]
}

interface OrbNode {
  x: number
  y: number
  intensity: number
  opacityScale: number
}

interface BeamState {
  x: number
  y: number
  strength: number
}

interface ThemeColors {
  accent: string
  background: string
  rail: string
  sleeper: string
}

const GRID_SPACING = 32
const HEX_ROW_RATIO = Math.sqrt(3) / 2
const INFLUENCE_RADIUS = 230
const RISE_SPEED = 11
const FADE_SPEED = 3.6
const COMPACT_BREAKPOINT = 700
const TOUCH_LIFT_DELAY_MS = 500
const SPRITE_SIZE = 64

function smoothstep(value: number): number {
  const clamped = Math.max(0, Math.min(1, value))
  return clamped * clamped * (3 - 2 * clamped)
}

function readThemeColors(element: HTMLElement): ThemeColors {
  const styles = getComputedStyle(element)
  return {
    accent: styles.getPropertyValue('--color-accent').trim() || '#f2cf63',
    background: styles.getPropertyValue('--color-bg').trim() || '#1b1c1f',
    rail: styles.getPropertyValue('--color-rail').trim() || '#545760',
    sleeper: styles.getPropertyValue('--color-sleeper').trim() || '#454850',
  }
}

function createOrbSprite(accentColor: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = SPRITE_SIZE
  sprite.height = SPRITE_SIZE
  const ctx = sprite.getContext('2d')
  if (!ctx) return sprite

  const half = SPRITE_SIZE / 2
  ctx.fillStyle = accentColor
  ctx.beginPath()
  ctx.arc(half, half, half, 0, Math.PI * 2)
  ctx.fill()

  const alphaMask = ctx.createRadialGradient(half, half, 0, half, half, half)
  alphaMask.addColorStop(0, 'rgba(0, 0, 0, 1)')
  alphaMask.addColorStop(0.46, 'rgba(0, 0, 0, 1)')
  alphaMask.addColorStop(0.54, 'rgba(0, 0, 0, 0.26)')
  alphaMask.addColorStop(0.75, 'rgba(0, 0, 0, 0.08)')
  alphaMask.addColorStop(1, 'rgba(0, 0, 0, 0)')

  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = alphaMask
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)
  return sprite
}

function measureTextMasks(
  stage: HTMLElement,
  stageRect: DOMRect,
  scale: number,
): MaskBox[] {
  const boxes: MaskBox[] = []
  const maskedNodes = stage.querySelectorAll<HTMLElement>('[data-orb-mask]')

  for (const node of maskedNodes) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    let textNode = walker.nextNode()
    while (textNode) {
      if (textNode.textContent && textNode.textContent.trim().length > 0) {
        const range = document.createRange()
        range.selectNodeContents(textNode)
        for (const rect of range.getClientRects()) {
          if (rect.width === 0 && rect.height === 0) continue
          boxes.push({
            left: (rect.left - stageRect.left) / scale - 10,
            top: (rect.top - stageRect.top) / scale - 2,
            right: (rect.right - stageRect.left) / scale + 10,
            bottom: (rect.bottom - stageRect.top) / scale + 2,
          })
        }
      }
      textNode = walker.nextNode()
    }
  }

  return boxes
}

function measureTrackGeometry(
  stage: HTMLElement,
  stageRect: DOMRect,
  stageWidth: number,
  stageHeight: number,
  scale: number,
): TrackGeometry | null {
  const stationElements = stage.querySelectorAll<HTMLElement>('[data-station]')
  if (stationElements.length === 0) return null

  const stations: StationMarker[] = []
  for (const el of stationElements) {
    const rect = el.getBoundingClientRect()
    stations.push({
      x: (rect.left - stageRect.left) / scale,
      y: ((rect.top + rect.bottom) / 2 - stageRect.top) / scale,
      isOpen: el.dataset.station === 'open',
    })
  }

  const isCompact = stageWidth < COMPACT_BREAKPOINT
  const horizontalInset = isCompact ? 19 : Math.min(60, stageWidth * 0.034)

  return {
    axisX: Math.round(stations[0].x - horizontalInset),
    startY: stations[0].y,
    endY: stageHeight,
    railHalfGap: isCompact ? 3.5 : 5.5,
    sleeperSpacing: isCompact ? 10 : 13,
    stationRadius: isCompact ? 6.5 : 9.5,
    stations,
  }
}

function buildOrbField(
  width: number,
  height: number,
  textMasks: MaskBox[],
  track: TrackGeometry | null,
): OrbNode[] {
  const rowStep = GRID_SPACING * HEX_ROW_RATIO
  const rowCount = Math.ceil(height / rowStep) + 1
  const colCount = Math.ceil(width / GRID_SPACING) + 1
  const nodes: OrbNode[] = []

  for (let row = 0; row < rowCount; row++) {
    const xOffset = row % 2 === 1 ? GRID_SPACING / 2 : 0
    const y = row * rowStep

    for (let col = 0; col < colCount; col++) {
      const x = col * GRID_SPACING + xOffset
      const overlapsTrack =
        track !== null &&
        Math.abs(x - track.axisX) < track.railHalfGap + 15 &&
        y > track.startY - 22

      let opacityScale = 1
      if (overlapsTrack) {
        opacityScale = 0
      } else if (
        textMasks.some(
          (box) =>
            x > box.left && x < box.right && y > box.top && y < box.bottom,
        )
      ) {
        opacityScale = 0.16
      }

      nodes.push({ x, y, intensity: 0, opacityScale })
    }
  }

  return nodes
}

export function mountAmbientTrack(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
): () => void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}

  const reducedMotionQuery = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  )

  let colors = readThemeColors(stage)
  let orbSprite = createOrbSprite(colors.accent)
  let dpr = 1
  let orbs: OrbNode[] = []
  let track: TrackGeometry | null = null
  let pointerClient: Point | null = null
  let pointerLocal: Point | null = null
  let beam: BeamState | null = null
  let rafId = 0
  let lastTimestamp = 0
  let touchLiftTimer: number | undefined

  const scheduleFrame = () => {
    if (rafId !== 0) return
    rafId = requestAnimationFrame(tick)
  }

  const updatePointerLocal = () => {
    if (!pointerClient) {
      pointerLocal = null
      return
    }
    const rect = stage.getBoundingClientRect()
    const scale = rect.width / stage.offsetWidth || 1
    pointerLocal = {
      x: (pointerClient.x - rect.left) / scale,
      y: (pointerClient.y - rect.top) / scale,
    }
    scheduleFrame()
  }

  const rebuildScene = () => {
    const width = stage.offsetWidth
    const height = stage.offsetHeight
    if (!width || !height) return

    colors = readThemeColors(stage)
    orbSprite = createOrbSprite(colors.accent)

    const rect = stage.getBoundingClientRect()
    const scale = rect.width / width || 1
    dpr = Math.min(2, window.devicePixelRatio || 1)

    const pixelWidth = Math.round(width * dpr)
    const pixelHeight = Math.round(height * dpr)
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth
      canvas.height = pixelHeight
    }

    const masks = measureTextMasks(stage, rect, scale)
    track = measureTrackGeometry(stage, rect, width, height, scale)
    orbs = buildOrbField(width, height, masks, track)

    renderScene()
    scheduleFrame()
  }

  const renderScene = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Render illuminated orb field
    for (const orb of orbs) {
      if (orb.intensity <= 0.004 || orb.opacityScale === 0) continue
      const radius = 1.2 + orb.intensity * 4.6
      ctx.globalAlpha = Math.min(1, orb.intensity * 0.74) * orb.opacityScale
      ctx.drawImage(
        orbSprite,
        orb.x - radius * 2,
        orb.y - radius * 2,
        radius * 4,
        radius * 4,
      )
    }

    ctx.globalAlpha = 1
    if (!track) return

    const sleeperGlow = (y: number): number => {
      if (!beam) return 0
      const distance = Math.hypot(beam.x - track!.axisX, beam.y - y)
      const falloff = 1 - distance / INFLUENCE_RADIUS
      return falloff > 0 ? smoothstep(falloff) * beam.strength : 0
    }

    // Twin vertical rails
    ctx.lineWidth = 1.5
    ctx.strokeStyle = colors.rail
    ctx.beginPath()
    ctx.moveTo(track.axisX - track.railHalfGap, track.startY)
    ctx.lineTo(track.axisX - track.railHalfGap, track.endY)
    ctx.moveTo(track.axisX + track.railHalfGap, track.startY)
    ctx.lineTo(track.axisX + track.railHalfGap, track.endY)
    ctx.stroke()

    // Horizontal railway sleepers with interactive accent illumination
    const sleeperReach = track.railHalfGap + 3.5
    for (let y = track.startY; y < track.endY; y += track.sleeperSpacing) {
      const glow = sleeperGlow(y)
      ctx.beginPath()
      ctx.moveTo(track.axisX - sleeperReach, y)
      ctx.lineTo(track.axisX + sleeperReach, y)
      ctx.globalAlpha = 1
      ctx.strokeStyle = colors.sleeper
      ctx.stroke()

      if (glow > 0.004) {
        ctx.globalAlpha = glow * 0.9
        ctx.strokeStyle = colors.accent
        ctx.stroke()
      }
    }

    // Station stops: filled circle for live projects, hollow ring for upcoming
    ctx.globalAlpha = 1
    for (const station of track.stations) {
      ctx.fillStyle = colors.background
      ctx.beginPath()
      ctx.arc(track.axisX, station.y, track.stationRadius + 4, 0, Math.PI * 2)
      ctx.fill()

      ctx.beginPath()
      const drawRadius = station.isOpen
        ? track.stationRadius
        : track.stationRadius - 1
      ctx.arc(track.axisX, station.y, drawRadius, 0, Math.PI * 2)

      if (station.isOpen) {
        ctx.fillStyle = colors.accent
        ctx.fill()
      } else {
        ctx.lineWidth = 2
        ctx.strokeStyle = colors.accent
        ctx.stroke()
      }
    }
  }

  const tick = (now: number) => {
    const dt = Math.min(0.032, (now - lastTimestamp) / 1000 || 0.016)
    const instantMode = reducedMotionQuery.matches
    lastTimestamp = now
    rafId = 0

    let needsMoreFrames = false

    for (const orb of orbs) {
      let target = 0
      if (pointerLocal) {
        const proximity =
          1 -
          Math.hypot(pointerLocal.x - orb.x, pointerLocal.y - orb.y) /
            INFLUENCE_RADIUS
        if (proximity > 0) target = smoothstep(proximity)
      }

      const delta = target - orb.intensity
      if (delta === 0) continue

      if (instantMode) {
        orb.intensity = target
      } else {
        const rate = delta > 0 ? RISE_SPEED : FADE_SPEED
        orb.intensity += delta * Math.min(1, dt * rate)
        if (Math.abs(target - orb.intensity) < 0.003) {
          orb.intensity = target
        } else {
          needsMoreFrames = true
        }
      }
    }

    const beamStep = dt * (pointerLocal ? RISE_SPEED : FADE_SPEED)
    if (pointerLocal) {
      const nextY =
        beam && beam.strength > 0.02
          ? beam.y +
            (pointerLocal.y - beam.y) *
              (instantMode ? 1 : Math.min(1, dt * RISE_SPEED))
          : pointerLocal.y
      beam = {
        x: pointerLocal.x,
        y: nextY,
        strength: instantMode
          ? 1
          : Math.min(1, (beam ? beam.strength : 0) + beamStep),
      }
      if (beam.strength < 1 || Math.abs(beam.y - pointerLocal.y) > 0.3) {
        needsMoreFrames = true
      }
    } else if (beam) {
      const nextStrength = instantMode
        ? 0
        : beam.strength * (1 - Math.min(1, beamStep))
      if (nextStrength > 0.004) {
        beam = { ...beam, strength: nextStrength }
        needsMoreFrames = true
      } else {
        beam = null
      }
    }

    renderScene()
    if (needsMoreFrames) scheduleFrame()
  }

  const clearPointer = () => {
    pointerClient = null
    pointerLocal = null
    scheduleFrame()
  }

  const handlePointerMove = (event: PointerEvent) => {
    window.clearTimeout(touchLiftTimer)
    pointerClient = { x: event.clientX, y: event.clientY }
    updatePointerLocal()
  }

  const handlePointerUp = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') {
      window.clearTimeout(touchLiftTimer)
      touchLiftTimer = window.setTimeout(clearPointer, TOUCH_LIFT_DELAY_MS)
    }
  }

  const handlePointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') clearPointer()
  }

  const handleScroll = () => {
    updatePointerLocal()
  }

  const handleReducedMotionChange = () => {
    scheduleFrame()
  }

  rebuildScene()

  const resizeObserver = new ResizeObserver(rebuildScene)
  resizeObserver.observe(stage)

  if (document.fonts) {
    void document.fonts.ready.then(rebuildScene)
  }

  stage.addEventListener('pointermove', handlePointerMove, { passive: true })
  stage.addEventListener('pointerdown', handlePointerMove, { passive: true })
  stage.addEventListener('pointerup', handlePointerUp, { passive: true })
  stage.addEventListener('pointercancel', handlePointerUp, { passive: true })
  stage.addEventListener('pointerleave', handlePointerLeave)
  window.addEventListener('scroll', handleScroll, {
    passive: true,
    capture: true,
  })
  reducedMotionQuery.addEventListener('change', handleReducedMotionChange)

  return () => {
    cancelAnimationFrame(rafId)
    window.clearTimeout(touchLiftTimer)
    resizeObserver.disconnect()
    stage.removeEventListener('pointermove', handlePointerMove)
    stage.removeEventListener('pointerdown', handlePointerMove)
    stage.removeEventListener('pointerup', handlePointerUp)
    stage.removeEventListener('pointercancel', handlePointerUp)
    stage.removeEventListener('pointerleave', handlePointerLeave)
    window.removeEventListener('scroll', handleScroll, true)
    reducedMotionQuery.removeEventListener('change', handleReducedMotionChange)
  }
}
