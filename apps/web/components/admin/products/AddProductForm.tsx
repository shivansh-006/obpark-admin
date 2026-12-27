'use client'

import { useRef, useState, useMemo, useCallback } from 'react'
import {
  Upload,
  Plus,
  X,
  Loader2,
  CheckCircle2,
  Star,
  Eye,
  Sparkles,
  AlertTriangle,
} from 'lucide-react'
import { useCreateProduct } from '@/hooks/useCreateProduct'
import { useCategories } from '@/hooks/useCategories'
import { useVendors } from '@/hooks/useVendors'
import { TaxMasterItem } from '@/hooks/useAdminProducts'
import { HsnTaxSelect } from './HsnTaxSelect'
import { api } from '@/lib/api'
import { getFullImageUrl, optimizeImageForUpload, slugifyProductId } from '@/lib/utils'
import { microgrammaBold } from '@/lib/fonts'
import { dialog } from '@/lib/dialog'

function splitBulkFeatures(raw: string): string[] {
  return raw
    .split(/[;\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function AddProductForm() {
  const [form, setForm] = useState({
    productId: '',
    productName: '',
    productHeading: '',
    brand: 'OBPARK',
    productDescription: '',
    longDescription: '',
    productCost: '',
    hsnCode: '',
    platformCharges: '0',
    discountCoupon: '',
    discountText: '',
    productRating: '4.5',
    shippingInformation: 'Free delivery, depends on PIN code',
    categoryId: '',
    vendorId: '',
  })

  const [features, setFeatures] = useState<[string, string, string, string]>(['', '', '', ''])
  const [customSlugEdited, setCustomSlugEdited] = useState(false)
  const [images, setImages] = useState<string[]>([])
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [showPreview, setShowPreview] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const createProduct = useCreateProduct()
  const { data: categories = [] } = useCategories()
  const { data: vendors = [] } = useVendors({ isActive: true })
  const [selectedGstRate, setSelectedGstRate] = useState<number>(18)

  const handleHsnChange = useCallback((code: string, item?: TaxMasterItem | null) => {
    setForm((prev) => ({ ...prev, hsnCode: code }))
    if (item?.gstRate !== undefined && item?.gstRate !== null) {
      setSelectedGstRate(Number(item.gstRate))
    }
  }, [])

  const handleNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      productName: value,
      productId: customSlugEdited ? prev.productId : slugifyProductId(value),
    }))
  }

  const handleFeatureChange = (idx: number, value: string) => {
    // Smart-split if user pastes comma/semicolon/newline-separated highlights into slot 1
    if (idx === 0 && (value.includes(';') || value.includes('\n') || (value.match(/,/g) || []).length >= 2)) {
      const parts = splitBulkFeatures(value)
      if (parts.length > 1) {
        setFeatures([
          parts[0] || '',
          parts[1] || '',
          parts[2] || '',
          parts[3] || '',
        ])
        return
      }
    }
    setFeatures((prev) => {
      const next: [string, string, string, string] = [...prev] as [string, string, string, string]
      next[idx] = value
      return next
    })
  }

  const cleanFeatures = useMemo(
    () => features.map((f) => f.trim()).filter(Boolean),
    [features]
  )

  const resolvedHeading = useMemo(() => {
    const manual = form.productHeading.trim()
    if (manual) return manual
    const name = form.productName.trim()
    if (!name) return ''
    const brand = form.brand.trim()
    return brand && brand.toUpperCase() !== 'OBPARK' ? `${brand} ${name}` : `Premium ${name}`
  }, [form.productHeading, form.productName, form.brand])

  // Real-time calculation: Base Cost + GST = Final Selling Price
  const calculations = useMemo(() => {
    const cost = parseFloat(form.productCost) || 0
    const gstAmount = Number(((cost * selectedGstRate) / 100).toFixed(2))
    const finalPrice = Number((cost + gstAmount).toFixed(2))
    return { cost, gstAmount, finalPrice }
  }, [form.productCost, selectedGstRate])

  const canPublish = form.productName.trim() !== '' && form.productCost !== '' && form.categoryId !== ''

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploadError('')
    setUploading(true)

    try {
      const uploaded: string[] = []
      const fileList = Array.from(files)
      for (let i = 0; i < fileList.length; i++) {
        const optimizedFile = await optimizeImageForUpload(fileList[i])
        const formData = new FormData()
        formData.append('file', optimizedFile)
        const prodSlug =
          form.productId.trim() ||
          slugifyProductId(form.productName) ||
          'general'
        formData.append('type', 'product')
        formData.append('slug', prodSlug)
        formData.append('index', String(images.length + i + 1))

        const data = await api.post<{ url: string }>('/admin/media/upload', formData)
        uploaded.push(data.url)
      }
      setImages((prev) => [...prev, ...uploaded])
    } catch {
      setUploadError('Failed to upload one or more images. Try again.')
      dialog.alert({
        title: 'Upload Failed',
        message: 'Failed to upload one or more product images. Please try again.',
        variant: 'error',
      })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    setImages((prev) => [...prev, trimmed])
    setImageUrlInput('')
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((i) => i !== url))
    const uploadsIdx = url ? url.indexOf('/uploads/') : -1
    if (uploadsIdx !== -1) {
      const relativePath = url.slice(uploadsIdx)
      api.delete(`/admin/media?path=${encodeURIComponent(relativePath)}`).catch(() => {})
    }
  }

  const handlePublish = () => {
    if (!canPublish) return

    const generatedId =
      form.productId.trim() ||
      slugifyProductId(form.productName) ||
      `ob-${Date.now().toString().slice(-6)}`

    const shortDesc = form.productDescription.trim()
    const longDesc = form.longDescription.trim()
    const parsedRating = parseFloat(form.productRating)

    createProduct.mutate(
      {
        productId: generatedId,
        productName: form.productName.trim(),
        productHeading: resolvedHeading || undefined,
        brand: form.brand.trim() || 'OBPARK',
        productDescription: shortDesc || (longDesc ? longDesc.slice(0, 220) : undefined),
        longDescription: longDesc || shortDesc || undefined,
        productFeatures: cleanFeatures,
        productCost: calculations.cost,
        price: calculations.finalPrice,
        platformCharges: parseFloat(form.platformCharges) || 0,
        discountCoupon: form.discountCoupon.trim() || undefined,
        discountText: form.discountText.trim() || undefined,
        productRating: Number.isNaN(parsedRating) ? 4.5 : Math.min(5, Math.max(0, parsedRating)),
        hsnCode: form.hsnCode || undefined,
        taxCode: form.hsnCode || undefined,
        gstRate: selectedGstRate,
        gst: calculations.gstAmount,
        currencySymbol: '₹',
        categoryId: form.categoryId,
        vendorId: form.vendorId || undefined,
        imagePath: images[0] || undefined,
        images,
        shippingInformation: form.shippingInformation.trim() || 'Free delivery, depends on PIN code',
      },
      {
        onSuccess: () => {
          setForm({
            productId: '',
            productName: '',
            productHeading: '',
            brand: 'OBPARK',
            productDescription: '',
            longDescription: '',
            productCost: '',
            hsnCode: '',
            platformCharges: '0',
            discountCoupon: '',
            discountText: '',
            productRating: '4.5',
            shippingInformation: 'Free delivery, depends on PIN code',
            categoryId: '',
            vendorId: '',
          })
          setFeatures(['', '', '', ''])
          setCustomSlugEdited(false)
          setImages([])
        },
      }
    )
  }

  const previewHeadingTooLong = form.productHeading.trim().length > 65

  return (
    <>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className={`${microgrammaBold.className} text-[1.375rem] font-bold text-[#2A2720]`}>
            Add New Product
          </h2>
          <p className="text-xs text-[#52615B] mt-0.5">
            Structured to match the exact OBPARK website card & product detail layout, with dynamic GST and HSN compliance.
          </p>
        </div>

        <div className="flex gap-2 items-center flex-wrap">
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="px-3.5 py-2.5 rounded-lg text-xs font-semibold border border-[#A3B197] bg-[#EAF2EF] text-[#2A2720] hover:bg-[#D5E24A]/35 flex items-center gap-1.5 transition-colors"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? 'Hide Storefront Preview' : 'Show Storefront Preview'}
          </button>

          <button
            onClick={handlePublish}
            disabled={createProduct.isPending || !canPublish}
            className="px-5 py-2.5 rounded-lg text-sm text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] font-bold disabled:opacity-50 flex items-center gap-2 transition-colors shadow-xs"
          >
            {createProduct.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {createProduct.isPending ? 'Publishing...' : 'Publish Product'}
          </button>
        </div>
      </div>

      {createProduct.isSuccess && (
        <div className="bg-[#23865A]/12 border border-[#23865A]/30 text-[#23865A] text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-[#23865A] shrink-0" />
          <span>Product created in exact OBPARK storefront format with verified tax and calculated selling price!</span>
        </div>
      )}

      {createProduct.isError && (
        <div className="bg-[#D94B45]/12 border border-[#D94B45]/30 text-[#D94B45] text-sm px-4 py-2.5 rounded-lg">
          {(createProduct.error as Error)?.message || 'Something went wrong — check required fields and try again.'}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          {/* Basic Details */}
          <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className={`${microgrammaBold.className} text-[1rem] font-semibold text-[#2A2720]`}>
              Basic Details & Storefront Titles
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Product Name (Main Title) *</label>
                <input
                  value={form.productName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Motorcycle Gear Shifter"
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                />
                <p className="text-[0.6875rem] text-[#52615B] mt-1">Shown on shop cards & main hero title (keep 2–6 words).</p>
              </div>

              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Product URL Slug / SKU</label>
                <input
                  value={form.productId}
                  onChange={(e) => {
                    setCustomSlugEdited(true)
                    setForm({ ...form, productId: e.target.value })
                  }}
                  placeholder="e.g. motorcycle-gear-shifter"
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none font-mono text-xs focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                />
                <p className="text-[0.6875rem] text-[#52615B] mt-1">Auto-generated SEO slug matching OBPARK catalog.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-[#263431] block">Display Heading (Above Title)</label>
                  <span className={`text-xs font-mono ${previewHeadingTooLong ? 'text-[#8F5306] font-bold' : 'text-[#52615B]'}`}>
                    {form.productHeading.trim().length}/65
                  </span>
                </div>
                <input
                  value={form.productHeading}
                  onChange={(e) => setForm({ ...form, productHeading: e.target.value })}
                  placeholder={form.productName ? `Premium ${form.productName}` : 'e.g. Premium Ceramic Coating Kit'}
                  className={`w-full px-3 py-2 rounded-lg border text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] ${
                    previewHeadingTooLong ? 'border-[#E99A35] bg-[#E99A35]/10' : 'border-[#A3B197]'
                  }`}
                />
                {previewHeadingTooLong ? (
                  <p className="text-[0.6875rem] text-[#8F5306] mt-1 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    Long headings wrap on 24px header; keep under 65 chars like seeded products.
                  </p>
                ) : (
                  <p className="text-[0.6875rem] text-[#52615B] mt-1">Defaults to &ldquo;Premium Product Name&rdquo; if blank.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Brand</label>
                  <input
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="OBPARK"
                    className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Rating (0–5)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={form.productRating}
                    onChange={(e) => setForm({ ...form, productRating: e.target.value })}
                    placeholder="4.5"
                    className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  />
                </div>
              </div>
            </div>

            {/* 4 Key Highlights (Exact 2x2 Pills Grid on obpark.in) */}
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#263431] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#2A2720]" />
                  4 Key Highlights (2×2 Feature Pills on Website)
                </label>
                <span className="text-[11px] font-semibold text-[#2A2720]">
                  {cleanFeatures.length}/4 filled
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['e.g. Durable Rubber Material', 'e.g. Anti-Slip Grip', 'e.g. Universal Bike Fit', 'e.g. Easy Slip-On Install'] as const).map(
                  (ph, idx) => (
                    <input
                      key={idx}
                      value={features[idx]}
                      onChange={(e) => handleFeatureChange(idx, e.target.value)}
                      placeholder={`Pill ${idx + 1} (${ph})`}
                      maxLength={45}
                      className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-xs text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] bg-[#EAF2EF]/50"
                    />
                  )
                )}
              </div>
              <p className="text-[0.6875rem] text-[#52615B] mt-1">
                Matches the 4 white feature pills on OBPARK product pages. Tip: pasting comma/semicolon text into Pill 1 auto-splits into all 4 boxes.
              </p>
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Short Description</label>
              <textarea
                value={form.productDescription}
                onChange={(e) => setForm({ ...form, productDescription: e.target.value })}
                rows={2}
                placeholder="1–2 sentence summary shown on featured cards and search snippets..."
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none resize-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Long Description (Accordion Content)</label>
              <textarea
                value={form.longDescription}
                onChange={(e) => setForm({ ...form, longDescription: e.target.value })}
                rows={4}
                placeholder="Write a cohesive paragraph describing material, fitment, usage, and benefits (matches OBPARK's Description accordion)..."
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none resize-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
              />
            </div>
          </div>

          {/* Pricing, HSN & Dynamic Tax */}
          <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className={`${microgrammaBold.className} text-[1rem] font-semibold text-[#2A2720]`}>
              Pricing & HSN Tax
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Base Cost (Without GST) *</label>
                <div className="flex items-center border border-[#A3B197] rounded-lg overflow-hidden focus-within:border-[#2A2720] focus-within:ring-2 focus-within:ring-[#D5E24A]">
                  <span className="px-3 text-sm text-[#52615B] bg-[#EAF2EF] border-r border-[#A3B197]/60">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    value={form.productCost}
                    onChange={(e) => setForm({ ...form, productCost: e.target.value })}
                    placeholder="1000.00"
                    className="flex-1 px-3 py-2 text-sm text-[#263431] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">HSN Code / GST Bracket</label>
                <HsnTaxSelect
                  value={form.hsnCode}
                  currentGstRate={selectedGstRate}
                  onChange={handleHsnChange}
                />
              </div>
            </div>

            {/* Live Calculation Preview Box */}
            <div className="rounded-xl border bg-[#EAF2EF] p-4 border-[#A3B197]">
              <div className="flex items-center justify-between text-xs text-[#52615B] mb-2">
                <span>Base Cost:</span>
                <span className="font-semibold text-[#263431] font-mono">₹{calculations.cost.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#52615B] mb-2">
                <span>Applicable GST Rate ({selectedGstRate}%):</span>
                <span className="font-semibold text-[#23865A] font-mono">+ ₹{calculations.gstAmount.toFixed(2)}</span>
              </div>
              <div className="pt-2 border-t border-[#A3B197]/60 flex items-center justify-between">
                <span className="text-sm font-bold text-[#2A2720]">Final Selling Price (Tax-Inclusive):</span>
                <span className="text-base font-bold text-[#23865A] font-mono">₹{calculations.finalPrice.toFixed(2)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Platform Charges (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.platformCharges}
                  onChange={(e) => setForm({ ...form, platformCharges: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Discount % Badge (Number e.g. 10)</label>
                <input
                  value={form.discountCoupon}
                  onChange={(e) => setForm({ ...form, discountCoupon: e.target.value })}
                  placeholder="e.g. 10 (renders as 10% OFF)"
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none font-mono text-xs focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Discount Promotional Badge Text</label>
              <input
                value={form.discountText}
                onChange={(e) => setForm({ ...form, discountText: e.target.value })}
                placeholder="e.g. Save 15% this Festive Season"
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Upload Product Images */}
          <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className={`${microgrammaBold.className} text-[1rem] font-semibold text-[#2A2720]`}>
                  Product Images ({images.length})
                </h3>
                <p className="text-xs text-[#52615B]">
                  1:1 square images work best (4–6 recommended). AVIF/WebP auto-convert to crisp JPEG.
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />

            {images.length > 0 ? (
              <div
                className="border border-[#A3B197]/60 rounded-xl h-56 bg-white overflow-hidden relative cursor-pointer group flex items-center justify-center p-3"
                onClick={() => fileInputRef.current?.click()}
              >
                <img
                  src={getFullImageUrl(images[0])}
                  alt="Primary"
                  className="max-w-full max-h-full object-contain"
                />
                <div className="absolute top-2 left-2 px-2 py-1 bg-[#101817]/80 text-[#D5E24A] text-[0.6875rem] rounded-md font-semibold">
                  Primary Thumbnail
                </div>
              </div>
            ) : (
              <div
                className="border border-dashed border-[#A3B197] rounded-xl h-56 flex flex-col items-center justify-center text-[#52615B] text-sm bg-[#EAF2EF]/60 cursor-pointer hover:bg-[#EAF2EF] transition-colors gap-2"
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? (
                  <Loader2 className="h-8 w-8 animate-spin text-[#2A2720]" />
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-[#52615B]" />
                    <span className="text-xs">Click to browse & upload images</span>
                  </>
                )}
              </div>
            )}

            {uploadError && <p className="text-xs text-[#D94B45]">{uploadError}</p>}

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {images.map((url, idx) => (
                <div key={`${url}-${idx}`} className="relative group h-16 rounded-lg bg-white overflow-hidden border border-[#A3B197]/60 flex items-center justify-center p-1">
                  <img src={getFullImageUrl(url)} alt="" className="max-w-full max-h-full object-contain" />
                  <span className="absolute bottom-0.5 left-1 text-[0.5625rem] bg-[#101817]/75 text-white px-1 rounded">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeImage(url)}
                    aria-label="Remove image"
                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white/95 flex items-center justify-center text-[#D94B45] opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="h-16 rounded-lg border-2 border-dashed border-[#A3B197] flex flex-col items-center justify-center gap-1 text-[#2A2720] hover:bg-[#EAF2EF] disabled:opacity-50"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span className="text-xs font-medium">{uploading ? 'Uploading...' : 'Add Image'}</span>
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              <input
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste image URL (https://...)"
                className="flex-1 px-3 py-1.5 rounded-lg border border-[#A3B197] text-xs text-[#263431] outline-none focus:border-[#2A2720]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3 py-1.5 bg-[#EAF2EF] hover:bg-[#D0DDD4]/50 border border-[#A3B197]/60 text-[#2A2720] text-xs rounded-lg font-medium transition-colors"
              >
                Add URL
              </button>
            </div>
          </div>

          {/* Category & Logistics */}
          <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className={`${microgrammaBold.className} text-[1rem] font-semibold text-[#2A2720]`}>
              Category & Logistics
            </h3>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Category *</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] bg-white"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.categoryName || c.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 && (
                <p className="text-xs text-[#8F5306] mt-1">
                  No categories found. Add a category from the Categories page first.
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">
                Fulfillment Partner / Vendor (Optional)
              </label>
              <select
                value={form.vendorId}
                onChange={(e) => setForm({ ...form, vendorId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] bg-white"
              >
                <option value="">OBPARK Direct Fulfillment (Internal Stock)</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.businessName || v.contactPerson} ({v.commissionRate}% Commission — {v.city || 'India'})
                  </option>
                ))}
              </select>
              <p className="text-[0.6875rem] text-[#52615B] mt-1">
                Orders with this product will automatically split and send digital packing slips to this vendor.
              </p>
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Shipping & Delivery Information</label>
              <input
                value={form.shippingInformation}
                onChange={(e) => setForm({ ...form, shippingInformation: e.target.value })}
                placeholder="e.g. Free delivery, depends on PIN code"
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
              />
            </div>
          </div>

          {/* Live OBPARK.in Layout Preview */}
          {showPreview && (
            <div className="bg-[#F0F9F5] border border-[#CAEDE6] rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#074139] font-michroma">
                  OBPARK.in Storefront Layout Preview
                </span>
                <span className="text-[11px] text-[#1C8182] font-medium">
                  Matches live product page structure
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                {/* Left Gallery Preview */}
                <div className="sm:col-span-5 space-y-2">
                  <div className="w-full aspect-square bg-white rounded-2xl border border-slate-100 flex items-center justify-center p-3 shadow-xs">
                    {images[0] ? (
                      <img
                        src={getFullImageUrl(images[0])}
                        alt="Preview"
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] text-gray-400 text-center">Upload 1:1 image</span>
                    )}
                  </div>
                  {images.length > 1 && (
                    <div className="flex gap-1.5 overflow-x-auto">
                      {images.slice(0, 4).map((img, i) => (
                        <div key={i} className="w-10 h-10 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                          <img src={getFullImageUrl(img)} alt="" className="max-w-full max-h-full object-contain" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right Detail Preview — mirrors live obpark.in PDP */}
                <div className="sm:col-span-7 space-y-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#78857F]">
                    {form.brand.trim() || 'OBPARK'}
                  </p>
                  <h4 className="text-sm font-bold uppercase tracking-[0.01em] text-[#111111] leading-snug">
                    {form.productName.trim() || 'Product Name'}
                  </h4>
                  {resolvedHeading && (
                    <p className="text-[11px] text-[#78857F] leading-snug">{resolvedHeading}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[11px] pt-0.5">
                    <span className="font-semibold text-[#111111]">
                      ₹{calculations.cost.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[#78857F]">+ {selectedGstRate}% GST at checkout</span>
                    {form.discountText.trim() && (
                      <span className="bg-[#074139] text-white text-[10px] font-bold uppercase px-1.5 py-0.5">
                        {form.discountText.trim()}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-0.5 text-[#78857F] ml-auto">
                      <Star className="h-3 w-3 fill-[#1C8182] text-[#1C8182]" />
                      {form.productRating || '4.5'}
                    </span>
                  </div>

                  {/* 2x2 Specifications Grid */}
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.04em] text-[#111111] mb-1">
                      Specifications
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`rounded-[4px] px-2 py-1.5 text-[11px] flex items-center gap-1.5 truncate border ${
                            features[i]?.trim()
                              ? 'bg-white text-[#111111] border-[#A3B197]'
                              : 'bg-white/40 text-gray-400 border-dashed border-gray-300'
                          }`}
                        >
                          <span className="h-1.5 w-1.5 shrink-0 bg-[#D5E24A]" />
                          <span className="truncate">{features[i]?.trim() || `Highlight ${i + 1}`}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[4px] bg-[#074139] text-white text-center py-2 text-[10px] font-bold uppercase tracking-[0.12em]">
                    Add to basket
                  </div>

                  <div className="border-t border-[#A3B197] text-[10.5px] text-[#111111] divide-y divide-[#A3B197]">
                    <div className="py-1.5 flex justify-between">
                      <span>Description</span>
                      <span>−</span>
                    </div>
                    <div className="py-1.5 flex justify-between text-[#78857F]">
                      <span>Shipping: {form.shippingInformation.trim() || 'Free delivery, depends on PIN code'}</span>
                      <span>+</span>
                    </div>
                    <div className="py-1.5 flex justify-between text-[#78857F]">
                      <span>Reviews</span>
                      <span>+</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
