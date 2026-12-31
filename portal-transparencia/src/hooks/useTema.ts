import { useEffect, useState } from 'react'

export type PreferenciaTema = 'sistema' | 'claro' | 'escuro'

const CONSULTA_ESCURO = '(prefers-color-scheme: dark)'

function lerPreferencia(): PreferenciaTema {
  try {
    const salvo = localStorage.getItem('tema')
    if (salvo === 'claro' || salvo === 'escuro') return salvo
  } catch {
    // Ignora erro quando o armazenamento está bloqueado.
  }
  return 'sistema'
}

function sistemaEscuro(): boolean {
  try {
    return window.matchMedia(CONSULTA_ESCURO).matches
  } catch {
    return false
  }
}

export function useTema() {
  const [preferencia, setPreferencia] = useState<PreferenciaTema>(lerPreferencia)
  const [sistemaEhEscuro, setSistemaEhEscuro] = useState<boolean>(sistemaEscuro)

  useEffect(() => {
    let consulta: MediaQueryList
    try {
      consulta = window.matchMedia(CONSULTA_ESCURO)
    } catch {
      return
    }
    const aoMudar = (evento: MediaQueryListEvent) => {
      setSistemaEhEscuro(evento.matches)
    }
    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])

  const escuro = preferencia === 'sistema' ? sistemaEhEscuro : preferencia === 'escuro'

  useEffect(() => {
    document.documentElement.classList.toggle('dark', escuro)
  }, [escuro])

  const escolher = (nova: PreferenciaTema) => {
    const proximoEscuro = nova === 'sistema' ? sistemaEscuro() : nova === 'escuro'
    document.documentElement.classList.toggle('dark', proximoEscuro)
    try {
      if (nova === 'sistema') {
        localStorage.removeItem('tema')
      } else {
        localStorage.setItem('tema', nova)
      }
    } catch {
      // Ignora erro quando o armazenamento está bloqueado.
    }
    setPreferencia(nova)
  }

  return { preferencia, escuro, escolher }
}
