// Canvas drawings for the project figures. Each factory returns a
// draw(ctx, frame) function; frame = { w, h, t, p, pointer, colors } where t
// is seconds, p is the 0–1 entrance progress and pointer is null when idle.

const TAU = Math.PI * 2
const rad = (deg) => (deg * Math.PI) / 180
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const lerp = (a, b, u) => a + (b - a) * u

// Seeded, so every visit gets the same drawing.
const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

const label = (ctx, text, x, y, color, align = 'left') => {
  ctx.font = "500 10px 'IBM Plex Mono', Consolas, monospace"
  ctx.textAlign = align
  ctx.fillStyle = color
  ctx.fillText(text.toUpperCase(), x, y)
}

const dot = (ctx, x, y, r) => {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
}

const rotate = ([x, y, z], yaw, pitch) => {
  const rx = x * Math.cos(yaw) + z * Math.sin(yaw)
  const rz = z * Math.cos(yaw) - x * Math.sin(yaw)
  return [rx, y * Math.cos(pitch) - rz * Math.sin(pitch), y * Math.sin(pitch) + rz * Math.cos(pitch)]
}

/* ── Fig. A: globe with attack arcs ── */

// Coarse continent outlines as [lon, lat].
const LAND = [
  [[-165, 65], [-140, 70], [-95, 72], [-80, 63], [-60, 53], [-66, 44], [-80, 32], [-81, 25], [-90, 30], [-97, 25], [-95, 18], [-87, 21], [-83, 9], [-95, 15], [-105, 20], [-115, 31], [-124, 41], [-130, 54], [-150, 60]],
  [[-78, 8], [-62, 10], [-50, 0], [-35, -7], [-40, -21], [-55, -35], [-65, -42], [-69, -54], [-74, -48], [-71, -20], [-81, -5]],
  [[-55, 60], [-22, 70], [-20, 81], [-60, 82], [-55, 70]],
  [[-17, 15], [-16, 28], [-6, 36], [10, 37], [32, 31], [43, 12], [51, 12], [40, -5], [40, -16], [31, -29], [19, -34], [12, -17], [9, 3], [-8, 5]],
  [[-9, 37], [-9, 43], [-1, 46], [8, 54], [5, 60], [20, 70], [40, 67], [70, 72], [105, 77], [140, 72], [178, 68], [160, 60], [140, 54], [130, 42], [122, 39], [121, 29], [108, 20], [108, 11], [103, 2], [98, 15], [88, 22], [80, 8], [73, 20], [66, 25], [57, 26], [55, 17], [44, 12], [35, 30], [36, 36], [27, 37], [22, 37], [14, 45], [16, 39], [8, 44], [0, 39]],
  [[114, -22], [131, -12], [142, -11], [153, -27], [148, -38], [135, -34], [116, -34]],
  [[96, 5], [106, -6], [118, -8], [119, 5], [109, 1]],
  [[130, 32], [140, 36], [145, 44], [140, 42], [136, 36]],
  [[-6, 50], [1, 51], [-2, 58], [-6, 57]],
]

const inside = (lon, lat, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

const onSphere = (lon, lat) => [
  Math.cos(rad(lat)) * Math.sin(rad(lon)),
  Math.sin(rad(lat)),
  Math.cos(rad(lat)) * Math.cos(rad(lon)),
]

const slerp = (a, b, u) => {
  const angle = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1))
  const s = Math.sin(angle)
  const ka = Math.sin((1 - u) * angle) / s
  const kb = Math.sin(u * angle) / s
  return a.map((value, i) => value * ka + b[i] * kb)
}

