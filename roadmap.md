# Ravenswood Chips — Roadmap

## Milestone 1 — Foundation
- [x] Stack selection and justification
- [x] Electron + React + Three.js + Zustand scaffold
- [x] Dark mode Tailwind theme
- [x] Resizable panel layout (side + 3D + bottom)
- [x] Zustand store skeleton with all state shapes
- [x] Shared type definitions
- [x] File open stub (IPC bridge)
- [x] Placeholder 3D scene with grid + axes gizmo + orbit controls

## Milestone 2 — Import System (current)
- [x] PapaParse CSV loading
- [x] Schema auto-detection (fuzzy column alias matching)
- [x] Column mapping UI
- [x] Data preview table
- [x] Validation engine (errors + warnings)
- [x] Standardised RawTable → IntervalTable transform
- [x] Collar and Survey parsing

## Milestone 3 — Desurvey + 3D Basics
- [x] Minimum curvature desurvey algorithm
- [x] Straight-hole fallback
- [x] Trace line rendering (Three.js LineSegments)
- [x] Hole hover tooltip
- [x] Hole click selection
- [x] Trace vs interval view mode toggle
- [x] Camera fit to data

## Milestone 4 — Interval Rendering + Layers
- [ ] Thick line segment rendering (LineSegments2)
- [ ] Active table switching
- [ ] Field colouring (continuous + discrete)
- [ ] Colour ramp selection (viridis, plasma, etc.)
- [ ] Discrete palette editing
- [ ] Legend panel
- [ ] Missing value handling

## Milestone 5 — Plots + Table
- [ ] Scatter plot (Plotly.js)
- [ ] X/Y/colour/size field selectors
- [ ] Lasso / box selection on scatter
- [ ] TanStack table with all rows / selected rows
- [ ] Sort, filter, column visibility
- [ ] Copy selected rows
- [ ] Linked selection across 3D + scatter + table

## Milestone 6 — Details + Clipping + Project Save
- [ ] Details panel (selected hole/interval stats)
- [ ] X/Y/Z range clipping UI
- [ ] Project JSON save (file paths, mappings, settings, camera, selection)
- [ ] Project load and validation
- [ ] Relink dialog for moved files

## Milestone 7 — Polish
- [ ] Performance optimisation (geometry instancing, level of detail)
- [ ] UX cleanup and keyboard shortcuts
- [ ] Unit tests for desurvey + validation + import
- [ ] Electron packaging notes (Windows installer)
- [ ] User documentation
