import type { ComponentProps } from 'react'

type BoxProps = ComponentProps<'div'>

const sizes = {
  sm: 'max-w-[560px] px-6 max-phone:px-3.5',
  md: 'max-w-[820px] px-6 max-phone:px-3.5',
  lg: 'max-w-[1120px] px-7 max-phone:px-4',
  full: 'px-6 max-phone:px-3.5',
}

const gaps = { none: 'gap-0', xs: 'gap-1', sm: 'gap-2', md: 'gap-4', lg: 'gap-6', xl: 'gap-8' }

const alignments = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
  baseline: 'items-baseline',
}

const distributions = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  'space-between': 'justify-between',
}

export type ContainerProps = BoxProps & {
  size?: keyof typeof sizes
}

export function Container({ size = 'md', className = '', ...props }: ContainerProps) {
  return <div {...props} className={`mx-auto w-full ${sizes[size]} ${className}`} data-size={size} />
}

export type StackProps = BoxProps & {
  direction?: 'row' | 'column'
  gap?: keyof typeof gaps
  align?: keyof typeof alignments
  justify?: keyof typeof distributions
  wrap?: boolean
}

export function Stack({
  direction = 'column',
  gap = 'md',
  align = direction === 'row' ? 'center' : 'stretch',
  justify = 'start',
  wrap = direction === 'row',
  className = '',
  ...props
}: StackProps) {
  return (
    <div
      {...props}
      className={[
        'flex *:min-w-0 *:wrap-anywhere',
        direction === 'row' ? 'flex-row' : 'flex-col',
        wrap ? 'flex-wrap' : 'flex-nowrap',
        gaps[gap],
        alignments[align],
        distributions[justify],
        className,
      ].join(' ')}
    />
  )
}

export type GridProps = BoxProps & {
  /** Largura mínima em pixels. Em espaços menores, a coluna ocupa a largura disponível. */
  minItemWidth?: number
  gap?: keyof typeof gaps
}

export function Grid({ minItemWidth = 240, gap = 'md', className = '', style, ...props }: GridProps) {
  const gridStyle = { '--item-width': `${Math.max(1, minItemWidth)}px`, ...style }

  return (
    <div
      {...props}
      className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,var(--item-width)),1fr))] *:min-w-0 *:wrap-anywhere ${gaps[gap]} ${className}`}
      style={gridStyle}
    />
  )
}
