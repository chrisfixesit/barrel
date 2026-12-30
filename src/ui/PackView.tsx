import { Canvas } from '@react-three/fiber'
import { Edges, OrbitControls } from '@react-three/drei'
import { Component } from 'react'
import type { ReactNode } from 'react'
import { DoubleSide } from 'three'
import type { Placement, Vessel } from '../packing/types'

const M = 0.001 // millimetres to scene units

class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <p className="view-fallback">The 3D view isn't available on this device. The answer below is the same.</p>
    ) : (
      this.props.children
    )
  }
}

function Shell({ vessel }: { vessel: Vessel }) {
  if (vessel.shape === 'barrel') {
    const r = (vessel.innerDiameter / 2) * M
    const h = vessel.innerHeight * M
    return (
      <group>
        <mesh position={[0, h / 2, 0]}>
          <cylinderGeometry args={[r, r, h, 48, 1, true]} />
          <meshStandardMaterial color="#F3D9A4" transparent opacity={0.28} side={DoubleSide} depthWrite={false} />
        </mesh>
        {[0, h].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.006, 8, 64]} />
            <meshStandardMaterial color="#2B1A12" />
          </mesh>
        ))}
      </group>
    )
  }
  const [w, d, h] = [vessel.w * M, vessel.d * M, vessel.h * M]
  return (
    <mesh position={[0, h / 2, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color="#B98A4E" transparent opacity={0.1} side={DoubleSide} depthWrite={false} />
      <Edges color="#8A6233" />
    </mesh>
  )
}

type Props = { vessel: Vessel; placed: Placement[]; colourOf: (itemId: string) => string }

/** The packed barrel or box. Drag to turn it. Packing z is up; the scene's y is up. */
export default function PackView({ vessel, placed, colourOf }: Props) {
  const height = (vessel.shape === 'barrel' ? vessel.innerHeight : vessel.h) * M
  const across = (vessel.shape === 'barrel' ? vessel.innerDiameter : Math.max(vessel.w, vessel.d)) * M
  // A box's origin is a floor corner; centre it on the scene like the barrel.
  const [ox, oy] = vessel.shape === 'box' ? [vessel.w / 2, vessel.d / 2] : [0, 0]
  const distance = Math.max(height, across) * 2.6

  return (
    <Fallback>
      <div className="view" role="img" aria-label={`3D view of the packed ${vessel.name}. Drag to turn it.`}>
        <Canvas camera={{ position: [distance * 0.72, height / 2 + distance * 0.42, distance * 0.72], fov: 24 }} dpr={[1, 2]}>
          <ambientLight intensity={1.5} />
          <directionalLight position={[2, 4, 3]} intensity={1.6} />
          <Shell vessel={vessel} />
          {placed.map((p) => (
            <mesh key={`${p.itemId}-${p.unit}`} position={[(p.x - ox + p.w / 2) * M, (p.z + p.h / 2) * M, (p.y - oy + p.d / 2) * M]}>
              <boxGeometry args={[p.w * M, p.h * M, p.d * M]} />
              <meshStandardMaterial color={colourOf(p.itemId)} />
              <Edges color="#2B1A12" />
            </mesh>
          ))}
          <OrbitControls target={[0, height / 2, 0]} enablePan={false} minDistance={distance * 0.5} maxDistance={distance * 1.8} />
        </Canvas>
      </div>
    </Fallback>
  )
}
