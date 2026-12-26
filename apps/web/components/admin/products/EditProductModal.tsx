'use client'

import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { X, Loader2, Trash2, Upload, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react'
import { AdminProduct, useUpdateProduct, TaxMasterItem } from '@/hooks/useAdminProducts'
import { useCategories } from '@/hooks/useCategories'
import { useVendors } from '@/hooks/useVendors'
import { api } from '@/lib/api'
import { getFullImageUrl, optimizeImageForUpload, slugifyProductId } from '@/lib/utils'
import { microgrammaBold } from '@/lib/fonts'
import { dialog } from '@/lib/dialog'
import { HsnTaxSelect } from './HsnTaxSelect'

interface EditProductModalProps {
  product: AdminProduct
  onClose: () => void
}

function parseInitialFeatures(raw: string[] | string | undefined): [string, string, string, string] {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[;\n]+/) : []
  const expanded: string[] = []
  for (const item of list) {
    const clean = String(item || '').trim()
    if (!clean) continue
    if (clean.includes(',') && list.length <= 2) {
      for (const p of clean.split(',')) {
        const trimmed = p.trim()
        if (trimmed) expanded.push(trimmed)
      }
    } else {
      expanded.push(clean)
    }
  }
  return [expanded[0] || '', expanded[1] || '', expanded[2] || '', expanded[3] || '']
}

