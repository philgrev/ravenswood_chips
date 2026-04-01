import { useState, useEffect, useCallback } from 'react'
import Papa from 'papaparse'
import { useAppStore } from '../../state/store'
import { generateId } from '../../utils'
import {
  detectMappingWithConfidence,
  mappingFromGuesses,
  detectTableType,
  FIELD_DEFS,
  type MatchConfidence,
  type MappingWithConfidence,
} from './schema'
import { validateRawTable } from '../validation'
import { standardiseCollar, standardiseSurvey, standardiseInterval } from './standardise'
import { desurveyCombined } from '../desurvey'
import type { ColumnMapping, TableType, ValidationResult } from '../../models/types'

// ─── Internal types ────────────────────────────────────────────────────────────

interface FileEntry {
  id: string
  filePath: string
  fileName: string
  headers: string[]
  rawRows: Record<string, string>[]
  tableType: TableType
  mapping: ColumnMapping
  /** Auto-detection confidence per field. Absent = manually set by user. */
  confidence: Partial<Record<string, MatchConfidence>>
  validation: ValidationResult | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TABLE_TYPE_OPTIONS: { value: TableType; label: string }[] = [
  { value: 'collar',   label: 'Collar' },
  { value: 'survey',   label: 'Survey' },
  { value: 'interval', label: 'Interval (assay / lith / alt / chips …)' },
  { value: 'unknown',  label: '— Unknown —' },
]

function validationBadge(v: ValidationResult | null) {
  if (!v) return null
  const errors = v.messages.filter((m) => m.severity === 'error').length
  const warns  = v.messages.filter((m) => m.severity === 'warn').length
  if (errors > 0) return <span className="text-red-400 text-xs font-medium">{errors} error{errors > 1 ? 's' : ''}</span>
  if (warns > 0)  return <span className="text-yellow-400 text-xs font-medium">{warns} warning{warns > 1 ? 's' : ''}</span>
  return <span className="text-green-400 text-xs font-medium">OK</span>
}

async function parseFile(filePath: string): Promise<FileEntry | null> {
  const res = await window.api.readFile(filePath)
  if (!res.ok || !res.content) return null

  const parsed = Papa.parse<Record<string, string>>(res.content, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  })

  if (!parsed.meta.fields || parsed.meta.fields.length === 0) return null

  const headers = parsed.meta.fields
  const guesses = detectMappingWithConfidence(headers, parsed.data)
  const mapping = mappingFromGuesses(guesses)
  const tableType = detectTableType(mapping)
  const fileName = filePath.split(/[/\\]/).pop() ?? filePath

  // Extract confidence map (field → confidence level)
  const confidence: Partial<Record<string, MatchConfidence>> = {}
  for (const [field, guess] of Object.entries(guesses as MappingWithConfidence)) {
    if (guess) confidence[field] = guess.confidence
  }

  return {
    id: generateId(),
    filePath,
    fileName,
    headers,
    rawRows: parsed.data,
    tableType,
    mapping,
    confidence,
    validation: null,
  }
}

// ─── Main component ────────────────────────────────────────────────────────────

