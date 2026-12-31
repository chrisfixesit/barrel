import { Canvas } from '@react-three/fiber'
import { Edges, OrbitControls } from '@react-three/drei'
import { Component, useRef } from 'react'
import type { ReactNode } from 'react'
import { CanvasTexture, DoubleSide, SRGBColorSpace } from 'three'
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

type Props = {
  vessel: Vessel
  placed: Placement[]
  colourOf: (itemId: string) => string
  /** The letter a list line and its boxes share, so a box is never told apart by colour alone. */
  letterOf?: (itemId: string) => string
  inkOf?: (itemId: string) => string
}

const faces = new Map<string, CanvasTexture | null>()

/** One face of a box: its colour with its letter in the middle. Null where a canvas can't be drawn. */
function face(letter: string, fill: string, ink: string, w: number, h: number): CanvasTexture | null {
  const key = `${letter}|${fill}|${ink}|${Math.round(w)}|${Math.round(h)}`
  const made = faces.get(key)
  if (made !== undefined) return made
  const scale = Math.min(96 / Math.min(w, h), 512 / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(8, Math.round(w * scale))
  canvas.height = Math.max(8, Math.round(h * scale))
  const pen = canvas.getContext('2d')
  let texture: CanvasTexture | null = null
  if (pen) {
    pen.fillStyle = fill
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.fillStyle = ink
    pen.font = `800 ${Math.round(Math.min(canvas.width, canvas.height) * 0.62)}px Rubik, system-ui, sans-serif`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(letter, canvas.width / 2, canvas.height / 2 + canvas.height * 0.04)
    texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
  }
  faces.set(key, texture)
  return texture
}

const TURN = Math.PI / 4
type Turnable = { getAzimuthalAngle(): number; setAzimuthalAngle(angle: number): void; update(): void }

/** The packed barrel or box. Drag to turn it. Packing z is up; the scene's y is up. */
export default function PackView({ vessel, placed, colourOf, letterOf, inkOf }: Props) {
  const height = (vessel.shape === 'barrel' ? vessel.innerHeight : vessel.h) * M
  const across = (vessel.shape === 'barrel' ? vessel.innerDiameter : Math.max(vessel.w, vessel.d)) * M
  // A box's origin is a floor corner; centre it on the scene like the barrel.
  const [ox, oy] = vessel.shape === 'box' ? [vessel.w / 2, vessel.d / 2] : [0, 0]
  const distance = Math.max(height, across) * 2.6
  const controls = useRef<Turnable | null>(null)
  const turn = (by: number) => {
    const c = controls.current
    if (!c) return
    c.setAzimuthalAngle(c.getAzimuthalAngle() + by)
    c.update()
  }

  return (
    <Fallback>
      <div className="view-wrap">
        <div className="view" role="img" aria-label={`3D view of the packed ${vessel.name}. Each box carries the letter of its line on the list.`}>
          <Canvas camera={{ position: [distance * 0.72, height / 2 + distance * 0.42, distance * 0.72], fov: 24 }} dpr={[1, 2]}>
            <ambientLight intensity={1.5} />
            <directionalLight position={[2, 4, 3]} intensity={1.6} />
            <Shell vessel={vessel} />
            {placed.map((p) => {
              const fill = colourOf(p.itemId)
              const letter = letterOf?.(p.itemId)
              const ink = inkOf?.(p.itemId) ?? '#FFFFFF'
              // Box faces in three's order: the two ends, top and bottom, front and back.
              const sides = letter ? [face(letter, fill, ink, p.d, p.h), face(letter, fill, ink, p.w, p.d), face(letter, fill, ink, p.w, p.h)] : []
              const lettered = sides.length === 3 && sides.every(Boolean)
              return (
                <mesh key={`${p.itemId}-${p.unit}`} position={[(p.x - ox + p.w / 2) * M, (p.z + p.h / 2) * M, (p.y - oy + p.d / 2) * M]}>
                  <boxGeometry args={[p.w * M, p.h * M, p.d * M]} />
                  {lettered
                    ? [0, 1, 2, 3, 4, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} map={sides[Math.floor(i / 2)]} />)
                    : <meshStandardMaterial color={fill} />}
                  <Edges color="#2B1A12" />
                </mesh>
              )
            })}
            <OrbitControls ref={controls as never} target={[0, height / 2, 0]} enablePan={false} enableZoom={false} minDistance={distance * 0.5} maxDistance={distance * 1.8} />
          </Canvas>
        </div>
        <div className="view-turn">
          <p className="hint">Drag to turn it, or use the buttons.</p>
          <button type="button" className="button button-chip" onClick={() => turn(-TURN)}>Turn left</button>
          <button type="button" className="button button-chip" onClick={() => turn(TURN)}>Turn right</button>
        </div>
      </div>
    </Fallback>
  )
}
