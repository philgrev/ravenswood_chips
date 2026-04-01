import type { RawTable, ValidationResult, ValidationMessage } from '../../models/types'
import { toNumberOrNull } from '../../utils'
import { REQUIRED_FIELDS } from '../import/schema'

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Run all validation checks for a raw table and return a ValidationResult.
 * Runs structural checks first (are required fields mapped?) then row-level
 * checks appropriate to the table type.
 */
export function validateRawTable(raw: Pick<RawTable, 'tableType' | 'mapping' | 'rows'>): ValidationResult {
  const messages: ValidationMessage[] = []
  const { tableType, mapping, rows } = raw

  if (tableType === 'unknown') {
    messages.push({
      severity: 'error',
      message: 'Table type is unknown — select a type and map required columns.',
    })
    return { ok: false, messages }
  }

  // ── Structural: required fields must be mapped ─────────────────────────────
  const required = REQUIRED_FIELDS[tableType] ?? []
  for (const field of required) {
    if (!mapping[field]) {
      messages.push({
        severity: 'error',
        field,
        message: `Required field "${field}" is not mapped to any column.`,
      })
    }
  }

  if (messages.some((m) => m.severity === 'error')) {
    return { ok: false, messages }
  }

  // ── Row-level checks ───────────────────────────────────────────────────────
  if (tableType === 'collar') validateCollarRows(rows, mapping, messages)
  else if (tableType === 'survey') validateSurveyRows(rows, mapping, messages)
  else if (tableType === 'interval') validateIntervalRows(rows, mapping, messages)

  const ok = !messages.some((m) => m.severity === 'error')
  return { ok, messages }
}

// ─── Per-type validators ──────────────────────────────────────────────────────

function validateCollarRows(
  rows: Record<string, string>[],
  mapping: Record<string, string | undefined>,
  messages: ValidationMessage[],
) {
  const seenIds = new Set<string>()
  const MAX_ERRORS = 20 // avoid flooding the UI on malformed files

  for (let i = 0; i < rows.length && messages.filter(m => m.severity === 'error').length < MAX_ERRORS; i++) {
    const row = rows[i]
    const rowNum = i + 2 // 1-based, +1 for header

    const id = row[mapping.hole_id!]?.trim()
    if (!id) {
      messages.push({ severity: 'warn', row: rowNum, field: 'hole_id', message: 'Missing hole ID — row will be skipped' })
      continue
    }
    if (seenIds.has(id.toLowerCase())) {
      messages.push({ severity: 'error', row: rowNum, field: 'hole_id', message: `Duplicate hole ID: "${id}"` })
    }
    seenIds.add(id.toLowerCase())

    for (const f of ['x', 'y', 'z']) {
      const col = mapping[f]!
      const val = row[col]
      if (toNumberOrNull(val) === null) {
        messages.push({ severity: 'error', row: rowNum, field: f, message: `"${f}" is not a number: "${val ?? ''}"` })
      }
    }

    if (mapping.depth) {
      const d = toNumberOrNull(row[mapping.depth])
      if (d !== null && d <= 0) {
        messages.push({ severity: 'warn', row: rowNum, field: 'depth', message: `Total depth is ≤ 0 (${d})` })
      }
    }
  }

  if (rows.length === 0) {
    messages.push({ severity: 'warn', message: 'File contains no data rows.' })
  }
}

function validateSurveyRows(
  rows: Record<string, string>[],
  mapping: Record<string, string | undefined>,
  messages: ValidationMessage[],
) {
  const MAX_ERRORS = 20

  for (let i = 0; i < rows.length && messages.filter(m => m.severity === 'error').length < MAX_ERRORS; i++) {
    const row = rows[i]
    const rowNum = i + 2

    const id = row[mapping.hole_id!]?.trim()
    if (!id) {
      messages.push({ severity: 'warn', row: rowNum, field: 'hole_id', message: 'Missing hole ID — row will be skipped' })
      continue
    }

    const depth = toNumberOrNull(row[mapping.depth!])
    if (depth === null) {
      messages.push({ severity: 'error', row: rowNum, field: 'depth', message: `Depth is not a number: "${row[mapping.depth!] ?? ''}"` })
    } else if (depth < 0) {
      messages.push({ severity: 'warn', row: rowNum, field: 'depth', message: `Negative depth: ${depth}` })
    }

    const dip = toNumberOrNull(row[mapping.dip!])
    if (dip === null) {
      messages.push({ severity: 'error', row: rowNum, field: 'dip', message: `Dip is not a number: "${row[mapping.dip!] ?? ''}"` })
    }

    const azi = toNumberOrNull(row[mapping.azimuth!])
    if (azi === null) {
      messages.push({ severity: 'error', row: rowNum, field: 'azimuth', message: `Azimuth is not a number: "${row[mapping.azimuth!] ?? ''}"` })
    }
  }

  if (rows.length === 0) {
    messages.push({ severity: 'warn', message: 'File contains no data rows.' })
  }
}

function validateIntervalRows(
  rows: Record<string, string>[],
  mapping: Record<string, string | undefined>,
  messages: ValidationMessage[],
) {
  const MAX_ERRORS = 20

  for (let i = 0; i < rows.length && messages.filter(m => m.severity === 'error').length < MAX_ERRORS; i++) {
    const row = rows[i]
    const rowNum = i + 2

    const id = row[mapping.hole_id!]?.trim()
    if (!id) {
      messages.push({ severity: 'warn', row: rowNum, field: 'hole_id', message: 'Missing hole ID — row will be skipped' })
      continue
    }

    const from = toNumberOrNull(row[mapping.from!])
    const to   = toNumberOrNull(row[mapping.to!])

    if (from === null) {
      messages.push({ severity: 'error', row: rowNum, field: 'from', message: `"from" is not a number: "${row[mapping.from!] ?? ''}"` })
    }
    if (to === null) {
      messages.push({ severity: 'error', row: rowNum, field: 'to', message: `"to" is not a number: "${row[mapping.to!] ?? ''}"` })
    }
    if (from !== null && to !== null && from >= to) {
      messages.push({ severity: 'warn', row: rowNum, message: `from (${from}) ≥ to (${to})` })
    }
  }

  if (rows.length === 0) {
    messages.push({ severity: 'warn', message: 'File contains no data rows.' })
  }
}
