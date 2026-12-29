import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { Toaster } from 'sonner'
import { TooltipProvider } from './components/ui/tooltip'
import { useTheme } from './contexts/ThemeContext'
import { ThemeProvider } from './contexts/ThemeProvider'

// Lazy load pages for code-splitting
const HomePage = lazy(() => import('./pages/HomePage'))
const GlossaryPage = lazy(() => import('./pages/GlossaryPage'))

function AppContent() {
  const { resolvedTheme } = useTheme()
  const loadingFallback = (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="text-lg font-semibold mb-2">Zinseszins-Simulation</div>
        <div className="text-gray-600 dark:text-gray-300">Lädt Anwendung...</div>
      </div>
    </div>
  )

  return (
    <TooltipProvider>
      <Router>
        <div className="min-h-screen p-2 max-w-full overflow-x-hidden md:p-4 lg:p-6">
          <Routes>
            <Route
              path="/"
              element={
                <Suspense fallback={loadingFallback}>
                  <HomePage />
                </Suspense>
              }
            />
            <Route
              path="/glossar"
              element={
                <Suspense fallback={loadingFallback}>
                  <GlossaryPage />
                </Suspense>
              }
            />
          </Routes>
          <Analytics />
          <Toaster position="top-right" theme={resolvedTheme} />
        </div>
      </Router>
    </TooltipProvider>
  )
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  )
}

export default App
