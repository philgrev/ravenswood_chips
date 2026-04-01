# Architecture

## Stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 31 |
| Build | electron-vite + Vite 5 |
| UI | React 18 + TypeScript |
| 3D | Three.js via @react-three/fiber + @react-three/drei |
| State | Zustand 4 with subscribeWithSelector |
| Layout | react-resizable-panels |
| CSV parsing | PapaParse |
| Plots | Plotly.js (react-plotly.js) |
| Tables | TanStack Table v8 |
| Styling | Tailwind CSS (dark mode via `class`) |

## Process Architecture

```
Electron Main Process (Node.js)
  - Window management
  - Native menus
  - File dialogs (dialog.showOpenDialog, etc.)
  - File system access (fs/promises)
  - IPC handlers

Electron Preload (contextBridge)
  - Exposes window.api to renderer
  - Safe IPC bridge — no direct Node access in renderer

React Renderer
  - Full application UI
  - All state managed in Zustand
  - No direct Node/fs access — always via window.api
```

## State Architecture

One Zustand store (`useAppStore`) with `subscribeWithSelector` middleware.

Conceptual slices within the single store:
- **Project** — path, name, dirty flag
- **Data** — rawTables, collars, surveys, intervalTables, traces
- **Layer** — activeIntervalTableId, colourSettings
- **Selection** — array of SelectionKey (hole_id, from, to, source_table)
- **UI** — active tabs, dialog visibility, panel visibility

Selection is deliberately kept as a flat array of `SelectionKey`. All views
subscribe to the same selection and render accordingly. No complex synchronisation.

## Feature Modules

Each feature in `src/renderer/features/` owns its own components and logic:

- **import** — CSV loading, schema detection, mapping UI, validation
- **validation** — validation rules, error/warning messages
- **desurvey** — collar+survey → 3D trace computation
- **viewer3d** — Three.js canvas, scene, camera, interaction
- **plots** — Plotly scatter/histogram, linked to selection
- **table** — TanStack data table, linked to selection
- **details** — stats panel for selected intervals
- **layers** — field picker, colour ramp, legend
- **project** — save/load project JSON

## Data Flow

```
CSV files
  → PapaParse (raw rows)
  → RawTable (stored in state)
  → schema detection + user mapping
  → validation
  → standardised IntervalTable / CollarRow[] / SurveyRow[]
  → desurvey → DrillTrace[] (geometry vertices)
  → Three.js scene (lines, segments)
  → Plotly (interval values)
  → TanStack table (interval rows)
```

## Selection Model

```ts
interface SelectionKey {
  hole_id: string
  from?: number
  to?: number
  source_table?: string
}
```

- Full hole: only `hole_id` present
- Single interval: all four fields
- All views check `selection` from the store and highlight/filter accordingly
- Selection changes always replace the full array (or use `addToSelection`)
```
