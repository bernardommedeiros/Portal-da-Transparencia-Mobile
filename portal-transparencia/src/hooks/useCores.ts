import { useMemo, useSyncExternalStore } from 'react'

const raiz = document.documentElement

function observarTema(avisar: () => void) {
  const observador = new MutationObserver(avisar)
  observador.observe(raiz, { attributes: true, attributeFilter: ['class'] })
  return () => observador.disconnect()
}

/** Os gráficos animam cores e precisam do valor final, não de `var(--x)`. */
export function useCores() {
  const tema = useSyncExternalStore(observarTema, () => raiz.className)
  return useMemo(() => {
    void tema
    const estilo = getComputedStyle(raiz)
    const ler = (nome: string) => estilo.getPropertyValue(`--${nome}`).trim()
    return {
      tinta: ler('tinta'),
      tintaMedia: ler('tinta-media'),
      rejunte: ler('rejunte'),
      louca: ler('louca'),
      azulejo: (cor: number) => ler(`az-${cor}`),
    }
  }, [tema])
}
