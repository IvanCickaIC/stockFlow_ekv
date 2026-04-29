import { computed, ref } from 'vue'

export function useProductsCatalog() {
  const backendBaseUrl = String(import.meta.env.VITE_BACKEND_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '')

  function withBase(baseUrl, resourcePath) {
    const normalizedPath = String(resourcePath || '')
    if (!baseUrl) {
      return normalizedPath
    }

    return normalizedPath.startsWith('/') ? baseUrl + normalizedPath : baseUrl + '/' + normalizedPath
  }

  function apiUrl(resourcePath) {
    // In development we keep relative paths so Quasar dev proxy works as before.
    if (import.meta.env.DEV) {
      return String(resourcePath || '')
    }
    return withBase(backendBaseUrl, resourcePath)
  }

  const isLoading = ref(false)
  const errorMessage = ref('')
  const products = ref([])
  const filter = ref('')
  const expandedRowId = ref(null)
  const priceDraftByProductId = ref({})
  const webIdInput = ref('')
  const isImporting = ref(false)
  const importMessage = ref('')
  const isSalesLoading = ref(false)
  const salesErrorMessage = ref('')
  const salesHistory = ref([])
  const adminPasswordInput = ref('')
  const adminPassword = ref('')
  const isAdminAuthenticated = ref(false)
  const isAdminSigningIn = ref(false)
  const adminMessage = ref('')
  const adminRole = ref(null)
  const isSuperAdmin = computed(() => adminRole.value === 'superadmin')
  const activeViewMode = ref('stock')
  const isImagePreviewOpen = ref(false)
  const imagePreviewPaths = ref([])
  const imagePreviewIndex = ref(0)
  const imagePreviewAlt = ref('Prikaz slike proizvoda')

  function productImageSrc(relPath) {
    const rawPath = String(relPath || '').trim()
    if (!rawPath) {
      return ''
    }

    const normalized = rawPath.replace(/\\/g, '/')
    const name = normalized.split('/').pop() || ''
    if (!name) {
      return ''
    }

    return apiUrl('/uploads/product-images/' + encodeURIComponent(name))
  }

  const imagePreviewUrls = computed(() =>
    imagePreviewPaths.value.map((path) => productImageSrc(path)).filter(Boolean),
  )

  const baseStockColumns = [
    {
      name: 'slika',
      label: 'Slika',
      field: 'slika_rel_path',
      align: 'left',
      sortable: false,
    },
    {
      name: 'web_id',
      label: 'web-id',
      field: 'web_id',
      align: 'left',
      sortable: true,
    },
    {
      name: 'web_id_order',
      label: 'Redni broj',
      field: 'web_id_order',
      align: 'left',
      sortable: true,
      format: (value) => {
        const parsed = Number(value)
        return Number.isFinite(parsed) && parsed > 0 ? '#' + Math.trunc(parsed) : ''
      },
    },
    { name: 'sifra', label: 'Sifra', field: (row) => row.sifra_display || row.sifra, align: 'left', sortable: true },
    { name: 'tip', label: 'Tip', field: (row) => row.tip_display || row.tip, align: 'left', sortable: true },
    {
      name: 'cena',
      label: 'Cena evra',
      field: 'cena',
      align: 'left',
      sortable: true,
      format: (value) => formatPrice(value),
    },
    { name: 'sirina', label: 'Sirina', field: 'sirina', align: 'left', sortable: true },
    { name: 'visina', label: 'Visina', field: 'visina', align: 'left', sortable: true },
    {
      name: 'komada',
      label: 'Komada',
      field: 'komada',
      align: 'left',
      sortable: true,
      format: (value) => formatKomada(value),
    },
    {
      name: 'actions',
      label: 'Akcije',
      field: 'id',
      align: 'left',
      sortable: false,
    },
  ]

  const stockColumns = computed(() =>
    isAdminAuthenticated.value
      ? baseStockColumns
      : baseStockColumns.filter(
          (column) =>
            column.name !== 'actions' &&
            column.name !== 'web_id' &&
            column.name !== 'web_id_order' &&
            column.name !== 'tip' &&
            column.name !== 'sirina' &&
            column.name !== 'visina',
        ),
  )

  const tableTitle = computed(() =>
    activeViewMode.value === 'stock' ? 'Stanje proizvoda' : 'Prodati proizvodi',
  )

  const mainProductsInStock = computed(() => {
    const mains = products.value.filter(
      (product) => product.parent_product_id === null && Number(product.komada) > 0,
    )
    const grouped = []
    const takenByGroupKey = new Set()

    for (const product of mains) {
      const groupKey = getOrderGroupKey(product)
      if (!groupKey) {
        grouped.push({ ...product, group_main_ids: [product.id] })
        continue
      }

      if (takenByGroupKey.has(groupKey)) {
        continue
      }

      const sameGroup = mains.filter((row) => getOrderGroupKey(row) === groupKey)
      const leader = sameGroup[0] || product
      grouped.push({
        ...leader,
        group_main_ids: sameGroup.map((row) => row.id),
      })
      takenByGroupKey.add(groupKey)
    }

    return grouped
  })

  const salesColumns = [
    { name: 'id', label: 'ID', field: 'id', align: 'left', sortable: true },
    { name: 'web_id', label: 'web-id', field: 'web_id', align: 'left', sortable: true },
    { name: 'sifra', label: 'Sifra', field: 'sifra_snapshot', align: 'left', sortable: true },
    {
      name: 'quantity',
      label: 'Prodato',
      field: 'quantity',
      align: 'left',
      sortable: true,
      format: (value) => formatKomada(value),
    },
    {
      name: 'sold_at',
      label: 'Vreme prodaje',
      field: 'sold_at',
      align: 'left',
      sortable: true,
      format: (value) => formatDateTime(value),
    },
    {
      name: 'actions',
      label: 'Akcije',
      field: 'id',
      align: 'left',
      sortable: false,
    },
  ]

  function getOrderGroupKey(product) {
    const order = Number(product?.web_id_order)
    if (!Number.isFinite(order) || order <= 0) {
      return null
    }

    const importBatchId = Number(product?.import_batch_id)
    if (!Number.isFinite(importBatchId) || importBatchId <= 0) {
      return null
    }

    return String(importBatchId) + ':' + String(order)
  }

  function attachGroupedDisplayValues(items) {
    const groupedSifraByKey = new Map()
    const groupedTipByKey = new Map()

    for (const product of items) {
      const groupKey = getOrderGroupKey(product)
      if (!groupKey) {
        continue
      }

      const current = groupedSifraByKey.get(groupKey) || []
      const sifra = String(product.sifra || '').trim()
      if (sifra) {
        current.push(sifra)
      }
      groupedSifraByKey.set(groupKey, current)

      const currentTips = groupedTipByKey.get(groupKey) || []
      const tip = String(product.tip || '').trim()
      if (tip) {
        currentTips.push(tip)
      }
      groupedTipByKey.set(groupKey, currentTips)
    }

    return items.map((product) => {
      const groupKey = getOrderGroupKey(product)
      if (!groupKey) {
        return { ...product, sifra_display: product.sifra, tip_display: product.tip }
      }

      const joinedSifre = Array.from(new Set(groupedSifraByKey.get(groupKey) || []))
      const joinedTips = Array.from(new Set(groupedTipByKey.get(groupKey) || []))
      return {
        ...product,
        sifra_display: joinedSifre.length ? joinedSifre.join(' + ') : product.sifra,
        tip_display: joinedTips.length ? joinedTips.join(' + ') : product.tip,
      }
    })
  }

  function formatKomada(value) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? Math.trunc(parsed) : ''
  }

  function formatPrice(value) {
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 0) {
      return 'nije napravljena'
    }

    return parsed.toFixed(2)
  }

  function normalizeId(value) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : value
  }

  function sameId(left, right) {
    return normalizeId(left) === normalizeId(right)
  }

  function getChildProductsInStock(parentId) {
    const mainRow = mainProductsInStock.value.find((row) => sameId(row.id, parentId))
    const parentIds = Array.isArray(mainRow?.group_main_ids) ? mainRow.group_main_ids : [parentId]
    return products.value.filter(
      (product) =>
        parentIds.some((candidateId) => sameId(product.parent_product_id, candidateId)) &&
        Number(product.komada) > 0,
    )
  }

  function isAutoMergedMainChild(product) {
    return product && product.web_id_order !== null && product.web_id_order !== undefined
  }

  function hasChildProductsInStock(parentId) {
    return getChildProductsInStock(parentId).length > 0
  }

  function onMainProductRowClick(rowId) {
    if (!isAdminAuthenticated.value) {
      return
    }

    toggleExpandedRow(rowId)
  }

  function toggleExpandedRow(rowId) {
    if (!hasChildProductsInStock(rowId)) {
      return
    }

    expandedRowId.value = sameId(expandedRowId.value, rowId) ? null : normalizeId(rowId)
  }

  function productImagePathsFromRow(product) {
    if (!product) {
      return []
    }

    const fromApi = product.slika_rel_paths
    if (Array.isArray(fromApi) && fromApi.length) {
      return fromApi.map((p) => String(p || '').trim()).filter(Boolean)
    }

    const single = String(product.slika_rel_path || '').trim()
    return single ? [single] : []
  }

  function openProductImagePreview(product) {
    const paths = productImagePathsFromRow(product)
    if (!paths.length) {
      return
    }

    imagePreviewPaths.value = paths
    imagePreviewIndex.value = 0
    imagePreviewAlt.value = 'Proizvod ' + String(product.sifra || '').trim()
    isImagePreviewOpen.value = true
  }

  async function onAdminProductImageSelected(productId, file) {
    if (!file || !isAdminAuthenticated.value) {
      return
    }

    importMessage.value = ''

    try {
      const buffer = await file.arrayBuffer()
      const response = await fetch(apiUrl('/api/products/' + encodeURIComponent(productId) + '/image'), {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          ...getAdminHeaders(),
        },
        body: buffer,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      importMessage.value = 'Slika je dodata.'
      await loadProducts()
    } catch (error) {
      importMessage.value = 'Neuspesan upload slike: ' + error.message
    }
  }

  async function deleteAdminProductImages(productId) {
    if (!isAdminAuthenticated.value) {
      return
    }

    importMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/products/' + encodeURIComponent(productId) + '/images'), {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      importMessage.value = 'Slike su obrisane.'
      await loadProducts()
    } catch (error) {
      importMessage.value = 'Neuspesno brisanje slika: ' + error.message
    }
  }

  async function deleteAdminSingleProductImage(productId, imagePath) {
    if (!isAdminAuthenticated.value) {
      return
    }

    const normalizedPath = String(imagePath || '').trim()
    if (!normalizedPath) {
      return
    }

    importMessage.value = ''

    try {
      const response = await fetch(
        apiUrl(
          '/api/products/' +
            encodeURIComponent(productId) +
            '/image?imagePath=' +
            encodeURIComponent(normalizedPath),
        ),
        {
          method: 'DELETE',
          headers: getAdminHeaders(),
        },
      )
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      importMessage.value = 'Slika je obrisana.'
      await loadProducts()
    } catch (error) {
      importMessage.value = 'Neuspesno brisanje slike: ' + error.message
    }
  }

  function formatDateTime(value) {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
  }

  async function loadProducts() {
    isLoading.value = true
    errorMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/products?limit=1000'))
      if (!response.ok) {
        throw new Error('HTTP ' + response.status)
      }

      const data = await response.json()
      products.value = attachGroupedDisplayValues(Array.isArray(data) ? data : [])
      const nextDraft = {}
      for (const product of products.value) {
        const parsedPrice = Number(product.cena)
        nextDraft[product.id] = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice.toFixed(2) : ''
      }
      priceDraftByProductId.value = nextDraft
    } catch (error) {
      errorMessage.value = 'Neuspesno ucitavanje proizvoda: ' + error.message
    } finally {
      isLoading.value = false
    }
  }

  async function saveProductPrice(productId) {
    if (!isAdminAuthenticated.value) {
      importMessage.value = 'Samo admin moze da menja cenu.'
      return
    }

    const rawValue = String(priceDraftByProductId.value[productId] ?? '').trim()
    const payloadPrice = rawValue === '' ? null : Number(rawValue)
    if (rawValue !== '' && (!Number.isFinite(payloadPrice) || payloadPrice < 0)) {
      importMessage.value = 'Cena mora biti broj veci ili jednak nuli.'
      return
    }

    importMessage.value = ''
    try {
      const response = await fetch(apiUrl('/api/products/' + encodeURIComponent(productId) + '/price'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAdminHeaders(),
        },
        body: JSON.stringify({ cena: payloadPrice }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      importMessage.value = 'Cena je uspesno sacuvana.'
      await loadProducts()
    } catch (error) {
      importMessage.value = 'Neuspesno cuvanje cene: ' + error.message
    }
  }

  function getAdminHeaders() {
    if (!isAdminAuthenticated.value || !adminPassword.value) {
      return {}
    }

    return { 'x-admin-password': adminPassword.value }
  }

  async function signInAdmin() {
    const normalizedPassword = adminPasswordInput.value.trim()
    if (!normalizedPassword) {
      adminMessage.value = 'Unesi admin sifru.'
      return
    }

    isAdminSigningIn.value = true
    adminMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/products/sales?limit=1'), {
        headers: { 'x-admin-password': normalizedPassword },
      })

      if (!response.ok) {
        throw new Error('Pogresna sifra ili nema admin pristupa')
      }

      adminPassword.value = normalizedPassword
      isAdminAuthenticated.value = true
      adminRole.value = null
      const roleResponse = await fetch(apiUrl('/api/products/admin-role'), {
        headers: { 'x-admin-password': normalizedPassword },
      }).catch(() => null)
      if (roleResponse && roleResponse.ok) {
        const roleData = await roleResponse.json().catch(() => ({}))
        adminRole.value = typeof roleData?.role === 'string' ? roleData.role : null
      }
      adminPasswordInput.value = ''
      adminMessage.value = 'Admin prijava uspesna.'
      activeViewMode.value = 'stock'
    } catch (error) {
      isAdminAuthenticated.value = false
      adminPassword.value = ''
      adminRole.value = null
      adminMessage.value = error.message
    } finally {
      isAdminSigningIn.value = false
    }
  }

  function signOutAdmin() {
    isAdminAuthenticated.value = false
    adminPassword.value = ''
    adminPasswordInput.value = ''
    adminRole.value = null
    activeViewMode.value = 'stock'
    expandedRowId.value = null
    adminMessage.value = 'Admin je izlogovan.'
  }

  async function switchAdminView(mode) {
    if (!isAdminAuthenticated.value) {
      adminMessage.value = 'Admin nije ulogovan.'
      return
    }

    activeViewMode.value = mode
    if (mode === 'sold') {
      await loadSalesHistory()
    }
  }

  async function importByWebId() {
    const normalizedWebId = webIdInput.value.trim()
    if (!normalizedWebId) {
      importMessage.value = 'Unesi web-id pre importa.'
      return
    }

    isImporting.value = true
    importMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/web-id/import/' + encodeURIComponent(normalizedWebId)), {
        method: 'POST',
        headers: getAdminHeaders(),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      importMessage.value =
        'Import uspeo. Batch: ' +
        data.importBatchId +
        ', stavki: ' +
        data.totalItems +
        (data.warning ? '. ' + data.warning : '')
      webIdInput.value = ''
      await loadProducts()
    } catch (error) {
      importMessage.value = 'Neuspesan import: ' + error.message
    } finally {
      isImporting.value = false
    }
  }

  async function sellOneItem(productId) {
    if (!isAdminAuthenticated.value) {
      importMessage.value = 'Prodaja je dozvoljena samo admin korisniku.'
      return
    }

    importMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/products/' + encodeURIComponent(productId) + '/sell'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAdminHeaders(),
        },
        body: JSON.stringify({ quantity: 1 }),
      })

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      importMessage.value = 'Prodaja evidentirana. Preostalo: ' + formatKomada(data.remainingQuantity)
      await loadProducts()
      if (activeViewMode.value === 'sold') await loadSalesHistory()
    } catch (error) {
      importMessage.value = 'Neuspesna prodaja: ' + error.message
    }
  }

  async function loadSalesHistory() {
    if (!isAdminAuthenticated.value) {
      salesHistory.value = []
      salesErrorMessage.value = 'Samo admin moze da vidi prodate proizvode.'
      return
    }

    isSalesLoading.value = true
    salesErrorMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/products/sales?limit=1000'), {
        headers: getAdminHeaders(),
      })
      if (!response.ok) {
        throw new Error('HTTP ' + response.status)
      }

      const data = await response.json()
      salesHistory.value = Array.isArray(data) ? data : []
    } catch (error) {
      salesErrorMessage.value = 'Neuspesno ucitavanje prodatih proizvoda: ' + error.message
    } finally {
      isSalesLoading.value = false
    }
  }

  async function returnSoldItem(saleId) {
    if (!isAdminAuthenticated.value) {
      salesErrorMessage.value = 'Samo admin moze da vraca na stanje.'
      return
    }

    salesErrorMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/products/sales/' + encodeURIComponent(saleId) + '/return'), {
        method: 'POST',
        headers: getAdminHeaders(),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      adminMessage.value = 'Vraceno na stanje: ' + formatKomada(data.restoredQuantity)
      await Promise.all([loadSalesHistory(), loadProducts()])
    } catch (error) {
      salesErrorMessage.value = 'Neuspesno vracanje na stanje: ' + error.message
    }
  }

  async function deleteSoldItemPermanently(saleId) {
    if (!isAdminAuthenticated.value) {
      salesErrorMessage.value = 'Samo admin moze da brise prodate proizvode.'
      return
    }

    if (!isSuperAdmin.value) {
      salesErrorMessage.value = 'Samo superadmin moze da brise prodate proizvode.'
      return
    }

    salesErrorMessage.value = ''

    try {
      const response = await fetch(apiUrl('/api/products/sales/' + encodeURIComponent(saleId)), {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data?.message || 'HTTP ' + response.status)
      }

      adminMessage.value = 'Prodati proizvod je obrisan.'
      await Promise.all([loadSalesHistory(), loadProducts()])
    } catch (error) {
      salesErrorMessage.value = 'Neuspesno brisanje prodatog proizvoda: ' + error.message
    }
  }

  return {
    isLoading,
    errorMessage,
    products,
    filter,
    expandedRowId,
    priceDraftByProductId,
    webIdInput,
    isImporting,
    importMessage,
    isSalesLoading,
    salesErrorMessage,
    salesHistory,
    adminPasswordInput,
    adminPassword,
    isAdminAuthenticated,
    isAdminSigningIn,
    adminMessage,
    adminRole,
    isSuperAdmin,
    activeViewMode,
    isImagePreviewOpen,
    imagePreviewUrls,
    imagePreviewPaths,
    imagePreviewIndex,
    imagePreviewAlt,
    stockColumns,
    tableTitle,
    mainProductsInStock,
    salesColumns,
    formatKomada,
    formatPrice,
    formatDateTime,
    sameId,
    getChildProductsInStock,
    hasChildProductsInStock,
    isAutoMergedMainChild,
    onMainProductRowClick,
    productImageSrc,
    productImagePathsFromRow,
    openProductImagePreview,
    onAdminProductImageSelected,
    deleteAdminProductImages,
    deleteAdminSingleProductImage,
    loadProducts,
    saveProductPrice,
    getAdminHeaders,
    signInAdmin,
    signOutAdmin,
    switchAdminView,
    importByWebId,
    sellOneItem,
    loadSalesHistory,
    returnSoldItem,
    deleteSoldItemPermanently,
  }
}
