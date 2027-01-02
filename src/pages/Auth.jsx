import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { backendStatus } from '../services/firebaseService'
import { TRIO_IMAGES } from '../data/products'
import JarCutout from '../components/JarCutout'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Auth({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [resetMessage, setResetMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login, signup, loginWithGoogle, sendPasswordReset, isAuthenticated, isFirebaseAuth, authReady, profileLoading, profileError, retryProfileInit } = useAuth()
  const { openCart } = useCart()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo = location.state?.from || '/shop'
  const reasonMessage = location.state?.reason || ''
  const reopenCart = Boolean(location.state?.openCart)

  useEffect(() => {
    setMode(initialMode)
    setError('')
    setResetMessage('')
    if (initialMode === 'signup') setForgotMode(false)
  }, [initialMode])

  // Navigate ONLY after onAuthStateChanged -> getOrCreateProfile -> readProfile -> setProfile finishes
  useEffect(() => {
    if (authReady && !profileLoading && isAuthenticated && !profileError) {
      navigate(redirectTo, { replace: true })
      if (reopenCart) {
        setTimeout(() => openCart(), 120)
      }
    }
  }, [authReady, profileLoading, isAuthenticated, profileError, navigate, redirectTo, reopenCart, openCart])

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setResetMessage('')
    setForgotMode(false)
    navigate(nextMode === 'signup' ? '/signup' : '/login', {
      replace: true,
      state: location.state,
    })
  }

  const handlePasswordReset = async (e) => {
    e.preventDefault()
    const cleanEmail = email.trim()
    setError('')
    setResetMessage('')
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    setLoading(true)
    const res = await sendPasswordReset(cleanEmail)
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setResetMessage(
      `If an account exists for ${res.email}, a password reset link has been sent. Please check your inbox and spam folder.`
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const cleanEmail = email.trim()

    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your name.')
      return
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    const result =
      mode === 'signup'
        ? await signup({ name, email: cleanEmail, password })
        : await login({ email: cleanEmail, password })
    setLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
    // Navigation happens automatically in the effect above once the auth listener completes profile initialization.
  }

  const handleGoogleLogin = async () => {
    setError('')
    setLoading(true)
    const result = await loginWithGoogle()
    setLoading(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    // Navigation happens automatically in the effect above once the auth listener completes profile initialization.
  }

  return (
    <section className="min-h-[calc(100vh-72px)] bg-[#EBE7DC] pt-[98px] pb-20 md:pt-[118px] md:pb-28">
      <div className="mx-auto max-w-[1120px] px-5 md:px-8 lg:px-10">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-[16px] font-medium text-[#6B3E26] transition-colors hover:text-[#2C1A10]"
        >
          <ArrowLeft size={17} /> Back to RatnaSagar Mangoes
        </Link>

        <div className="grid grid-cols-1 overflow-hidden rounded-[32px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_28px_70px_rgba(44,26,16,0.1)] lg:grid-cols-12">
          {/* Left Rich Mango Bark Brown Panel */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#2C1A10] p-8 text-[#F6F3EC] sm:p-10 lg:col-span-5 lg:p-12">
            <div
              aria-hidden="true"
              className="mango-dark-glow pointer-events-none absolute bottom-0 left-1/2 h-[340px] w-[340px] -translate-x-1/2 rounded-full"
            />
            <div className="relative z-10">
              <p className="type-eyebrow-dark">RatnaSagar account</p>
              <h1 className="mt-3 font-editorial text-[44px] leading-[0.95] tracking-[-0.025em] text-[#F6F3EC] sm:text-[52px]">
                Orchard fresh,
                <br />
                reserved.
              </h1>
              <p className="mt-4 max-w-[320px] text-[17px] leading-[1.55] text-[#CBBBA8]">
                Sign in to place Pune &amp; Bangalore orders, manage your basket and stay updated on seasonal harvest dispatches.
              </p>
            </div>

            <div className="relative z-10 mt-10 flex h-[220px] items-end justify-center">
              <div className="-mr-8 h-[72%] -rotate-12">
                <JarCutout
                  src={TRIO_IMAGES[0].src}
                  alt={TRIO_IMAGES[0].alt}
                  className="h-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
                />
              </div>
              <div className="relative z-10 h-[96%]">
                <JarCutout
                  src={TRIO_IMAGES[1].src}
                  alt={TRIO_IMAGES[1].alt}
                  className="h-full drop-shadow-[0_24px_34px_rgba(0,0,0,0.6)]"
                />
              </div>
              <div className="-ml-8 h-[72%] rotate-12">
                <JarCutout
                  src={TRIO_IMAGES[2].src}
                  alt={TRIO_IMAGES[2].alt}
                  className="h-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
                />
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-7 lg:p-14">
            {reasonMessage && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 rounded-[18px] border border-[#E8AB37]/50 bg-[#EBE7DC] px-5 py-3.5 text-[15px] font-medium text-[#2C1A10]"
              >
                {reasonMessage}
              </motion.div>
            )}

            <div className="mb-8 inline-flex w-full max-w-[300px] rounded-full border border-[#D6CEBF] bg-[#EBE7DC] p-1.5">
              {['login', 'signup'].map((tab) => {
                const active = mode === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => switchMode(tab)}
                    className={`relative flex-1 rounded-full py-2.5 text-[16px] font-semibold transition-colors cursor-pointer ${
                      active ? 'text-[#2C1A10]' : 'text-[#66584D] hover:text-[#2C1A10]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-[#E8AB37]"
                      />
                    )}
                    <span className="relative z-10">
                      {tab === 'login' ? 'Log in' : 'Sign up'}
                    </span>
                  </button>
                )
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24 }}
              >
                <h2 className="font-editorial-semi text-[34px] leading-tight tracking-[-0.02em] text-[#2C1A10] sm:text-[40px]">
                  {mode === 'login' ? 'Welcome back.' : 'Create your account.'}
                </h2>
                <p className="mt-2 text-[17px] text-[#66584D]">
                  {mode === 'login'
                    ? 'Enter your email and password or continue with Google.'
                    : 'Create your RatnaSagar account with email or Google.'}
                </p>

                {isFirebaseAuth && (
                  <div className="mt-6">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGoogleLogin}
                      className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-[#D6CEBF] bg-white px-5 text-[15.5px] font-semibold text-[#2C1A10] transition-colors hover:border-[#6B3E26] hover:bg-[#EBE7DC]/60 disabled:opacity-60"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                        <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                        <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                        <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
                        <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                    <div className="my-5 flex items-center gap-3 text-[12.5px] font-semibold text-[#66584D]">
                      <span className="h-px flex-1 bg-[#D6CEBF]" />
                      <span>OR</span>
                      <span className="h-px flex-1 bg-[#D6CEBF]" />
                    </div>
                  </div>
                )}

                <form onSubmit={forgotMode && mode === 'login' ? handlePasswordReset : handleSubmit} noValidate className={`${isFirebaseAuth ? '' : 'mt-8 '}space-y-5`}>
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-name" className="mb-2 block text-[15px] font-medium text-[#2C1A10]">
                        Full name
                      </label>
                      <div className="relative">
                        <User size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#6B3E26]" />
                        <input
                          id="auth-name"
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value)
                            if (error) setError('')
                          }}
                          placeholder="Rohan Kulkarni"
                          className="h-[54px] w-full rounded-full border border-[#D6CEBF] bg-white pl-11 pr-5 text-[16px] text-[#2C1A10] focus:border-[#2C1A10] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="mb-2 block text-[15px] font-medium text-[#2C1A10]">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#6B3E26]" />
                      <input
                        id="auth-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          if (error) setError('')
                        }}
                        placeholder="you@example.com"
                        className="h-[54px] w-full rounded-full border border-[#D6CEBF] bg-white pl-11 pr-5 text-[16px] text-[#2C1A10] focus:border-[#2C1A10] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <label htmlFor="auth-password" className="block text-[15px] font-medium text-[#2C1A10]">
                        Password
                      </label>
                      {mode === 'login' && isFirebaseAuth && (
                        <button
                          type="button"
                          onClick={() => {
                            setForgotMode((prev) => !prev)
                            setError('')
                            setResetMessage('')
                          }}
                          className="cursor-pointer text-[13.5px] font-semibold text-[#6B3E26] underline-offset-4 hover:text-[#2C1A10] hover:underline"
                        >
                          {forgotMode ? 'Hide reset' : 'Forgot password?'}
                        </button>
                      )}
                    </div>
                    {!forgotMode && (
                      <div className="relative">
                        <Lock size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#6B3E26]" />
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value)
                            if (error) setError('')
                          }}
                          placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                          className="h-[54px] w-full rounded-full border border-[#D6CEBF] bg-white pl-11 pr-12 text-[16px] text-[#2C1A10] focus:border-[#2C1A10] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute top-1/2 right-4 -translate-y-1/2 text-[#6B3E26] cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    )}
                  </div>

                  {forgotMode && mode === 'login' && (
                    <div className="rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC]/80 p-4 space-y-3">
                      <p className="text-[13.5px] text-[#66584D]">
                        Enter your email address above and click below to receive a Firebase password reset link. (Google-only accounts can sign in with Google or add a password inside Profile.)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={handlePasswordReset}
                          className="btn-gold h-[44px] cursor-pointer px-5 text-[14px] disabled:opacity-60"
                        >
                          {loading ? 'Sending...' : 'Send reset link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotMode(false)
                            setError('')
                            setResetMessage('')
                          }}
                          className="btn-crate-outline h-[44px] cursor-pointer px-4 text-[13.5px]"
                        >
                          Back to password
                        </button>
                      </div>
                    </div>
                  )}

                  {resetMessage && (
                    <p role="status" className="rounded-[14px] border border-[#234B26]/25 bg-[#E1EAE0] px-4 py-3 text-[14px] font-medium text-[#234B26]">
                      {resetMessage}
                    </p>
                  )}

                  {(error || profileError) && (
                    <div role="alert" className="space-y-2 text-[15px] font-medium text-[#C97A16]">
                      <p>{error || profileError}</p>
                      {profileError && (
                        <button
                          type="button"
                          onClick={retryProfileInit}
                          className="cursor-pointer text-[13.5px] font-semibold text-[#6B3E26] underline"
                        >
                          Retry loading profile
                        </button>
                      )}
                    </div>
                  )}

                  {!forgotMode && (
                    <motion.button
                      type="submit"
                      disabled={loading || profileLoading}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      className="btn-gold h-[56px] w-full cursor-pointer text-[17px] disabled:opacity-60"
                    >
                      {profileLoading
                        ? 'Preparing your profile...'
                        : loading
                          ? 'Please wait...'
                          : mode === 'login'
                            ? 'Log in & continue'
                            : 'Create account'}
                    </motion.button>
                  )}
                </form>

                <p className="mt-6 text-center text-[15px] text-[#66584D]">
                  {mode === 'login' ? (
                    <>
                      New to RatnaSagar Mangoes?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-semibold text-[#6B3E26] underline-offset-4 hover:underline cursor-pointer"
                      >
                        Create an account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-semibold text-[#6B3E26] underline-offset-4 hover:underline cursor-pointer"
                      >
                        Log in
                      </button>
                    </>
                  )}
                </p>

                <p className="mt-5 text-center text-[13px] text-[#66584D]">
                  Auth: <strong className="text-[#234B26]">{isFirebaseAuth ? 'Firebase Live (ratnasagar-mangoes)' : backendStatus.provider}</strong>
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
