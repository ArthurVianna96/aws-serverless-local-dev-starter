import { type ComponentProps, useId } from 'react'

export type TextFieldProps = ComponentProps<'input'> & {
  label: string
  hideLabel?: boolean
  /** Remove a borda. Use group/field no contêiner quando ele indicar o foco. */
  embedded?: boolean
  error?: string
  hint?: string
}

export function TextField({
  label,
  hideLabel,
  embedded = false,
  hint,
  error,
  id,
  className = '',
  'aria-describedby': describedBy,
  ...props
}: TextFieldProps) {
  const fieldId = useId()
  const inputId = id ?? fieldId
  const detailsId = `${inputId}-details`

  return (
    <div className={`grid min-w-0 gap-1.5 text-start ${className}`}>
      <label
        htmlFor={inputId}
        className={`text-sm/normal font-[550] text-foreground ${hideLabel ? 'sr-only' : ''}`}
      >
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        className={[
          'h-10 w-full min-w-0 rounded-control bg-surface px-3 font-normal text-foreground placeholder:text-muted',
          embedded
            ? 'border-0 text-base/normal group-focus-within/field:outline-none max-phone:px-1.5'
            : 'border border-control text-sm/normal aria-invalid:border-danger',
        ].join(' ')}
        aria-invalid={!!error}
        aria-describedby={
          [describedBy, (error || hint) && detailsId].filter(Boolean).join(' ') || undefined
        }
      />
      {(error || hint) && (
        <span
          id={detailsId}
          role={error ? 'alert' : undefined}
          className={`text-[13px] ${error ? 'text-danger' : 'text-muted'} ${embedded ? 'px-3 pb-1.25' : ''}`}
        >
          {error || hint}
        </span>
      )}
    </div>
  )
}
