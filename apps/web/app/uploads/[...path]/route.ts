import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

// Candidate base directories where uploads can reside
const CANDIDATE_BASE_DIRS = [
  process.env.UPLOAD_DIR,
  process.env.UPLOADS_DIR,
  '/var/www/obpark-api/uploads',
  path.resolve(process.cwd(), '../api/uploads'),
  path.resolve(process.cwd(), 'public/uploads'),
].filter(Boolean) as string[]

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: pathSegments } = await context.params
    if (!pathSegments || pathSegments.length === 0) {
      return new NextResponse('Not Found', { status: 404 })
    }

    // Join and decode URI path segments
    let decodedSegments: string[]
    try {
      decodedSegments = pathSegments.map((s) => decodeURIComponent(s))
    } catch {
      return new NextResponse('Bad Request', { status: 400 })
    }
    const relativePath = decodedSegments.join('/')

    // Prevent directory traversal and absolute-path escape (e.g. %2Fetc%2Fpasswd)
    if (
      !relativePath ||
      relativePath.startsWith('/') ||
      relativePath.startsWith('\\') ||
      decodedSegments.some(
        (s) => !s || s.startsWith('/') || s.startsWith('\\') || s.includes('..') || s.includes('\0')
      ) ||
      relativePath.includes('..') ||
      relativePath.includes('\0')
    ) {
      return new NextResponse('Forbidden', { status: 403 })
    }

    // Find the first candidate directory that contains the file
    let foundFilePath: string | null = null

    for (const baseDir of CANDIDATE_BASE_DIRS) {
      const resolvedBase = path.resolve(baseDir)
      const resolved = path.resolve(resolvedBase, relativePath)
      if (resolved !== resolvedBase && !resolved.startsWith(resolvedBase + path.sep)) {
        return new NextResponse('Forbidden', { status: 403 })
      }
      if (resolved === resolvedBase) {
        continue
      }
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        const realBase = fs.realpathSync(resolvedBase)
        const realResolved = fs.realpathSync(resolved)
        if (realResolved !== realBase && !realResolved.startsWith(realBase + path.sep)) {
          return new NextResponse('Forbidden', { status: 403 })
        }
        foundFilePath = realResolved
        break
      }
    }

    if (!foundFilePath) {
      return new NextResponse(`File Not Found: ${relativePath}`, { status: 404 })
    }

    const ext = path.extname(foundFilePath).toLowerCase()
    const contentType = MIME_TYPES[ext] || 'application/octet-stream'
    const fileBuffer = fs.readFileSync(foundFilePath)

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    })
  } catch (error) {
    console.error('Error serving upload image:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}
