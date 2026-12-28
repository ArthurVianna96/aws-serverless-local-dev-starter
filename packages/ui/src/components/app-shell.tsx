import { type ComponentProps, type ReactNode, useId } from 'react'

export type AppShellProps = ComponentProps<'div'> & {
  header?: ReactNode
  navigation?: ReactNode
  navigationLabel?: string
  footer?: ReactNode
}

export function AppShell({
  header,
  navigation,
  navigationLabel = 'Principal',
  children,
  footer,
  className = '',
  ...props
}: AppShellProps) {
  const contentId = useId()

  return (
    <div
      {...props}
      className={`@container/shell relative flex min-h-svh flex-col bg-background font-sans text-foreground ${className}`}
    >
      <a
        className="absolute start-3 top-3 z-1 rounded-control bg-primary px-4 py-2 text-on-primary not-focus:[clip-path:inset(50%)]"
        href={`#${contentId}`}
      >
        Ir para o conteúdo
      </a>
      {header && <header className="border-b border-line bg-surface">{header}</header>}
      <div className="flex flex-1 flex-col @3xl/shell:flex-row">
        {navigation && (
          <nav
            aria-label={navigationLabel}
            className="flex min-w-0 flex-wrap gap-1.5 border-b border-line bg-surface px-4 py-3 wrap-anywhere
              @3xl/shell:flex-[0_0_216px] @3xl/shell:flex-col @3xl/shell:flex-nowrap
              @3xl/shell:border-e @3xl/shell:border-b-0 @3xl/shell:py-6"
          >
            {navigation}
          </nav>
        )}
        <main id={contentId} tabIndex={-1} className="min-w-0 flex-1 focus-visible:-outline-offset-3">
          {children}
        </main>
      </div>
      {footer && <footer className="border-t border-line bg-surface">{footer}</footer>}
    </div>
  )
}
