import { CheckIcon } from '@phosphor-icons/react'
import { Button, Label, Radio, RadioGroup } from 'react-aria-components'
import { Azulejo } from '@/components/Azulejo'
import { identidade } from '@/lib/azulejo'
import { CORES, formasLivres, sugerirCores } from '@/lib/cores'
import type { Orgao } from '@/types/api.types'

interface Props {
  nome: string
  atual?: Orgao
  outros: Orgao[]
  valor: number
  aoMudar: (cor: number) => void
}

export function CorDoOrgao({ nome, atual, outros, valor, aoMudar }: Props) {
  const iguais = outros.filter((o) => identidade(o).cor === valor)
  const livres = formasLivres(valor, outros)
  const minha = atual && identidade(atual).motivo
  const mantem = minha !== undefined && (identidade(atual!).cor === valor || livres.includes(minha))

  return (
    <div className="flex flex-col gap-3">
      <RadioGroup value={String(valor)} onChange={(v) => aoMudar(Number(v))} className="flex flex-col gap-2">
        <Label className="text-sm font-semibold">Cor do azulejo</Label>
        <div className="grid grid-cols-4 gap-2">
          {CORES.map(({ cor, nome: nomeCor }) => (
            <Radio
              key={cor}
              value={String(cor)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-controle border border-rejunte-forte text-center text-sm hover:border-tinta selected:border-tinta selected:font-semibold selected:ring-2 selected:ring-tinta"
            >
              <span aria-hidden className="flex h-9 items-center justify-center" style={{ background: `var(--az-${cor})`, color: `var(--az-${cor}-t)` }}>
                <CheckIcon weight="bold" className="invisible size-5 group-selected:visible" />
              </span>
              <span className="px-0.5 py-1.5 leading-tight max-[22rem]:text-xs">{nomeCor}</span>
            </Radio>
          ))}
        </div>
      </RadioGroup>

      <div role="group" aria-label="Cores sugeridas">
        <p className="text-sm font-semibold">Sugestões para este órgão</p>
        <ul className="mt-1 divide-y">
          {sugerirCores(nome, outros).map((s) => (
            <li key={s.cor}>
              <Button onPress={() => aoMudar(s.cor)} className="flex min-h-11 w-full items-center gap-3 rounded-controle text-left hover:bg-lavado">
                <span aria-hidden className="size-6 shrink-0" style={{ background: `var(--az-${s.cor})` }} />
                <span><strong className="font-semibold">{s.nome}</strong> <span className="text-tinta-media">{s.motivo}</span></span>
              </Button>
            </li>
          ))}
        </ul>
      </div>

      <div className="min-h-20">
        <p className="text-sm text-tinta-media">
          {iguais.length > 0 && `${iguais[0].name}${iguais.length > 1 ? ` e mais ${iguais.length - 1}` : ''} já ${iguais.length > 1 ? 'usam' : 'usa'} esta cor, com outra forma. `}
          {mantem ? 'A forma continua a mesma.' : 'A forma é sorteada ao salvar, entre estas:'}
        </p>
        <div className="mt-2 flex gap-1">
          {(mantem ? [minha] : livres).map((motivo) => <Azulejo key={motivo} de={{ id: 0, cor: valor, motivo }} className="size-8" />)}
        </div>
      </div>
    </div>
  )
}
