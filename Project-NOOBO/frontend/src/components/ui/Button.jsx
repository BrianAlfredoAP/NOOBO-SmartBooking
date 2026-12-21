import { useEffect, useId } from 'react'
import { setMutationLoading } from './mutation-loading.js'

const variants = {
  primary: 'ui-button--primary',
  secondary: 'ui-button--secondary',
  tertiary: 'ui-button--tertiary',
  destructive: 'ui-button--destructive',
  muted: 'ui-button--muted',
}

function Button({ variant = 'primary', size = 'md', className = '', loading = false, disabled = false, children, ...props }) {
  const loadingId = useId()
  const variantClass = variants[variant] ?? variants.primary

  useEffect(() => {
    setMutationLoading(loadingId, loading)
    return () => setMutationLoading(loadingId, false)
  }, [loading, loadingId])

  return (
    <button
      aria-busy={loading || undefined}
      className={`ui-button ui-button--${size} ${variantClass} ${className}`.trim()}
      disabled={disabled || loading}
      {...props}
    >
      {children}
      {loading && <span aria-hidden="true" className="ui-button__loading-dots"><i /><i /><i /></span>}
    </button>
  )
}

export default Button
