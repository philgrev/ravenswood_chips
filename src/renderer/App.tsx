import { useEffect } from 'react'
import { AppLayout } from './app/AppLayout'
import { useAppStore } from './state/store'

/** Root app component — mounts layout and wires up menu IPC events */
export default function App() {
  const setImportDialogOpen = useAppStore((s) => s.setImportDialogOpen)
  const resetProject = useAppStore((s) => s.resetProject)

  useEffect(() => {
    // Listen for menu events sent from the Electron main process
    const cleanups = [
      window.api.onMenuEvent('menu:importCSV', () => setImportDialogOpen(true)),
      window.api.onMenuEvent('menu:newProject', () => {
        if (confirm('Start a new project? Unsaved changes will be lost.')) {
          resetProject()
        }
      }),
      window.api.onMenuEvent('menu:openProject', () => {
        // TODO (Milestone 6): project load flow
        console.log('Open project — coming in Milestone 6')
      }),
      window.api.onMenuEvent('menu:saveProject', () => {
        // TODO (Milestone 6): project save flow
        console.log('Save project — coming in Milestone 6')
      }),
    ]

    return () => {
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [setImportDialogOpen, resetProject])

  return <AppLayout />
}
