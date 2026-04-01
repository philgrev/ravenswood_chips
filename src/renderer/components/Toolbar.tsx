import { useAppStore } from '../state/store'

/** Top toolbar — project name, dirty indicator, quick actions */
export function Toolbar() {
  const projectName          = useAppStore((s) => s.projectName)
  const isDirty              = useAppStore((s) => s.isDirty)
  const setImportDialogOpen  = useAppStore((s) => s.setImportDialogOpen)
  const isBottomPanelVisible = useAppStore((s) => s.isBottomPanelVisible)
  const setBottomPanelVisible = useAppStore((s) => s.setBottomPanelVisible)
  const viewMode             = useAppStore((s) => s.viewMode)
  const setViewMode          = useAppStore((s) => s.setViewMode)
  const requestFitCamera     = useAppStore((s) => s.requestFitCamera)
  const hasTraces            = useAppStore((s) => s.traces.length > 0)

  return (
    <div className="flex items-center h-10 px-3 gap-3 bg-surface-raised border-b border-surface-border flex-shrink-0">
      {/* App icon / name */}
      <div className="flex items-center gap-2">
        <DrillIcon />
        <span className="text-xs font-semibold text-text-primary tracking-wide">
          RAVENSWOOD CHIPS
        </span>
      </div>

      <div className="w-px h-5 bg-surface-border" />

      {/* Project name */}
      <span className="text-xs text-text-secondary">
        {projectName}
        {isDirty && (
          <span className="ml-1 text-accent" title="Unsaved changes">
            •
          </span>
        )}
      </span>

      {/* Spacer */}
      <div className="flex-1" />

      {/* View mode toggle — only visible once data is loaded */}
      {hasTraces && (
        <>
          <div className="flex items-center rounded overflow-hidden border border-surface-border text-xs">
            <button
              title="Show drill traces"
              onClick={() => setViewMode('trace')}
              className={`px-2.5 py-1 transition-colors ${
                viewMode === 'trace'
                  ? 'bg-accent-muted text-accent'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-overlay'
              }`}
            >
              Traces
            </button>
            <button
              title="Show coloured intervals"
              onClick={() => setViewMode('interval')}
              className={`px-2.5 py-1 border-l border-surface-border transition-colors ${
                viewMode === 'interval'
                  ? 'bg-accent-muted text-accent'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-overlay'
              }`}
            >
              Intervals
            </button>
          </div>

          <ToolbarButton
            title="Fit camera to data"
            onClick={requestFitCamera}
          >
            <FitIcon />
          </ToolbarButton>
        </>
      )}

      {/* Quick action buttons */}
      <ToolbarButton
        title="Import CSV files"
        onClick={() => setImportDialogOpen(true)}
      >
        <ImportIcon />
        <span className="text-xs">Import</span>
      </ToolbarButton>

      <ToolbarButton
        title={isBottomPanelVisible ? 'Hide plots/table' : 'Show plots/table'}
        onClick={() => setBottomPanelVisible(!isBottomPanelVisible)}
        active={isBottomPanelVisible}
      >
        <LayoutIcon />
      </ToolbarButton>
    </div>
  )
}

interface ToolbarButtonProps {
  title: string
  onClick: () => void
  active?: boolean
  children: React.ReactNode
}

function ToolbarButton({ title, onClick, active, children }: ToolbarButtonProps) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-colors ${
        active
          ? 'bg-accent-muted text-accent'
          : 'text-text-secondary hover:text-text-primary hover:bg-surface-overlay'
      }`}
    >
      {children}
    </button>
  )
}

function DrillIcon() {
  return (
    <svg className="w-4 h-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v13" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  )
}

function ImportIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
  )
}

function LayoutIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path strokeLinecap="round" d="M3 15h18" />
    </svg>
  )
}

function FitIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V5a1 1 0 011-1h3M4 16v3a1 1 0 001 1h3M16 4h3a1 1 0 011 1v3M16 20h3a1 1 0 001-1v-3" />
    </svg>
  )
}
