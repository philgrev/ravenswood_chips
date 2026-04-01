/** [r, g, b] in 0–1 range */
export type RGB = [number, number, number]

// ─── Colour ramp definitions ──────────────────────────────────────────────────

const RAMPS: Record<string, RGB[]> = {
  viridis: [
    [0.267, 0.005, 0.329],
    [0.231, 0.322, 0.545],
    [0.129, 0.569, 0.549],
    [0.369, 0.788, 0.384],
    [0.993, 0.906, 0.145],
  ],
  plasma: [
    [0.051, 0.031, 0.529],
    [0.494, 0.012, 0.659],
    [0.800, 0.278, 0.471],
    [0.973, 0.580, 0.255],
    [0.941, 0.975, 0.129],
  ],
  magma: [
    [0.000, 0.000, 0.016],
    [0.306, 0.059, 0.392],
    [0.718, 0.216, 0.475],
    [0.961, 0.529, 0.376],
    [0.988, 0.992, 0.749],
  ],
  inferno: [
    [0.000, 0.000, 0.016],
    [0.341, 0.067, 0.404],
    [0.765, 0.224, 0.290],
    [0.988, 0.651, 0.102],
    [0.988, 1.000, 0.643],
  ],
}

const FALLBACK_RAMP = RAMPS.viridis

// ─── Discrete palette ─────────────────────────────────────────────────────────

const DEFAULT_PALETTE: RGB[] = [
  [0.306, 0.475, 0.655],
  [0.949, 0.557, 0.169],
  [0.882, 0.341, 0.349],
  [0.463, 0.718, 0.698],
  [0.349, 0.631, 0.310],
  [0.929, 0.788, 0.282],
  [0.690, 0.478, 0.631],
  [1.000, 0.616, 0.655],
  [0.612, 0.459, 0.373],
  [0.729, 0.690, 0.675],
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function rampAt(t: number, stops: RGB[]): RGB {
  const clamped = Math.max(0, Math.min(1, t))
  const n = stops.length - 1
  const pos = clamped * n
  const lo = Math.floor(pos)
  const hi = Math.min(lo + 1, n)
  const f = pos - lo
  return [
    lerp(stops[lo][0], stops[hi][0], f),
    lerp(stops[lo][1], stops[hi][1], f),
    lerp(stops[lo][2], stops[hi][2], f),
  ]
}

export function hexToRgb(hex: string): RGB {
  const c = hex.replace('#', '')
  if (c.length !== 6) return [0.5, 0.5, 0.5]
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
  ]
}

// ─── Public mappers ───────────────────────────────────────────────────────────

/**
 * Build a continuous colour mapper for a numeric field.
 * Scales the field's min–max range onto the named ramp.
 */
export function buildContinuousMapper(
  values: (number | null)[],
  ramp: string,
  missingColour: string,
): (v: unknown) => RGB {
  const nums = values.filter((v): v is number => v !== null)
  const min = nums.length ? Math.min(...nums) : 0
  const max = nums.length ? Math.max(...nums) : 1
  const range = max > min ? max - min : 1
  const stops = RAMPS[ramp] ?? FALLBACK_RAMP
  const missing = hexToRgb(missingColour)

  return (v: unknown): RGB => {
    const n =
      typeof v === 'number'
        ? v
        : typeof v === 'string'
        ? parseFloat(v)
        : NaN
    if (!isFinite(n)) return missing
    return rampAt((n - min) / range, stops)
  }
}

/**
 * Build a discrete colour mapper for a categorical field.
 * Assigns palette colours to categories in encounter order.
 */
export function buildDiscreteMapper(
  palette: string[],
  missingColour: string,
): (v: unknown) => RGB {
  const pal: RGB[] = palette.length
    ? palette.map(hexToRgb)
    : DEFAULT_PALETTE
  const missing = hexToRgb(missingColour)
  const map = new Map<string, RGB>()

  return (v: unknown): RGB => {
    if (v === null || v === undefined || v === '') return missing
    const key = String(v)
    if (!map.has(key)) {
      map.set(key, pal[map.size % pal.length])
    }
    return map.get(key)!
  }
}
