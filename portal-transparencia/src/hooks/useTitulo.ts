import { useEffect } from 'react'

export function useTitulo(titulo?: string) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · Portal da Transparência` : 'Portal da Transparência'
  }, [titulo])
}
