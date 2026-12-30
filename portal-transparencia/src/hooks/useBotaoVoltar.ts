import { App } from '@capacitor/app'
import { useEffect } from 'react'
import { noAparelho } from '@/lib/aparelho'

const ABERTOS = '[role="dialog"], [role="alertdialog"], [role="listbox"]'

/** Botão voltar do Android: fecha o que está por cima, depois volta de tela e, na primeira, sai do app. */
export function useBotaoVoltar() {
  useEffect(() => {
    if (!noAparelho()) return
    const escuta = App.addListener('backButton', ({ canGoBack }) => {
      const aberto = [...document.querySelectorAll(ABERTOS)].at(-1)
      if (aberto) {
        // Janelas e listas já sabem fechar com Esc, no elemento que tem o foco.
        const foco = document.activeElement
        const alvo = foco && foco !== document.body ? foco : aberto
        alvo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      } else if (canGoBack) window.history.back()
      else void App.minimizeApp()
    })
    return () => { void escuta.then((e) => e.remove()) }
  }, [])
}
