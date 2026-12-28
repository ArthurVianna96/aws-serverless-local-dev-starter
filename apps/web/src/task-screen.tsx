import type { Project } from '@starter/contracts/projects'
import { type CreateTask, createTaskSchema, maxTitleLength, type Task } from '@starter/contracts/tasks'
import { AppShell } from '@starter/ui/components/app-shell'
import { Badge } from '@starter/ui/components/badge'
import { Button } from '@starter/ui/components/button'
import { EmptyState } from '@starter/ui/components/empty-state'
import { Container } from '@starter/ui/components/layout'
import { ListRow } from '@starter/ui/components/list-row'
import { Notice } from '@starter/ui/components/notice'
import { PageHeader } from '@starter/ui/components/page-header'
import { Skeleton } from '@starter/ui/components/skeleton'
import { TextField } from '@starter/ui/components/text-field'
import { applyTheme, type Theme, themes } from '@starter/ui/theme'
import { CalendarDays, Check, Circle, CircleCheck, Folder, Palette, Plus, RefreshCw } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { ProjectControls } from './project-controls'
import type { TaskClient } from './task-client'

const filters = ['Todas', 'Pendentes', 'Concluídas'] as const
const panel = 'rounded-2xl border border-line bg-surface shadow-panel'

type Filter = (typeof filters)[number]

const today = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const dateLabel = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })

function ThemeSelector() {
  return (
    <label className="relative flex items-center text-[13px] text-muted">
      <Palette className="pointer-events-none absolute left-0" size={16} aria-hidden />
      <span className="sr-only">Tema</span>
      <select
        className="cursor-pointer bg-transparent py-1.25 pl-5.25"
        defaultValue={document.documentElement.dataset.theme}
        onChange={(event) => {
          applyTheme(document.documentElement, event.target.value as Theme)
        }}
      >
        {themes.map(({ value, title }) => (
          <option key={value} value={value}>
            {title}
          </option>
        ))}
      </select>
    </label>
  )
}

function Progress({ count, total }: { count: number; total: number }) {
  return (
    <div className="flex items-center gap-2.5 text-[13px] leading-[1.4] text-muted max-phone:gap-1.75 max-phone:text-xs/[1.4]">
      <svg
        className="size-12.5 fill-none stroke-line stroke-4 max-phone:size-9.5 max-narrow:hidden"
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        <circle cx="24" cy="24" r="20" />
        <circle
          className="stroke-primary"
          strokeLinecap="round"
          cx="24"
          cy="24"
          r="20"
          pathLength="100"
          strokeDasharray={`${(100 * count) / total} 100`}
          transform="rotate(-90 24 24)"
        />
      </svg>
      <div>
        <strong className="block text-[19px] font-[630] tracking-[-0.03em] text-foreground max-phone:text-base/[1.4]">
          {count} de {total}
        </strong>
        Concluídas
      </div>
    </div>
  )
}

type TaskScreenProps = {
  client: TaskClient
  prototype?: boolean
  showThemes?: boolean
  className?: string
}

