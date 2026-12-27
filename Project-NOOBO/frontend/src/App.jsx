import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { router } from './routes/router.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { setMutationLoading } from './components/ui/mutation-loading.js'

function App() {
  useEffect(() => {
    const loadingId = 'route-progress'
    const syncNavigation = (state) => {
      setMutationLoading(loadingId, state.navigation.state !== 'idle')
    }
    syncNavigation(router.state)
    const unsubscribe = router.subscribe(syncNavigation)

    return () => {
      unsubscribe()
      setMutationLoading(loadingId, false)
    }
  }, [])

  return <AuthProvider><RouterProvider router={router} /></AuthProvider>
}

export default App
