import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type {
  RawTable,
  IntervalTable,
  CollarRow,
  SurveyRow,
  DrillTrace,
  ColourSettings,
  SelectionKey,
  CameraState,
  ClipState,
  PlotSettings,
  PanelTab,
  SidePanelTab,
} from '../models/types'

// ─── Default values ───────────────────────────────────────────────────────────

const defaultColourSettings: ColourSettings = {
  activeTableId: null,
  activeField: null,
  mode: 'continuous',
  ramp: 'viridis',
  palette: [],
  missingColour: '#333333',
}

const defaultCamera: CameraState = {
  position: [0, -500, 200],
  target: [0, 0, 0],
}

const defaultClip: ClipState = {
  x: { min: null, max: null },
  y: { min: null, max: null },
  z: { min: null, max: null },
}

const defaultPlotSettings: PlotSettings = {
  xField: null,
  yField: null,
  colourField: null,
  sizeField: null,
}

// ─── Store shape ──────────────────────────────────────────────────────────────

export interface AppState {
  // Project meta
  projectPath: string | null
  projectName: string
  isDirty: boolean

  // Loaded raw tables (pre-standardisation)
  rawTables: RawTable[]

  // Standardised domain data
  collars: CollarRow[]
  surveys: SurveyRow[]
  intervalTables: IntervalTable[]
  traces: DrillTrace[]

  // Active data source
  activeIntervalTableId: string | null

  // Colouring
  colourSettings: ColourSettings

  // Selection (shared across all views)
  selection: SelectionKey[]

  // Camera
  camera: CameraState

  // Clipping
  clip: ClipState

  // Plot settings
  plotSettings: PlotSettings

  // UI state
  activePanelTab: PanelTab
  activeSidePanelTab: SidePanelTab
  isImportDialogOpen: boolean
  isBottomPanelVisible: boolean
  viewMode: 'trace' | 'interval'
  fitCameraRequested: number

  // Actions ─────────────────────────────────────────────────────────────────

  setProjectPath: (path: string | null) => void
  setProjectName: (name: string) => void
  markDirty: () => void
  markClean: () => void

  addRawTable: (table: RawTable) => void
  removeRawTable: (id: string) => void
  updateRawTable: (id: string, updates: Partial<RawTable>) => void

  setCollars: (collars: CollarRow[]) => void
  setSurveys: (surveys: SurveyRow[]) => void
  addIntervalTable: (table: IntervalTable) => void
  removeIntervalTable: (id: string) => void
  setTraces: (traces: DrillTrace[]) => void

  setActiveIntervalTable: (id: string | null) => void
  setColourSettings: (settings: Partial<ColourSettings>) => void

  setSelection: (keys: SelectionKey[]) => void
  addToSelection: (keys: SelectionKey[]) => void
  clearSelection: () => void

  setCamera: (camera: Partial<CameraState>) => void
  setClip: (clip: Partial<ClipState>) => void
  setPlotSettings: (settings: Partial<PlotSettings>) => void

  setActivePanelTab: (tab: PanelTab) => void
  setActiveSidePanelTab: (tab: SidePanelTab) => void
  setImportDialogOpen: (open: boolean) => void
  setBottomPanelVisible: (visible: boolean) => void
  setViewMode: (mode: 'trace' | 'interval') => void
  requestFitCamera: () => void

  resetProject: () => void
}

// ─── Store implementation ─────────────────────────────────────────────────────