export function TaskScreen({
  client,
  prototype = false,
  showThemes = false,
  className,
}: TaskScreenProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [projectId, setProjectId] = useState<string>()
  const [filter, setFilter] = useState<Filter>('Todas')
  const [title, setTitle] = useState('')
  const [validation, setValidation] = useState('')
  const [error, setError] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState<string | null>('list')
  const [feedback, setFeedback] = useState('')
  const draft = useRef<CreateTask | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setBusy('list')
    setError('')
    setLoadFailed(false)

    Promise.all([client.list(controller.signal, projectId), client.listProjects(controller.signal)])
      .then(([items, groups]) => {
        if (controller.signal.aborted) {
          return
        }

        setTasks(items)
        setProjects(groups)

        if (revision > 0) {
          setFeedback('Lista atualizada.')
        }
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return
        }

        setLoadFailed(true)
        setError('Não foi possível carregar as tarefas.')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setBusy(null)
        }
      })

    return () => controller.abort()
  }, [client, revision, projectId])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy) {
      return
    }

    // Reenvios após perda da resposta preservam o ID, evitando duplicar uma criação.
    const id =
      draft.current?.title === title.trim() && draft.current.projectId === projectId
        ? draft.current.id
        : crypto.randomUUID()
    const parsed = createTaskSchema.safeParse({ id, title, projectId })

    if (!parsed.success) {
      setValidation(`Escreva um título de até ${maxTitleLength} caracteres.`)

      return
    }

    draft.current = parsed.data
    setBusy('create')
    setError('')

    try {
      const added = await client.create(parsed.data)

      setTasks((current) => [added, ...current.filter((task) => task.id !== added.id)].slice(0, 100))

      setTitle('')
      draft.current = null
      setFilter('Todas')
      setFeedback(`Tarefa adicionada. ${added.title}`)
    } catch {
      setError('Não foi possível confirmar a criação. Tente adicionar a tarefa novamente.')
    } finally {
      setBusy(null)
    }
  }

  async function complete(id: string) {
    if (busy) {
      return
    }

    setBusy(id)
    setError('')

    try {
      const updated = await client.complete(id)

      setTasks((current) => current.map((task) => (task.id === id ? updated : task)))

      setFeedback(`Tarefa concluída. ${updated.title}`)
    } catch {
      setError('Não foi possível concluir a tarefa. Tente marcá-la novamente.')
    } finally {
      setBusy(null)
    }
  }

  function selectProject(id?: string) {
    setFilter('Todas')
    setProjectId(id)
    setFeedback('')
    setError('')
  }

  const total = tasks.length

  const done = tasks.filter((task) => task.completedAt !== null).length

  const counts = { Todas: total, Pendentes: total - done, Concluídas: done }

  const visible = tasks.filter(
    (task) => filter === 'Todas' || Boolean(task.completedAt) === (filter === 'Concluídas'),
  )

  const refresh = () => setRevision((current) => current + 1)

  return (
    <AppShell
      className={className}
      header={
        <Container
          size="lg"
          className="flex min-h-17 items-center gap-4.5 py-3 max-phone:min-h-15 max-phone:gap-2.5 max-narrow:flex-wrap"
        >
          <span className="mr-auto flex items-center gap-2.75 text-[19px] font-[650] tracking-[-0.04em] max-phone:gap-1.75 max-phone:text-[17px]">
            <span className="grid size-7.5 place-items-center rounded-control rounded-bl-xs bg-primary text-on-primary">
              <Check size={20} strokeWidth={3} aria-hidden />
            </span>
            Tarefas
          </span>
          {prototype && (
            <Badge tone="accent" className="max-narrow:text-[11px]">
              Protótipo local
            </Badge>
          )}
          {showThemes && <ThemeSelector />}
        </Container>
      }
    >
      <Container className="py-[clamp(32px,6vh,70px)]">
        <PageHeader
          className="mb-6.5"
          title="Minha lista"
          eyebrow={
            <>
              <CalendarDays className="max-narrow:hidden" size={15} aria-hidden />
              <span className="first-letter:uppercase">{today.format(new Date())}</span>
            </>
          }
          trailing={total > 0 && <Progress count={done} total={total} />}
        />
        <ProjectControls
          client={client}
          projects={projects}
          selected={projectId}
          disabled={busy !== null || loadFailed}
          onSelect={selectProject}
          onCreate={(project) => {
            setProjects((current) =>
              [project, ...current.filter((item) => item.id !== project.id)].slice(0, 100),
            )

            selectProject(project.id)
            setFeedback(`Projeto criado. ${project.name}`)
          }}
        />
        <form
          className={`${panel} group/field mb-6 grid grid-cols-[1fr_auto] items-start gap-1.5 p-2.25
            focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus`}
          onSubmit={add}
          aria-label="Criar tarefa"
        >
          <TextField
            label="Nova tarefa"
            embedded
            hideLabel
            placeholder="O que precisa ser feito?"
            autoComplete="off"
            maxLength={maxTitleLength}
            error={validation}
            value={title}
            disabled={busy !== null || loadFailed}
            onChange={(event) => {
              setTitle(event.target.value)
              setValidation('')
            }}
          />
          <Button
            type="submit"
            className="max-phone:px-2.5 max-phone:py-0"
            loading={busy === 'create'}
            loadingLabel="Salvando"
            disabled={busy !== null || loadFailed}
          >
            <Plus className="max-phone:hidden" size={18} aria-hidden />
            Adicionar
          </Button>
        </form>
        <section className={panel} aria-label="Tarefas recentes">
          <div
            className="flex items-center justify-between border-b border-line py-1.75 pr-3.25 pl-5
            max-phone:py-1.5 max-phone:pr-1.75 max-phone:pl-3"
          >
            <fieldset
              aria-label="Filtrar tarefas"
              className="flex items-center gap-5 max-phone:gap-3 max-narrow:gap-2.25"
            >
              {filters.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="group relative flex min-h-11 cursor-pointer items-center gap-1.75
                    text-sm/normal font-[550] text-muted hover:text-foreground aria-pressed:text-primary max-phone:text-[13px]
                    after:absolute after:inset-x-0 after:-bottom-2 after:h-0.5 aria-pressed:after:bg-current max-phone:after:-bottom-1.75"
                  onClick={() => setFilter(name)}
                  aria-pressed={filter === name}
                >
                  {name}
                  <span
                    className="min-w-5.25 rounded-[7px] bg-surface-muted px-1.5 text-xs/5 group-aria-pressed:bg-accent max-phone:hidden"
                    aria-hidden
                  >
                    {counts[name]}
                  </span>
                </button>
              ))}
            </fieldset>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Atualizar tarefas"
              title="Atualizar tarefas"
              disabled={busy !== null}
              onClick={refresh}
            >
              <RefreshCw size={16} aria-hidden />
            </Button>
          </div>
          {error && (
            <Notice className="m-3.5" tone="error">
              {error}
              {loadFailed && (
                <div className="mt-2.5 flex">
                  <Button size="sm" variant="secondary" onClick={refresh}>
                    Tentar novamente
                  </Button>
                </div>
              )}
            </Notice>
          )}
          {busy === 'list' ? (
            <Skeleton rows={4} label="Carregando tarefas" />
          ) : visible.length ? (
            <ul className="px-5 max-phone:px-3">
              {visible.map((task) => (
                <li key={task.id} className="not-first:border-t border-line">
                  <ListRow
                    compact
                    title={task.title}
                    completed={!!task.completedAt}
                    description={
                      !projectId &&
                      task.projectId && (
                        <span className="inline-flex max-w-full items-center gap-1.5 text-xs wrap-anywhere">
                          <Folder className="shrink-0" size={13} aria-hidden />
                          {projects.find((p) => p.id === task.projectId)?.name ?? 'Projeto'}
                        </span>
                      )
                    }
                    leading={
                      task.completedAt ? (
                        <span className="-ml-2.25 grid size-10 flex-none place-items-center text-success">
                          <CircleCheck className="fill-success-bg" size={21} aria-hidden />
                          <span className="sr-only">Concluída</span>
                        </span>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="-ml-2.25"
                          aria-label={`Concluir ${task.title}`}
                          disabled={busy !== null}
                          loading={busy === task.id}
                          onClick={() => complete(task.id)}
                        >
                          <Circle size={21} aria-hidden />
                        </Button>
                      )
                    }
                    action={
                      <time
                        className="flex-none text-[13px] text-muted max-phone:text-xs/normal"
                        dateTime={task.createdAt}
                        title={new Date(task.createdAt).toLocaleString('pt-BR')}
                      >
                        <span className="sr-only">Criada em </span>
                        {dateLabel.format(new Date(task.createdAt))}
                      </time>
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            !loadFailed && (
              <EmptyState
                title={
                  total === 0
                    ? 'Sua lista está vazia'
                    : filter === 'Pendentes'
                      ? 'Tudo em dia'
                      : 'Nenhuma tarefa concluída'
                }
                description={
                  total === 0
                    ? 'Adicione a primeira tarefa no campo acima.'
                    : 'Veja a lista completa para acompanhar as outras tarefas.'
                }
                action={
                  total > 0 && (
                    <Button variant="secondary" size="sm" onClick={() => setFilter('Todas')}>
                      Ver todas
                    </Button>
                  )
                }
              />
            )
          )}
        </section>
        <span aria-live="polite" className="sr-only">
          {feedback}
        </span>
        <p className="mt-4.5 text-center text-[13px] text-muted">
          {prototype
            ? 'Dados de exemplo. Recarregue a página para restaurar a lista.'
            : 'A lista mostra até 100 tarefas, da mais recente à mais antiga.'}
        </p>
      </Container>
    </AppShell>
  )
}
