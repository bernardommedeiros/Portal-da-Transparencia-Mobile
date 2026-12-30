import { useSyncExternalStore } from 'react'

export function useMidia(consulta: string) {
  return useSyncExternalStore(
    (avisar) => {
      const midia = matchMedia(consulta)
      midia.addEventListener('change', avisar)
      return () => midia.removeEventListener('change', avisar)
    },
    () => matchMedia(consulta).matches,
  )
}
