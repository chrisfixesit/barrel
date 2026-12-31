import { Suspense, lazy, useEffect } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { saveLoad } from './state/storage'
import { Home } from './ui/Home'
import { Landing } from './ui/Landing'
import { Masthead } from './ui/Masthead'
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
        window.location.assign('/pack')
      }}
    />
  )
}

/** Following a link opens the next page at its top, with the keyboard there too. Back keeps its place. */
function StartAtTop() {
  const { pathname } = useLocation()
  const how = useNavigationType()
  useEffect(() => {
    if (how === 'POP') return
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [pathname, how])
  return null
}

const inside = (page: ReactNode) => (
  <>
    <Masthead />
    {page}
  </>
)

export default function App() {
  return (
    <BrowserRouter>
      <StartAtTop />
      <div className="page">
        <Routes>
          <Route path="/l" element={inside(<SharedPage />)} />
          <Route path="/pack" element={inside(<Home />)} />
          <Route path="*" element={<Landing />} />
        </Routes>
        <footer className="foot">
          <p>Sizes are typical and every one can be changed. Check your shipper's own limits before you seal it.</p>
        </footer>
      </div>
    </BrowserRouter>
  )
}
