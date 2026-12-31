import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useLocation } from 'react-router-dom'
import { z } from '@/lib/zod'
import { Azulejo } from '@/components/Azulejo'
import { Botao } from '@/components/ui/Botao'
import { CampoTexto } from '@/components/ui/Campos'
import { elo } from '@/components/ui/estilos'
import { useSessao } from '@/hooks/useSessao'
import { useTitulo } from '@/hooks/useTitulo'
import { giro } from '@/lib/azulejo'
import { DEMONSTRACAO, ENDERECO_DEMONSTRACAO } from '@/lib/demonstracao'
import { mensagemDeErro } from '@/services/api'

const esquema = z.object({
  email: z.email('Informe um e-mail válido, como nome@orgao.gov.br.'),
  senha: z.string().min(1, 'Informe sua senha.'),
})

export default function Entrar() {
  useTitulo('Entrar')
  const { usuario, entrar } = useSessao()
  const [erro, setErro] = useState<string>()
  const voltar = (useLocation().state as { voltar?: string } | null)?.voltar ?? '/'
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: { email: '', senha: '' },
  })

  if (usuario) return <Navigate to={voltar} replace />

  const enviar = handleSubmit(async ({ email, senha }) => {
    setErro(undefined)
    try {
      await entrar(email, senha)
    } catch (e) {
      setErro(mensagemDeErro(e))
    }
  })

  return (
    <div className="faixa grid items-center gap-12 py-10 md:grid-cols-2 md:py-16">
      {DEMONSTRACAO ? <EntrarNaDemonstracao entrar={() => entrar('visita@example.com', 'demonstracao')} /> : <div className="w-full max-w-sm">
        <h1 className="text-4xl">Área de gestão</h1>
        <p className="mt-3 text-tinta-media">Só quem cadastra despesas precisa entrar. A consulta é aberta a todos.</p>
        <form onSubmit={enviar} noValidate className="mt-8 flex flex-col gap-5">
          <Controller control={control} name="email" render={({ field, fieldState }) => (
            <CampoTexto rotulo="E-mail" type="email" autoComplete="username" {...field} erro={fieldState.error?.message} />
          )} />
          <Controller control={control} name="senha" render={({ field, fieldState }) => (
            <CampoTexto rotulo="Senha" type="password" autoComplete="current-password" {...field} erro={fieldState.error?.message} />
          )} />
          {erro && <p role="alert" className="rounded-controle bg-perigo-lavado px-4 py-3 font-medium text-perigo">{erro}</p>}
          <Botao type="submit" isPending={formState.isSubmitting}>Entrar</Botao>
        </form>
        <p className="mt-8 border-t pt-6 text-tinta-media">
          Só quer conhecer a gestão?{' '}
          <a href={ENDERECO_DEMONSTRACAO} target="_blank" rel="noreferrer" className={elo}>Abrir a demonstração</a>, com dados fictícios e sem senha.
        </p>
      </div>}
      <div aria-hidden className="hidden grid-cols-6 gap-[2px] md:grid">
        {Array.from({ length: 36 }, (_, i) => <Azulejo key={i} de={{ id: ((i * 3 + Math.floor(i / 6)) % 8) + 1 }} rotacao={giro(i)} className="size-full" />)}
      </div>
    </div>
  )
}

function EntrarNaDemonstracao({ entrar }: { entrar: () => Promise<void> }) {
  const [entrando, setEntrando] = useState(false)
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-4xl">Teste a gestão</h1>
      <p className="mt-3 text-tinta-media">
        Cadastre, edite e exclua despesas e envie comprovantes, sem senha. Os dados são fictícios, nada sai do seu navegador e recarregar a página desfaz tudo.
      </p>
      <Botao isPending={entrando} onPress={() => { setEntrando(true); void entrar() }} className="mt-8">Entrar como gestor</Botao>
    </div>
  )
}
