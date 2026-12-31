const TurnIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square">
    <path d="M9 5 4 10l5 5" />
    <path d="M5 10h9a5.5 5.5 0 0 1 0 11h-3" />
  </svg>
)

const PauseIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
    <rect x="6" y="5" width="4" height="14" />
    <rect x="14" y="5" width="4" height="14" />
  </svg>
)

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
    <path d="M8 5v14l11-7z" />
  </svg>
)

const ZoomIcon = ({ out = false }: { out?: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square">
    <path d="M5 12h14" />
    {!out && <path d="M12 5v14" />}
  </svg>
)

type Props = {
  /** Turn one step: -1 to the left, 1 to the right. */
  onTurn(by: -1 | 1): void
  /** Given where the view turns by itself. Anything that keeps moving needs a way to stop it. */
  spin?: { turning: boolean; toggle(): void }
  /** Bring the view one step closer (1) or back (-1), and whether there is a step left each way. */
  zoom?: { canIn: boolean; canOut: boolean; step(by: -1 | 1): void }
}

/** The buttons that sit on the 3D view: a turn each way, closer and further, and pause or play where it turns by itself. */
export function ViewControls({ onTurn, spin, zoom }: Props) {
  return (
    <>
      {spin && (
        // In the top corner, clear of the barrel. The name says what a press will do, so it needs no pressed state as well.
        <button type="button" className="turn turn-spin" aria-label={spin.turning ? 'Stop turning' : 'Start turning'} onClick={spin.toggle}>
          {spin.turning ? <PauseIcon /> : <PlayIcon />}
        </button>
      )}
      {zoom && (
        // At a limit a button stays where the keyboard can reach it and says it is unavailable, so focus is never thrown off the view.
        <div className="view-zoom">
          <button type="button" className="turn" aria-label="Zoom in" aria-disabled={zoom.canIn ? undefined : true} onClick={() => zoom.canIn && zoom.step(1)}><ZoomIcon /></button>
          <button type="button" className="turn" aria-label="Zoom out" aria-disabled={zoom.canOut ? undefined : true} onClick={() => zoom.canOut && zoom.step(-1)}><ZoomIcon out /></button>
        </div>
      )}
      <div className="view-turn">
        <button type="button" className="turn" aria-label="Turn left" onClick={() => onTurn(-1)}><TurnIcon /></button>
        <button type="button" className="turn turn-right" aria-label="Turn right" onClick={() => onTurn(1)}><TurnIcon /></button>
      </div>
    </>
  )
}
