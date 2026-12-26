'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ImageOff, ExternalLink } from 'lucide-react'
import { useAdminProducts } from '@/hooks/useAdminProducts'
import { getFullImageUrl } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { SearchInput } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/States'

export function ProductMediaGrid() {
  const { data, isLoading } = useAdminProducts()
  const [search, setSearch] = useState('')

  const allImages = (data?.products ?? [])
    .filter((p: any) => p.images && p.images.length > 0)
    .flatMap((p: any) =>
      p.images.map((url: string, i: number) => ({
        url: getFullImageUrl(url),
        productName: p.productName || p.name || 'Product',
        productId: p.id,
        key: `${p.id}-${i}`,
      }))
    )
    .filter((img) => img.productName.toLowerCase().includes(search.toLowerCase()))

  return (
    <Card padding="lg">
      <CardHeader className="mb-5">
        <div>
          <CardTitle display>Product Media Library</CardTitle>
          <CardDescription>All uploaded images linked across active products</CardDescription>
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by product..."
          containerClassName="w-full sm:w-64"
        />
      </CardHeader>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-square bg-[#EAF2EF] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : allImages.length === 0 ? (
        <EmptyState
          icon={<ImageOff className="h-5 w-5" />}
          title="No product images yet"
          description="Upload images from the Add Product or Edit Product screens."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {allImages.map((img) => (
            <a
              key={img.key}
              href={img.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square rounded-xl bg-[#EAF2EF] border border-[#A3B197]/55 overflow-hidden block hover:border-[#2A2720] transition-colors"
            >
              <Image
                src={img.url}
                alt={img.productName}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                className="object-cover transition-transform duration-200 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 flex flex-col justify-between p-2.5 bg-gradient-to-t from-[#101817]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <span className="self-end h-7 w-7 rounded-lg bg-white/90 text-[#101817] flex items-center justify-center shadow-xs">
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
                <p className="text-white text-xs font-medium truncate">{img.productName}</p>
              </div>
            </a>
          ))}
        </div>
      )}
    </Card>
  )
}
