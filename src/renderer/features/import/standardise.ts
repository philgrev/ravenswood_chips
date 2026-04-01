import type {
  RawTable,
  CollarRow,
  SurveyRow,
  IntervalTable,
  IntervalRow,
} from '../../models/types'
import { toNumberOrNull, generateId } from '../../utils'

// ─── Collar ────────────────────────────────────────────────────────────────────

/**
 * Convert a validated collar RawTable into canonical CollarRow records.
 * Rows that are missing any required field are silently skipped (validation
 * should have already flagged them).
 */
export function standardiseCollar(raw: RawTable): CollarRow[] {
  const { mapping, rows } = raw
  const result: CollarRow[] = []
  const standardCols = new Set(Object.values(mapping).filter(Boolean) as string[])

  for (const row of rows) {
    const hole_id = row[mapping.hole_id!]?.trim()
    const x = toNumberOrNull(row[mapping.x!])
    const y = toNumberOrNull(row[mapping.y!])
    const z = toNumberOrNull(row[mapping.z!])

    if (!hole_id || x === null || y === null || z === null) continue

    const collar: CollarRow = { hole_id, x, y, z }

    if (mapping.depth) {
      const d = toNumberOrNull(row[mapping.depth])
      if (d !== null) collar.total_depth = d
    }

    // Preserve any extra columns verbatim (e.g. project, mine area)
    for (const [col, val] of Object.entries(row)) {
      if (!standardCols.has(col)) collar[col] = val
    }

    result.push(collar)
  }

  return result
}

// ─── Survey ────────────────────────────────────────────────────────────────────

/**
 * Convert a validated survey RawTable into canonical SurveyRow records.
 */
export function standardiseSurvey(raw: RawTable): SurveyRow[] {
  const { mapping, rows } = raw
  const result: SurveyRow[] = []

  for (const row of rows) {
    const hole_id = row[mapping.hole_id!]?.trim()
    const depth   = toNumberOrNull(row[mapping.depth!])
    const dip     = toNumberOrNull(row[mapping.dip!])
    const azimuth = toNumberOrNull(row[mapping.azimuth!])

    if (!hole_id || depth === null || dip === null || azimuth === null) continue

    result.push({ hole_id, depth, dip, azimuth })
  }

  return result
}

// ─── Interval ──────────────────────────────────────────────────────────────────

/**
 * Convert a validated interval RawTable into a canonical IntervalTable.
 *
 * Extra columns (beyond hole_id / from / to) are included in each row.
 * Field classification (numeric vs categorical) uses a simple heuristic:
 * if ≥ 80% of non-empty values in a column parse as a number, the column is
 * treated as numeric.
 */
export function standardiseInterval(raw: RawTable): IntervalTable {
  const { mapping, rows, label, id } = raw
  const standardCols = new Set(Object.values(mapping).filter(Boolean) as string[])

  // Extra columns that are not part of the standard mapping
  const extraCols = raw.headers.filter((h) => !standardCols.has(h))

  // Classify extra columns
  const numericFields: string[] = []
  const categoricalFields: string[] = []

  for (const col of extraCols) {
    const vals = rows.map((r) => r[col]).filter((v) => v !== undefined && v.trim() !== '')
    if (vals.length === 0) {
      categoricalFields.push(col)
      continue
    }
    const numCount = vals.filter((v) => toNumberOrNull(v) !== null).length
    if (numCount / vals.length >= 0.8) {
      numericFields.push(col)
    } else {
      categoricalFields.push(col)
    }
  }

  const intervalRows: IntervalRow[] = []

  for (const row of rows) {
    const hole_id = row[mapping.hole_id!]?.trim()
    const from    = toNumberOrNull(row[mapping.from!])
    const to      = toNumberOrNull(row[mapping.to!])

    if (!hole_id || from === null || to === null) continue

    const interval: IntervalRow = { hole_id, from, to }

    for (const col of extraCols) {
      if (numericFields.includes(col)) {
        interval[col] = toNumberOrNull(row[col])
      } else {
        interval[col] = row[col] ?? null
      }
    }

    intervalRows.push(interval)
  }

  return {
    id: generateId(),
    label,
    sourceId: id,
    rows: intervalRows,
    numericFields,
    categoricalFields,
  }
}
