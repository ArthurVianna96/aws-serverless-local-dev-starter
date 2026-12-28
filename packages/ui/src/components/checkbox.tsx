import { Check } from 'lucide-react'
import type { ComponentProps } from 'react'

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: string
  hideLabel?: boolean
}

export function Checkbox({ label, hideLabel, className = '', ...props }: CheckboxProps) {
  return (
    <label
      className={`inline-flex cursor-pointer items-center text-sm/normal text-foreground has-disabled:cursor-not-allowed has-disabled:text-muted ${className}`}
    >
      <span className="grid size-8 flex-none place-items-center">
        <input
          {...props}
          type="checkbox"
          className="peer col-start-1 row-start-1 size-4.75 cursor-pointer appearance-none
            rounded-md border-[1.5px] border-control bg-surface checked:border-primary checked:bg-primary
            disabled:cursor-not-allowed disabled:bg-surface-muted forced-colors:appearance-auto"
        />
        <Check
          className="pointer-events-none invisible col-start-1 row-start-1 text-on-primary
            peer-checked:visible peer-disabled:text-muted forced-colors:hidden"
          size={14}
          strokeWidth={3}
          aria-hidden="true"
        />
      </span>
      <span className={hideLabel ? 'sr-only' : ''}>{label}</span>
    </label>
  )
}
