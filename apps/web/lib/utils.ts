import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getBackendBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL
  if (envUrl && !envUrl.includes('onrender.com') && !envUrl.includes('localhost:3001') && !envUrl.includes('localhost:3055')) {
    return envUrl.replace(/\/$/, '')
  }
  return 'https://api.obpark.in'
}

export function getFullImageUrl(path: string | undefined | null, fallback = ''): string {
  if (!path) return fallback
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    let url = path
    if (url.includes('onrender.com')) {
      url = url.replace(/https?:\/\/[^/]+/, 'https://api.obpark.in')
    }
    if (url.includes('images.unsplash.com') && !url.includes('?')) {
      url = `${url}?auto=format&fit=crop&w=400&q=80`
    }
    return url
  }
  if (path.startsWith('/Images/') || path.startsWith('/images/') || path.startsWith('/blogs/')) {
    return `https://obpark.in${path}`
  }
  if (path.startsWith('/fonts/')) {
    return path
  }
  let clean = path.replace(/^\/?products\//, '/uploads/products/')
  if (clean.startsWith('/uploads/products/')) {
    const rest = clean.replace('/uploads/products/', '')
    const parts = rest.split('/')
    if (parts.length >= 3) {
      clean = `/uploads/products/${parts[1]}/${parts.slice(2).join('/')}`
    }
  }
  const base = getBackendBaseUrl()
  return `${base}${clean.startsWith('/') ? '' : '/'}${clean}`
}

export function slugifyProductId(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

/**
 * Normalizes uploaded product images to web-standard JPEG/PNG capped at 1200px.
 * Converts AVIF/WebP (which some nginx configs serve as application/octet-stream)
 * into crisp JPEGs with a clean white backdrop so storefront layout never breaks.
 */
export async function optimizeImageForUpload(file: File, maxDim = 1200): Promise<File> {
  if (typeof window === 'undefined') return file
  const lowerName = file.name.toLowerCase()
  const isSvgOrGif = file.type === 'image/svg+xml' || file.type === 'image/gif' || lowerName.endsWith('.svg') || lowerName.endsWith('.gif')
  if (isSvgOrGif) return file

  const needsFormatConvert =
    file.type === 'image/avif' ||
    file.type === 'image/webp' ||
    lowerName.endsWith('.avif') ||
    lowerName.endsWith('.webp') ||
    !file.type.startsWith('image/')

  try {
    const objectUrl = URL.createObjectURL(file)
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = objectUrl
    })
    URL.revokeObjectURL(objectUrl)

    const { naturalWidth: w, naturalHeight: h } = img
    if (!w || !h) return file

    const needsResize = w > maxDim || h > maxDim
    if (!needsFormatConvert && !needsResize) {
      return file
    }

    const scale = Math.min(1, maxDim / Math.max(w, h))
    const targetW = Math.max(1, Math.round(w * scale))
    const targetH = Math.max(1, Math.round(h * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return file

    const preservePng = file.type === 'image/png' && !needsFormatConvert
    if (!preservePng) {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, targetW, targetH)
    }
    ctx.drawImage(img, 0, 0, targetW, targetH)

    const outMime = preservePng ? 'image/png' : 'image/jpeg'
    const outExt = preservePng ? '.png' : '.jpg'
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outMime, 0.9)
    )
    if (!blob) return file

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'product-image'
    return new File([blob], `${baseName}${outExt}`, { type: outMime })
  } catch {
    return file
  }
}