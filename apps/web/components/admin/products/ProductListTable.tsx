'use client'

import { useState, useMemo, useRef, useCallback, useEffect } from 'react'
import {
  Pencil,
  Trash2,
  Search,
  Filter,
  Plus,
  Download,
  RefreshCw,
  X,
  Package,
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useQueryClient } from '@tanstack/react-query'
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
  GridReadyEvent,
} from 'ag-grid-community'
import { AgGridReact, CustomCellRendererProps } from 'ag-grid-react'
import { useAdminProducts, useDeleteProduct, AdminProduct } from '@/hooks/useAdminProducts'
import { getFullImageUrl } from '@/lib/utils'
import { dialog } from '@/lib/dialog'
import { createObparkGridTheme } from '@/lib/theme'
import { EditProductModal } from './EditProductModal'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

// Custom AG Grid theme matching OBPARK INC board palette
const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 12,
  fontSize: 12,
  rowHeight: 52,
  headerHeight: 40,
})

export function ProductListTable() {
  const [quickFilterText, setQuickFilterText] = useState(() => {
    if (typeof window === 'undefined') return ''
    return new URLSearchParams(window.location.search).get('category') || ''
  })
  const [showFloatingFilters, setShowFloatingFilters] = useState(false)
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null)
  const [filteredCount, setFilteredCount] = useState<number | null>(null)

  const gridRef = useRef<AgGridReact<AdminProduct>>(null)
  const queryClient = useQueryClient()

  // Fetch reasonable batch of active products with client-side pagination
  const { data, isLoading, isFetching, error, isError, refetch } = useAdminProducts(undefined, 100)
  const deleteProduct = useDeleteProduct()

  const handleDelete = useCallback(
    async (id: string, name: string) => {
      const confirmed = await dialog.confirm({
        title: 'Delete Product',
        message: `Are you sure you want to delete "${name}"? This action cannot be undone.`,
        confirmText: 'Delete Product',
        cancelText: 'Cancel',
        variant: 'danger',
      })
      if (!confirmed) return
      deleteProduct.mutate(id)
    },
    [deleteProduct]
  )

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
  }, [queryClient])

  const handleExportCsv = useCallback(() => {
    gridRef.current?.api.exportDataAsCsv({
      fileName: `obpark_products_${new Date().toISOString().slice(0, 10)}.csv`,
    })
  }, [])

  const onGridReady = useCallback((params: GridReadyEvent<AdminProduct>) => {
    params.api.sizeColumnsToFit()
  }, [])

  useEffect(() => {
    const handleResize = () => {
      gridRef.current?.api?.sizeColumnsToFit()
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const onFilterChanged = useCallback(() => {
    if (gridRef.current?.api) {
      setFilteredCount(gridRef.current.api.getDisplayedRowCount())
    }
  }, [])

  // Cell Renderers with strict vertical Y-axis centering
  const ProductCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminProduct>) => {
      const p = props.data
      if (!p) return null
      const displayName = p.productName || p.name || 'Untitled Product'
      const primaryImage = p.imagePath || (p.images && p.images[0]) || ''

      return (
        <div className="flex items-center gap-2.5 w-full h-full py-1">
          {primaryImage ? (
            <div className="relative w-7 h-7 rounded-md overflow-hidden bg-[#EAF2EF] border border-[#A3B197]/60 shrink-0">
              <Image
                src={getFullImageUrl(primaryImage)}
                alt=""
                fill
                sizes="28px"
                loading="lazy"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-7 h-7 rounded-md bg-[#EAF2EF] border border-[#A3B197]/60 flex items-center justify-center text-xs text-[#78857F] shrink-0">
              <Package className="h-3.5 w-3.5 text-[#78857F]" />
            </div>
          )}
          <div className="min-w-0 flex-1 flex flex-col justify-center leading-tight">
            <p className="font-semibold text-[#263431] truncate text-sm" title={displayName}>
              {displayName}
            </p>
            {p.productHeading ? (
              <p className="text-xs text-[#78857F] truncate mt-0.5" title={p.productHeading}>
                {p.productHeading}
              </p>
            ) : p.brand ? (
              <p className="text-xs text-[#78857F] truncate mt-0.5">{p.brand}</p>
            ) : null}
          </div>
        </div>
      )
    },
    []
  )

  const ProductIdCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminProduct>) => {
      const val = props.value || '—'
      return (
        <div className="flex items-center w-full h-full">
          <span className="inline-flex items-center font-mono text-xs font-medium text-[#263431] bg-[#EAF2EF] px-2 py-0.5 rounded border border-[#A3B197]/60 truncate">
            {val}
          </span>
        </div>
      )
    },
    []
  )

  const CategoryCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminProduct>) => {
      const val = props.value || '—'
      return (
        <div className="flex items-center w-full h-full">
          <span className="inline-flex items-center text-xs px-2.5 py-0.5 rounded-full bg-[#EAF2EF] text-[#2A2720] font-medium border border-[#A3B197]/60 truncate">
            {val}
          </span>
        </div>
      )
    },
    []
  )

  const BaseCostCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminProduct>) => {
      const num = Number(props.value ?? 0)
      return (
        <div className="flex items-center w-full h-full text-[#263431] font-medium font-mono text-sm">
          ₹{num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      )
    },
    []
  )

  const TaxCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminProduct>) => {
      const p = props.data
      if (!p) return null
      const hsn = p.hsnCode || p.taxCode || '—'
      const rate = p.gstRate !== undefined ? `${p.gstRate}%` : '18%'
      return (
        <div className="flex items-center w-full h-full">
          <span className="inline-flex items-center text-xs px-2 py-0.5 rounded bg-[#EAF2EF] text-[#263431] border border-[#A3B197]/40 font-mono">
            {hsn} ({rate})
          </span>
        </div>
      )
    },
    []
  )

  const PriceCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminProduct>) => {
      const num = Number(props.value ?? 0)
      return (
        <div className="flex items-center w-full h-full font-bold text-[#23865A] font-mono text-sm">
          ₹{num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      )
    },
    []
  )

  const ActionCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminProduct>) => {
      const p = props.data
      if (!p) return null
      const displayName = p.productName || p.name || 'Untitled Product'

      return (
        <div className="flex items-center justify-center gap-1.5 w-full h-full">
          <button
            onClick={() => setEditingProduct(p)}
            className="text-[#78857F] hover:text-[#2A2720] p-1.5 rounded-lg hover:bg-[#EAF2EF] transition-colors"
            title="Edit Product"
            type="button"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDelete(p.id, displayName)}
            disabled={deleteProduct.isPending}
            className="text-[#78857F] hover:text-[#D94B45] p-1.5 rounded-lg hover:bg-[#D94B45]/10 transition-colors disabled:opacity-50"
            title="Delete Product"
            type="button"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    },
    [handleDelete, deleteProduct.isPending]
  )

  // Column definitions with cellClass ensuring flex vertical centering
  const colDefs = useMemo<ColDef<AdminProduct>[]>(() => {
    return [
      {
        headerName: 'Product',
        field: 'productName',
        flex: 2,
        minWidth: 190,
        cellRenderer: ProductCellRenderer,
        cellClass: 'flex items-center',
        valueGetter: (params) => params.data?.productName || params.data?.name || '',
        filter: 'agTextColumnFilter',
        filterParams: {
          filterOptions: ['contains', 'startsWith', 'equals'],
          debounceMs: 200,
        },
      },
      {
        headerName: 'Product ID',
        field: 'productId',
        flex: 1,
        minWidth: 110,
        cellClass: 'flex items-center',
        valueGetter: (params) => params.data?.productId || params.data?.sku || '—',
        cellRenderer: ProductIdCellRenderer,
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Category',
        field: 'category',
        flex: 1,
        minWidth: 100,
        cellClass: 'flex items-center',
        valueGetter: (params) =>
          params.data?.category?.categoryName || params.data?.category?.name || '—',
        cellRenderer: CategoryCellRenderer,
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Fulfillment',
        field: 'vendor',
        flex: 1.1,
        minWidth: 110,
        cellClass: 'flex items-center',
        valueGetter: (params) =>
          params.data?.vendor?.businessName || params.data?.vendor?.contactPerson || 'OBPARK Direct',
        cellRenderer: (props: CustomCellRendererProps<AdminProduct>) => {
          const v = props.data?.vendor
          return (
            <div className="flex items-center gap-1.5 truncate">
              {v ? (
                <span className="px-2 py-0.5 rounded-md text-[0.6875rem] font-semibold bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197] truncate">
                  {v.businessName || v.contactPerson}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md text-[0.6875rem] font-medium bg-[#EAF2EF] text-[#78857F] truncate">
                  OBPARK Direct
                </span>
              )}
            </div>
          )
        },
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Base Cost',
        field: 'productCost',
        flex: 0.9,
        minWidth: 85,
        cellClass: 'flex items-center',
        valueGetter: (params) => Number(params.data?.productCost ?? params.data?.basePrice ?? 0),
        cellRenderer: BaseCostCellRenderer,
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'HSN / Tax',
        headerTooltip: 'Harmonized System of Nomenclature & GST Rate',
        flex: 1,
        minWidth: 95,
        cellClass: 'flex items-center',
        valueGetter: (params) => {
          const hsn = params.data?.hsnCode || params.data?.taxCode || '—'
          const rate = params.data?.gstRate !== undefined ? `${params.data.gstRate}%` : '18%'
          return `${hsn} (${rate})`
        },
        cellRenderer: TaxCellRenderer,
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Selling Price',
        field: 'price',
        flex: 1,
        minWidth: 95,
        cellClass: 'flex items-center',
        valueGetter: (params) => Number(params.data?.price ?? 0),
        cellRenderer: PriceCellRenderer,
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'Action',
        width: 75,
        minWidth: 75,
        pinned: 'right',
        sortable: false,
        filter: false,
        resizable: false,
        cellClass: 'flex items-center justify-center',
        headerClass: 'text-center',
        cellRenderer: ActionCellRenderer,
      },
    ]
  }, [
    ProductCellRenderer,
    ProductIdCellRenderer,
    CategoryCellRenderer,
    BaseCostCellRenderer,
    TaxCellRenderer,
    PriceCellRenderer,
    ActionCellRenderer,
  ])

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      floatingFilter: showFloatingFilters,
      cellClass: 'flex items-center',
    }),
    [showFloatingFilters]
  )

  const products = data?.products || []
  const totalProducts = data?.total ?? products.length

  return (
    <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs space-y-4">
      {/* Scoped CSS to enforce exact vertical Y-axis centering across all AG Grid cells & wrappers */}
      <style>{`
        .ag-grid-obpark .ag-cell {
          display: flex !important;
          align-items: center !important;
        }
        .ag-grid-obpark .ag-cell-wrapper {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
          width: 100% !important;
        }
        .ag-grid-obpark .ag-cell-value {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
          width: 100% !important;
        }
        .ag-grid-obpark .ag-react-container {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
          width: 100% !important;
        }
        .ag-grid-obpark .ag-header-cell-label {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
        }
      `}</style>

      {/* Error alert banner */}
      {isError && (
        <div className="p-3.5 rounded-xl bg-[#D94B45]/10 border border-[#D94B45]/30 text-[#D94B45] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold">Error loading products:</span>
            <span>{error instanceof Error ? error.message : 'Failed to fetch products from server'}</span>
          </div>
          <button
            onClick={() => refetch()}
            className="px-3 py-1 bg-[#D94B45] hover:bg-[#C03D37] text-white rounded-lg text-xs font-semibold transition-colors shrink-0"
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Action Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Quick Filter Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78857F]" />
            <input
              value={quickFilterText}
              onChange={(e) => setQuickFilterText(e.target.value)}
              placeholder="Search products across all columns..."
              className="pl-9 pr-7 py-2 rounded-xl bg-white border border-[#A3B197] text-xs text-[#263431] placeholder:text-[#78857F] outline-none w-72 focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50 transition-all shadow-2xs"
            />
            {quickFilterText && (
              <button
                onClick={() => setQuickFilterText('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78857F] hover:text-[#2A2720]"
                type="button"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Toggle Floating Filters */}
          <button
            onClick={() => setShowFloatingFilters((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
              showFloatingFilters
                ? 'bg-[#D5E24A]/40 border-[#2A2720] text-[#2A2720]'
                : 'text-[#2A2720] hover:bg-[#EAF2EF] border-[#A3B197]'
            }`}
            title="Toggle column filter inputs"
            type="button"
          >
            <Filter className="h-3.5 w-3.5" />
            {showFloatingFilters ? 'Hide Column Filters' : 'Column Filters'}
          </button>

          {/* Export CSV */}
          <button
            onClick={handleExportCsv}
            disabled={!products.length}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#A3B197] text-xs font-semibold text-[#2A2720] hover:bg-[#EAF2EF] disabled:opacity-50 transition-colors"
            title="Export products to CSV"
            type="button"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          {/* Refresh button */}
          <button
            onClick={handleRefresh}
            disabled={isFetching}
            className="p-2.5 rounded-xl border border-[#A3B197] text-[#2A2720] hover:bg-[#EAF2EF] transition-colors disabled:opacity-50"
            title="Refresh product list"
            type="button"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-[#2A2720]' : ''}`} />
          </button>
        </div>

        <div className="flex items-center gap-3">
          {/* Badge count */}
          <div className="text-xs text-[#78857F] font-medium">
            {filteredCount !== null && filteredCount !== products.length ? (
              <span>
                Filtered: <strong className="text-[#2A2720]">{filteredCount}</strong> of{' '}
                <strong className="text-[#2A2720]">{products.length}</strong>
              </span>
            ) : (
              <span>
                Total: <strong className="text-[#2A2720]">{totalProducts}</strong> products
              </span>
            )}
          </div>

          <Link
            href="/admin/products/add"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] transition-all shadow-xs"
          >
            <Plus className="h-4 w-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* AG Grid Container */}
      <div
        className="ag-grid-obpark w-full min-w-0 rounded-2xl overflow-hidden border border-[#A3B197]/60"
        style={{ height: 'calc(100vh - 168px)', minHeight: '364px' }}
      >
        <AgGridReact<AdminProduct>
          ref={gridRef}
          theme={obparkGridTheme}
          rowData={products}
          columnDefs={colDefs}
          defaultColDef={defaultColDef}
          autoSizeStrategy={{ type: 'fitGridWidth', defaultMinWidth: 75 }}
          quickFilterText={quickFilterText}
          pagination={true}
          paginationPageSize={20}
          paginationPageSizeSelector={[10, 20, 50, 100]}
          rowHeight={52}
          headerHeight={36}
          loading={isLoading}
          onGridReady={onGridReady}
          onFilterChanged={onFilterChanged}
          animateRows={true}
          enableCellTextSelection={true}
          overlayNoRowsTemplate="<div class='p-8 text-center text-[#78857F] text-sm'>No products found</div>"
          overlayLoadingTemplate="<div class='p-8 text-center text-[#2A2720] text-sm font-medium'>Loading products...</div>"
        />
      </div>

      {/* Edit Modal */}
      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
        />
      )}
    </div>
  )
}
