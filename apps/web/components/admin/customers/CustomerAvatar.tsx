'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { User } from 'lucide-react'
import { getFullImageUrl } from '@/lib/utils'

interface CustomerAvatarProps {
  src?: string | null
  name?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function CustomerAvatar({
  src,
  name,
  size = 'sm',
  className = '',
}: CustomerAvatarProps) {
  const [hasError, setHasError] = useState(false)

  // Reset error state whenever the image source changes
  useEffect(() => {
    setHasError(false)
  }, [src])

  const sizeClasses = {
    sm: 'w-8 h-8 min-w-[2rem]',
    md: 'w-10 h-10 min-w-[2.5rem]',
    lg: 'w-14 h-14 min-w-[3.5rem]',
  }[size]

  const iconClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-7 w-7',
  }[size]

  const cleanSrc = src?.trim() ? getFullImageUrl(src.trim()) : ''

  // If no source provided or loading error encountered, display the default user icon
  if (!cleanSrc || cleanSrc === 'null' || cleanSrc === 'undefined' || hasError) {
    return (
      <div
        className={`${sizeClasses} rounded-full bg-[#EAF2EF] border border-[#A3B197]/80 text-[#2A2720] flex items-center justify-center shrink-0 shadow-xs ${className}`}
        title={name || 'Customer'}
      >
        <User className={`${iconClasses} text-[#2A2720] stroke-[2.2]`} />
      </div>
    )
  }

  return (
    <div className={`relative ${sizeClasses} rounded-full overflow-hidden bg-[#EAF2EF] border border-[#A3B197]/70 shrink-0 ${className}`}>
      <Image
        src={cleanSrc}
        alt={name ? `${name}'s avatar` : 'Customer avatar'}
        fill
        sizes={size === 'lg' ? '56px' : size === 'md' ? '40px' : '32px'}
        loading="lazy"
        onError={() => setHasError(true)}
        className="object-cover"
      />
    </div>
  )
}
