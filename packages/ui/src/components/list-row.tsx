import type { ReactNode } from 'react'

export type ListRowProps = {
  title: string
  description?: ReactNode
  leading?: ReactNode
  action?: ReactNode
  completed?: boolean
  compact?: boolean
  className?: string
}

/** Quem compõe a lista escolhe o elemento semântico externo, por exemplo um li. */
export function ListRow({
  title,
  description,
  leading,
  action,
  completed,
  compact = false,
  className = '',
}: ListRowProps) {
  return (
    <div
      className={`flex items-center bg-surface text-foreground ${compact ? 'gap-1.5 py-2.5' : 'gap-3 p-4'} ${className}`}
      data-completed={completed}
    >
      {leading}
      <div className="min-w-0 flex-1 wrap-anywhere text-[13px] text-muted">
        <strong
          className={[
            'block text-[15px]',
            compact ? 'font-medium max-phone:text-sm/normal' : 'font-[550]',
            completed ? 'text-muted line-through' : 'text-foreground',
          ].join(' ')}
        >
          {title}
        </strong>
        {description && <div className="mt-0.75">{description}</div>}
      </div>
      {action}
    </div>
  )
}
