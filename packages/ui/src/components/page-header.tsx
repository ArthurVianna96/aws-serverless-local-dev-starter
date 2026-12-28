import type { ComponentProps, ReactNode } from 'react'

export type PageHeaderProps = Omit<ComponentProps<'header'>, 'children'> & {
  title: string
  eyebrow?: ReactNode
  description?: ReactNode
  trailing?: ReactNode
}

export function PageHeader({
  title,
  eyebrow,
  description,
  trailing,
  className = '',
  ...props
}: PageHeaderProps) {
  return (
    <header
      {...props}
      className={`flex flex-wrap items-center justify-between gap-5.5 *:min-w-0 *:wrap-anywhere max-phone:gap-2.5 ${className}`}
    >
      <div>
        {eyebrow && (
          <div className="mb-1.5 flex items-center gap-2 text-sm/normal text-muted max-phone:gap-1.25 max-phone:text-xs/normal">
            {eyebrow}
          </div>
        )}
        <h1 className="text-[clamp(32px,5vw,42px)] leading-[1.1] font-[630] tracking-[-0.045em]">
          {title}
        </h1>
        {description && <div className="mt-2 max-w-[65ch] text-sm/normal text-muted">{description}</div>}
      </div>
      {trailing}
    </header>
  )
}
