import { Link } from 'react-router-dom'
import { Logo } from './Logo'

/** The mark and the name, which is also the question. The landing page already sits on the blue, so it passes sea={false}. */
export function Masthead({ sea = true }: { sea?: boolean }) {
  return (
    <header className={sea ? 'masthead sea' : 'masthead'}>
      <Link to="/" className="plate">
        <Logo />
        <span className="brand">Will it fit<span className="brand-ask">?</span></span>
      </Link>
    </header>
  )
}
