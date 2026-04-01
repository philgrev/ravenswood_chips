import { useRef, useState, useEffect, useMemo } from 'react'
import {
  OrbitControls,
  Grid,
  GizmoHelper,
  GizmoViewport,
  Html,
  Line,
} from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { DrillTrace } from '../../models/types'
import { useAppStore, selectSelectedHoleIds } from '../../state/store'
import { IntervalLines } from './IntervalLines'

/**
 * Core Three.js scene.
 * Milestone 1: grid + axes gizmo.
 * Milestone 3: drill trace rendering, hover tooltip, click selection, camera fit.
 */
export function Scene() {
  const clearSelection = useAppStore((s) => s.clearSelection)
  const viewMode       = useAppStore((s) => s.viewMode)

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[100, 100, 200]} intensity={0.8} />

      {/* Background */}
      <color attach="background" args={['#0f1117']} />

      {/* Reference grid at Z=0 */}
      <Grid
        args={[1000, 1000]}
        cellSize={50}
        cellThickness={0.5}
        cellColor="#2a3240"
        sectionSize={200}
        sectionThickness={1}
        sectionColor="#3a4a5a"
        fadeDistance={2000}
        fadeStrength={1}
        followCamera={false}
        infiniteGrid={false}
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />

      {/* Origin marker */}
      <OriginMarker />

      {/* Drill traces — always visible as backbone */}
      <DrillTraces />

      {/* Interval colours — only in interval view mode */}
      {viewMode === 'interval' && <IntervalLines />}

      {/* Camera auto-fit + manual fit requests */}
      <CameraFitter />

      {/* Click on empty space to deselect */}
      <mesh
        renderOrder={-1}
        onClick={(e) => {
          e.stopPropagation()
          clearSelection()
        }}
      >
        <sphereGeometry args={[100000, 4, 2]} />
        <meshBasicMaterial visible={false} side={THREE.BackSide} />
      </mesh>

      {/* Camera controls — tuned for Google Maps-style feel:
           screenSpacePanning=false  → pan moves in the world horizontal plane,
                                       speed naturally scales with distance to target
           dampingFactor=0.18        → heavier damping for smooth, grounded deceleration
           panSpeed=0.15             → slow pan baseline (distance scaling does the rest) */}
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.18}
        screenSpacePanning={false}
        panSpeed={0.15}
        rotateSpeed={0.6}
        zoomSpeed={1.2}
        mouseButtons={{
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        }}
      />

      {/* Axes helper in corner */}
      <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
        <GizmoViewport
          axisColors={['#ff4060', '#40ff80', '#4080ff']}
          labelColor="#e6edf3"
        />
      </GizmoHelper>
    </>
  )
}

// ─── Drill traces ─────────────────────────────────────────────────────────────

interface TooltipState {
  id: string
  pos: THREE.Vector3
}

function DrillTraces() {
  const traces         = useAppStore((s) => s.traces)
  const selectedIds    = useAppStore(selectSelectedHoleIds)
  const setSelection   = useAppStore((s) => s.setSelection)
  const addToSelection = useAppStore((s) => s.addToSelection)

  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  if (traces.length === 0) return null

  const handleLineClick = (holeId: string, shiftKey: boolean) => {
    if (shiftKey) {
      addToSelection([{ hole_id: holeId }])
    } else {
      setSelection([{ hole_id: holeId }])
    }
  }

  return (
    <>
      {traces.map((trace) => (
        <TraceLine
          key={trace.hole_id}
          trace={trace}
          selected={selectedIds.has(trace.hole_id)}
          hovered={tooltip?.id === trace.hole_id}
          onHover={(pos) => setTooltip({ id: trace.hole_id, pos })}
          onUnhover={() =>
            setTooltip((prev) => (prev?.id === trace.hole_id ? null : prev))
          }
          onClick={handleLineClick}
        />
      ))}

      {tooltip && (
        <Html
          position={tooltip.pos.toArray() as [number, number, number]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'rgba(15, 17, 23, 0.92)',
              border: '1px solid #2a3240',
              borderRadius: 4,
              padding: '3px 8px',
              fontSize: 11,
              color: '#e6edf3',
              whiteSpace: 'nowrap',
              transform: 'translate(8px, -50%)',
            }}
          >
            {tooltip.id}
          </div>
        </Html>
      )}
    </>
  )
}

