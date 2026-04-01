# Ravenswood Chips

A desktop application for geological drillhole data exploration and 3D visualisation.

## Features

- 3D drillhole trace and interval visualisation
- Multiple interval table support (assay, lithology, alteration, chips, etc.)
- Linked scatter plots, data tables, and 3D selection
- Flexible CSV import with schema auto-detection and column mapping
- Dark-mode scientific UI
- Project save/load

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+

### Install

```bash
npm install
```

### Run in development mode

```bash
npm run dev
```

### Build

```bash
npm run build
```

## Project Structure

```
src/
  main/         Electron main process
  preload/      IPC bridge
  renderer/     React application
    app/        Layout shell
    components/ Shared UI components
    features/   Domain features (import, viewer3d, plots, table, ...)
    models/     TypeScript types
    state/      Zustand store
    utils/      Helpers
docs/           Architecture and design docs
sample-data/    Example CSV files
tests/          Unit and integration tests
```

See [docs/architecture.md](docs/architecture.md) for the full architecture description.
See [docs/milestones.md](docs/milestones.md) for the milestone plan.

## License

MIT
