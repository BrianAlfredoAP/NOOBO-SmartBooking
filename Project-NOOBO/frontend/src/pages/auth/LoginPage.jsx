import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Building2, Eye, EyeOff, UserRound } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import { validateDemoLoginInput } from '../../data/demo-user.js'
import { useAuth } from '../../context/auth-context.js'
import { Navigate, useNavigate } from 'react-router'
import primaryLogo from '../../assets/brand/NOOBO-Primary-Dark.svg'
<<<<<<< HEAD
import { apiLogin, apiMe, clearTokens } from '../../api/client.js'
=======
import { apiLogin, apiMe, apiRequest, clearTokens } from '../../api/client.js'
>>>>>>> 615df66c8771fed4b512830664d684f5e9c91022

const roles = [
  { id: 'peminjam', label: 'Peminjam', icon: UserRound },
  { id: 'logistik', label: 'Logistik Kampus', icon: Building2 },
]

function LoginPage() {
  const [role, setRole] = useState('peminjam')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [emailTouched, setEmailTouched] = useState(false)
  const [passwordTouched, setPasswordTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loginMessage, setLoginMessage] = useState('')
  const [loginMessageError, setLoginMessageError] = useState(false)
  const [helpMessage, setHelpMessage] = useState('')
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const pullStartY = useRef(null)
  const pullDistanceRef = useRef(0)
  const { user, loading: sessionLoading, startDemoSession } = useAuth()
  const navigate = useNavigate()
  const passwordId = useId()
  const passwordErrorId = `${passwordId}-error`

  const validationErrors = validateDemoLoginInput({ email, password })
  const emailError = validationErrors.email ?? ''
  const passwordError = validationErrors.password ?? ''
  const formValid = Object.keys(validationErrors).length === 0

  const refreshLogin = useCallback(async () => {
    setIsRefreshing(true)
    try {
      await apiRequest('', { auth: false, retry: false })
      setLoginMessage('')
      setLoginMessageError(false)
    } catch (error) {
      setLoginMessageError(true)
      setLoginMessage(error.message || 'Layanan backend tidak dapat dihubungi.')
    } finally {
      setIsRefreshing(false)
      pullDistanceRef.current = 0
      setPullDistance(0)
    }
  }, [])

  useEffect(() => {
    const isAtPageTop = () => Math.max(window.scrollY, document.documentElement.scrollTop, document.body.scrollTop) <= 1
    const onTouchStart = (event) => {
      if (!isRefreshing && isAtPageTop() && event.touches.length === 1) {
        pullStartY.current = event.touches[0].clientY
        pullDistanceRef.current = 0
      } else {
        pullStartY.current = null
      }
    }
    const onTouchMove = (event) => {
      if (pullStartY.current === null || isRefreshing || !isAtPageTop()) return
      const distance = Math.max(0, Math.min(96, event.touches[0].clientY - pullStartY.current))
      pullDistanceRef.current = distance
      setPullDistance(distance)
    }
    const onTouchEnd = () => {
      if (pullStartY.current !== null && pullDistanceRef.current >= 58 && !isRefreshing) {
        refreshLogin()
      } else {
        pullDistanceRef.current = 0
        setPullDistance(0)
      }
      pullStartY.current = null
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [isRefreshing, refreshLogin])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitted(true)
    setLoginMessage('')
    if (!formValid || loading) return

    setLoading(true)
    try {
      const apiUser = await apiLogin(email.trim(), password)
      const actualRole = apiUser.role?.toLowerCase()
      if (actualRole !== role) {
        clearTokens()
        setLoginMessageError(true)
        setLoginMessage(`Akun ini terdaftar sebagai ${actualRole === 'logistik' ? 'Logistik Kampus' : actualRole}.`)
        return
      }
      const profile = await apiMe()
      const sessionUser = { name: profile.nama, email: profile.email, role: actualRole }
      startDemoSession(sessionUser)
      navigate(actualRole === 'logistik' ? '/logistik' : '/peminjam', { replace: true })
    } catch (error) {
      setLoginMessageError(true)
      setLoginMessage(error.message)
    } finally {
      setLoading(false)
      setPassword('')
      setPasswordTouched(false)
    }
  }

  if (sessionLoading) return <main className="auth-page"><p role="status">Memeriksa sesi…</p></main>
  if (user?.role === 'peminjam') return <Navigate to="/peminjam" replace />
  if (user?.role === 'logistik') return <Navigate to="/logistik" replace />

  return (
    <main className="auth-page">
      {(pullDistance > 8 || isRefreshing) && (
        <div
          aria-label={isRefreshing ? 'Memuat ulang' : 'Tarik untuk memuat ulang'}
          className={`pull-refresh-indicator${isRefreshing ? ' is-refreshing' : ''}`}
          role="status"
          style={{ '--pull-distance': `${isRefreshing ? 0 : pullDistance}px` }}
        >
          <span className="pull-refresh-spinner" />
        </div>
      )}
      <header className="auth-header">
        <img
          src={primaryLogo}
          alt="NOOBO logo with Easy Book, Easy Use tagline"
          className="auth-logo"
        />
      </header>

      <section aria-label="Form login NOOBO" className="auth-panel">
        <form className="auth-form" noValidate onSubmit={handleSubmit}>
          <fieldset className="auth-role-group">
            <legend>Masuk sebagai</legend>
            <div className="auth-role-options" data-active-index={role === 'logistik' ? '1' : '0'}>
              <span aria-hidden="true" className="auth-role-indicator" />
              {roles.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  aria-pressed={role === id}
                  className={`auth-role-option ${role === id ? 'is-selected' : ''}`}
                  disabled={loading}
                  onClick={() => {
                    setRole(id)
                    setLoginMessage('')
                    setLoginMessageError(false)
                  }}
                  type="button"
                >
                  <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <Input
            autoComplete="username"
            error={submitted || emailTouched ? emailError : ''}
            label="Email"
            onBlur={() => setEmailTouched(true)}
            onChange={(event) => {
              setEmail(event.target.value)
              setLoginMessage('')
              setLoginMessageError(false)
            }}
            placeholder="nama@kampus.ac.id"
            required
            type="email"
            value={email}
          />
          <div className="form-field auth-password-field">
            <label className="form-field__label" htmlFor={passwordId}>
              Kata sandi <span aria-hidden="true"> *</span>
            </label>
            <div className="auth-password-control">
              <input
                id={passwordId}
                aria-describedby={(submitted || passwordTouched) && passwordError ? passwordErrorId : undefined}
                aria-invalid={(submitted || passwordTouched) && passwordError ? 'true' : undefined}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                className={`form-control auth-password-input ${(submitted || passwordTouched) && passwordError ? 'form-control--error' : ''}`}
                onBlur={() => setPasswordTouched(true)}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setLoginMessage('')
                  setLoginMessageError(false)
                }}
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                aria-pressed={showPassword}
                className="auth-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {(submitted || passwordTouched) && passwordError && <p className="form-field__message form-field__message--error" id={passwordErrorId}>{passwordError}</p>}
          </div>

          <Button
            className="auth-submit"
            disabled={!formValid}
            loading={loading}
            size="lg"
            type="submit"
          >
            <span>Login</span>
            {!loading && <ArrowRight size={17} aria-hidden="true" />}
          </Button>

          <p aria-live="polite" className={`auth-feedback ${loginMessageError ? 'is-error' : ''}`}>
            {loginMessage}
          </p>
        </form>

        <p className="auth-help">
          <span>Butuh Bantuan?</span>{' '}
          <button className="auth-help-link" onClick={() => setHelpMessage('Kontak layanan bantuan belum tersedia.')} type="button">
            Kontak Kami
          </button>
        </p>
        {helpMessage && <p className="auth-help-feedback" role="status">{helpMessage}</p>}
      </section>
    </main>
  )
}

export default LoginPage
