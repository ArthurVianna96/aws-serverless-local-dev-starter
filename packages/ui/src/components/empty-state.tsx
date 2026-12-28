import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({
  title,
  description,
  action,
  className = '',
}: {
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={`grid justify-items-center gap-1.5 px-4 py-10 text-center ${className}`}>
      <div className="mb-2.5 grid size-12 place-items-center rounded-2xl bg-accent text-primary">
        <Inbox size={22} aria-hidden="true" />
      </div>
      <strong className="text-[17px] font-semibold text-foreground">{title}</strong>
      <p className="max-w-[44ch] text-sm/normal text-muted">{description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