const globe = () => {
  const land = []
  for (let lat = -56; lat <= 80; lat += 3.2) {
    const step = 3.2 / Math.cos(rad(lat))
    for (let lon = -180; lon < 180; lon += step) {
      if (LAND.some((ring) => inside(lon, lat, ring))) land.push(onSphere(lon, lat))
    }
  }

  const meridians = Array.from({ length: 12 }, (_, i) =>
    Array.from({ length: 37 }, (_, j) => onSphere(i * 30, -90 + j * 5)),
  )
  const parallels = [-60, -30, 0, 30, 60].map((lat) =>
    Array.from({ length: 73 }, (_, j) => onSphere(j * 5, lat)),
  )

  const nodes = [[-47, -23], [-74, 41], [-122, 37], [0, 51], [37, 55], [77, 28], [116, 40], [139, 35], [151, -33], [28, -26]]
    .map(([lon, lat]) => onSphere(lon, lat))
  const arcs = [[4, 1], [6, 2], [3, 0], [5, 3], [7, 8], [1, 9], [6, 3], [0, 1], [4, 5]]

  return (ctx, { w, h, t, p, pointer, colors }) => {
    const r = Math.min(w, h) * 0.4
    const cx = w / 2
    const cy = h / 2
    const yaw = t * 0.16 + 0.7 + (pointer ? (pointer.x - 0.5) * 0.7 : 0)
    const pitch = 0.32 + (pointer ? (pointer.y - 0.5) * 0.4 : 0)
    const place = (point) => {
      const [x, y, z] = rotate(point, yaw, pitch)
      return [cx + x * r, cy - y * r, z, Math.hypot(x, y)]
    }
    const trace = (points, upTo = 1) => {
      ctx.beginPath()
      let pen = false
      points.slice(0, Math.ceil(points.length * upTo)).forEach((point) => {
        const [x, y, z, reach] = place(point)
        if (z < 0 && reach < 1) pen = false
        else {
          if (pen) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
          pen = true
        }
      })
      ctx.stroke()
    }

    dot(ctx, cx, cy, r)
    ctx.fillStyle = colors.card
    ctx.fill()
    ctx.strokeStyle = colors.ink
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * p)
    ctx.stroke()

    ctx.strokeStyle = colors.draft
    ctx.lineWidth = 0.75
    ctx.globalAlpha = 0.35
    ;[...meridians, ...parallels].forEach((line) => trace(line, p))
    ctx.globalAlpha = 1

    ctx.fillStyle = colors.draft
    land.slice(0, land.length * p).forEach((point) => {
      const [x, y, z] = place(point)
      if (z <= 0) return
      ctx.globalAlpha = 0.3 + z * 0.7
      ctx.fillRect(x - 1.1, y - 1.1, 2.2, 2.2)
    })
    ctx.globalAlpha = 1

    ctx.strokeStyle = colors.redline
    ctx.lineWidth = 1.75
    arcs.forEach(([from, to], index) => {
      const cycle = (t * 0.28 + index * 0.37) % 1.6
      const head = clamp(cycle * 1.6, 0, 1) * p
      const tail = clamp(cycle * 1.6 - 1, 0, 1)
      if (head <= tail) return
      const steps = 40
      const points = Array.from({ length: steps + 1 }, (_, i) => {
        const u = lerp(tail, head, i / steps)
        const lift = 1 + 0.28 * Math.sin(Math.PI * u)
        return slerp(nodes[from], nodes[to], u).map((value) => value * lift)
      })
      trace(points)
      const [x, y, z] = place(nodes[to])
      if (head >= 0.99 * p && z > 0) {
        ctx.globalAlpha = 1 - tail
        dot(ctx, x, y, 4 + tail * 14)
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    })

    nodes.forEach((node) => {
      const [x, y, z] = place(node)
      if (z <= 0) return
      dot(ctx, x, y, 3)
      ctx.fillStyle = colors.redline
      ctx.fill()
    })
  }
}

/* ── Fig. B: embedding cloud with retrieval lines ── */