export function EditProductModal({ product, onClose }: EditProductModalProps) {
  const updateProduct = useUpdateProduct()
  const { data: categories = [] } = useCategories()
  const { data: vendors = [] } = useVendors({ isActive: true })

  const [form, setForm] = useState({
    productId: product.productId || '',
    productName: product.productName || product.name || '',
    productHeading: product.productHeading || '',
    brand: product.brand || 'OBPARK',
    productDescription: product.productDescription || product.description || '',
    longDescription: product.longDescription || '',
    productCost: String(product.productCost ?? product.basePrice ?? 0),
    price: String(product.price ?? 0),
    hsnCode: product.hsnCode || product.taxCode || '',
    platformCharges: String(product.platformCharges ?? 0),
    discountCoupon: product.discountCoupon || '',
    discountText: product.discountText || '',
    productRating: String(product.productRating ?? 4.5),
    shippingInformation: product.shippingInformation || 'Free delivery, depends on PIN code',
    categoryId: product.categoryId || product.category?.id || '',
    vendorId: product.vendorId || '',
  })

  const [features, setFeatures] = useState<[string, string, string, string]>(() =>
    parseInitialFeatures(product.productFeatures)
  )

  const [images, setImages] = useState<string[]>(
    product.images && product.images.length > 0
      ? product.images
      : (product.imagePath ? [product.imagePath] : [])
  )
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedGstRate, setSelectedGstRate] = useState<number>(Number(product.gstRate ?? 18))
  const [removedUploads, setRemovedUploads] = useState<string[]>([])

  // Real-time calculation: Base Cost + GST = Final Selling Price
  const calculations = useMemo(() => {
    const cost = parseFloat(form.productCost) || 0
    const gstAmount = Number(((cost * selectedGstRate) / 100).toFixed(2))
    const calculatedPrice = Number((cost + gstAmount).toFixed(2))
    return { cost, gstAmount, calculatedPrice }
  }, [form.productCost, selectedGstRate])

  // When HSN or cost changes, keep price in sync unless user deliberately edits price
  const handleCostChange = useCallback((val: string) => {
    const cost = parseFloat(val) || 0
    const gstAmount = Number(((cost * selectedGstRate) / 100).toFixed(2))
    setForm((prev) => ({
      ...prev,
      productCost: val,
      price: String(Number((cost + gstAmount).toFixed(2))),
    }))
  }, [selectedGstRate])

  const handleHsnChange = useCallback((code: string, item?: TaxMasterItem | null) => {
    const rate = item?.gstRate !== undefined && item?.gstRate !== null ? Number(item.gstRate) : selectedGstRate
    setSelectedGstRate(rate)
    setForm((prev) => {
      const cost = parseFloat(prev.productCost) || 0
      const gstAmount = Number(((cost * rate) / 100).toFixed(2))
      return {
        ...prev,
        hsnCode: code,
        price: String(Number((cost + gstAmount).toFixed(2))),
      }
    })
  }, [selectedGstRate])

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploadError('')
    setUploading(true)

    try {
      const uploaded: string[] = []
      const fileList = Array.from(files)
      for (let i = 0; i < fileList.length; i++) {
        const file = await optimizeImageForUpload(fileList[i])
        const formData = new FormData()
        formData.append('file', file)
        const prodSlug =
          form.productId.trim() ||
          slugifyProductId(form.productName) ||
          product.productId ||
          'general'
        formData.append('type', 'product')
        formData.append('slug', prodSlug)
        formData.append('index', String(images.length + i + 1))
        const data = await api.post<{ url: string }>('/admin/media/upload', formData)
        uploaded.push(data.url)
      }
      setImages((prev) => [...prev, ...uploaded])
    } catch {
      setUploadError('Failed to upload image. Please try again or paste image URL.')
      dialog.alert({
        title: 'Upload Failed',
        message: 'Failed to upload product image. Please try again or paste an image URL.',
        variant: 'error',
      })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleFeatureChange = (idx: number, value: string) => {
    if (idx === 0 && (value.includes(';') || value.includes('\n') || (value.match(/,/g) || []).length >= 2)) {
      const parts = value.split(/[;\n,]+/).map((s) => s.trim()).filter(Boolean)
      if (parts.length > 1) {
        setFeatures([parts[0] || '', parts[1] || '', parts[2] || '', parts[3] || ''])
        return
      }
    }
    setFeatures((prev) => {
      const next: [string, string, string, string] = [...prev] as [string, string, string, string]
      next[idx] = value
      return next
    })
  }

  const handleAddImageUrl = () => {
    if (!imageUrlInput.trim()) return
    setImages((prev) => [...prev, imageUrlInput.trim()])
    setImageUrlInput('')
  }

  const handleRemoveImage = (indexToRemove: number) => {
    const targetUrl = images[indexToRemove]
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove))
    if (targetUrl && targetUrl.includes('/uploads/')) {
      setRemovedUploads((prev) => [...prev, targetUrl])
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')

    if (!form.productName.trim()) {
      setErrorMessage('Product Name is required')
      return
    }
    if (!form.productCost || parseFloat(form.productCost) <= 0) {
      setErrorMessage('Base cost must be greater than zero')
      return
    }
    if (!form.categoryId) {
      setErrorMessage('Please select a category')
      return
    }

    try {
      const parsedRating = parseFloat(form.productRating)
      const cleanFeatures = features.map((f) => f.trim()).filter(Boolean)

      await updateProduct.mutateAsync({
        id: product.id,
        data: {
          productId: form.productId.trim() || undefined,
          productName: form.productName.trim(),
          name: form.productName.trim(),
          title: form.productName.trim(),
          productHeading: form.productHeading.trim() || undefined,
          brand: form.brand.trim() || 'OBPARK',
          productDescription: form.productDescription.trim() || undefined,
          longDescription: form.longDescription.trim() || undefined,
          productFeatures: cleanFeatures,
          productRating: Number.isNaN(parsedRating) ? 4.5 : Math.min(5, Math.max(0, parsedRating)),
          productCost: parseFloat(form.productCost),
          basePrice: parseFloat(form.productCost),
          price: parseFloat(form.price) || calculations.calculatedPrice,
          platformCharges: parseFloat(form.platformCharges) || 0,
          discountCoupon: form.discountCoupon.trim() || undefined,
          discountText: form.discountText.trim() || undefined,
          hsnCode: form.hsnCode || undefined,
          taxCode: form.hsnCode || undefined,
          gstRate: selectedGstRate,
          gst: calculations.gstAmount,
          currencySymbol: '₹',
          categoryId: form.categoryId,
          vendorId: form.vendorId || undefined,
          imagePath: images[0] || undefined,
          images,
          galleryImages: images,
          shippingInformation: form.shippingInformation.trim() || undefined,
        },
      })
      for (const removedUrl of removedUploads) {
        if (images.includes(removedUrl)) continue
        const uploadsIdx = removedUrl.indexOf('/uploads/')
        if (uploadsIdx !== -1) {
          const relativePath = removedUrl.slice(uploadsIdx)
          api.delete(`/admin/media?path=${encodeURIComponent(relativePath)}`).catch(() => {})
        }
      }
      onClose()
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to update product')
    }
  }

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#A3B197]/40 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h2 className={`${microgrammaBold.className} text-lg font-bold text-[#2A2720]`}>
                Edit Product
              </h2>
              <span className="px-2 py-0.5 text-xs font-mono rounded bg-[#EAF2EF] text-[#263431] border border-[#A3B197]/60">
                {product.productId || product.sku}
              </span>
            </div>
            <p className="text-xs text-[#52615B] mt-0.5">
              Modify catalog attributes, dynamic HSN tax rates, and logistics specifications.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[#52615B] hover:text-[#2A2720] p-1 rounded-lg hover:bg-[#EAF2EF] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="bg-[#D94B45]/10 border border-[#D94B45]/30 text-[#D94B45] text-xs px-3.5 py-2.5 rounded-lg flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Primary Details */}
          <div className="space-y-4">
            <h3 className={`${microgrammaBold.className} text-xs font-bold text-[#52615B] uppercase tracking-wider`}>
              General Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Product Name *</label>
                <input
                  value={form.productName}
                  onChange={(e) => setForm({ ...form, productName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  placeholder="e.g. Ceramic Quick Coat"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Product ID (Unique SKU) *</label>
                <input
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] font-mono outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  placeholder="e.g. OB-CAR-001"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-[#263431] block">Display Heading</label>
                  <span className={`text-xs font-mono ${form.productHeading.trim().length > 65 ? 'text-[#8F5306] font-bold' : 'text-[#52615B]'}`}>
                    {form.productHeading.trim().length}/65
                  </span>
                </div>
                <input
                  value={form.productHeading}
                  onChange={(e) => setForm({ ...form, productHeading: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  placeholder="e.g. Premium Hydrophobic Spray"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  placeholder="OBPARK"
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
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  placeholder="4.5"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Category *</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] bg-white"
                required
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.categoryName || c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">
                Fulfillment Partner / Vendor (Optional)
              </label>
              <select
                value={form.vendorId}
                onChange={(e) => setForm({ ...form, vendorId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] bg-white"
              >
                <option value="">OBPARK Direct Fulfillment (Internal Stock)</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.businessName || v.contactPerson} ({v.commissionRate}% Commission — {v.city || 'India'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing, Dynamic HSN & GST */}
          <div className="space-y-4 pt-2 border-t border-[#A3B197]/40">
            <h3 className={`${microgrammaBold.className} text-xs font-bold text-[#52615B] uppercase tracking-wider`}>
              Pricing & HSN Tax Engine
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Base Cost (Excluding GST) *</label>
                <div className="flex items-center border border-[#A3B197] rounded-lg overflow-hidden focus-within:border-[#2A2720] focus-within:ring-2 focus-within:ring-[#D5E24A]">
                  <span className="px-3 text-sm text-[#52615B] bg-[#EAF2EF] border-r border-[#A3B197]/60">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    value={form.productCost}
                    onChange={(e) => handleCostChange(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm text-[#263431] outline-none"
                    placeholder="1000.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">HSN Code / GST Bracket *</label>
                <HsnTaxSelect
                  value={form.hsnCode}
                  currentGstRate={selectedGstRate}
                  onChange={handleHsnChange}
                />
              </div>
            </div>

            {/* Dynamic Tax Breakdown Card */}
            <div className="bg-[#EAF2EF] border border-[#A3B197] rounded-xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#2A2720] mb-2">
                <span>Dynamic GST Calculation</span>
                <span className="bg-[#D5E24A] text-[#2A2720] px-2 py-0.5 rounded-full font-bold">
                  {selectedGstRate}% GST Slab
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-[#52615B] block">Base Cost</span>
                  <span className="font-semibold text-[#263431] font-mono">
                    ₹{calculations.cost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-[#52615B] block">GST ({selectedGstRate}%)</span>
                  <span className="font-semibold text-[#23865A] font-mono">
                    +₹{calculations.gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-[#52615B] block">Calculated Price</span>
                  <span className="font-bold text-[#2A2720] text-sm font-mono">
                    ₹{calculations.calculatedPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Final Consumer Selling Price *</label>
                <div className="flex items-center border border-[#A3B197] rounded-lg overflow-hidden focus-within:border-[#2A2720] focus-within:ring-2 focus-within:ring-[#D5E24A]">
                  <span className="px-3 text-sm text-[#52615B] bg-[#EAF2EF] border-r border-[#A3B197]/60">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="flex-1 px-3 py-2 text-sm font-semibold text-[#23865A] outline-none font-mono"
                    placeholder="1180.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Platform Charges (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.platformCharges}
                  onChange={(e) => setForm({ ...form, platformCharges: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          {/* Descriptions & Features */}
          <div className="space-y-4 pt-2 border-t border-[#A3B197]/40">
            <h3 className={`${microgrammaBold.className} text-xs font-bold text-[#52615B] uppercase tracking-wider`}>
              Catalog Content & Bullet Features
            </h3>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Short Description</label>
              <textarea
                value={form.productDescription}
                onChange={(e) => setForm({ ...form, productDescription: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none resize-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                placeholder="Brief summary displayed on product cards..."
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Long Description</label>
              <textarea
                value={form.longDescription}
                onChange={(e) => setForm({ ...form, longDescription: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none resize-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                placeholder="Comprehensive specifications, safety warnings, and compatibility notes..."
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#263431] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#2A2720]" />
                  4 Key Highlights (2×2 Feature Pills on Website)
                </label>
                <span className="text-[11px] font-semibold text-[#2A2720]">
                  {features.filter((f) => f.trim()).length}/4 filled
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {features.map((feat, idx) => (
                  <input
                    key={idx}
                    value={feat}
                    onChange={(e) => handleFeatureChange(idx, e.target.value)}
                    placeholder={`Pill ${idx + 1}`}
                    maxLength={45}
                    className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-xs text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] bg-[#EAF2EF]/50"
                  />
                ))}
              </div>
              <p className="text-[0.6875rem] text-[#52615B] mt-1">Matches the 4 white feature pills on OBPARK product pages.</p>
            </div>

            <div>
              <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Shipping & Delivery Info</label>
              <input
                value={form.shippingInformation}
                onChange={(e) => setForm({ ...form, shippingInformation: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                placeholder="e.g. Free shipping on orders above ₹1,500"
              />
            </div>
          </div>

          {/* Product Images */}
          <div className="space-y-3 pt-2 border-t border-[#A3B197]/40">
            <div className="flex items-center justify-between">
              <h3 className={`${microgrammaBold.className} text-xs font-bold text-[#52615B] uppercase tracking-wider`}>
                Product Images ({images.length})
              </h3>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="text-xs px-3 py-1.5 rounded-lg border border-[#A3B197] bg-[#EAF2EF] text-[#2A2720] hover:bg-[#D5E24A]/40 font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>Upload New</span>
              </button>
            </div>

            {uploadError && <p className="text-xs text-[#D94B45]">{uploadError}</p>}

            {/* Existing images list */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
              {images.map((url, idx) => (
                <div key={idx} className="relative group aspect-square rounded-lg border border-[#A3B197]/60 bg-white overflow-hidden flex items-center justify-center p-1">
                  <img src={getFullImageUrl(url)} alt="" className="max-w-full max-h-full object-contain" />
                  <span className="absolute bottom-1 left-1 bg-[#101817]/75 text-white text-[0.5625rem] px-1 rounded">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 p-1 bg-white/90 rounded-full text-[#D94B45] opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                    title="Remove Image"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Or add by URL */}
            <div className="flex gap-2 pt-1">
              <input
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Paste direct image URL (https://...)"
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
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#A3B197]/40 bg-[#EAF2EF]/50 shrink-0 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[#263431] hover:bg-[#EAF2EF] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={updateProduct.isPending}
            className="px-5 py-2 rounded-lg text-sm text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] font-bold flex items-center gap-2 shadow-xs disabled:opacity-50 transition-colors"
          >
            {updateProduct.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {updateProduct.isPending ? 'Saving Changes...' : 'Save Product Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}
