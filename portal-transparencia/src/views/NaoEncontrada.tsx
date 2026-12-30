import { Link } from 'react-router-dom'
import { Aviso } from '@/components/ui/Estados'
import { botao } from '@/components/ui/estilos'
import { useTitulo } from '@/hooks/useTitulo'

export default function NaoEncontrada() {
  useTitulo('Página não encontrada')
  return (
    <div className="faixa">
      <Aviso titulo="Esta página não existe" acao={<Link to="/" className={botao()}>Ir para o início</Link>}>
        O endereço pode ter mudado ou o registro pode ter sido excluído.
      </Aviso>
    </div>
  )
}
