import type { ColumnMapping, TableType } from '../../models/types'

// ─── Confidence types ─────────────────────────────────────────────────────────

export type MatchConfidence = 'high' | 'medium' | 'low'

export interface MappingGuess {
  column: string
  confidence: MatchConfidence
}

/** Full auto-detected mapping with per-field confidence scores */
export type MappingWithConfidence = Partial<Record<string, MappingGuess>>

// ─── Field aliases ────────────────────────────────────────────────────────────

/**
 * For each standard field name, all known column aliases that may appear in
 * real-world CSV exports. Matching normalises separators/case before comparing,
 * so only meaningful spelling variants are needed here.
 */
export const FIELD_ALIASES: Record<string, string[]> = {
  hole_id: [
    'hole_id', 'holeid', 'hole', 'bhid', 'dhid', 'dh',
    'borehole_id', 'borehole', 'drillhole', 'drillhole_id',
    'hid', 'wellid', 'wellname', 'id',
  ],
  x: [
    'x', 'easting', 'east',
    'mga_e', 'utm_e', 'utme',
    'x_coord', 'xcoord', 'xcoordinate',
    'collarx', 'xcol', 'xe',
  ],
  y: [
    'y', 'northing', 'north',
    'mga_n', 'utm_n', 'utmn',
    'y_coord', 'ycoord', 'ycoordinate',
    'collary', 'ycol', 'yn',
  ],
  z: [
    'z', 'rl', 'elevation', 'elev',
    'z_coord', 'zcoord', 'zcoordinate',
    'collar_rl', 'collarrl', 'collarelev', 'collarz',
    'amsl',
  ],
  depth: [
    'depth', 'md', 'measured_depth', 'downhole_depth',
    'totaldepth', 'tdepth', 'eoh', 'maxdepth', 'at',
  ],
  dip: [
    'dip', 'inclination', 'incl', 'inc',
    'dipdeg', 'plunge',
  ],
  azimuth: [
    'azimuth', 'azi', 'azm', 'az',
    'bearing', 'azimathdeg', 'azimuthdeg',
  ],
  from: [
    'from', 'depth_from', 'from_depth',
    'depthfrom', 'fromdepth', 'dfrom', 'fromm',
    'start', 'startdepth', 'startm',
  ],
  to: [
    'to', 'depth_to', 'to_depth',
    'depthto', 'todepth', 'dto', 'tom',
    'end', 'enddepth', 'endm',
  ],
}

// ─── Required fields per table type ──────────────────────────────────────────

export const REQUIRED_FIELDS: Record<string, string[]> = {
  collar:   ['hole_id', 'x', 'y', 'z'],
  survey:   ['hole_id', 'depth', 'dip', 'azimuth'],
  interval: ['hole_id', 'from', 'to'],
  unknown:  [],
}

/** Display metadata for each mappable field */
export const FIELD_DEFS: Record<string, { field: string; label: string; required: boolean }[]> = {
  collar: [
    { field: 'hole_id', label: 'Hole ID',        required: true  },
    { field: 'x',       label: 'X (Easting)',     required: true  },
    { field: 'y',       label: 'Y (Northing)',    required: true  },
    { field: 'z',       label: 'Z / Elevation',   required: true  },
    { field: 'depth',   label: 'Total Depth (m)', required: false },
  ],
  survey: [
    { field: 'hole_id',  label: 'Hole ID',      required: true },
    { field: 'depth',    label: 'Depth (m)',     required: true },
    { field: 'dip',      label: 'Dip (°)',       required: true },
    { field: 'azimuth',  label: 'Azimuth (°)',   required: true },
  ],
  interval: [
    { field: 'hole_id', label: 'Hole ID',  required: true },
    { field: 'from',    label: 'From (m)', required: true },
    { field: 'to',      label: 'To (m)',   required: true },
  ],
  unknown: [],
}

// ─── Header normalisation ─────────────────────────────────────────────────────

/**
 * Normalise a CSV header for comparison:
 * lowercase → trim → spaces/hyphens/slashes → underscore → collapse underscores
 */
