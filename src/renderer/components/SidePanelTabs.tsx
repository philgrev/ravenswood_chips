import { useAppStore } from '../state/store'
import { LayersPanel } from '../features/layers/LayersPanel'
import type { SidePanelTab } from '../models/types'

const TABS: { id: SidePanelTab; label: string; title: string }[] = [
  { id: 'layers', label: 'Layers', title: 'Colour and display settings' },
  { id: 'holes', label: 'Holes', title: 'Loaded holes list' },
  { id: 'import', label: 'Import', title: 'Manage data sources' },
]

/** Left side panel with tab switcher */
export function SidePanelTabs() {
  const activeTab = useAppStore((s) => s.activeSidePanelTab)
  const setTab = useAppStore((s) => s.setActiveSidePanelTab)

  return (
    <div className="flex flex-col h-full bg-surface-raised border-r border-surface-border overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-surface-border flex-shrink-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            title={tab.title}
            onClick={() => setTab(tab.id)}
            className={`flex-1 py-2 text-xs font-medium transition-colors ${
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
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {activeTab === 'layers' && <LayersPanel />}
        {activeTab === 'holes' && <HolesTabContent />}
        {activeTab === 'import' && <ImportTabContent />}
      </div>
    </div>
  )
}

function HolesTabContent() {
  const traces = useAppStore((s) => s.traces)
  const selection = useAppStore((s) => s.selection)
  const selectedIds = new Set(selection.map((k) => k.hole_id))

  if (traces.length === 0) {
    return <EmptyHint>No holes loaded yet.</EmptyHint>
  }

  return (
    <ul className="py-1">
      {traces.map((t) => (
        <li
          key={t.hole_id}
          className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
            selectedIds.has(t.hole_id)
              ? 'bg-accent-muted text-accent'
              : 'text-text-secondary hover:bg-surface-overlay'
          }`}
        >
          {t.hole_id}
        </li>
      ))}
    </ul>
  )
}

function ImportTabContent() {
  const setImportDialogOpen = useAppStore((s) => s.setImportDialogOpen)
  const rawTables = useAppStore((s) => s.rawTables)

  return (
    <div className="px-3 py-3 space-y-3">
      <button
        className="w-full px-3 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-medium rounded transition-colors"
        onClick={() => setImportDialogOpen(true)}
      >
        Import CSV Files…
      </button>

      {rawTables.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs text-text-muted font-semibold uppercase tracking-wider py-1">
            Loaded Files
          </p>
          {rawTables.map((t) => (
            <div
              key={t.id}
              className="px-2 py-1.5 rounded bg-surface-overlay text-xs"
            >
              <p className="text-text-primary font-medium">{t.label}</p>
              <p className="text-text-muted truncate">{t.filePath.split(/[/\\]/).pop()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return <p className="px-3 py-4 text-xs text-text-muted italic">{children}</p>
}