const cloud = () => {
  const next = random(41)
  const spread = () => (next() + next() + next()) / 1.5 - 1
  const centers = [[-0.62, 0.3, 0.2], [0.55, 0.45, -0.3], [0.1, -0.5, 0.45], [0.6, -0.35, 0.3], [-0.45, -0.4, -0.5]]
  const points = centers.flatMap((center) =>
    Array.from({ length: 34 }, () => center.map((value) => value + spread() * 0.42)),
  )
  const queries = centers.map((center) => {
    const point = center.map((value) => value * 0.75 + spread() * 0.12)
    const nearest = points
      .map((other, index) => [Math.hypot(...other.map((value, i) => value - point[i])), index])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 6)
      .map(([, index]) => index)
    return { point, nearest }
  })
  const PERIOD = 4.5

  return (ctx, { w, h, t, p, pointer, colors }) => {
    const r = Math.min(w * 0.31, h * 0.37)
    const yaw = t * 0.14 + (pointer ? (pointer.x - 0.5) * 1.1 : 0)
    const pitch = 0.28 + (pointer ? (pointer.y - 0.5) * 0.6 : 0)
    const place = (point) => {
      const [x, y, z] = rotate(point, yaw, pitch)
      const scale = 2.6 / (2.6 - z)
      return [w / 2 + x * r * scale, h / 2 - y * r * scale, z, scale]
    }

    // Bounding cube, drawn as construction lines.
    const corner = (i) => [i & 1 ? 0.95 : -0.95, i & 2 ? 0.8 : -0.8, i & 4 ? 0.95 : -0.95]
    ctx.strokeStyle = colors.draft
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.4
    ctx.setLineDash([4, 5])
    for (let i = 0; i < 8; i++) {
      for (const bit of [1, 2, 4]) {
        if (i & bit) continue
        const a = place(corner(i))
        const b = place(corner(i | bit))
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(lerp(a[0], b[0], p), lerp(a[1], b[1], p))
        ctx.stroke()
      }
    }
    ctx.setLineDash([])

    const { point, nearest } = queries[Math.floor(t / PERIOD) % queries.length]
    const phase = (t % PERIOD) / PERIOD
    const reach = clamp((phase - 0.12) * 4, 0, 1) * p
    const fade = clamp((1 - phase) * 8, 0, 1)

    points.slice(0, points.length * p).forEach((item, index) => {
      const [x, y, z, scale] = place(item)
      const hit = nearest.includes(index) && reach >= 1
      ctx.globalAlpha = hit ? 1 : clamp(0.55 + z * 0.4, 0.2, 1)
      ctx.fillStyle = hit ? colors.redline : colors.draft
      dot(ctx, x, y, (hit ? 4.5 : 2.6) * scale)
      ctx.fill()
    })

    const [qx, qy] = place(point)
    ctx.globalAlpha = fade * p
    ctx.strokeStyle = colors.redline
    ctx.lineWidth = 1.5
    nearest.forEach((index) => {
      const [x, y] = place(points[index])
      ctx.beginPath()
      ctx.moveTo(qx, qy)
      ctx.lineTo(lerp(qx, x, reach), lerp(qy, y, reach))
      ctx.stroke()
    })
    dot(ctx, qx, qy, 7)
    ctx.fillStyle = colors.card
    ctx.fill()
    ctx.lineWidth = 2
    ctx.stroke()
    dot(ctx, qx, qy, 7 + clamp(phase * 5, 0, 1) * 16)
    ctx.globalAlpha *= 1 - clamp(phase * 5, 0, 1)
    ctx.stroke()
    ctx.globalAlpha = fade * p
    label(ctx, 'question', qx + 14, qy - 12, colors.redline)
    ctx.globalAlpha = 1
  }
}

/* ── Fig. C: hand landmarks driving a cursor ── */

