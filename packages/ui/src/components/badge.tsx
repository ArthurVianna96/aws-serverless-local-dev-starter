import type { ReactNode } from 'react'

const tones = {
  neutral: 'bg-surface-muted text-muted',
  accent: 'bg-accent text-primary',
  success: 'bg-success-bg text-success',
}

export function Badge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: keyof typeof tones
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.25 py-0.75 text-xs/[1.4] font-[550] ${tones[tone]} ${className}`}
      data-tone={tone}
    >
      {children}
    </span>
  )
}
