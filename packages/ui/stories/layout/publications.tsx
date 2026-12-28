import type { ReactNode } from 'react'
import { Stack } from '../../src/components/layout'

export const publications = [
  {
    title: 'Guia de marca',
    topic: 'Design',
    cover: 'M-10 18 Q70 -56 160 18 T330 18',
    colors: 'bg-accent text-primary',
  },
  {
    title: 'Caderno de campo',
    topic: 'Pesquisa',
    cover: 'M-10 70 L116 -24 L330 84',
    colors: 'bg-success text-success-bg',
  },
  {
    title: 'Plano editorial',
    topic: 'Conteúdo',
    cover: 'M-10 -14 H70 Q138 -14 162 24 T252 62 H330',
    colors: 'bg-danger-bg text-danger',
  },
  {
    title: 'Notas da versão',
    topic: 'Produto',
    cover: 'M-10 75 H48 V52 H112 V29 H176 V6 H240 V-17 H330',
    colors: 'bg-primary text-accent',
  },
  {
    title: 'Manual de redação',
    topic: 'Conteúdo',
    cover: 'M-10 96 Q160 -132 330 96',
    colors: 'bg-danger text-danger-bg',
  },
  {
    title: 'Estudo de navegação',
    topic: 'Pesquisa',
    cover: 'M-10 66 C98 74 86 -50 198 0 S290 64 330 20',
    colors: 'bg-success-bg text-success',
  },
]

type PublicationProps = {
  item: (typeof publications)[number]
  action?: ReactNode
}

export function Publication({ item, action }: PublicationProps) {
  return (
    <article className="overflow-hidden rounded-xl border border-line bg-surface">
      <svg
        aria-hidden="true"
        viewBox="0 0 320 128"
        preserveAspectRatio="none"
        className={`h-32 w-full ${item.colors}`}
        fill="currentColor"
      >
        {[0, 1, 2, 3, 4].map((layer) => (
          <path
            key={layer}
            d={`${item.cover} V160 H-10 Z`}
            transform={`translate(0 ${layer * 21})`}
            opacity={(layer + 1) / 5}
          />
        ))}
      </svg>
      <Stack direction="row" justify="space-between" gap="sm" wrap={false} className="relative p-4">
        <div>
          <h2 className="font-semibold tracking-tight">{item.title}</h2>
          <p className="text-sm text-muted">{item.topic}</p>
        </div>
        {action}
      </Stack>
    </article>
  )
}
