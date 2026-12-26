'use client'

import { useState, Suspense } from 'react'
import { Eye, EyeOff, ArrowRight, ShieldAlert, Clock3 } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { useLogin } from '@/hooks/useAuth'
import { microgrammaBold } from '@/lib/fonts'
import { sanitizeRedirectTarget } from '@/lib/session-middleware'

const WAYPOINTS = [
  { label: 'Commerce', delay: '0.12s' },
  { label: 'Parking', delay: '0.26s' },
  { label: 'Mobility', delay: '0.4s' },
]

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()

  const isSessionExpired = searchParams.get('session_expired') === 'true'
  const isUnauthorized = searchParams.get('unauthorized') === '1'
  const nextTarget = sanitizeRedirectTarget(searchParams.get('next'))

  const login = useLogin({
    onSuccess: () => {
      router.push(nextTarget)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) return
    login.mutate({ email: email.trim(), password })
  }

  return (
    <div className="w-full max-w-[420px] rounded-3xl bg-white/64 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 p-7 sm:p-9 shadow-[0_24px_60px_-20px_rgba(16,24,23,0.28),0_2px_6px_rgba(16,24,23,0.05),inset_0_1px_0_rgba(255,255,255,0.96)]">
      {/* Brand mark */}
      <div className="mb-8 flex flex-col items-center">
        <div className="flex items-center gap-3 mb-2">
          <Image
            src="/obpark-icon.png"
            alt="OBPARK Icon"
            width={34}
            height={30}
            className="h-8 w-auto object-contain"
            priority
            unoptimized
          />
          <Image
            src="/obpark-logo-charcoal.png"
            alt="OBPARK INC Logo"
            width={190}
            height={30}
            className="h-7 w-auto object-contain"
            priority
            unoptimized
          />
        </div>
        <p className="text-xs text-[#52615B] mt-1">
          Operations &amp; Administration Portal
        </p>
      </div>

      <h1 className={`${microgrammaBold.className} text-xl font-bold text-[#1E2B28] tracking-tight`}>
        Sign in
      </h1>
      <p className="text-sm text-[#52615B] mt-1 mb-7">
        Enter your credentials to access the admin panel.
      </p>

      {isUnauthorized && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 bg-[#D94B45]/10 border border-[#D94B45]/35 text-[#B02E29] rounded-xl px-3.5 py-2.5"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#D94B45]" />
          <p className="text-[13px] font-medium leading-snug">
            Access Denied: Your account role is not authorized for the OBPARK INC Admin Portal.
          </p>
        </div>
      )}

      {isSessionExpired && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 bg-[#E99A35]/14 border border-[#E99A35]/40 text-[#8F5306] rounded-xl px-3.5 py-2.5"
        >
          <Clock3 className="h-4 w-4 shrink-0 mt-0.5 text-[#8F5306]" />
          <p className="text-[13px] font-medium leading-snug">
            Your session has expired. Please sign in again to continue.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4.5" noValidate>
        <div>
          <label
            htmlFor="email"
            className="text-[13px] font-semibold text-[#1E2B28] mb-1.5 block"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@obpark.in"
            autoFocus
            autoComplete="email"
            required
            className="w-full h-11 px-3.5 rounded-xl border border-[#A3B197] bg-[#F7FAF8] text-sm text-[#1E2B28] placeholder:text-[#52615B]/70 outline-none transition-[border-color,box-shadow,background-color] duration-150 focus:bg-white focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/60"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="text-[13px] font-semibold text-[#1E2B28] mb-1.5 block"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="w-full h-11 px-3.5 pr-11 rounded-xl border border-[#A3B197] bg-[#F7FAF8] text-sm text-[#1E2B28] placeholder:text-[#52615B]/70 outline-none transition-[border-color,box-shadow,background-color] duration-150 focus:bg-white focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/60"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#52615B] hover:text-[#1E2B28] hover:bg-[#EAF2EF] transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {login.isError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 bg-[#D94B45]/10 border border-[#D94B45]/35 rounded-xl px-3.5 py-2.5"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#D94B45]" />
            <p className="text-[13px] font-medium text-[#B02E29] leading-snug">
              {(login.error as Error)?.message || "That email and password don't match. Try again."}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={login.isPending || !email.trim() || !password}
          className="w-full h-11 mt-1 rounded-xl text-sm bg-[#101817] hover:bg-[#1E2B28] text-[#D5E24A] border border-[#2A2720] font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 active:scale-[0.985] shadow-[0_6px_18px_-8px_rgba(16,24,23,0.45)] cursor-pointer"
        >
          {login.isPending ? (
            'Signing in…'
          ) : (
            <>
              Sign in <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="text-xs text-[#52615B] text-center mt-8">
        OBPARK INC Central &middot; Restricted Access
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#D0DDD4]">
      <style>{`
        @keyframes OBPARK-dash {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: -120; }
        }
        @keyframes OBPARK-travel {
          0%   { offset-distance: 0%; opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { offset-distance: 100%; opacity: 0; }
        }
        @keyframes OBPARK-fade-up {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .OBPARK-road-line { animation: OBPARK-dash 3.2s linear infinite; }
        .OBPARK-travel-dot {
          offset-path: path('M 140 460 C 140 300, 160 180, 200 20');
          animation: OBPARK-travel 4.5s ease-in-out infinite;
        }
        .OBPARK-waypoint { animation: OBPARK-fade-up 0.7s ease-out backwards; }
        @media (prefers-reduced-motion: reduce) {
          .OBPARK-road-line, .OBPARK-travel-dot, .OBPARK-waypoint { animation: none !important; }
        }
      `}</style>

      {/* Left — Dark Spatial Brand Panel (#101817) */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-center overflow-hidden px-12 py-10 bg-[#101817]">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 65% 45% at 62% 24%, rgba(213, 226, 74, 0.13), transparent 68%), radial-gradient(ellipse 60% 50% at 22% 82%, rgba(35, 134, 90, 0.16), transparent 65%), linear-gradient(rgba(163,177,151,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(163,177,151,0.05) 1px, transparent 1px)',
            backgroundSize: 'auto, auto, 44px 44px, 44px 44px',
          }}
        />

        <div className="relative z-10 h-[460px] w-full my-4">
          <svg
            viewBox="0 0 400 480"
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="roadFade" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#839D92" stopOpacity="0" />
                <stop offset="28%" stopColor="#23865A" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#D5E24A" stopOpacity="0.96" />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <path d="M 40 480 L 195 10" stroke="#839D92" strokeOpacity="0.34" strokeWidth="1.75" fill="none" />
            <path d="M 260 480 L 210 10" stroke="#839D92" strokeOpacity="0.34" strokeWidth="1.75" fill="none" />

            <path
              d="M 140 460 C 140 300, 160 180, 200 20"
              stroke="url(#roadFade)"
              strokeWidth="3.25"
              strokeLinecap="round"
              strokeDasharray="14 10"
              fill="none"
              className="OBPARK-road-line"
            />

            <circle r="5.5" fill="#D5E24A" filter="url(#glow)" className="OBPARK-travel-dot" />
          </svg>

          <div className="relative h-full flex flex-col justify-between py-6 pl-[58%]">
            {WAYPOINTS.map((w) => (
              <div
                key={w.label}
                className="OBPARK-waypoint flex items-center gap-3"
                style={{ animationDelay: w.delay }}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#D5E24A] shadow-[0_0_10px_#D5E24A] shrink-0" />
                <span className={`${microgrammaBold.className} text-sm text-[#EAF2EF] tracking-wide`}>
                  {w.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form Column */}
      <div
        className="w-full flex-1 lg:w-1/2 flex items-center justify-center px-6 py-12 bg-[#C8D9CE]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 82% 16%, rgba(213, 226, 74, 0.45), transparent 46%), radial-gradient(circle at 18% 84%, rgba(35, 134, 90, 0.24), transparent 50%), radial-gradient(circle at 50% 50%, rgba(234, 242, 239, 0.60), transparent 72%), linear-gradient(to right, rgba(30, 43, 40, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 43, 40, 0.04) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 100% 100%, 44px 44px, 44px 44px',
        }}
      >
        <Suspense
          fallback={
            <div className="w-full max-w-sm text-center text-sm text-[#52615B]">Loading…</div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  )
}
