import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import type { ReactNode } from 'react'

const tones = {
  error: { icon: CircleAlert, colors: 'bg-danger-bg text-danger' },
  success: { icon: CircleCheck, colors: 'bg-success-bg text-success' },
  info: { icon: Info, colors: 'bg-accent text-primary' },
}

export function Notice({
  tone = 'info',
  children,
  className = '',
}: {
  tone?: keyof typeof tones
  children: ReactNode
  className?: string
}) {
  const { icon: Icon, colors } = tones[tone]

  return (
    <div
      className={`flex items-start gap-2 rounded-control px-3.5 py-3 text-sm/normal wrap-anywhere ${colors} ${className}`}
      data-tone={tone}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon className="mt-0.5 flex-none" size={17} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