export const useAppStore = create<AppState>()(
  subscribeWithSelector((set) => ({
    // Initial state
    projectPath: null,
    projectName: 'Untitled Project',
    isDirty: false,

    rawTables: [],
    collars: [],
    surveys: [],
    intervalTables: [],
    traces: [],

    activeIntervalTableId: null,
    colourSettings: defaultColourSettings,
    selection: [],
    camera: defaultCamera,
    clip: defaultClip,
    plotSettings: defaultPlotSettings,

    activePanelTab: 'table',
    activeSidePanelTab: 'layers',
    isImportDialogOpen: false,
    isBottomPanelVisible: true,
    viewMode: 'trace',
    fitCameraRequested: 0,

    // Actions
    setProjectPath: (path) => set({ projectPath: path }),
    setProjectName: (name) => set({ projectName: name }),
    markDirty: () => set({ isDirty: true }),
    markClean: () => set({ isDirty: false }),

    addRawTable: (table) =>
      set((s) => ({ rawTables: [...s.rawTables, table], isDirty: true })),
    removeRawTable: (id) =>
      set((s) => ({ rawTables: s.rawTables.filter((t) => t.id !== id), isDirty: true })),
    updateRawTable: (id, updates) =>
      set((s) => ({
        rawTables: s.rawTables.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        isDirty: true,
      })),

    setCollars: (collars) => set({ collars, isDirty: true }),
    setSurveys: (surveys) => set({ surveys, isDirty: true }),
    addIntervalTable: (table) =>
      set((s) => ({
        intervalTables: [...s.intervalTables, table],
        activeIntervalTableId: s.activeIntervalTableId ?? table.id,
        isDirty: true,
      })),
    removeIntervalTable: (id) =>
      set((s) => {
        const tables = s.intervalTables.filter((t) => t.id !== id)
        return {
          intervalTables: tables,
          activeIntervalTableId:
            s.activeIntervalTableId === id ? (tables[0]?.id ?? null) : s.activeIntervalTableId,
          isDirty: true,
        }
      }),
    setTraces: (traces) => set({ traces }),

    setActiveIntervalTable: (id) => set({ activeIntervalTableId: id, isDirty: true }),
    setColourSettings: (settings) =>
      set((s) => ({ colourSettings: { ...s.colourSettings, ...settings }, isDirty: true })),

    setSelection: (keys) => set({ selection: keys }),
    addToSelection: (keys) =>
      set((s) => {
        // Deduplicate by hole_id+from+to+source
        const existing = new Set(s.selection.map(selectionKeyToString))
        const newKeys = keys.filter((k) => !existing.has(selectionKeyToString(k)))
        return { selection: [...s.selection, ...newKeys] }
      }),
    clearSelection: () => set({ selection: [] }),

    setCamera: (camera) => set((s) => ({ camera: { ...s.camera, ...camera } })),
    setClip: (clip) =>
      set((s) => ({ clip: { ...s.clip, ...clip }, isDirty: true })),
    setPlotSettings: (settings) =>
      set((s) => ({ plotSettings: { ...s.plotSettings, ...settings }, isDirty: true })),

    setActivePanelTab: (tab) => set({ activePanelTab: tab }),
    setActiveSidePanelTab: (tab) => set({ activeSidePanelTab: tab }),
    setImportDialogOpen: (open) => set({ isImportDialogOpen: open }),
    setBottomPanelVisible: (visible) => set({ isBottomPanelVisible: visible }),
    setViewMode: (mode) => set({ viewMode: mode }),
    requestFitCamera: () => set((s) => ({ fitCameraRequested: s.fitCameraRequested + 1 })),

    resetProject: () =>
      set({
        projectPath: null,
        projectName: 'Untitled Project',
        isDirty: false,
        rawTables: [],
        collars: [],
        surveys: [],
        intervalTables: [],
        traces: [],
        activeIntervalTableId: null,
        colourSettings: defaultColourSettings,
        selection: [],
        camera: defaultCamera,
        clip: defaultClip,
        plotSettings: defaultPlotSettings,
      }),
  })),
)

// ─── Helpers ──────────────────────────────────────────────────────────────────

function selectionKeyToString(k: SelectionKey): string {
  return `${k.hole_id}|${k.from ?? ''}|${k.to ?? ''}|${k.source_table ?? ''}`
}

/** Selector: get the currently active interval table */
export function selectActiveIntervalTable(state: AppState): IntervalTable | null {
  return (
    state.intervalTables.find((t) => t.id === state.activeIntervalTableId) ?? null
  )
}

/** Selector: get selected hole_ids as a Set for fast lookup */
export function selectSelectedHoleIds(state: AppState): Set<string> {
  return new Set(state.selection.map((k) => k.hole_id))
}
