import { Suspense, lazy } from 'react'
import type { ComponentProps } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { saveLoad } from './state/storage'
import { Home } from './ui/Home'
import { SharedLoad } from './ui/SharedLoad'

const PackView = lazy(() => import('./ui/PackView'))

function View(props: ComponentProps<typeof PackView>) {
  return (
    <Suspense fallback={<div className="view view-loading">Drawing…</div>}>
      <PackView {...props} />
    </Suspense>
  )
}

function SharedPage() {
  return (
    <SharedLoad
      hash={window.location.hash}
      View={View}
      onCopy={(doc) => {
        saveLoad({ getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }, doc)
        window.location.assign('/')
      }}
    />
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="page">
        <header className="masthead">
          <Link to="/" className="plate">
            <h1>Barrel</h1>
            <p className="tagline">Will it all fit?</p>
          </Link>
        </header>
        <Routes>
          <Route path="/l" element={<SharedPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
        <footer className="foot">
          <p>Sizes are typical and every one can be changed. Check your shipper's own limits before you seal it.</p>
        </footer>
      </div>
    </BrowserRouter>
  )
}
