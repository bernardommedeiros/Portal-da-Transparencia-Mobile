import { z } from 'zod'

// Sem isto o Zod testa `new Function`, que a política de segurança do site (vercel.json) barra e registra como violação.
z.config({ jitless: true })

export { z }
