import { Link } from 'react-router-dom'

/** The name. On the landing page the headline asks the question, so it is left out here. */
export function Masthead({ ask = true }: { ask?: boolean }) {
  return (
    <header className={ask ? 'masthead sea' : 'masthead'}>
      <Link to="/" className="plate">
        <span className="brand">Barrel</span>
        {ask && <span className="tagline">Will it all fit?</span>}
      </Link>
    </header>
  )
}
