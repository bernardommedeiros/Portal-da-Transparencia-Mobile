import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { lazy, useState } from 'react'
import { I18nProvider } from 'react-aria-components'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AssistenteProvider } from '@/components/assistente/AssistenteProvider'
import { Estrutura } from '@/components/Estrutura'
import { ExigeLogin } from '@/components/ExigeLogin'
import { LimiteDeErro } from '@/components/LimiteDeErro'
import { SessaoProvider } from '@/components/SessaoProvider'
import { Inicio } from '@/views/Inicio'

const Graficos = lazy(() => import('@/views/Graficos'))
const Despesas = lazy(() => import('@/views/Despesas'))
const Despesa = lazy(() => import('@/views/Despesa'))
const DespesaForm = lazy(() => import('@/views/DespesaForm'))
const Entidades = lazy(() => import('@/views/Entidades'))
const Entidade = lazy(() => import('@/views/Entidade'))
const Entrar = lazy(() => import('@/views/Entrar'))
const NaoEncontrada = lazy(() => import('@/views/NaoEncontrada'))

const criarCliente = () => new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
})

export default function App() {
  const [cliente] = useState(criarCliente)
  return (
    <I18nProvider locale="pt-BR">
      <LimiteDeErro>
        <MotionConfig reducedMotion="user">
          <QueryClientProvider client={cliente}>
            <SessaoProvider>
              <AssistenteProvider>
              <Routes>
                <Route element={<Estrutura />}>
                  <Route index element={<Inicio />} />
                  <Route path="dashboard" element={<Navigate to="/" replace />} />
                  <Route path="graficos" element={<Graficos />} />
                  <Route path="despesas" element={<Despesas />} />
                  <Route element={<ExigeLogin />}>
                    <Route path="despesas/nova" element={<DespesaForm />} />
                    <Route path="despesas/:id/editar" element={<DespesaForm />} />
                  </Route>
                  <Route path="despesas/:id" element={<Despesa />} />
                  <Route path="orgaos" element={<Entidades key="orgao" tipo="orgao" />} />
                  <Route path="orgaos/:id" element={<Entidade tipo="orgao" />} />
                  <Route path="fornecedores" element={<Entidades key="fornecedor" tipo="fornecedor" />} />
                  <Route path="fornecedores/:id" element={<Entidade tipo="fornecedor" />} />
                  <Route path="entrar" element={<Entrar />} />
                  <Route path="*" element={<NaoEncontrada />} />
                </Route>
              </Routes>
              </AssistenteProvider>
              <Toaster
                position="top-center"
                toastOptions={{ className: '!rounded-controle !border-rejunte !bg-esmalte !font-sans !text-base !text-tinta' }}
              />
            </SessaoProvider>
          </QueryClientProvider>
        </MotionConfig>
      </LimiteDeErro>
    </I18nProvider>
  )
}
