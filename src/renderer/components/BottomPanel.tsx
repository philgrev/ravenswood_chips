import { useAppStore } from '../state/store'
import type { PanelTab } from '../models/types'

const TABS: { id: PanelTab; label: string }[] = [
  { id: 'scatter', label: 'Scatter Plot' },
  { id: 'table', label: 'Data Table' },
  { id: 'histogram', label: 'Histogram' },
]

/** Bottom panel — plots and table, with tab switcher */
export function BottomPanel() {
  const activeTab = useAppStore((s) => s.activePanelTab)
  const setTab = useAppStore((s) => s.setActivePanelTab)

  return (
    <div className="flex flex-col h-full bg-surface-raised border-t border-surface-border overflow-hidden">
      {/* Tab bar */}
      <div className="flex items-center border-b border-surface-border flex-shrink-0 px-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setTab(tab.id)}
            className={`px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'text-accent border-b-2 border-accent'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'scatter' && <ScatterPlaceholder />}
        {activeTab === 'table' && <TablePlaceholder />}
        {activeTab === 'histogram' && <HistogramPlaceholder />}
      </div>
    </div>
  )
}

function PlaceholderMessage({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-2 opacity-30">
      <span className="text-3xl">{icon}</span>
      <p className="text-sm font-medium text-text-secondary">{title}</p>
      <p className="text-xs text-text-muted">{desc}</p>
    </div>
  )
}

function ScatterPlaceholder() {
  return (
    <PlaceholderMessage
      icon="◈"
      title="Scatter Plot"
      desc="Available in Milestone 5 — load data first"
    />
  )
}

function TablePlaceholder() {
  return (
    <PlaceholderMessage
      icon="⊟"
      title="Data Table"
      desc="Available in Milestone 5 — load data first"
    />
  )
}

function HistogramPlaceholder() {
  return (
    <PlaceholderMessage
      icon="▦"
      title="Histogram"
      desc="Available in Milestone 5 — load data first"
    />
  )
}
