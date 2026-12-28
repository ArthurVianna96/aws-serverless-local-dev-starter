export function Skeleton({
  label = 'Carregando itens',
  rows = 3,
  className = '',
}: {
  label?: string
  rows?: number
  className?: string
}) {
  return (
    <div className={className} role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, row) => row + 1).map((row) => (
        <span
          key={row}
          aria-hidden="true"
          className="flex items-center gap-4 px-4 py-5 motion-safe:animate-skeleton"
        >
          <span className="size-5 rounded-[5px] bg-line" />
          <span className={`h-3.25 rounded-[5px] bg-line ${row % 2 ? 'w-[64%]' : 'w-[48%]'}`} />
        </span>
      ))}
    </div>
  )
}
