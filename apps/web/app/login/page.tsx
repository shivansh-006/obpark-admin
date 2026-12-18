'use client'

import { useState, Suspense } from 'react'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { useLogin } from '@/hooks/useAuth'
import { microgrammaBold } from '@/lib/fonts'
import { sanitizeRedirectTarget } from '@/lib/session-middleware'

const WAYPOINTS = [
  { label: 'Commerce', offset: '78%' },
  { label: 'Parking', offset: '48%' },
  { label: 'Mobility', offset: '18%' },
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
    <div className="w-full max-w-md bg-white border border-[#A3B197]/50 rounded-2xl p-8 shadow-sm">
      {/* Mobile-only brand mark */}
      <div className="lg:hidden mb-8 flex flex-col items-center">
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

        <p className="text-xs text-[#78857F] mt-1">
          Operations &amp; Administration Portal
        </p>
      </div>

      <h2 className={`${microgrammaBold.className} text-[1.375rem] font-semibold text-[#2A2720]`}>
        Sign in
      </h2>
      <p className="text-sm text-[#78857F] mt-1 mb-8">
        Enter your credentials to access the admin panel.
      </p>

      {isUnauthorized && (
        <div className="mb-5 flex items-start gap-2 bg-[#D94B45]/10 border border-[#D94B45]/30 text-[#D94B45] rounded-lg px-3 py-2.5">
          <p className="text-xs font-medium">
            Access Denied: Your account role is not authorized for the OBPARK INC Admin Portal.
          </p>
        </div>
      )}

      {isSessionExpired && (
        <div className="mb-5 flex items-start gap-2 bg-[#E99A35]/10 border border-[#E99A35]/35 text-[#B57018] rounded-lg px-3 py-2.5">
          <p className="text-xs font-medium">
            Your session has expired. Please sign in again to continue.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="text-sm font-semibold text-[#263431] mb-1.5 block">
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
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#A3B197]/65 bg-white text-sm text-[#263431] placeholder:text-[#78857F] outline-none transition-colors focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="text-sm font-semibold text-[#263431] block">
              Password
            </label>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#A3B197]/65 bg-white text-sm text-[#263431] placeholder:text-[#78857F] outline-none transition-colors focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78857F] hover:text-[#2A2720]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {login.isError && (
          <div className="flex items-start gap-2 bg-[#D94B45]/10 border border-[#D94B45]/30 rounded-lg px-3 py-2.5">
            <p className="text-xs font-medium text-[#D94B45]">
              {(login.error as Error)?.message || "That email and password don't match. Try again."}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={login.isPending || !email.trim() || !password}
          className="w-full py-2.5 rounded-lg text-sm bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] font-bold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors shadow-xs"
        >
          {login.isPending ? (
            'Signing in…'
          ) : (
            <>
              Sign in <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      <p className="text-[0.6875rem] text-[#78857F] text-center mt-8">
        OBPARK INC Central &middot; Restricted Access
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex bg-[#D0DDD4]">
      <style>{`
        @keyframes OBPARK-dash {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: -120; }
        }
        @keyframes OBPARK-travel {
          0%   { offset-distance: 0%; opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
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
      <div
        className="hidden lg:flex lg:w-[46%] relative flex-col justify-between overflow-hidden px-12 py-10"
        style={{ background: '#101817' }}
      >
        <div className="flex items-center gap-3.5">
          <Image
            src="/obpark-icon.png"
            alt="OBPARK Icon"
            width={38}
            height={34}
            className="h-9 w-auto object-contain"
            priority
            unoptimized
          />
          <Image
            src="/obpark-white-logo.png"
            alt="OBPARK INC — The Future of Spatial Computing"
            width={220}
            height={34}
            className="h-9 w-auto object-contain"
            priority
            unoptimized
          />
        </div>

        {/* Signature: perspective route with waypoints for the three product pillars */}
        <div className="relative flex-1 my-8">
          <svg
            viewBox="0 0 400 480"
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="roadFade" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#839D92" stopOpacity="0" />
                <stop offset="25%" stopColor="#23865A" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#D5E24A" stopOpacity="0.95" />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* road shoulders, converging */}
            <path d="M 40 480 L 195 10" stroke="#839D92" strokeOpacity="0.35" strokeWidth="2" fill="none" />
            <path d="M 260 480 L 210 10" stroke="#839D92" strokeOpacity="0.35" strokeWidth="2" fill="none" />

            {/* animated dashed centerline */}
            <path
              d="M 140 460 C 140 300, 160 180, 200 20"
              stroke="url(#roadFade)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="14 10"
              fill="none"
              className="OBPARK-road-line"
            />

            {/* traveling glow dot representing a live vehicle */}
            <circle r="5.5" fill="#D5E24A" filter="url(#glow)" className="OBPARK-travel-dot" />
          </svg>

          {/* waypoint labels — real product pillars */}
          <div className="relative h-full flex flex-col justify-between py-4 pl-[58%]">
            {WAYPOINTS.map((w, i) => (
              <div
                key={w.label}
                className="OBPARK-waypoint flex items-center gap-2.5"
                style={{ animationDelay: `${0.15 + i * 0.15}s` }}
              >
                <span className="h-2 w-2 rounded-full bg-[#D5E24A] shadow-[0_0_8px_#D5E24A]" />
                <span className={`${microgrammaBold.className} text-[0.8125rem] text-[#EAF2EF] tracking-wide`}>
                  {w.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-[#D0DDD4] leading-relaxed max-w-xs">
            Smart Vehicle, Commerce and Spatial Operations Management.
          </p>
          <div className="flex items-center gap-2 text-xs text-[#839D92]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D5E24A] opacity-55" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D5E24A]" />
            </span>
            <span className="text-[#D0DDD4]/80 font-medium">Spatial Computing Command</span>
          </div>
        </div>
      </div>

      {/* Right — login form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-[#D0DDD4]">
        <Suspense fallback={<div className="w-full max-w-sm text-center text-sm text-[#78857F]">Loading…</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  )
}
