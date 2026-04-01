// ─── Raw import types ─────────────────────────────────────────────────────────

/** Mapping from a standardised field name to the actual CSV column name */
export type ColumnMapping = {
  hole_id?: string
  from?: string
  to?: string
  depth?: string
  x?: string
  y?: string
  z?: string
  dip?: string
  azimuth?: string
  [standardField: string]: string | undefined
}

/** Validation severity */
export type ValidationSeverity = 'error' | 'warn' | 'info'

export interface ValidationMessage {
  severity: ValidationSeverity
  row?: number
  field?: string
  message: string
}

export interface ValidationResult {
  ok: boolean             // false = blocking errors present
  messages: ValidationMessage[]
}

/** One loaded CSV source before standardisation */
export interface RawTable {
  id: string
  label: string
  filePath: string
  tableType: TableType
  rows: Record<string, string>[]
  headers: string[]
  mapping: ColumnMapping
  validationResult: ValidationResult | null
}

export type TableType =
  | 'collar'
  | 'survey'
  | 'interval'   // assay, lithology, alteration, chips, etc.
  | 'unknown'

// ─── Standardised domain types ────────────────────────────────────────────────

export interface CollarRow {
  hole_id: string
  x: number
  y: number
  z: number
  total_depth?: number
  [field: string]: unknown
}

export interface SurveyRow {
  hole_id: string
  depth: number
  dip: number
  azimuth: number
}

/** Standardised interval row — all interval tables normalise to this shape */
export interface IntervalRow {
  hole_id: string
  from: number
  to: number
  [field: string]: unknown
}

/** An interval table after mapping and validation */
export interface IntervalTable {
  id: string
  label: string
  sourceId: string        // → RawTable.id
  rows: IntervalRow[]
  numericFields: string[]
  categoricalFields: string[]
}

// ─── Desurvey / geometry ──────────────────────────────────────────────────────

export interface DrillTrace {
  hole_id: string
  /** Flat array of [x,y,z] vertex positions along the trace */
  vertices: Float32Array
  /** Total measured depth at each vertex */
  depths: Float32Array
}

// ─── Layer / colouring ────────────────────────────────────────────────────────

export type ColourMode = 'continuous' | 'discrete'

export interface ColourSettings {
  activeTableId: string | null
  activeField: string | null
  mode: ColourMode
  ramp: string            // named colour ramp e.g. 'viridis', 'plasma'
  palette: string[]       // for discrete mode
  missingColour: string
}

// ─── Selection model ──────────────────────────────────────────────────────────

/** A unique key identifying one or more intervals or a full hole */
export interface SelectionKey {
  hole_id: string
  from?: number
  to?: number
  source_table?: string
}

// ─── Camera ───────────────────────────────────────────────────────────────────

export interface CameraState {
  position: [number, number, number]
  target: [number, number, number]
}

// ─── Filters / clipping ───────────────────────────────────────────────────────

export interface ClipRange {
  min: number | null
  max: number | null
}

export interface ClipState {
  x: ClipRange
  y: ClipRange
  z: ClipRange
}

// ─── Plot settings ────────────────────────────────────────────────────────────

export interface PlotSettings {
  xField: string | null
  yField: string | null
  colourField: string | null
  sizeField: string | null
}

// ─── Project file (persisted as JSON) ─────────────────────────────────────────

export interface ProjectFile {
  version: number
  name: string
  savedAt: string          // ISO timestamp
  tables: Array<{
    id: string
    label: string
    filePath: string
    tableType: TableType
    mapping: ColumnMapping
  }>
  activeIntervalTableId: string | null
  colourSettings: ColourSettings
  camera: CameraState
  selection: SelectionKey[]
  clip: ClipState
  plotSettings: PlotSettings
}

// ─── UI state ─────────────────────────────────────────────────────────────────

export type PanelTab = 'scatter' | 'table' | 'histogram'
export type SidePanelTab = 'layers' | 'holes' | 'import'
