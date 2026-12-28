import { LoaderCircle } from 'lucide-react'
import type { ComponentProps } from 'react'

const variants = {
  primary: 'border-transparent bg-primary text-on-primary enabled:hover:bg-primary-hover',
  secondary: 'border-line bg-surface text-foreground enabled:hover:bg-accent enabled:hover:text-primary',
  ghost: 'border-transparent text-muted enabled:hover:bg-accent enabled:hover:text-primary',
}

const sizes = {
  default: 'min-h-10 px-4 py-2 text-sm/[1.4]',
  sm: 'min-h-8.5 px-3 py-1.5 text-[13px] leading-[1.4]',
  icon: 'min-h-10 w-10 p-0 text-sm/[1.4]',
}

export type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  loading?: boolean
  loadingLabel?: string
}

export function Button({
  children,
  className = '',
  variant = 'primary',
  size = 'default',
  type = 'button',
  loading = false,
  loadingLabel,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={[
        'inline-flex flex-none items-center justify-center gap-2 rounded-control border font-semibold',
        'transition-[background-color] duration-150 ease-[ease]',
        variants[variant],
        sizes[size],
        loading
          ? 'cursor-progress'
          : 'cursor-pointer disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted',
        className,
      ].join(' ')}
      data-variant={variant}
      data-size={size}
      aria-busy={loading}
      disabled={disabled || loading}
    >
      {loading && <LoaderCircle className="motion-safe:animate-loader" size={17} aria-hidden="true" />}
      {loading ? size !== 'icon' && (loadingLabel ?? children) : children}
    </button>
  )
}
