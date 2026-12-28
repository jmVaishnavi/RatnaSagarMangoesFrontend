import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
import { SITE_CONFIG } from '../config/siteConfig'
import { backendStatus } from '../services/firebaseService'
import { useAdminAuth } from './AdminAuthContext'

export default function AdminLoginPage() {
  const { isAdminAuthenticated, login } = useAdminAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState(backendStatus.isFirebaseConfigured ? '' : 'admin@ratnasagar.in')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isAdminAuthenticated) {
      navigate('/admin', { replace: true })
    }
  }, [isAdminAuthenticated, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const res = await login({ email, password })
    setSubmitting(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    navigate('/admin', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#EBE7DC] px-5 py-12 text-[#2C1A10]">
      <div className="mb-6 w-full max-w-[440px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#6B3E26] hover:text-[#2C1A10]"
        >
          <ArrowLeft size={16} /> Back to storefront
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[440px] overflow-hidden rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_24px_60px_rgba(44,26,16,0.12)]"
      >
        <div className="bg-[#2C1A10] px-8 py-7 text-center text-[#F6F3EC]">
          <div className="mx-auto mb-3 inline-flex items-center rounded-[14px] bg-[#F6F3EC] px-3 py-1.5">
            <img
              src={SITE_CONFIG.logoUrl}
              alt={SITE_CONFIG.brandName}
              className="h-[44px] w-auto object-contain"
            />
          </div>
          <p className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-bold tracking-[0.12em] text-[#E8AB37] uppercase">
            <ShieldCheck size={14} /> Admin Control Console
          </p>
          <h1 className="mt-1 font-editorial-semi text-[28px] leading-tight">
            Owner sign in
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-7 sm:p-8">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
              Admin email
            </label>
            <div className="relative">
              <Mail size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#6B3E26]" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-[14px] border border-[#D6CEBF] bg-white py-3 pr-4 pl-10 text-[15px] focus:border-[#C97A16] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
              Password
            </label>
            <div className="relative">
              <Lock size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#6B3E26]" />
              <input
                id="admin-password"
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                className="w-full rounded-[14px] border border-[#D6CEBF] bg-white py-3 pr-11 pl-10 text-[15px] focus:border-[#C97A16] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#66584D] hover:text-[#2C1A10]"
              >
                {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-[12px] bg-[#F4D8CC] px-3.5 py-2.5 text-[13.5px] font-medium text-[#9E2711]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-gold h-[50px] w-full cursor-pointer text-[16px] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Open Admin Dashboard'}
          </button>

          {!backendStatus.isFirebaseConfigured && (
            <div className="rounded-[14px] border border-[#D6CEBF] bg-[#EBE7DC]/75 px-4 py-3 text-[12.5px] text-[#66584D]">
              <p className="font-semibold text-[#2C1A10]">Local preview mode (Firebase not connected yet):</p>
              <p className="mt-0.5 font-mono text-[12px]">
                admin@ratnasagar.in / admin123
              </p>
            </div>
          )}
        </form>
      </motion.div>
    </div>
  )
}