export function ImportDialog() {
  const isOpen            = useAppStore((s) => s.isImportDialogOpen)
  const setOpen           = useAppStore((s) => s.setImportDialogOpen)
  const addRawTable       = useAppStore((s) => s.addRawTable)
  const setCollars        = useAppStore((s) => s.setCollars)
  const setSurveys        = useAppStore((s) => s.setSurveys)
  const setTraces         = useAppStore((s) => s.setTraces)
  const addIntervalTable  = useAppStore((s) => s.addIntervalTable)
  const existingCollars   = useAppStore((s) => s.collars)
  const existingSurveys   = useAppStore((s) => s.surveys)

  const [entries, setEntries]       = useState<FileEntry[]>([])
  const [activeIdx, setActiveIdx]   = useState(0)
  const [isParsing, setIsParsing]   = useState(false)

  // Reset state when dialog opens
  useEffect(() => {
    if (isOpen) {
      setEntries([])
      setActiveIdx(0)
    }
  }, [isOpen])

  // Re-run validation whenever the active entry's type or mapping changes
  useEffect(() => {
    if (entries.length === 0) return
    const entry = entries[activeIdx]
    if (!entry) return

    const validation = validateRawTable({
      tableType: entry.tableType,
      mapping: entry.mapping,
      rows: entry.rawRows,
    })

    setEntries((prev) =>
      prev.map((e, i) => (i === activeIdx ? { ...e, validation } : e)),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, entries[activeIdx]?.tableType, JSON.stringify(entries[activeIdx]?.mapping)])

  // ── File picking ─────────────────────────────────────────────────────────────

  const handleBrowse = useCallback(async () => {
    const result = await window.api.openFiles()
    if (result.canceled || result.filePaths.length === 0) return

    setIsParsing(true)
    const newEntries: FileEntry[] = []
    for (const fp of result.filePaths) {
      const entry = await parseFile(fp)
      if (entry) newEntries.push(entry)
    }
    setIsParsing(false)

    if (newEntries.length === 0) return

    setEntries((prev) => {
      const combined = [...prev, ...newEntries]
      setActiveIdx(prev.length) // focus first new entry
      return combined
    })
  }, [])

  // ── Field updates ─────────────────────────────────────────────────────────────

  const updateTableType = (type: TableType) => {
    setEntries((prev) =>
      prev.map((e, i) => (i === activeIdx ? { ...e, tableType: type } : e)),
    )
  }

  const updateMapping = (field: string, col: string) => {
    setEntries((prev) =>
      prev.map((e, i) => {
        if (i !== activeIdx) return e
        // Remove confidence tag — this is now a manual mapping
        const { [field]: _removed, ...restConfidence } = e.confidence
        return {
          ...e,
          mapping: { ...e.mapping, [field]: col || undefined },
          confidence: restConfidence,
        }
      }),
    )
  }

  // ── Import ────────────────────────────────────────────────────────────────────

  const handleImport = () => {
    const importable = entries.filter((e) => e.validation?.ok)
    if (importable.length === 0) return

    const newCollars   = [...existingCollars]
    const newSurveys   = [...existingSurveys]

    for (const entry of importable) {
      const raw = {
        id: entry.id,
        label: entry.fileName.replace(/\.csv$/i, ''),
        filePath: entry.filePath,
        tableType: entry.tableType,
        rows: entry.rawRows,
        headers: entry.headers,
        mapping: entry.mapping,
        validationResult: entry.validation,
      }
      addRawTable(raw)

      if (entry.tableType === 'collar') {
        const rows = standardiseCollar(raw)
        const seen = new Set(newCollars.map((c) => c.hole_id.toLowerCase()))
        for (const r of rows) {
          if (!seen.has(r.hole_id.toLowerCase())) {
            newCollars.push(r)
            seen.add(r.hole_id.toLowerCase())
          }
        }
      } else if (entry.tableType === 'survey') {
        const rows = standardiseSurvey(raw)
        newSurveys.push(...rows)
      } else if (entry.tableType === 'interval') {
        const table = standardiseInterval(raw)
        addIntervalTable(table)
      }
    }

    setCollars(newCollars)
    setSurveys(newSurveys)

    // Re-run desurvey whenever collars exist (surveys may be empty — uses straight-hole fallback)
    if (newCollars.length > 0) {
      setTraces(desurveyCombined(newCollars, newSurveys))
    }

    setOpen(false)
  }

  // ─────────────────────────────────────────────────────────────────────────────

  if (!isOpen) return null

  const activeEntry = entries[activeIdx] ?? null
  const importableCount = entries.filter((e) => e.validation?.ok).length

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface-raised border border-surface-border rounded-lg shadow-2xl flex flex-col"
           style={{ width: 860, maxHeight: '90vh' }}>

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-surface-border flex-shrink-0">
          <h2 className="text-sm font-semibold text-text-primary">Import CSV Files</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={handleBrowse}
              disabled={isParsing}
              className="px-3 py-1.5 text-xs bg-surface-overlay hover:bg-surface-border text-text-secondary hover:text-text-primary rounded transition-colors disabled:opacity-50"
            >
              {isParsing ? 'Parsing…' : 'Browse…'}
            </button>
            <button
              className="text-text-muted hover:text-text-primary transition-colors"
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Body ───────────────────────────────────────────────────────────── */}
        {entries.length === 0 ? (
          <EmptyPicker isParsing={isParsing} onBrowse={handleBrowse} />
        ) : (
          <div className="flex flex-1 min-h-0 overflow-hidden">

            {/* File list */}
            <div className="w-48 flex-shrink-0 border-r border-surface-border overflow-y-auto py-2">
              {entries.map((entry, i) => (
                <button
                  key={entry.id}
                  onClick={() => setActiveIdx(i)}
                  className={`w-full text-left px-3 py-2 transition-colors ${
                    i === activeIdx
                      ? 'bg-accent-muted border-l-2 border-accent'
                      : 'hover:bg-surface-overlay border-l-2 border-transparent'
                  }`}
                >
                  <p className="text-xs font-medium text-text-primary truncate">{entry.fileName}</p>
                  <div className="mt-0.5">{validationBadge(entry.validation)}</div>
                </button>
              ))}
            </div>

            {/* Detail panel */}
            {activeEntry && (
              <div className="flex-1 min-w-0 overflow-y-auto">
                <DetailPanel
                  entry={activeEntry}
                  confidence={activeEntry.confidence}
                  onTypeChange={updateTableType}
                  onMappingChange={updateMapping}
                />
              </div>
            )}
          </div>
        )}

        {/* ── Footer ─────────────────────────────────────────────────────────── */}
        {entries.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-surface-border flex-shrink-0">
            <p className="text-xs text-text-muted">
              {importableCount} of {entries.length} file{entries.length !== 1 ? 's' : ''} ready to import
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs text-text-secondary hover:text-text-primary rounded transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={importableCount === 0}
                className="px-4 py-1.5 text-xs bg-accent hover:bg-accent-hover text-white rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Import {importableCount > 0 ? `${importableCount} File${importableCount !== 1 ? 's' : ''}` : ''}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Empty picker state ────────────────────────────────────────────────────────

function EmptyPicker({ isParsing, onBrowse }: { isParsing: boolean; onBrowse: () => void }) {
  return (
    <div className="px-8 py-12 flex flex-col items-center gap-5">
      <div className="border-2 border-dashed border-surface-border rounded-xl p-8 text-center w-full max-w-md">
        <p className="text-xs text-text-muted mb-4">Supported table types:</p>
        <div className="flex flex-wrap gap-2 justify-center mb-6">
          {['Collar', 'Survey', 'Assay', 'Lithology', 'Alteration', 'Chips'].map((t) => (
            <span key={t} className="px-2 py-0.5 bg-surface-overlay rounded text-xs text-text-secondary">{t}</span>
          ))}
        </div>
        <button
          disabled={isParsing}
          onClick={onBrowse}
          className="px-5 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-medium rounded transition-colors disabled:opacity-50"
        >
          {isParsing ? 'Parsing…' : 'Browse Files…'}
        </button>
      </div>
      <p className="text-xs text-text-muted">Column names are auto-detected. You can adjust mappings after selecting files.</p>
    </div>
  )
}

// ─── Detail panel ─────────────────────────────────────────────────────────────

interface DetailPanelProps {
  entry: FileEntry
  confidence: Partial<Record<string, MatchConfidence>>
  onTypeChange: (type: TableType) => void
  onMappingChange: (field: string, col: string) => void
}

function DetailPanel({ entry, confidence, onTypeChange, onMappingChange }: DetailPanelProps) {
  const fieldDefs = FIELD_DEFS[entry.tableType] ?? []

  return (
    <div className="p-5 space-y-5">

      {/* File info */}
      <div>
        <p className="text-xs text-text-muted mb-0.5">File</p>
        <p className="text-xs text-text-primary font-mono truncate">{entry.filePath}</p>
        <p className="text-xs text-text-muted mt-0.5">{entry.rawRows.length} rows · {entry.headers.length} columns</p>
      </div>

      {/* Table type */}
      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-1.5 uppercase tracking-wider">
          Table Type
        </label>
        <select
          value={entry.tableType}
          onChange={(e) => onTypeChange(e.target.value as TableType)}
          className="w-full bg-surface border border-surface-border rounded px-2 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent"
        >
          {TABLE_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Column mapping */}
      {fieldDefs.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wider">
            Column Mapping
          </p>
          <div className="rounded border border-surface-border overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-surface border-b border-surface-border">
                  <th className="text-left px-3 py-2 text-text-muted font-medium w-32">Field</th>
                  <th className="text-left px-3 py-2 text-text-muted font-medium">CSV Column</th>
                  <th className="px-3 py-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {fieldDefs.map((fd) => {
                  const mappedCol = entry.mapping[fd.field] ?? ''
                  const isMissing = fd.required && !mappedCol
                  const conf = mappedCol ? confidence[fd.field] : undefined
                  return (
                    <tr key={fd.field} className="border-b border-surface-border last:border-0">
                      <td className="px-3 py-2">
                        <span className="text-text-primary">{fd.label}</span>
                        {fd.required && <span className="ml-1 text-red-400">*</span>}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={mappedCol}
                          onChange={(e) => onMappingChange(fd.field, e.target.value)}
                          className={`w-full bg-surface border rounded px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-accent ${
                            isMissing ? 'border-red-500/50' : 'border-surface-border'
                          }`}
                        >
                          <option value="">(not mapped)</option>
                          {entry.headers.map((h) => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <ConfidenceBadge mapped={!!mappedCol} required={fd.required} confidence={conf} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Data preview */}
      <DataPreview entry={entry} />

      {/* Validation summary */}
      <ValidationSummary result={entry.validation} />
    </div>
  )
}

// ─── Confidence badge ─────────────────────────────────────────────────────────

interface ConfidenceBadgeProps {
  mapped: boolean
  required: boolean
  confidence: MatchConfidence | undefined
}

function ConfidenceBadge({ mapped, required, confidence }: ConfidenceBadgeProps) {
  if (!mapped) {
    return required
      ? <span className="text-red-400 text-xs">✗</span>
      : <span className="text-text-muted text-xs">–</span>
  }
  if (!confidence) {
    // Manually set by user
    return <span className="text-green-400 text-xs">✓</span>
  }
  const styles: Record<MatchConfidence, string> = {
    high:   'bg-green-900/40 text-green-400 border-green-800/50',
    medium: 'bg-yellow-900/40 text-yellow-400 border-yellow-800/50',
    low:    'bg-orange-900/40 text-orange-400 border-orange-800/50',
  }
  const labels: Record<MatchConfidence, string> = {
    high:   'auto',
    medium: '~auto',
    low:    '?auto',
  }
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded border text-[10px] font-medium ${styles[confidence]}`}>
      {labels[confidence]}
    </span>
  )
}

// ─── Data preview ─────────────────────────────────────────────────────────────

function DataPreview({ entry }: { entry: FileEntry }) {
  const PREVIEW_ROWS = 8
  const preview = entry.rawRows.slice(0, PREVIEW_ROWS)

  if (preview.length === 0) return null

  return (
    <div>
      <p className="text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wider">
        Data Preview <span className="normal-case font-normal text-text-muted">(first {PREVIEW_ROWS} rows)</span>
      </p>
      <div className="rounded border border-surface-border overflow-auto" style={{ maxHeight: 180 }}>
        <table className="text-xs w-full">
          <thead className="sticky top-0 bg-surface border-b border-surface-border">
            <tr>
              {entry.headers.map((h) => (
                <th key={h} className="text-left px-2 py-1.5 text-text-muted font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.map((row, i) => (
              <tr key={i} className="border-b border-surface-border last:border-0 hover:bg-surface-overlay">
                {entry.headers.map((h) => (
                  <td key={h} className="px-2 py-1 text-text-secondary whitespace-nowrap max-w-[120px] truncate">
                    {row[h] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Validation summary ───────────────────────────────────────────────────────

function ValidationSummary({ result }: { result: ValidationResult | null }) {
  if (!result) {
    return (
      <div className="flex items-center gap-2 text-xs text-text-muted italic">
        Validation pending…
      </div>
    )
  }

  const errors = result.messages.filter((m) => m.severity === 'error')
  const warns  = result.messages.filter((m) => m.severity === 'warn')

  return (
    <div>
      <p className="text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wider">
        Validation
      </p>

      {result.ok && errors.length === 0 && warns.length === 0 && (
        <p className="text-xs text-green-400">No issues found — ready to import.</p>
      )}

      {result.ok && warns.length > 0 && errors.length === 0 && (
        <p className="text-xs text-green-400 mb-2">Ready to import ({warns.length} warning{warns.length > 1 ? 's' : ''}).</p>
      )}

      {!result.ok && (
        <p className="text-xs text-red-400 mb-2">
          {errors.length} blocking error{errors.length > 1 ? 's' : ''} — fix the mapping or source data before importing.
        </p>
      )}

      {result.messages.length > 0 && (
        <div className="rounded border border-surface-border overflow-auto" style={{ maxHeight: 140 }}>
          {result.messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-2 px-3 py-1.5 text-xs border-b border-surface-border last:border-0 ${
                msg.severity === 'error'
                  ? 'bg-red-950/30 text-red-300'
                  : msg.severity === 'warn'
                  ? 'bg-yellow-950/30 text-yellow-300'
                  : 'text-text-secondary'
              }`}
            >
              <span className="flex-shrink-0 font-mono">
                {msg.severity === 'error' ? '✗' : msg.severity === 'warn' ? '!' : 'i'}
                {msg.row != null ? ` row ${msg.row}` : ''}
                {msg.field ? ` [${msg.field}]` : ''}
              </span>
              <span>{msg.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
