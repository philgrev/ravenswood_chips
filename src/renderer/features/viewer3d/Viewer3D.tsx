import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { Scene } from './Scene'
import { useAppStore } from '../../state/store'

/** Root 3D viewer — owns the R3F Canvas */
export function Viewer3D() {
  const hasTraces = useAppStore((s) => s.traces.length > 0)

  return (
    <div className="relative w-full h-full bg-surface">
      <Canvas
        camera={{ position: [0, -500, 200], up: [0, 0, 1], fov: 45, near: 0.1, far: 100000 }}
        gl={{ antialias: true }}
        dpr={[1, 2]}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>

      {!hasTraces && <EmptyStateOverlay />}
    </div>
  )
}

function EmptyStateOverlay() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
      <div className="text-center space-y-3 opacity-30">
        <svg
          className="w-16 h-16 mx-auto text-text-secondary"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"
          />
        </svg>
        <p className="text-text-secondary text-sm font-medium">No data loaded</p>
        <p className="text-text-muted text-xs">
          File → Import CSV Files to get started
        </p>
      </div>
    </div>
  )
}
