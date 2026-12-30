import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
// Direct import avoids pulling HomePageLayout (via ~/features/shell barrel) into the entry chunk
import ErrorBoundary from '~/features/shell/ErrorBoundary'
import './index.css'
import { unregisterServiceWorkers } from './unregister-service-workers.ts'

void unregisterServiceWorkers()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
