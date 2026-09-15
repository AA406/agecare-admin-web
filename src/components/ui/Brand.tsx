export function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className={`brand ${light ? 'brand-light' : ''}`}>
      Age<span>Care</span>
      <span className="brand-dot" aria-hidden="true">
        .
      </span>
    </span>
  )
}
