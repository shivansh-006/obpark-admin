'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Search, ImageOff } from 'lucide-react'
import { useAdminProducts } from '@/hooks/useAdminProducts'
import { getFullImageUrl } from '@/lib/utils'
import { microgrammaBold } from '@/lib/fonts'

export function ProductMediaGrid() {
  const { data, isLoading } = useAdminProducts()
  const [search, setSearch] = useState('')

  const allImages = (data?.products ?? [])
    .filter((p: any) => p.images && p.images.length > 0)
    .flatMap((p: any) => p.images.map((url: string, i: number) => ({
      url: getFullImageUrl(url),
      productName: p.productName || p.name || "Product",
      productId: p.id,
      key: `${p.id}-${i}`,
    })))
    .filter((img) => img.productName.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <h3 className={`${microgrammaBold.className} font-semibold text-[#2A2720]`}>Product Images</h3>
          <div className="flex items-center gap-2">
            <div className="relative hidden sm:block">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78857F]" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by product" className="pl-8 pr-2 py-1.5 rounded-lg bg-white border border-[#A3B197] text-xs text-[#263431] placeholder:text-[#78857F] outline-none w-44 focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]" />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => <div key={i} className="aspect-square bg-[#EAF2EF] rounded-lg animate-pulse" />)}
          </div>
        ) : allImages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-[#78857F]">
            <ImageOff className="h-8 w-8 mb-2 text-[#839D92]" />
            <p className="text-sm font-medium text-[#263431]">No product images yet</p>
            <p className="text-xs mt-1">Upload images from the Add Product page</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {allImages.map((img) => {
              return (
                <a key={img.key} href={img.url} target="_blank" rel="noopener noreferrer" className="group relative aspect-square rounded-lg bg-[#EAF2EF] border border-[#A3B197]/40 overflow-hidden block">
                  <Image src={img.url} alt={img.productName} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw" className="object-cover" loading="lazy" />
                  <div className="absolute inset-0 flex items-end p-2 bg-gradient-to-t from-[#101817]/75 to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <p className="text-white text-[0.625rem] truncate">{img.productName}</p>
                  </div>
                </a>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}