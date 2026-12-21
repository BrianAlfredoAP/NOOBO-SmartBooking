import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { router } from './routes/router.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { setMutationLoading } from './components/ui/mutation-loading.js'

function App() {
  useEffect(() => {
    const loadingId = 'route-progress'
    let hideTimer
    let previousLocationKey = router.state.location.key
    const hasRouteProgress = (pathname) => pathname.startsWith('/logistik') || pathname.startsWith('/peminjam')
    if (hasRouteProgress(router.state.location.pathname)) {
      setMutationLoading(loadingId, true)
      hideTimer = window.setTimeout(() => setMutationLoading(loadingId, false), 500)
    }

    const unsubscribe = router.subscribe((state) => {
      if (state.location.key === previousLocationKey) return
      previousLocationKey = state.location.key
      window.clearTimeout(hideTimer)
      if (hasRouteProgress(state.location.pathname)) {
        setMutationLoading(loadingId, true)
        hideTimer = window.setTimeout(() => setMutationLoading(loadingId, false), 500)
      } else {
        setMutationLoading(loadingId, false)
      }
    })

    return () => {
      unsubscribe()
      window.clearTimeout(hideTimer)
      setMutationLoading(loadingId, false)
    }
  }, [])

  return <AuthProvider><RouterProvider router={router} /></AuthProvider>
}

export default App
