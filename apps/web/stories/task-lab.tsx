import { Badge } from '@starter/ui/components/badge'
import { Button } from '@starter/ui/components/button'
import { Checkbox } from '@starter/ui/components/checkbox'
import { useRef, useState } from 'react'
import { prototypeTasks, type Trace } from '../src/prototype'
import { TaskScreen } from '../src/task-screen'

function Session({
  initialDelay,
  showThemes,
  reset,
}: {
  initialDelay: number
  showThemes?: boolean
  reset: () => void
}) {
  const [traces, setTraces] = useState<(Trace & { id: string })[]>([])
  const [delay, setDelay] = useState(initialDelay)
  const [failNext, setFailNext] = useState(false)
  // Os controles são consultados na chamada, sem reconstruir o cliente ou apagar tarefas.
  const controls = useRef({ delay, failNext })

  const [client] = useState(() =>
    prototypeTasks({
      delay: () => controls.current.delay,
      shouldFail: () => {
        if (!controls.current.failNext) {
          return false
        }

        controls.current.failNext = false
        setFailNext(false)

        return true
      },
      onTrace: (trace) => {
        const record = { ...trace, id: crypto.randomUUID() }

        setTraces((current) => [...current, record].slice(-8))
      },
    }),
  )

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_350px] bg-background text-foreground max-tablet:grid-cols-1">
      <TaskScreen className="max-tablet:min-h-auto" client={client} prototype showThemes={showThemes} />
      <aside
        className="min-w-0 border-l border-line bg-surface px-6 py-7 text-sm/normal max-tablet:border-t max-tablet:border-l-0"
        aria-label="Simulação e contrato"
      >
        <h2 className="text-xl/normal font-[630] tracking-tight">Laboratório</h2>
        <p className="mt-1.5 mb-4 text-muted">
          Altere a próxima resposta e acompanhe a tela. Os dados ficam neste navegador.
        </p>
        <label className="mt-6 mb-2 block">
          Latência <span className="float-right text-muted">{delay} ms</span>
          <input
            className="mt-1.5 block w-full accent-primary"
            type="range"
            min="0"
            max="3000"
            step="50"
            value={delay}
            onChange={(event) => {
              controls.current.delay = event.target.valueAsNumber
              setDelay(controls.current.delay)
            }}
          />
        </label>
        <Checkbox
          label="Falhar na próxima resposta"
          checked={failNext}
          onChange={(event) => {
            controls.current.failNext = event.target.checked
            setFailNext(event.target.checked)
          }}
        />
        <Button className="mt-4 w-full" variant="secondary" onClick={reset}>
          Reiniciar cenário
        </Button>
        <h3 className="mt-8 text-[17px] font-[630] tracking-tight">Contrato</h3>
        <p className="mt-1.5 mb-4 text-muted">
          Até oito chamadas simuladas, da mais recente à mais antiga.
        </p>
        {traces.toReversed().map((trace) => (
          <details key={trace.id} className="border-t border-line py-2.75">
            <summary className="cursor-pointer wrap-anywhere text-[13px]">
              {trace.operation}
              <Badge className="ml-1.5" tone={trace.failed ? 'neutral' : 'success'}>
                {trace.failed ? 'Erro' : 'OK'}
              </Badge>
            </summary>
            <pre className="mt-2.5 rounded-control bg-surface-muted p-3 text-xs/normal whitespace-pre-wrap wrap-anywhere">
              {JSON.stringify({ request: trace.request ?? null, response: trace.response }, null, 2)}
            </pre>
          </details>
        ))}
      </aside>
    </div>
  )
}

export function Lab({ initialDelay, showThemes }: { initialDelay: number; showThemes?: boolean }) {
  const [run, setRun] = useState(0)

  return (
    <Session
      key={`${run}-${initialDelay}`}
      initialDelay={initialDelay}
      showThemes={showThemes}
      reset={() => setRun(run + 1)}
    />
  )
}
