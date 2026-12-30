import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { lazy, useState } from 'react'
import { I18nProvider } from 'react-aria-components'
import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Estrutura } from '@/components/Estrutura'
import { EmObras } from '@/views/EmObras'

const NaoEncontrada = lazy(() => import('@/views/NaoEncontrada'))

const criarCliente = () => new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
})

export default function App() {
  const [cliente] = useState(criarCliente)
  return (
    <I18nProvider locale="pt-BR">
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={cliente}>
          <Routes>
            <Route element={<Estrutura />}>
              <Route index element={<EmObras />} />
              <Route path="*" element={<NaoEncontrada />} />
            </Route>
          </Routes>
          <Toaster
            position="top-center"
            toastOptions={{ className: '!rounded-controle !border-rejunte !bg-esmalte !font-sans !text-base !text-tinta' }}
          />
        </QueryClientProvider>
      </MotionConfig>
    </I18nProvider>
  )
}
