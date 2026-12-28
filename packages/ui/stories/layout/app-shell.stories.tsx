import type { Meta, StoryObj } from '@storybook/react-vite'
import { LayoutGrid, LibraryBig, Star } from 'lucide-react'
import { useState } from 'react'
import { expect } from 'storybook/test'
import { AppShell, type AppShellProps } from '../../src/components/app-shell'
import { Button } from '../../src/components/button'
import { EmptyState } from '../../src/components/empty-state'
import { Container, Grid, Stack } from '../../src/components/layout'
import { PageHeader } from '../../src/components/page-header'
import { TextField } from '../../src/components/text-field'
import { Publication, publications } from './publications'

const views = [
  { name: 'Acervo', icon: LayoutGrid },
  { name: 'Favoritos', icon: Star },
]

type LibraryProps = AppShellProps & { showNavigation: boolean; showFooter: boolean }

function Library({ showNavigation, showFooter, ...props }: LibraryProps) {
  const [selected, setView] = useState('Acervo')
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useState(['Caderno de campo', 'Manual de redação'])
  const view = showNavigation ? selected : 'Acervo'

  const results = publications.filter(
    ({ title }) =>
      (view === 'Acervo' || favorites.includes(title)) &&
      title.toLowerCase().includes(query.trim().toLowerCase()),
  )

  function toggle(title: string) {
    setFavorites((current) =>
      current.includes(title) ? current.filter((name) => name !== title) : [...current, title],
    )
  }

  const navigation = views.map(({ name, icon: Icon }) => (
    <button
      key={name}
      type="button"
      aria-pressed={view === name}
      onClick={() => setView(name)}
      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:text-foreground aria-pressed:bg-accent aria-pressed:text-primary"
    >
      <Icon size={17} aria-hidden />
      {name}
    </button>
  ))

  return (
    <AppShell
      {...props}
      header={
        <Stack direction="row" justify="space-between" className="px-5 py-4">
          <Stack direction="row" gap="sm" className="text-xl font-semibold tracking-tight">
            <LibraryBig aria-hidden className="text-primary" />
            Biblioteca
          </Stack>
          <TextField
            type="search"
            className="max-w-xs flex-auto"
            label="Buscar publicação"
            hideLabel
            placeholder="Buscar publicação"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </Stack>
      }
      navigation={showNavigation && navigation}
      footer={
        showFooter && (
          <p role="status" className="px-5 py-3 text-sm text-muted">
            {results.length} de {publications.length} publicações
          </p>
        )
      }
    >
      <Container size="lg" className="py-8">
        <Stack gap="lg">
          <PageHeader title={view === 'Acervo' ? 'Publicações' : view} />
          {results.length ? (
            <Grid minItemWidth={256}>
              {results.map((item) => {
                const saved = favorites.includes(item.title)

                return (
                  <Publication
                    key={item.title}
                    item={item}
                    action={
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Favoritar ${item.title}`}
                        aria-pressed={saved}
                        onClick={() => toggle(item.title)}
                      >
                        <Star
                          size={19}
                          aria-hidden
                          className={saved ? 'fill-current text-primary' : ''}
                        />
                      </Button>
                    }
                  />
                )
              })}
            </Grid>
          ) : (
            <EmptyState
              title="Nenhuma publicação"
              description={query ? 'Tente outro título.' : 'Use a estrela para salvar um favorito.'}
            />
          )}
        </Stack>
      </Container>
    </AppShell>
  )
}

const meta = {
  title: 'Layout/AppShell',
  component: AppShell,
  args: { navigationLabel: 'Biblioteca', showNavigation: true, showFooter: true },
  argTypes: {
    showNavigation: { name: 'Mostrar navegação', control: 'boolean' },
    showFooter: { name: 'Mostrar rodapé', control: 'boolean' },
    header: { control: false },
    navigation: { control: false },
    footer: { control: false },
    children: { control: false },
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Estrutura a página com um único main. Cabeçalho, navegação e rodapé são opcionais. Abaixo de 48rem de largura, o menu lateral passa para cima do conteúdo.',
      },
      story: { height: '720px' },
    },
    documentation: {
      source: 'src/components/app-shell.tsx',
      exports: ['AppShell'],
      states: ['Biblioteca', 'Compacta'],
    },
  },
  render: (args) => <Library {...args} />,
} satisfies Meta<LibraryProps>

export default meta

type Story = StoryObj<typeof meta>

export const Biblioteca: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const main = canvas.getByRole('main').getBoundingClientRect()
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)

    if (args.showNavigation && canvasElement.clientWidth >= 48 * rem) {
      const nav = canvas.getByRole('navigation').getBoundingClientRect()
      await expect(nav.right).toBeLessThanOrEqual(main.left)
    }

    if (args.showFooter) {
      await expect(canvas.getByRole('contentinfo')).toHaveTextContent(
        `${publications.length} de ${publications.length} publicações`,
      )
    }
  },
}

export const Compacta: Story = {
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-sm border-x border-line">
        <Story />
      </div>
    ),
  ],
  play: async ({ args, canvas, userEvent }) => {
    const main = canvas.getByRole('main')

    if (args.showNavigation) {
      const nav = canvas.getByRole('navigation', { name: args.navigationLabel })
      await expect(nav.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        main.getBoundingClientRect().top,
      )

      const star = { name: 'Favoritar Guia de marca' }
      await userEvent.click(canvas.getByRole('button', star))
      await userEvent.click(canvas.getByRole('button', { name: 'Favoritos' }))
      await expect(canvas.getByRole('button', star)).toHaveAttribute('aria-pressed', 'true')
      await expect(canvas.queryByText('Plano editorial')).not.toBeInTheDocument()
      await userEvent.click(canvas.getByRole('button', star))
      await expect(canvas.queryByText('Guia de marca')).not.toBeInTheDocument()
      await userEvent.click(canvas.getByRole('button', { name: 'Acervo' }))
      await expect(canvas.getByRole('button', star)).toHaveAttribute('aria-pressed', 'false')
    }

    const search = canvas.getByRole('searchbox', { name: 'Buscar publicação' })
    await userEvent.type(search, 'manual')
    await expect(canvas.getAllByRole('article')).toHaveLength(1)
    await expect(canvas.getByText('Manual de redação')).toBeVisible()
    await userEvent.clear(search)
    await userEvent.tab({ shift: true })
    const skip = canvas.getByRole('link', { name: 'Ir para o conteúdo' })
    await expect(skip).toHaveFocus()
    await expect(skip).toHaveAttribute('href', `#${main.id}`)
    await userEvent.tab()
    await expect(search).toHaveFocus()
  },
}
