import {
  createProjectSchema,
  maxInitialTasks,
  maxProjectNameLength,
  type Project,
} from '@starter/contracts/projects'
import { maxTitleLength } from '@starter/contracts/tasks'
import { Button } from '@starter/ui/components/button'
import { Notice } from '@starter/ui/components/notice'
import { TextField } from '@starter/ui/components/text-field'
import { ChevronDown, FolderOpen, FolderPlus, Plus, X } from 'lucide-react'
import { type FormEvent, useId, useRef, useState } from 'react'
import type { TaskClient } from './task-client'

type ProjectControlsProps = {
  client: TaskClient
  projects: Project[]
  selected?: string
  disabled: boolean
  onSelect: (id?: string) => void
  onCreate: (project: Project) => void
}

export function ProjectControls({
  client,
  projects,
  selected,
  disabled,
  onSelect,
  onCreate,
}: ProjectControlsProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const projectId = useRef('')
  const [rows, setRows] = useState<string[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function open() {
    dialog.current?.querySelector('form')?.reset()
    projectId.current = crypto.randomUUID()
    setRows([crypto.randomUUID()])
    setError('')
    dialog.current?.showModal()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saving) {
      return
    }

    const form = new FormData(event.currentTarget)

    const input = createProjectSchema.safeParse({
      id: projectId.current,
      name: form.get('project'),
      tasks: rows.map((id) => ({ id, title: form.get(id) })),
    })

    if (!input.success) {
      setError('Preencha o nome do projeto e o título de cada tarefa.')

      return
    }

    setSaving(true)
    setError('')

    try {
      const project = await client.createProject(input.data)
      dialog.current?.close()
      onCreate(project)
    } catch {
      setError('Não foi possível criar o projeto. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <label className="relative flex min-w-0 items-center text-sm font-medium text-foreground">
        <FolderOpen size={17} aria-hidden className="pointer-events-none absolute left-0 text-primary" />
        <span className="sr-only">Filtrar por projeto</span>
        <select
          className="min-h-9 min-w-0 field-sizing-content cursor-pointer appearance-none truncate rounded-control bg-transparent pr-6 pl-6.5 disabled:cursor-default"
          value={selected ?? ''}
          disabled={disabled}
          onChange={(event) => onSelect(event.target.value || undefined)}
        >
          <option value="">Todos os projetos</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <ChevronDown size={15} aria-hidden className="pointer-events-none absolute right-0 text-muted" />
      </label>
      <Button variant="secondary" size="sm" disabled={disabled} onClick={open}>
        <FolderPlus size={16} aria-hidden />
        Novo projeto
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={heading}
        onCancel={(event) => {
          if (saving) {
            event.preventDefault()
          }
        }}
        className="m-auto max-h-[90dvh] w-[min(30rem,92vw)] rounded-2xl border border-line bg-surface text-foreground shadow-xl backdrop:bg-black/40"
      >
        <form onSubmit={submit}>
          <div className="grid gap-5 p-6 max-phone:p-4">
            <h2 id={heading} className="text-xl font-semibold tracking-tight">
              Novo projeto
            </h2>
            <TextField
              label="Nome do projeto"
              name="project"
              placeholder="Ex. Lançamento do site"
              maxLength={maxProjectNameLength}
              required
              disabled={saving}
            />
            <fieldset className="min-w-0" disabled={saving}>
              <legend className="mb-1.5 w-full text-sm font-medium">
                Tarefas iniciais
                <span className="float-right text-xs/5 text-muted">
                  {rows.length} de {maxInitialTasks}
                </span>
              </legend>
              <div className="grid gap-2">
                {rows.map((id, index) => (
                  <div key={id} className="flex items-center gap-1">
                    <TextField
                      className="flex-1"
                      label={`Tarefa ${index + 1}`}
                      name={id}
                      hideLabel
                      required
                      maxLength={maxTitleLength}
                      placeholder={`Tarefa ${index + 1}`}
                    />
                    {rows.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remover tarefa ${index + 1}`}
                        onClick={() => setRows(rows.filter((key) => key !== id))}
                      >
                        <X aria-hidden size={16} />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <Button
                variant="ghost"
                className="mt-2"
                size="sm"
                disabled={rows.length >= maxInitialTasks}
                onClick={() => setRows([...rows, crypto.randomUUID()])}
              >
                <Plus size={16} aria-hidden />
                Adicionar tarefa
              </Button>
            </fieldset>
            {error && <Notice tone="error">{error}</Notice>}
          </div>
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface px-6 py-4 max-phone:px-4">
            <Button variant="ghost" disabled={saving} onClick={() => dialog.current?.close()}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving} loadingLabel="Criando…">
              Criar projeto
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  )
}