// The 21 MediaPipe landmarks in a pointing pose, wrist at the origin.
const HAND = [
  [0, 0],
  [-0.15, -0.08], [-0.26, -0.19], [-0.34, -0.29], [-0.4, -0.38],
  [-0.14, -0.45], [-0.165, -0.65], [-0.175, -0.79], [-0.18, -0.91],
  [0, -0.48], [0.01, -0.58], [0.015, -0.63], [0.02, -0.67],
  [0.12, -0.44], [0.135, -0.53], [0.142, -0.58], [0.147, -0.62],
  [0.23, -0.37], [0.25, -0.44], [0.262, -0.49], [0.27, -0.53],
]
const FINGERS = [[0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]
const PALM = [0, 1, 5, 9, 13, 17]
// How much each index joint follows the fingertip when it leads the hand.
const INDEX_PULL = { 6: 0.35, 7: 0.7, 8: 1 }

const hand = () => {
  let tip = null
  let base = null
  let last = 0
  const trail = []

  return (ctx, { w, h, t, p, pointer, colors }) => {
    const size = Math.min(h * 0.72, w * 0.95)
    const target = pointer
      ? [clamp(pointer.x, 0.22, 0.8) * w, clamp(pointer.y, 0.12, 0.5) * h]
      : [w * (0.5 + 0.2 * Math.sin(t * 0.9)), h * (0.28 + 0.12 * Math.sin(t * 1.7))]
    const dt = clamp(t - last, 0, 0.05)
    last = t
    tip ??= [...target]
    base ??= [...target]
    tip = tip.map((value, i) => lerp(value, target[i], 1 - Math.exp(-dt * 12)))
    base = base.map((value, i) => lerp(value, target[i], 1 - Math.exp(-dt * 5)))

    const lead = tip.map((value, i) => clamp(value - base[i], -size * 0.16, size * 0.16))
    const origin = [base[0] - HAND[8][0] * size, base[1] - HAND[8][1] * size + (1 - p) * h]
    const joints = HAND.map(([x, y], index) => {
      const pull = INDEX_PULL[index] ?? 0
      return [origin[0] + x * size + lead[0] * pull, origin[1] + y * size + lead[1] * pull]
    })
    const [px, py] = joints[8]

    trail.push([px, py])
    if (trail.length > 48) trail.shift()

    // The silhouette is the bones stroked wide in ink, then again slightly
    // narrower in the card color, leaving only the outline.
    const path = (points) => {
      ctx.beginPath()
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    }
    const body = (color, inset) => {
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = size * 0.19 - inset
      path([[joints[0][0] + size * 0.04, joints[0][1]], [joints[0][0] + size * 0.05, h + size * 0.3]])
      ctx.stroke()
      ctx.lineWidth = size * 0.115 - inset
      path(PALM.map((index) => joints[index]))
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      FINGERS.forEach((finger) => {
        path(finger.map((index) => joints[index]))
        ctx.stroke()
      })
    }
    body(colors.ink, 0)
    body(colors.card, 3)

    ctx.strokeStyle = colors.draft
    ctx.lineWidth = 1.5
    FINGERS.forEach((finger) => {
      path(finger.map((index) => joints[index]))
      ctx.stroke()
    })
    path([0, 5, 9, 13, 17, 0].map((index) => joints[index]))
    ctx.stroke()
    joints.slice(0, Math.ceil(21 * p)).forEach(([x, y], index) => {
      dot(ctx, x, y, index === 8 ? 5 : 3.2)
      ctx.fillStyle = index === 8 ? colors.redline : colors.card
      ctx.fill()
      ctx.strokeStyle = index === 8 ? colors.redline : colors.draft
      ctx.stroke()
    })

    ctx.strokeStyle = colors.redline
    ctx.lineWidth = 2
    trail.forEach((point, i) => {
      if (!i) return
      ctx.globalAlpha = (i / trail.length) * 0.7 * p
      path([trail[i - 1], point])
      ctx.stroke()
    })

    ctx.globalAlpha = 0.6 * p
    ctx.lineWidth = 1
    ctx.setLineDash([3, 5])
    path([[0, py], [w, py]])
    ctx.stroke()
    path([[px, 0], [px, h]])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = p
    dot(ctx, px, py, 13)
    ctx.stroke()
    const left = px > w * 0.62
    label(
      ctx,
      `x ${(px / w).toFixed(2)}  y ${(py / h).toFixed(2)}`,
      px + (left ? -20 : 20),
      py - 10,
      colors.redline,
      left ? 'right' : 'left',
    )
    ctx.globalAlpha = 1
  }
}

export const figures = { globe, cloud, hand }