function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .trim()
    .replace(/[\s\-\/]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

/** Strip ALL separators for loose equality (e.g. "hole_id" === "holeid") */
function stripped(s: string): string {
  return s.toLowerCase().replace(/[_\s\-\/]/g, '')
}

// ─── Matching tiers ───────────────────────────────────────────────────────────

/** HIGH — normalised header equals a normalised alias (separator-insensitive) */
function matchesExact(header: string, aliases: string[]): boolean {
  const norm = stripped(header)
  return aliases.some((a) => stripped(a) === norm)
}

/**
 * MEDIUM — header and alias share a meaningful segment boundary:
 *   "collar_x" ends with "_x"  → x
 *   "from_m"   starts with "from_" → from
 */
function matchesFuzzy(header: string, aliases: string[]): boolean {
  const norm = normalizeHeader(header)
  return aliases.some((alias) => {
    const a = normalizeHeader(alias)
    return norm.startsWith(a + '_') || norm.endsWith('_' + a)
  })
}

// ─── Value-based heuristics (LOW confidence) ─────────────────────────────────

function columnNums(rows: Record<string, string>[], col: string, limit = 100): number[] {
  return rows
    .slice(0, limit)
    .map((r) => parseFloat(r[col] ?? ''))
    .filter((n) => !isNaN(n))
}

function columnVals(rows: Record<string, string>[], col: string, limit = 100): string[] {
  return rows.slice(0, limit).map((r) => r[col] ?? '').filter((v) => v !== '')
}

/**
 * Return true if this column's sample values are consistent with the target
 * field's expected range / pattern.
 *
 * Only hole_id, x, and y use value heuristics.  Their signatures are
 * unambiguous and cannot overlap with geological attribute columns:
 *   hole_id — non-numeric repeating strings
 *   x       — mean in UTM easting range 100 000 – 1 000 000
 *   y       — mean in UTM northing range 1 000 000 – 10 000 000
 *
 * All other fields (z, dip, azimuth, depth, from, to) are intentionally
 * excluded: their numeric ranges (small positive or bounded values) overlap
 * with assay / geochemistry attributes (Au_ppm, Cu_pct, Fe_pct, etc.) and
 * cause false-positive matches that hide those attributes from the interval
 * colour picker.  Alias matching alone is sufficient for those fields.
 */
function valueHeuristicMatch(
  field: string,
  col: string,
  rows: Record<string, string>[],
): boolean {
  const vals = columnVals(rows, col)
  if (vals.length === 0) return false

  const nums = columnNums(rows, col)
  const numRatio = nums.length / vals.length
  const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : NaN

  switch (field) {
    case 'hole_id':
      // Non-numeric strings that repeat (low uniqueness ratio = IDs)
      return numRatio < 0.1 && new Set(vals).size / vals.length < 0.7

    case 'x':
      // UTM eastings: mean in 100 000 – 1 000 000
      return numRatio > 0.9 && mean > 100_000 && mean < 1_000_000

    case 'y':
      // UTM northings: mean in 1 000 000 – 10 000 000
      return numRatio > 0.9 && mean > 1_000_000 && mean < 10_000_000

    default:
      return false
  }
}

// ─── Main detection ───────────────────────────────────────────────────────────

/**
 * Auto-detect a column mapping from headers + sample rows.
 * Returns per-field guesses with a confidence score:
 *   high   — exact alias match after separator normalisation
 *   medium — alias found as a boundary segment of the header
 *   low    — value heuristics only (no alias match)
 */
export function detectMappingWithConfidence(
  headers: string[],
  rows: Record<string, string>[],
): MappingWithConfidence {
  const result: MappingWithConfidence = {}
  const usedColumns = new Set<string>()

  // Pass 1 — exact alias match (HIGH)
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    const match = headers.find((h) => !usedColumns.has(h) && matchesExact(h, aliases))
    if (match) {
      result[field] = { column: match, confidence: 'high' }
      usedColumns.add(match)
    }
  }

  // Pass 2 — fuzzy boundary match (MEDIUM)
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    if (result[field]) continue
    const match = headers.find((h) => !usedColumns.has(h) && matchesFuzzy(h, aliases))
    if (match) {
      result[field] = { column: match, confidence: 'medium' }
      usedColumns.add(match)
    }
  }

  // Pass 3 — value heuristics (LOW) — only when rows are available
  if (rows.length > 0) {
    for (const field of Object.keys(FIELD_ALIASES)) {
      if (result[field]) continue
      const match = headers.find(
        (h) => !usedColumns.has(h) && valueHeuristicMatch(field, h, rows),
      )
      if (match) {
        result[field] = { column: match, confidence: 'low' }
        usedColumns.add(match)
      }
    }
  }

  return result
}

/** Extract a plain ColumnMapping from a MappingWithConfidence */
export function mappingFromGuesses(guesses: MappingWithConfidence): ColumnMapping {
  const m: ColumnMapping = {}
  for (const [field, guess] of Object.entries(guesses)) {
    if (guess) m[field] = guess.column
  }
  return m
}

// ─── Table type detection ─────────────────────────────────────────────────────

/**
 * Infer the most likely table type from an auto-detected mapping.
 * Collar is tested before interval because collars often contain a "depth"
 * column that could otherwise match the survey required set.
 */
export function detectTableType(mapping: ColumnMapping): TableType {
  const has = (f: string) => Boolean(mapping[f])
  if (has('hole_id') && has('x') && has('y') && has('z'))          return 'collar'
  if (has('hole_id') && has('depth') && has('dip') && has('azimuth')) return 'survey'
  if (has('hole_id') && has('from') && has('to'))                   return 'interval'
  return 'unknown'
}

/**
 * Backward-compatible wrapper — returns a plain ColumnMapping.
 * Uses value heuristics only when rows are provided.
 */
export function detectMapping(
  headers: string[],
  rows: Record<string, string>[] = [],
): ColumnMapping {
  return mappingFromGuesses(detectMappingWithConfidence(headers, rows))
}
