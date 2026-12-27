export default function LineChevron({ direction = 'right', className = '', size = 18 }) {
  const path = direction === 'left' ? 'M15 5.5 8.5 12 15 18.5' : 'M9 5.5 15.5 12 9 18.5'

  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d={path} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}
