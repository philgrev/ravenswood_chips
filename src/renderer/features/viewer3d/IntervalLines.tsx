import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import { useAppStore, selectActiveIntervalTable } from '../../state/store'
import type { DrillTrace } from '../../models/types'
import { buildContinuousMapper, buildDiscreteMapper, type RGB } from './colourScale'

// ─── Depth interpolation ──────────────────────────────────────────────────────

/**
 * Interpolate a 3D position along a drill trace at a given measured depth.
 * Returns null if the trace has no vertices or depth is out of range.
 */
function depthToPoint(
  trace: DrillTrace,
  depth: number,
): [number, number, number] | null {
  const { vertices: v, depths: d } = trace
  const n = d.length
  if (n === 0) return null

  // Clamp to trace extents
  if (depth <= d[0]) return [v[0], v[1], v[2]]
  if (depth >= d[n - 1]) return [v[(n - 1) * 3], v[(n - 1) * 3 + 1], v[(n - 1) * 3 + 2]]

  for (let i = 0; i < n - 1; i++) {
    if (d[i] <= depth && depth <= d[i + 1]) {
      const t = (depth - d[i]) / (d[i + 1] - d[i])
      return [
        v[i * 3]     + t * (v[(i + 1) * 3]     - v[i * 3]),
        v[i * 3 + 1] + t * (v[(i + 1) * 3 + 1] - v[i * 3 + 1]),
        v[i * 3 + 2] + t * (v[(i + 1) * 3 + 2] - v[i * 3 + 2]),
      ]
    }
  }
  return null
}

/**
 * Return the polyline of 3D points covering the interval [from, to] along a
 * drill trace: the interpolated start point, any trace vertices that fall
 * strictly inside the interval, then the interpolated end point.
 */
function getIntervalPoints(
  trace: DrillTrace,
  from: number,
  to: number,
): [number, number, number][] {
  const fromPt = depthToPoint(trace, from)
  const toPt   = depthToPoint(trace, to)
  if (!fromPt || !toPt) return []

  const { vertices: v, depths: d } = trace
  const interior: [number, number, number][] = []
  for (let i = 0; i < d.length; i++) {
    if (d[i] > from && d[i] < to) {
      interior.push([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]])
    }
  }

  return [fromPt, ...interior, toPt]
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Renders all intervals from the active table as thick coloured line segments.
 * Intervals with missing field values are hidden.
 * Requires viewMode === 'interval' and an activeField to be set.
 */
export function IntervalLines() {
  const traces         = useAppStore((s) => s.traces)
  const activeTable    = useAppStore(selectActiveIntervalTable)
  const colourSettings = useAppStore((s) => s.colourSettings)

  const { activeField, mode, ramp, palette, missingColour } = colourSettings

  const traceMap = useMemo(() => {
    const m = new Map<string, DrillTrace>()
    for (const t of traces) m.set(t.hole_id, t)
    return m
  }, [traces])

  const colourMapper = useMemo(() => {
    if (!activeTable || !activeField) return null

    if (mode === 'continuous') {
      const values = activeTable.rows.map((r) => {
        const val = r[activeField]
        if (typeof val === 'number') return val
        if (typeof val === 'string') {
          const n = parseFloat(val)
          return isFinite(n) ? n : null
        }
        return null
      })
      return buildContinuousMapper(values, ramp, missingColour)
    }

    return buildDiscreteMapper(palette, missingColour)
  }, [activeTable, activeField, mode, ramp, palette, missingColour])

  // Build one big segment array across all holes (single draw call)
  const { points, colours } = useMemo<{
    points: [number, number, number][]
    colours: RGB[]
  }>(() => {
    if (!activeTable || !activeField || !colourMapper) {
      return { points: [], colours: [] }
    }

    const pts: [number, number, number][] = []
    const cols: RGB[] = []

    for (const row of activeTable.rows) {
      const fieldVal = row[activeField]

      // Skip missing values
      if (fieldVal === null || fieldVal === undefined || fieldVal === '') continue

      const trace = traceMap.get(row.hole_id)
      if (!trace) continue

      const intervalPts = getIntervalPoints(trace, row.from, row.to)
      if (intervalPts.length < 2) continue

      const colour = colourMapper(fieldVal)

      // Convert polyline to segment pairs for Line segments mode
      for (let i = 0; i < intervalPts.length - 1; i++) {
        pts.push(intervalPts[i], intervalPts[i + 1])
        cols.push(colour, colour)
      }
    }

    return { points: pts, colours: cols }
  }, [activeTable, activeField, colourMapper, traceMap])

  if (!activeField || points.length < 2) return null

  return (
    <Line
      segments
      points={points}
      vertexColors={colours}
      lineWidth={4}
    />
  )
}