// ─── Individual trace line ────────────────────────────────────────────────────

interface TraceLineProps {
  trace: DrillTrace
  selected: boolean
  hovered: boolean
  onHover: (pos: THREE.Vector3) => void
  onUnhover: () => void
  onClick: (holeId: string, shiftKey: boolean) => void
}

function TraceLine({
  trace,
  selected,
  hovered,
  onHover,
  onUnhover,
  onClick,
}: TraceLineProps) {
  const points = useMemo<[number, number, number][]>(() => {
    const v = trace.vertices
    const pts: [number, number, number][] = []
    for (let i = 0; i < v.length; i += 3) {
      pts.push([v[i], v[i + 1], v[i + 2]])
    }
    return pts
  }, [trace.vertices])

  const color = selected ? '#4080ff' : hovered ? '#e6edf3' : '#7788aa'
  const width = selected ? 2 : 1

  return (
    <Line
      points={points}
      color={color}
      lineWidth={width}
      onClick={(e) => {
        e.stopPropagation()
        onClick(trace.hole_id, e.nativeEvent.shiftKey)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(e.point.clone())
      }}
      onPointerOut={onUnhover}
    />
  )
}

// ─── Camera fit ───────────────────────────────────────────────────────────────

function CameraFitter() {
  const traces         = useAppStore((s) => s.traces)
  const fitRequested   = useAppStore((s) => s.fitCameraRequested)
  const { camera, controls } = useThree()

  const didAutoFit = useRef(false)
  const prevFitReq = useRef(fitRequested)

  useEffect(() => {
    if (traces.length === 0) return

    const triggerAutoFit = !didAutoFit.current
    const triggerManual  = fitRequested !== prevFitReq.current

    if (triggerAutoFit || triggerManual) {
      fitCameraToTraces(camera as THREE.PerspectiveCamera, controls, traces)
      didAutoFit.current = true
    }

    prevFitReq.current = fitRequested
  }) // runs every render; guards inside prevent thrashing

  return null
}

function fitCameraToTraces(
  camera: THREE.PerspectiveCamera,
  controls: unknown,
  traces: DrillTrace[],
) {
  const bbox = new THREE.Box3()
  for (const t of traces) {
    const v = t.vertices
    for (let i = 0; i < v.length; i += 3) {
      bbox.expandByPoint(new THREE.Vector3(v[i], v[i + 1], v[i + 2]))
    }
  }
  if (bbox.isEmpty()) return

  const center = new THREE.Vector3()
  const size   = new THREE.Vector3()
  bbox.getCenter(center)
  bbox.getSize(size)

  const maxDim  = Math.max(size.x, size.y, size.z)
  const fovRad  = camera.fov * (Math.PI / 180)
  const fitDist = (maxDim / 2) / Math.tan(fovRad / 2)

  // Isometric-ish viewing angle: slightly east, south, and above
  camera.position.set(
    center.x + fitDist * 0.5,
    center.y - fitDist * 0.8,
    center.z + fitDist * 0.6,
  )
  camera.near = maxDim * 0.0005
  camera.far  = maxDim * 20
  camera.updateProjectionMatrix()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ctrl = controls as any
  if (ctrl && typeof ctrl.target?.copy === 'function') {
    ctrl.target.copy(center)
    ctrl.update()
  }
}

// ─── Origin marker ────────────────────────────────────────────────────────────

/** Small coloured axes marker at world origin */
function OriginMarker() {
  const ref = useRef<THREE.Group>(null)
  // Subtle pulse on first load to orient the user
  useFrame(({ clock }) => {
    if (ref.current) {
      const t = clock.getElapsedTime()
      ref.current.scale.setScalar(1 + Math.sin(t * 2) * 0.05)
    }
  })

  return (
    <group ref={ref}>
      {/* X — red */}
      <arrowHelper args={[new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), 30, 0xff4060, 4, 2]} />
      {/* Y — green */}
      <arrowHelper args={[new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), 30, 0x40ff80, 4, 2]} />
      {/* Z — blue */}
      <arrowHelper args={[new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0), 30, 0x4080ff, 4, 2]} />
    </group>
  )
}
