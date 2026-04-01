import type { CollarRow, SurveyRow, DrillTrace } from '../../models/types'

const DEG = Math.PI / 180

/**
 * Compute 3D drill traces for all collars.
 * Uses the minimum curvature method when survey data is present;
 * falls back to straight-down when no surveys exist for a hole.
 */
export function desurveyCombined(
  collars: CollarRow[],
  surveys: SurveyRow[],
): DrillTrace[] {
  const surveysByHole = new Map<string, SurveyRow[]>()
  for (const s of surveys) {
    const arr = surveysByHole.get(s.hole_id) ?? []
    arr.push(s)
    surveysByHole.set(s.hole_id, arr)
  }

  return collars.map((collar) => {
    const holeSurveys = (surveysByHole.get(collar.hole_id) ?? [])
      .slice()
      .sort((a, b) => a.depth - b.depth)

    return holeSurveys.length > 0
      ? minimumCurvature(collar, holeSurveys)
      : straightHoleFallback(collar)
  })
}

// ─── Minimum curvature ────────────────────────────────────────────────────────

function minimumCurvature(collar: CollarRow, surveys: SurveyRow[]): DrillTrace {
  // Ensure there is a station at depth 0; if not, extrapolate one from the
  // first station so the trace starts exactly at the collar.
  const stations: SurveyRow[] = []
  if (surveys[0].depth > 0) {
    stations.push({ ...surveys[0], depth: 0 })
  }
  stations.push(...surveys)

  let x = collar.x
  let y = collar.y
  let z = collar.z

  const verts: number[] = [x, y, z]
  const depths: number[] = [0]

  for (let i = 0; i < stations.length - 1; i++) {
    const s1 = stations[i]
    const s2 = stations[i + 1]
    const inc1 = dipToInc(s1.dip)
    const az1  = s1.azimuth * DEG
    const inc2 = dipToInc(s2.dip)
    const az2  = s2.azimuth * DEG
    const md   = s2.depth - s1.depth

    // Dog-leg angle: angle between the two direction unit vectors
    const cosDL = Math.max(-1, Math.min(1,
      Math.cos(inc1) * Math.cos(inc2) +
      Math.sin(inc1) * Math.sin(inc2) * Math.cos(az2 - az1),
    ))
    const DL = Math.acos(cosDL)

    // Ratio factor (ratio of arc to chord length along the curve)
    const RF = DL < 1e-8 ? 1.0 : (2 / DL) * Math.tan(DL / 2)
    const half = (md / 2) * RF

    x += half * (Math.sin(inc1) * Math.sin(az1) + Math.sin(inc2) * Math.sin(az2))  // East
    y += half * (Math.sin(inc1) * Math.cos(az1) + Math.sin(inc2) * Math.cos(az2))  // North
    z -= half * (Math.cos(inc1) + Math.cos(inc2))                                   // Down → −Z

    verts.push(x, y, z)
    depths.push(s2.depth)
  }

  return {
    hole_id: collar.hole_id,
    vertices: new Float32Array(verts),
    depths:   new Float32Array(depths),
  }
}

// ─── Straight-hole fallback ───────────────────────────────────────────────────

/**
 * Vertical trace from collar to total_depth.  Used when no survey data exists.
 */
function straightHoleFallback(collar: CollarRow): DrillTrace {
  const td = collar.total_depth ?? 500
  return {
    hole_id: collar.hole_id,
    vertices: new Float32Array([
      collar.x, collar.y, collar.z,
      collar.x, collar.y, collar.z - td,
    ]),
    depths: new Float32Array([0, td]),
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Convert dip angle (degrees from horizontal; 0 = horizontal, −90 = straight down)
 * to inclination from the downward vertical (0 = straight down, π/2 = horizontal).
 */
function dipToInc(dip: number): number {
  return (90 + dip) * DEG
}
