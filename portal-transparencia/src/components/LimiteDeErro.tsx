import { Component, type ReactNode } from 'react'
import { Botao } from '@/components/ui/Botao'
import { Aviso } from '@/components/ui/Estados'

interface Props {
  children: ReactNode
  /** Endereço atual: ao mudar, a pessoa saiu da tela com defeito e o app tenta de novo. */
  endereco?: string
  /** Para uma peça sobre a tela, como a conversa: ela some, e quem a abriu avisa. */
  aoFalhar?: () => void
}

/** Sem isto, um erro em qualquer tela, ou um arquivo de tela que não carrega, deixa o app inteiro em branco. */
export class LimiteDeErro extends Component<Props, { falhou: boolean }> {
  state = { falhou: false }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  componentDidCatch() {
    this.props.aoFalhar?.()
  }

  componentDidUpdate(anterior: Props) {
    if (this.state.falhou && anterior.endereco !== this.props.endereco) this.setState({ falhou: false })
  }

  render() {
    if (!this.state.falhou) return this.props.children
    if (this.props.aoFalhar) return null
    return (
      <div className="faixa">
        <Aviso titulo="Não conseguimos abrir esta tela" acao={<Botao onPress={() => window.location.reload()}>Recarregar</Botao>}>
          Pode ser uma versão nova do portal ou uma falha passageira. Recarregue ou escolha outra tela no menu.
        </Aviso>
      </div>
    )
  }
}
