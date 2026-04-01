import { useAppStore } from '../state/store'

/** Bottom status bar — selection counts, data stats */
export function StatusBar() {
  const selection = useAppStore((s) => s.selection)
  const traces = useAppStore((s) => s.traces)
  const intervalTables = useAppStore((s) => s.intervalTables)
  const activeId = useAppStore((s) => s.activeIntervalTableId)

  const activeTable = intervalTables.find((t) => t.id === activeId)
  const uniqueHoles = new Set(selection.map((k) => k.hole_id)).size

  return (
    <div className="flex items-center h-6 px-3 gap-4 bg-surface-raised border-t border-surface-border text-xs text-text-muted flex-shrink-0 font-mono">
      <StatusItem label="Holes" value={traces.length} />
      {activeTable && (
        <StatusItem label={activeTable.label} value={activeTable.rows.length} unit="rows" />
      )}
      {selection.length > 0 && (
        <StatusItem
          label="Selected"
          value={`${uniqueHoles} hole${uniqueHoles !== 1 ? 's' : ''}, ${selection.length} interval${selection.length !== 1 ? 's' : ''}`}
          highlight
        />
      )}
      <div className="flex-1" />
      <span className="text-text-muted">Ravenswood Chips v0.1.0</span>
    </div>
  )
}

interface StatusItemProps {
  label: string
  value: number | string
  unit?: string
  highlight?: boolean
}

function StatusItem({ label, value, unit, highlight }: StatusItemProps) {
  return (
    <span className={highlight ? 'text-accent' : undefined}>
      {label}: <span className="text-text-secondary">{value}{unit ? ` ${unit}` : ''}</span>
    </span>
  )
}
