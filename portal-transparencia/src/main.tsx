import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from '@/App'
import '@/index.css'

// `npm run demo`, publicada em /demo: o mesmo app com dados fictícios, sem API. Fora desse modo, nada disto entra no build.
if (import.meta.env.MODE === 'demo') {
  const { usarDemonstracao } = await import('@/demo/api')
  usarDemonstracao()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
