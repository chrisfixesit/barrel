import { Canvas, useFrame } from '@react-three/fiber'
import { Edges, OrbitControls } from '@react-three/drei'
import { Component, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CanvasTexture, DoubleSide, MathUtils, SRGBColorSpace, Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import type { Placement, Vessel } from '../packing/types'
import { spinStep, useSpin } from './useSpin'
import { ViewControls } from './ViewControls'
import { CLOSEST, FARTHEST, zoomDistance, zoomTo } from './zoom'

const M = 0.001 // millimetres to scene units

class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <p className="view-fallback">The 3D view isn't available on this device. The answer is the same without it.</p>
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
          <meshStandardMaterial color="#5B82F0" transparent opacity={0.14} side={DoubleSide} depthWrite={false} />
        </mesh>
        {[0, h].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.006, 8, 64]} />
            <meshStandardMaterial color="#101B3D" />
          </mesh>
        ))}
      </group>
    )
  }
  const [w, d, h] = [vessel.w * M, vessel.d * M, vessel.h * M]
  return (
    <mesh position={[0, h / 2, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color="#5B82F0" transparent opacity={0.1} side={DoubleSide} depthWrite={false} />
      <Edges color="#1D3FBB" />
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
  /** Given while something is being looked for: the boxes it is false for fade, so the rest show through the stack. */
  lit?: (itemId: string) => boolean
  /** Let the boxes drop in one after another. Left still for anyone who asks for less motion. */
  drop?: boolean
  /** Turn slowly without being asked, with a button to pause it. For a demo, never for someone's own list. */
  spin?: boolean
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

type BoxProps = { at: [number, number, number]; size: [number, number, number]; from: number | null; delay: number; children: ReactNode }

/** One packed box. With somewhere to drop from, it falls into place, and slides if a repack moves it. */
function PackedBox({ at, size, from, delay, children }: BoxProps) {
  const mesh = useRef<Mesh>(null)
  const [start] = useState<[number, number, number]>(from === null ? at : [at[0], at[1] + from, at[2]])
  const waited = useRef(0)
  useFrame((_, delta) => {
    const m = mesh.current
    if (!m) return
    if (from === null) return void m.position.set(...at)
    waited.current += delta
    if (waited.current < delay) return void (m.visible = false)
    m.visible = true
    const step = Math.min(delta, 0.05)
    m.position.set(MathUtils.damp(m.position.x, at[0], 9, step), MathUtils.damp(m.position.y, at[1], 9, step), MathUtils.damp(m.position.z, at[2], 9, step))
  })
  return (
    <mesh ref={mesh} position={start} visible={from === null}>
      <boxGeometry args={size} />
      {children}
    </mesh>
  )
}

const TURN = Math.PI / 4

/** Turns what stands on it, by the clock. It stops on the spot: the camera's glide plays no part. */
function Turntable({ turning, children }: { turning: boolean; children: ReactNode }) {
  const table = useRef<Group>(null)
  useFrame((_, delta) => {
    if (turning && table.current) table.current.rotation.y += spinStep(delta)
  })
  return <group ref={table}>{children}</group>
}

const reach = new Vector3()

/** Moves the camera along its own line of sight until it is `to` away from what it looks at. */
function Dolly({ to, around, glide }: { to: number; around: number; glide: boolean }) {
  useFrame(({ camera }, delta) => {
    reach.set(camera.position.x, camera.position.y - around, camera.position.z)
    const now = reach.length()
    if (Math.abs(now - to) < 0.0005) return
    reach.setLength(glide ? MathUtils.damp(now, to, 10, Math.min(delta, 0.05)) : to)
    camera.position.set(reach.x, reach.y + around, reach.z)
  })
  return null
}

type Turnable = { getAzimuthalAngle(): number; setAzimuthalAngle(angle: number): void; update(): void }

/** The packed barrel or box. Drag to turn it. Packing z is up; the scene's y is up. */
export default function PackView({ vessel, placed, colourOf, letterOf, inkOf, lit, drop = false, spin: wantsSpin = false }: Props) {
  const height = (vessel.shape === 'barrel' ? vessel.innerHeight : vessel.h) * M
  const across = (vessel.shape === 'barrel' ? vessel.innerDiameter : Math.max(vessel.w, vessel.d)) * M
  // A box's origin is a floor corner; centre it on the scene like the barrel.
  const [ox, oy] = vessel.shape === 'box' ? [vessel.w / 2, vessel.d / 2] : [0, 0]
  const distance = Math.max(height, across) * 2.75
  const controls = useRef<Turnable | null>(null)
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const falls = drop && !calm
  const [level, setLevel] = useState(0)
  const spin = useSpin(wantsSpin)
  // A view that turns by itself stops drawing while it is off screen, to spare a phone's battery.
  const view = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(true)
  useEffect(() => {
    if (!wantsSpin || !view.current || typeof IntersectionObserver !== 'function') return
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting))
    watcher.observe(view.current)
    return () => watcher.disconnect()
  }, [wantsSpin])
  const turn = (by: number) => {
    spin.stop()
    const c = controls.current
    if (!c) return
    c.setAzimuthalAngle(c.getAzimuthalAngle() + by)
    c.update()
  }

  return (
    <Fallback>
      <div className="view-wrap">
        <div ref={view} className="view" role="img" aria-label={`3D view of the packed ${vessel.name}. Each box carries the letter of its line on the list.`}>
          <Canvas camera={{ position: [distance * 0.72, height / 2 + distance * 0.42, distance * 0.72], fov: 24 }} flat dpr={[1, 2]} frameloop={seen ? 'always' : 'never'}>
            <ambientLight intensity={2.1} />
            <directionalLight position={[2, 5, 3]} intensity={1.3} />
            <Turntable turning={spin.turning}>
            <Shell vessel={vessel} />
            {placed.map((p, order) => {
              const fill = colourOf(p.itemId)
              const letter = letterOf?.(p.itemId)
              const ink = inkOf?.(p.itemId) ?? '#FFFFFF'
              // Box faces in three's order: the two ends, top and bottom, front and back.
              const sides = letter ? [face(letter, fill, ink, p.d, p.h), face(letter, fill, ink, p.w, p.d), face(letter, fill, ink, p.w, p.h)] : []
              const lettered = sides.length === 3 && sides.every(Boolean)
              const faint = lit ? !lit(p.itemId) : false
              // A new material each time a box fades or comes back, so three draws it in the right pass.
              const look = faint ? { transparent: true, opacity: 0.1, depthWrite: false } : {}
              return (
                <PackedBox
                  key={`${p.itemId}-${p.unit}`}
                  at={[(p.x - ox + p.w / 2) * M, (p.z + p.h / 2) * M, (p.y - oy + p.d / 2) * M]}
                  size={[p.w * M, p.h * M, p.d * M]}
                  from={falls ? height * 0.9 : null}
                  delay={order * 0.09}
                >
                  {lettered
                    ? [0, 1, 2, 3, 4, 5].map((i) => <meshStandardMaterial key={`${i}${faint}`} attach={`material-${i}`} map={sides[Math.floor(i / 2)]} {...look} />)
                    : <meshStandardMaterial key={String(faint)} color={fill} {...look} />}
                  <Edges key={String(faint)} color="#101B3D" transparent={faint} opacity={faint ? 0.25 : 1} />
                </PackedBox>
              )
            })}
            </Turntable>
            <Dolly to={zoomDistance(distance * Math.hypot(0.72, 0.42, 0.72), level)} around={height / 2} glide={!calm} />
            <OrbitControls ref={controls as never} target={[0, height / 2, 0]} enablePan={false} enableZoom={false} onStart={spin.stop} minDistance={distance * 0.5} maxDistance={distance * 1.8} />
          </Canvas>
        </div>
        <ViewControls onTurn={(by) => turn(by * TURN)} spin={wantsSpin ? spin : undefined} zoom={{ canIn: level < CLOSEST, canOut: level > FARTHEST, step: (by) => setLevel((now) => zoomTo(now, by)) }} />
      </div>
    </Fallback>
  )
}
