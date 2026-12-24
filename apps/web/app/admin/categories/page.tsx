'use client'

import { useState, useRef, useMemo, useCallback, useEffect } from 'react'
import Image from 'next/image'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Upload,
  Loader2,
  ImageIcon,
  CheckCircle2,
  Eye,
} from 'lucide-react'

import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
} from 'ag-grid-community'
import { AgGridReact, CustomCellRendererProps } from 'ag-grid-react'

import { microgrammaBold } from '@/lib/fonts'
import { createObparkGridTheme } from '@/lib/theme'
import { Header } from '@/components/admin/layout/Header'
import { api } from '@/lib/api'
import { getFullImageUrl, optimizeImageForUpload } from '@/lib/utils'
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  Category,
} from '@/hooks/useCategories'
import { dialog } from '@/lib/dialog'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

// Custom AG Grid theme matching OBPARK INC board palette
const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 12,
  fontSize: 12,
  rowHeight: 56,
  headerHeight: 40,
})

const TABS = ['All Product', 'Featured Products', 'On Sale', 'Out of Stock']

function slugify(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

/**
 * Resilient, High-Performance Image Component for Category Grids & Modals
 * Resolves relative /uploads paths through getFullImageUrl, optimizes with Next.js image engine (WebP/AVIF),
 * and gracefully falls back to clean placeholders instead of broken image icons.
 */
function CategoryGridImage({
  src,
  alt,
  fallback,
  sizes = '40px',
  className = '',
}: {
  src?: string | null
  alt: string
  fallback: React.ReactNode
  sizes?: string
  className?: string
}) {
  const [hasError, setHasError] = useState(false)
  const fullSrc = useMemo(() => (src ? getFullImageUrl(src) : null), [src])

  useEffect(() => {
    setHasError(false)
  }, [fullSrc])

  if (!fullSrc || hasError) {
    return <>{fallback}</>
  }

  return (
    <Image
      src={fullSrc}
      alt={alt}
      fill
      sizes={sizes}
      className={`object-cover ${className}`}
      onError={() => setHasError(true)}
    />
  )
}

/**
 * Reusable Category Image Upload Slot for each of the 3 required images
 */
function CategoryImageUploadSlot({
  label,
  subtitle,
  imagePath,
  onChange,
  imageType,
  categorySlug,
}: {
  label: string
  subtitle: string
  imagePath: string
  onChange: (url: string) => void
  imageType: 'card' | 'banner' | 'slider'
  categorySlug: string
}) {
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]
    if (!rawFile) return
    setUploading(true)
    try {
      const file = await optimizeImageForUpload(rawFile)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('type', 'category')
      formData.append('folder', 'categories')
      formData.append('slug', categorySlug || 'general')
      formData.append('imageType', imageType)

      const data = await api.post<{ url: string }>('/admin/media/upload', formData)
      onChange(data.url)
    } catch {
      dialog.alert({
        title: 'Upload Failed',
        message: `Failed to upload ${label}. Please try again.`,
        variant: 'error',
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="rounded-xl border border-[#A3B197]/60 bg-white p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-[#263431]">{label}</p>
          <p className="text-[11px] text-[#78857F]">{subtitle}</p>
        </div>
        {imagePath && (
          <span className="text-[10px] font-semibold text-[#23865A] bg-[#23865A]/12 border border-[#23865A]/30 px-2 py-0.5 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-[#23865A]" /> Set
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {imagePath ? (
          <div className="relative w-16 h-16 rounded-lg border border-[#A3B197] bg-white overflow-hidden shrink-0 group shadow-xs">
            <CategoryGridImage
              src={imagePath}
              alt=""
              sizes="64px"
              className="object-cover"
              fallback={
                <div className="w-full h-full flex items-center justify-center bg-[#EAF2EF] text-[#78857F]">
                  <ImageIcon className="h-6 w-6 text-[#78857F]" />
                </div>
              }
            />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute inset-0 bg-[#101817]/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
              title="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="w-16 h-16 rounded-lg bg-[#EAF2EF] border border-dashed border-[#A3B197] flex items-center justify-center text-[#78857F] shrink-0">
            <ImageIcon className="h-6 w-6 text-[#78857F]" />
          </div>
        )}

        <div className="flex-1 space-y-1.5 min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-3 py-1.5 rounded-lg border border-[#A3B197] bg-white text-xs font-medium text-[#263431] hover:bg-[#EAF2EF] flex items-center gap-1.5 disabled:opacity-50 shadow-2xs"
            >
              {uploading ? <Loader2 className="h-3 w-3 animate-spin text-[#2A2720]" /> : <Upload className="h-3 w-3 text-[#2A2720]" />}
              <span>{uploading ? 'Uploading...' : imagePath ? 'Replace Image' : 'Upload Image'}</span>
            </button>
            {imagePath && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#D94B45] hover:bg-[#D94B45]/10 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
          <input
            value={imagePath}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or enter image URL (/uploads/...)"
            className="w-full px-2.5 py-1 text-xs text-[#263431] border border-[#A3B197] bg-white rounded-md outline-none focus:border-[#2A2720]"
          />
        </div>
      </div>
    </div>
  )
}

function AddCategoryModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [cardImage, setCardImage] = useState('')
  const [bannerImage, setBannerImage] = useState('')
  const [sliderImage, setSliderImage] = useState('')
  const createCategory = useCreateCategory()

  const currentSlug = slugify(name)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    try {
      await createCategory.mutateAsync({
        categoryName: name.trim(),
        name: name.trim(),
        slug: currentSlug,
        shortDescription: description.trim() || undefined,
        description: description.trim() || undefined,
        cardImage: cardImage.trim() || undefined,
        bannerImage: bannerImage.trim() || undefined,
        sliderImage: sliderImage.trim() || undefined,
        imagePath: cardImage.trim() || undefined,
      })
      onClose()
    } catch {}
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 p-4 backdrop-blur-xs">
      <div className="bg-white border border-[#A3B197]/60 rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-white pb-2 border-b border-[#A3B197]/40 z-10">
          <div>
            <h3 className={`${microgrammaBold.className} text-[1.125rem] font-semibold text-[#2A2720]`}>
              Add Category
            </h3>
            <p className="text-xs text-[#78857F] mt-0.5">Configure category details and 3 visual assets</p>
          </div>
          <button onClick={onClose} className="text-[#78857F] hover:text-[#2A2720] p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#263431] mb-1.5">Category Name *</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Car Care Detailing"
              className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
              required
            />
            {name && (
              <p className="text-[0.6875rem] text-[#78857F] mt-1 font-mono">Slug: {currentSlug}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#263431] mb-1.5">Description (Optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Brief summary of category items..."
              className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] resize-none"
            />
          </div>

          {/* The 3 Category Images Sections */}
          <div className="space-y-3 pt-1">
            <label className="block text-sm font-semibold text-[#263431] mb-1.5">
              Category Images (3 Types Required)
            </label>

            {/* 1. Shop Page Card Image */}
            <CategoryImageUploadSlot
              label="1. Shop Page Card Image"
              subtitle="Displayed on /shop category grid (Recommended 1:1 or 4:3)"
              imagePath={cardImage}
              onChange={setCardImage}
              imageType="card"
              categorySlug={currentSlug}
            />

            {/* 2. Category Page Top Hero Banner */}
            <CategoryImageUploadSlot
              label="2. Category Hero Banner"
              subtitle="Displayed at top banner of category page (Recommended wide 16:5)"
              imagePath={bannerImage}
              onChange={setBannerImage}
              imageType="banner"
              categorySlug={currentSlug}
            />

            {/* 3. Carousel Slider Image */}
            <CategoryImageUploadSlot
              label="3. Bottom Carousel Slider"
              subtitle="Displayed in 'Everything Your Car Needs' slider card"
              imagePath={sliderImage}
              onChange={setSliderImage}
              imageType="slider"
              categorySlug={currentSlug}
            />
          </div>

          {createCategory.isError && (
            <p className="text-xs text-[#D94B45]">
              {(createCategory.error as Error)?.message || 'Failed to create category'}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#263431] border border-[#A3B197] hover:bg-[#EAF2EF] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || createCategory.isPending}
              className="px-4 py-2 rounded-lg text-sm text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] font-bold disabled:opacity-50 flex items-center gap-1.5 transition-colors"
            >
              {createCategory.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{createCategory.isPending ? 'Creating...' : 'Create Category'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EditCategoryModal({
  category,
  onClose,
}: {
  category: Category
  onClose: () => void
}) {
  const [name, setName] = useState(category.categoryName || category.name || '')
  const [slug, setSlug] = useState(category.slug || '')
  const [description, setDescription] = useState(category.shortDescription || category.description || '')
  const [cardImage, setCardImage] = useState(category.cardImage || category.imagePath || category.imageUrl || '')
  const [bannerImage, setBannerImage] = useState(category.bannerImage || category.cardImage || category.imagePath || '')
  const [sliderImage, setSliderImage] = useState(category.sliderImage || category.cardImage || category.imagePath || '')
  const updateCategory = useUpdateCategory()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    try {
      await updateCategory.mutateAsync({
        id: category.id,
        data: {
          categoryName: name.trim(),
          name: name.trim(),
          slug: slug.trim() || slugify(name),
          shortDescription: description.trim() || undefined,
          description: description.trim() || undefined,
          cardImage: cardImage.trim() || undefined,
          bannerImage: bannerImage.trim() || undefined,
          sliderImage: sliderImage.trim() || undefined,
          imagePath: cardImage.trim() || undefined,
        },
      })
      onClose()
    } catch {}
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 p-4 backdrop-blur-xs">
      <div className="bg-white border border-[#A3B197]/60 rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-white pb-2 border-b border-[#A3B197]/40 z-10">
          <div>
            <h3 className={`${microgrammaBold.className} text-[1.125rem] font-semibold text-[#2A2720]`}>
              Edit Category
            </h3>
            <p className="text-xs text-[#78857F] mt-0.5">Manage details and the 3 category images</p>
          </div>
          <button onClick={onClose} className="text-[#78857F] hover:text-[#2A2720] p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#263431] mb-1.5">Category Name *</label>
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!slug || slug === slugify(name)) {
                  setSlug(slugify(e.target.value))
                }
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#263431] mb-1.5">Slug *</label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm font-mono text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#263431] mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Brief summary of category items..."
              className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] resize-none"
            />
          </div>

          {/* 3 Category Images Upload Slots */}
          <div className="space-y-3 pt-1">
            <label className="block text-sm font-semibold text-[#263431] mb-1.5">
              Category Images (3 Types)
            </label>

            {/* 1. Shop Page Card */}
            <CategoryImageUploadSlot
              label="1. Shop Page Card Image"
              subtitle="Displayed on /shop category grid"
              imagePath={cardImage}
              onChange={setCardImage}
              imageType="card"
              categorySlug={slug || slugify(name)}
            />

            {/* 2. Hero Banner */}
            <CategoryImageUploadSlot
              label="2. Category Hero Banner"
              subtitle="Displayed at top banner of category page (Wide)"
              imagePath={bannerImage}
              onChange={setBannerImage}
              imageType="banner"
              categorySlug={slug || slugify(name)}
            />

            {/* 3. Carousel Slider */}
            <CategoryImageUploadSlot
              label="3. Bottom Carousel Slider"
              subtitle="Displayed in 'Everything Your Car Needs' slider card"
              imagePath={sliderImage}
              onChange={setSliderImage}
              imageType="slider"
              categorySlug={slug || slugify(name)}
            />
          </div>

          {updateCategory.isError && (
            <p className="text-xs text-[#D94B45]">
              {(updateCategory.error as Error)?.message || 'Failed to update category'}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#263431] border border-[#A3B197] hover:bg-[#EAF2EF] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || updateCategory.isPending}
              className="px-4 py-2 rounded-lg text-sm text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] font-bold disabled:opacity-50 flex items-center gap-1.5 transition-colors"
            >
              {updateCategory.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{updateCategory.isPending ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function CategoriesPage() {
  const [activeTab, setActiveTab] = useState('All Product')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [previewSlug, setPreviewSlug] = useState<string | null>(null)
  const [previewData, setPreviewData] = useState<{
    categoryName?: string
    name?: string
    slug?: string
    description?: string
    products?: { id: string; productName?: string; name?: string; price?: number }[]
  } | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const handlePreview = useCallback(async (slug: string) => {
    setPreviewSlug(slug)
    setPreviewLoading(true)
    setPreviewError(null)
    setPreviewData(null)
    try {
      const res = await api.get<{
        categoryName?: string
        name?: string
        slug?: string
        description?: string
        products?: { id: string; productName?: string; name?: string; price?: number }[]
      }>(`/categories/${encodeURIComponent(slug)}`)
      setPreviewData(res)
    } catch (err: any) {
      setPreviewError(err?.message || 'Failed to load category preview.')
    } finally {
      setPreviewLoading(false)
    }
  }, [])

  const { data: categories = [], isLoading, isError } = useCategories()
  const deleteCategory = useDeleteCategory()

  const filtered = useMemo(() => {
    return categories.filter((c) =>
      (c.categoryName || c.name || '').toLowerCase().includes(search.toLowerCase())
    )
  }, [categories, search])

  const handleDelete = useCallback(
    async (id: string, name: string) => {
      const confirmed = await dialog.confirm({
        title: 'Delete Category',
        message: `Are you sure you want to delete category "${name}"? Its images and folders will be cleanly removed. This action cannot be undone.`,
        confirmText: 'Delete Category',
        cancelText: 'Cancel',
        variant: 'danger',
      })
      if (!confirmed) return

      deleteCategory.mutate(id, {
        onError: (err: any) => {
          dialog.alert({
            title: 'Delete Failed',
            message: err?.message || 'Failed to delete category',
            variant: 'error',
          })
        },
      })
    },
    [deleteCategory]
  )

  // Cell Renderers with vertical Y-axis centering
  const CategoryNameCellRenderer = useCallback((props: CustomCellRendererProps<Category>) => {
    const c = props.data
    if (!c) return null
    const displayName = c.categoryName || c.name || 'Category'
    const image = c.cardImage || c.imagePath || c.imageUrl

    return (
      <div className="flex items-center gap-3 w-full h-full py-1">
        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#EAF2EF] border border-[#A3B197]/60 shrink-0 shadow-2xs flex items-center justify-center">
          <CategoryGridImage
            src={image}
            alt={displayName}
            sizes="40px"
            fallback={
              <span className="text-xs text-[#2A2720] font-bold select-none">
                {displayName.slice(0, 2).toUpperCase()}
              </span>
            }
          />
        </div>
        <span className="text-[#263431] font-semibold text-sm truncate" title={displayName}>
          {displayName}
        </span>
      </div>
    )
  }, [])

  const ImagesCellRenderer = useCallback((props: CustomCellRendererProps<Category>) => {
    const c = props.data
    if (!c) return null
    return (
      <div className="flex items-center gap-2 h-full w-full py-1">
        <div
          title="Shop Card Image (Square)"
          className="w-8 h-8 rounded-lg border bg-[#EAF2EF] overflow-hidden relative shrink-0 shadow-2xs flex items-center justify-center"
          style={{ borderColor: c.cardImage ? '#23865A' : '#A3B197' }}
        >
          <CategoryGridImage
            src={c.cardImage}
            alt="Card"
            sizes="32px"
            fallback={<span className="text-[9px] text-[#78857F] font-medium select-none">Card</span>}
          />
        </div>
        <div
          title="Hero Banner Image (Wide)"
          className="w-14 h-8 rounded-lg border bg-[#EAF2EF] overflow-hidden relative shrink-0 shadow-2xs flex items-center justify-center"
          style={{ borderColor: c.bannerImage ? '#23865A' : '#A3B197' }}
        >
          <CategoryGridImage
            src={c.bannerImage}
            alt="Banner"
            sizes="56px"
            fallback={<span className="text-[9px] text-[#78857F] font-medium select-none">Banner</span>}
          />
        </div>
        <div
          title="Slider Image (Square)"
          className="w-8 h-8 rounded-lg border bg-[#EAF2EF] overflow-hidden relative shrink-0 shadow-2xs flex items-center justify-center"
          style={{ borderColor: c.sliderImage ? '#23865A' : '#A3B197' }}
        >
          <CategoryGridImage
            src={c.sliderImage}
            alt="Slider"
            sizes="32px"
            fallback={<span className="text-[9px] text-[#78857F] font-medium select-none">Slide</span>}
          />
        </div>
      </div>
    )
  }, [])

  const SlugCellRenderer = useCallback((props: CustomCellRendererProps<Category>) => {
    const slug = props.value || '—'
    return (
      <div className="flex items-center w-full h-full">
        <span className="inline-flex items-center font-mono text-xs font-semibold text-[#263431] bg-[#EAF2EF] px-2.5 py-1 rounded-md border border-[#A3B197]/60 truncate">
          {slug}
        </span>
      </div>
    )
  }, [])

  const DescriptionCellRenderer = useCallback((props: CustomCellRendererProps<Category>) => {
    const desc = props.value || '—'
    return (
      <div className="flex items-center w-full h-full text-sm text-[#263431] truncate" title={desc}>
        {desc}
      </div>
    )
  }, [])

  const ActionCellRenderer = useCallback(
    (props: CustomCellRendererProps<Category>) => {
      const c = props.data
      if (!c) return null
      const displayName = c.categoryName || c.name || 'Category'

      return (
        <div className="flex items-center justify-center gap-1.5 w-full h-full">
          <button
            onClick={() => handlePreview(c.slug)}
            className="text-[#78857F] hover:text-[#2A2720] p-1.5 rounded-lg hover:bg-[#EAF2EF] transition-colors"
            title="Preview category & products"
            type="button"
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            onClick={() => setEditingCategory(c)}
            className="text-[#78857F] hover:text-[#2A2720] p-1.5 rounded-lg hover:bg-[#EAF2EF] transition-colors"
            title="Edit category"
            type="button"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            onClick={() => handleDelete(c.id, displayName)}
            disabled={deleteCategory.isPending}
            className="text-[#78857F] hover:text-[#D94B45] p-1.5 rounded-lg hover:bg-[#D94B45]/10 transition-colors disabled:opacity-50"
            title="Delete category"
            type="button"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    },
    [handleDelete, handlePreview, deleteCategory.isPending]
  )

  const colDefs = useMemo<ColDef<Category>[]>(() => {
    return [
      {
        headerName: 'No.',
        width: 70,
        valueGetter: (params) => (params.node?.rowIndex != null ? params.node.rowIndex + 1 : ''),
        cellClass: 'flex items-center justify-center text-[#78857F] text-xs font-mono font-medium',
        headerClass: 'text-center',
        sortable: false,
        filter: false,
      },
      {
        headerName: 'Category',
        field: 'categoryName',
        flex: 1.6,
        minWidth: 180,
        cellRenderer: CategoryNameCellRenderer,
        cellClass: 'flex items-center',
        valueGetter: (params) => params.data?.categoryName || params.data?.name || '',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Images (Card | Banner | Slider)',
        field: 'cardImage',
        width: 195,
        cellRenderer: ImagesCellRenderer,
        cellClass: 'flex items-center',
        sortable: false,
        filter: false,
      },
      {
        headerName: 'Slug',
        field: 'slug',
        flex: 1.2,
        minWidth: 130,
        cellRenderer: SlugCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Description',
        field: 'description',
        flex: 2,
        minWidth: 180,
        valueGetter: (params) =>
          params.data?.shortDescription || params.data?.description || '—',
        cellRenderer: DescriptionCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Action',
        width: 95,
        pinned: 'right',
        sortable: false,
        filter: false,
        cellRenderer: ActionCellRenderer,
        cellClass: 'flex items-center justify-center',
        headerClass: 'text-center',
      },
    ]
  }, [CategoryNameCellRenderer, ImagesCellRenderer, SlugCellRenderer, DescriptionCellRenderer, ActionCellRenderer])

  const defaultColDef = useMemo<ColDef>(() => {
    return {
      sortable: true,
      resizable: true,
      suppressMovable: true,
    }
  }, [])

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#D0DDD4] min-h-screen">
      <Header title="Categories" />

      <div className="p-4 sm:p-6 lg:p-8 space-y-4">
        {/* Top Header Card */}
        <div className="rounded-2xl border border-[#A3B197]/60 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101817] text-[#D5E24A] border border-[#2A2720] shrink-0">
                <ImageIcon className="h-5 w-5" />
              </div>
              <div>
                <h1 className={`${microgrammaBold.className} text-lg font-bold text-[#2A2720] tracking-wide`}>
                  Category Management
                </h1>
                <p className="text-xs text-[#78857F] mt-0.5">
                  Organize categories with dedicated Shop Card, Banner, and Slider images.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] shadow-xs transition-all"
              >
                <Plus className="h-4 w-4" />
                <span>Add Category</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Card with AG Grid */}
        <div className="rounded-2xl border border-[#A3B197]/60 bg-white shadow-xs overflow-hidden">
          {/* Controls Bar */}
          <div className="p-4 border-b border-[#A3B197]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78857F]" />
              <input
                type="text"
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#A3B197] bg-white text-xs text-[#263431] placeholder-[#78857F] focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50 transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78857F] hover:text-[#2A2720]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs text-[#78857F] font-medium">
              Showing <span className="font-semibold text-[#263431]">{filtered.length}</span> categories
            </div>
          </div>

          {/* AG Grid Table Container */}
          <div className="ag-grid-categories w-full min-w-0 rounded-xl overflow-hidden border border-[#A3B197]/40 bg-white" style={{ height: '560px' }}>
            <style jsx global>{`
              .ag-grid-categories .ag-cell {
                display: flex !important;
                align-items: center !important;
              }
              .ag-grid-categories .ag-cell-wrapper {
                display: flex !important;
                align-items: center !important;
                height: 100% !important;
                width: 100% !important;
              }
              .ag-grid-categories .ag-cell-value {
                display: flex !important;
                align-items: center !important;
                height: 100% !important;
                width: 100% !important;
              }
              .ag-grid-categories .ag-react-container {
                display: flex !important;
                align-items: center !important;
                height: 100% !important;
                width: 100% !important;
              }
              .ag-grid-categories .ag-header-cell-label {
                display: flex !important;
                align-items: center !important;
                height: 100% !important;
              }
            `}</style>
            <AgGridReact<Category>
              theme={obparkGridTheme}
              rowData={filtered}
              columnDefs={colDefs}
              defaultColDef={defaultColDef}
              autoSizeStrategy={{ type: 'fitGridWidth', defaultMinWidth: 80 }}
              onGridReady={(params) => params.api.sizeColumnsToFit()}
              quickFilterText={search}
              pagination={true}
              paginationPageSize={10}
              paginationPageSizeSelector={[10, 20, 50]}
              rowHeight={60}
              headerHeight={42}
              loading={isLoading}
              animateRows={true}
              enableCellTextSelection={true}
              overlayNoRowsTemplate="<div class='p-8 text-center text-[#78857F] text-sm'>No categories found</div>"
              overlayLoadingTemplate="<div class='p-8 text-center text-[#2A2720] text-sm font-medium'>Loading categories...</div>"
            />
          </div>
        </div>
      </div>

      {modalOpen && <AddCategoryModal onClose={() => setModalOpen(false)} />}
      {editingCategory && (
        <EditCategoryModal
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
        />
      )}

      {previewSlug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-[#A3B197]/60 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
                Category Preview
              </h3>
              <button
                type="button"
                onClick={() => setPreviewSlug(null)}
                className="text-[#78857F] hover:text-[#2A2720]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#78857F]">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading /{previewSlug}...
              </div>
            ) : previewError ? (
              <p className="text-xs text-[#D94B45] bg-[#D94B45]/10 p-3 rounded-lg">{previewError}</p>
            ) : previewData ? (
              <div className="space-y-3 text-xs text-[#263431]">
                <div>
                  <p className="font-bold text-sm text-[#2A2720]">
                    {previewData.categoryName || previewData.name}
                  </p>
                  <p className="font-mono text-[#78857F]">/{previewData.slug}</p>
                  {previewData.description && (
                    <p className="mt-1 text-[#78857F]">{previewData.description}</p>
                  )}
                </div>
                <div className="border-t border-[#A3B197]/40 pt-3">
                  <p className="font-semibold mb-2">
                    Products ({previewData.products?.length ?? 0})
                  </p>
                  {previewData.products && previewData.products.length > 0 ? (
                    <ul className="space-y-1.5 max-h-48 overflow-y-auto">
                      {previewData.products.map((pr) => (
                        <li
                          key={pr.id}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#EAF2EF]/60"
                        >
                          <span className="truncate font-medium">
                            {pr.productName || pr.name}
                          </span>
                          <span className="font-mono font-bold text-[#2A2720] shrink-0 ml-2">
                            ₹{Number(pr.price || 0).toLocaleString('en-IN')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[#78857F]">No products in this category yet.</p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
