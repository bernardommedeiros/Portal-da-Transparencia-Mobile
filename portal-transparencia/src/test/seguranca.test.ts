import { expect, it } from 'vitest'
import pagina from '../../index.html?raw'
import vercel from '../../vercel.json'

it('a política de segurança libera exatamente o script do tema que está no index.html', async () => {
  const politica = vercel.headers[0].headers[0].value
  const script = /<script>([\s\S]*?)<\/script>/.exec(pagina)![1].replaceAll('\r\n', '\n')
  const resumo = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script))
  const esperado = btoa(String.fromCharCode(...new Uint8Array(resumo)))
  // Mudou o script? Copie o valor esperado para `script-src`, em vercel.json; sem isso, ele não roda no site publicado.
  expect(politica).toContain(`'sha256-${esperado}'`)
})
