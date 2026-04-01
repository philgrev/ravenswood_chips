import { useAppStore, selectActiveIntervalTable } from '../../state/store'

const RAMPS = ['viridis', 'plasma', 'magma', 'inferno'] as const

/**
 * Side panel — layers and field selection.
 * Milestone 4: active table, colour-by field, continuous/discrete mode, ramp selector.
 */
export function LayersPanel() {
  const intervalTables         = useAppStore((s) => s.intervalTables)
  const activeId               = useAppStore((s) => s.activeIntervalTableId)
  const activeTable            = useAppStore(selectActiveIntervalTable)
  const setActiveIntervalTable = useAppStore((s) => s.setActiveIntervalTable)
  const colourSettings         = useAppStore((s) => s.colourSettings)
  const setColourSettings      = useAppStore((s) => s.setColourSettings)

  const { activeField, mode, ramp } = colourSettings

  function handleFieldChange(field: string | null) {
    const updates: Parameters<typeof setColourSettings>[0] = { activeField: field }
    if (field && activeTable) {
      // Auto-select the appropriate mode for the field type
      if (activeTable.categoricalFields.includes(field)) {
        updates.mode = 'discrete'
      } else if (activeTable.numericFields.includes(field)) {
        updates.mode = 'continuous'
      }
    }
    setColourSettings(updates)
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <SectionHeader>Data Sources</SectionHeader>

      {intervalTables.length === 0 ? (
        <EmptyHint>No interval tables loaded yet.</EmptyHint>
      ) : (
        <ul className="px-2 py-1 space-y-0.5">
          {intervalTables.map((t) => (
            <li key={t.id}>
              <button
                className={`w-full text-left px-3 py-2 rounded text-xs transition-colors ${
                  t.id === activeId
                    ? 'bg-accent-muted text-accent font-medium'
                    : 'text-text-secondary hover:bg-surface-overlay'
                }`}
                onClick={() => setActiveIntervalTable(t.id)}
              >
                {t.label}
                <span className="ml-2 text-text-muted">({t.rows.length} rows)</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {activeTable && (
        <>
          <SectionHeader>Colour By</SectionHeader>
          <div className="px-3 py-2 space-y-3">

            {/* Field selector */}
            <select
              className="w-full bg-surface-raised border border-surface-border rounded px-2 py-1.5 text-xs text-text-primary focus:border-accent outline-none"
              value={activeField ?? ''}
              onChange={(e) => handleFieldChange(e.target.value || null)}
            >
              <option value="">— none —</option>
              {activeTable.numericFields.length > 0 && (
                <optgroup label="Numeric">
                  {activeTable.numericFields.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </optgroup>
              )}
              {activeTable.categoricalFields.length > 0 && (
                <optgroup label="Categorical">
                  {activeTable.categoricalFields.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </optgroup>
              )}
            </select>

            {/* Mode toggle — only shown when a field is active */}
            {activeField && (
              <div className="flex rounded overflow-hidden border border-surface-border text-xs">
                {(['continuous', 'discrete'] as const).map((m) => (
                  <button
                    key={m}
                    className={`flex-1 py-1.5 capitalize transition-colors ${
                      mode === m
                        ? 'bg-accent text-white font-medium'
                        : 'bg-surface-raised text-text-secondary hover:bg-surface-overlay'
                    }`}
                    onClick={() => setColourSettings({ mode: m })}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}

            {/* Ramp selector — only shown in continuous mode */}
            {activeField && mode === 'continuous' && (
              <div className="space-y-1.5">
                {RAMPS.map((r) => (
                  <button
                    key={r}
                    onClick={() => setColourSettings({ ramp: r })}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs transition-colors ${
                      ramp === r
                        ? 'ring-1 ring-accent bg-surface-overlay'
                        : 'hover:bg-surface-overlay'
                    }`}
                  >
                    <RampSwatch name={r} />
                    <span className="text-text-secondary capitalize">{r}</span>
                  </button>
                ))}
              </div>
            )}

          </div>
        </>
      )}
    </div>
  )
}

// ─── Ramp swatch ──────────────────────────────────────────────────────────────

const RAMP_GRADIENTS: Record<string, string> = {
  viridis: 'linear-gradient(to right, #440154, #3b528b, #21918c, #5ec962, #fde725)',
  plasma:  'linear-gradient(to right, #0d0887, #7e03a8, #cc4778, #f89441, #f0f921)',
  magma:   'linear-gradient(to right, #000004, #3b0f70, #8c2981, #de4968, #fecf92)',
  inferno: 'linear-gradient(to right, #000004, #420a68, #932667, #dd513a, #fca50a)',
}

function RampSwatch({ name }: { name: string }) {
  return (
    <div
      className="h-3 flex-1 rounded-sm"
      style={{ background: RAMP_GRADIENTS[name] ?? '#555' }}
    />
  )
}

// ─── Shared layout primitives ─────────────────────────────────────────────────

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-surface-border">
      {children}
    </div>
  )
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-3 py-4 text-xs text-text-muted italic">{children}</p>
  )
}
