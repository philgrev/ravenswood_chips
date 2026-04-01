import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { useAppStore } from '../state/store'
import { Toolbar } from '../components/Toolbar'
import { StatusBar } from '../components/StatusBar'
import { SidePanelTabs } from '../components/SidePanelTabs'
import { BottomPanel } from '../components/BottomPanel'
import { Viewer3D } from '../features/viewer3d/Viewer3D'
import { ImportDialog } from '../features/import/ImportDialog'

/**
 * Main application layout:
 *
 *  ┌─────────────────────────────────────────┐
 *  │ Toolbar                                 │
 *  ├──────────┬──────────────────────────────┤
 *  │          │                              │
 *  │  Side    │        3D Viewer             │
 *  │  Panel   │                              │
 *  │          ├──────────────────────────────┤
 *  │          │   Bottom (plots / table)     │
 *  ├──────────┴──────────────────────────────┤
 *  │ Status Bar                              │
 *  └─────────────────────────────────────────┘
 */
export function AppLayout() {
  const isBottomPanelVisible = useAppStore((s) => s.isBottomPanelVisible)

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden">
      <Toolbar />

      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal" autoSaveId="main-horizontal">
          {/* Left side panel */}
          <Panel
            id="side"
            defaultSize={18}
            minSize={14}
            maxSize={30}
            className="min-w-0"
          >
            <SidePanelTabs />
          </Panel>

          <PanelResizeHandle className="w-1 bg-surface-border hover:bg-accent transition-colors cursor-col-resize" />

          {/* Right: 3D viewer + optional bottom panel */}
          <Panel id="main" defaultSize={82} minSize={50}>
            <PanelGroup direction="vertical" autoSaveId="main-vertical">
              {/* 3D viewer */}
              <Panel
                id="viewer"
                defaultSize={isBottomPanelVisible ? 65 : 100}
                minSize={30}
              >
                <Viewer3D />
              </Panel>

              {isBottomPanelVisible && (
                <>
                  <PanelResizeHandle className="h-1 bg-surface-border hover:bg-accent transition-colors cursor-row-resize" />

                  {/* Bottom panel */}
                  <Panel id="bottom" defaultSize={35} minSize={15} maxSize={60}>
                    <BottomPanel />
                  </Panel>
                </>
              )}
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>

      <StatusBar />

      {/* Modal dialogs */}
      <ImportDialog />
    </div>
  )
}
