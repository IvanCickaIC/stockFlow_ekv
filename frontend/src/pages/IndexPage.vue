<template>
  <q-page class="q-pa-md">
    <q-card flat bordered class="q-mb-md">
      <q-card-section>
        <div class="text-h6">Admin pristup</div>
        <div class="text-subtitle2 text-grey-7">Za admin funkcije koristi sifru</div>
      </q-card-section>
      <q-separator />
      <q-card-section>
        <div v-if="!isAdminAuthenticated" class="row q-col-gutter-sm items-end">
          <div class="col-12 col-md-4">
            <q-input
              v-model="adminPasswordInput"
              dense
              outlined
              type="password"
              label="Admin sifra"
              :disable="isAdminSigningIn"
            />
          </div>
          <div class="col-auto">
            <q-btn
              color="primary"
              label="Uloguj admin"
              :loading="isAdminSigningIn"
              @click="signInAdmin"
            />
          </div>
        </div>

        <div v-else class="row q-col-gutter-sm items-center">
          <div class="col-auto text-green-8">Admin je ulogovan</div>
          <div class="col-auto">
            <q-btn color="primary" label="Prikazi stanje" @click="switchAdminView('stock')" />
          </div>
          <div class="col-auto">
            <q-btn
              color="secondary"
              label="Prikazi prodate proizvode"
              @click="switchAdminView('sold')"
            />
          </div>
          <div class="col-auto">
            <q-btn color="negative" flat label="Izloguj admin" @click="signOutAdmin" />
          </div>
        </div>

        <q-banner v-if="adminMessage" class="q-mt-md bg-grey-2 text-grey-9">
          {{ adminMessage }}
        </q-banner>
      </q-card-section>
    </q-card>

    <q-card flat bordered>
      <q-card-section v-if="isAdminAuthenticated || importMessage" class="q-pb-sm">
        <div v-if="isAdminAuthenticated" class="row q-col-gutter-sm q-mb-md">
          <div class="col-12 col-md-4">
            <q-input
              v-model="webIdInput"
              outlined
              dense
              clearable
              label="Web-ID za import"
              :disable="isImporting"
            />
          </div>
          <div class="col-auto">
            <q-btn
              color="primary"
              label="Importuj web-id"
              :loading="isImporting"
              @click="importByWebId"
            />
          </div>
        </div>

        <q-banner
          v-if="importMessage"
          inline-actions
          class="bg-green-1 text-green-9"
        >
          {{ importMessage }}
        </q-banner>
      </q-card-section>

      <q-separator v-if="isAdminAuthenticated || importMessage" />

      <q-card-section>
        <q-banner v-if="errorMessage" inline-actions class="bg-red-1 text-red-9 q-mb-md">
          {{ errorMessage }}
        </q-banner>
        <q-banner v-if="salesErrorMessage && activeViewMode === 'sold'" class="bg-red-1 text-red-9 q-mb-md">
          {{ salesErrorMessage }}
        </q-banner>

        <div class="products-header q-mb-md">
          <div class="text-h6 products-header__title">{{ tableTitle }}</div>
          <div class="products-header__search" v-if="activeViewMode === 'stock'">
            <q-input
              v-model="filter"
              outlined
              dense
              clearable
              label="Pretrazi proizvod"
            >
              <template #prepend>
                <q-icon name="search" />
              </template>
            </q-input>
          </div>
        </div>

        <q-table
          v-if="activeViewMode === 'stock'"
          class="products-table"
          :rows="mainProductsInStock"
          :columns="stockColumns"
          row-key="id"
          flat
          bordered
          :loading="isLoading"
          :pagination="{ rowsPerPage: 20 }"
          :filter="filter"
          no-data-label="Nema glavnih proizvoda za prikaz"
        >
          <template #body="props">
            <q-tr
              :props="props"
              :class="{
                'row-expandable':
                  isAdminAuthenticated && hasChildProductsInStock(props.row.id),
              }"
              @click="onMainProductRowClick(props.row.id)"
            >
              <q-td v-for="col in props.cols" :key="col.name" :props="props">
                <template v-if="col.name === 'actions' && isAdminAuthenticated">
                  <div class="row q-gutter-xs">
                    <q-btn
                      size="sm"
                      color="primary"
                      label="Prodaj 1"
                      :disable="isLoading"
                      @click.stop="sellOneItem(props.row.id)"
                    />
                    <q-btn
                      v-if="canMergeWithPreviousMain(props.row)"
                      size="sm"
                      color="secondary"
                      label="Spoji sa glavnim iznad"
                      :disable="isLoading"
                      @click.stop="mergeWithPreviousMain(props.row.id)"
                    />
                  </div>
                </template>
                <template v-else-if="col.name === 'cena' && isAdminAuthenticated">
                  <div class="row q-gutter-xs items-center no-wrap" @click.stop>
                    <q-input
                      v-model="priceDraftByProductId[props.row.id]"
                      dense
                      outlined
                      clearable
                      placeholder="nije napravljena"
                      style="min-width: 130px"
                    />
                    <q-btn
                      size="sm"
                      color="primary"
                      label="Sacuvaj"
                      :disable="isLoading"
                      @click.stop="saveProductPrice(props.row.id)"
                    />
                  </div>
                </template>
                <template v-else-if="col.name === 'slika'">
                  <div class="product-image-cell" @click.stop>
                    <img
                      v-if="props.row.slika_rel_path"
                      class="product-image-thumb"
                      :src="productImageSrc(props.row.slika_rel_path)"
                      :alt="'Proizvod ' + (props.row.sifra || '')"
                      loading="lazy"
                      @click="openImagePreview(props.row.slika_rel_path, props.row.sifra)"
                    />
                    <div v-else class="product-image-placeholder text-grey-6 text-caption">
                      Nema slike
                    </div>
                    <q-file
                      v-if="isAdminAuthenticated && props.row.parent_product_id === null"
                      dense
                      outlined
                      clearable
                      class="q-mt-xs"
                      accept="image/jpeg, image/png, image/gif, image/webp"
                      :max-file-size="5242880"
                      label="Nova slika"
                      :model-value="null"
                      @update:model-value="(file) => onAdminProductImageSelected(props.row.id, file)"
                    />
                  </div>
                </template>
                <template v-else>
                  {{ col.value }}
                </template>
              </q-td>
            </q-tr>
            <q-tr v-if="isAdminAuthenticated && sameId(expandedRowId, props.row.id)">
              <q-td :colspan="props.cols.length" class="expanded-row-cell">
                <div class="expanded-row-content" v-if="getChildProductsInStock(props.row.id).length">
                  <div
                    v-for="child in getChildProductsInStock(props.row.id)"
                    :key="child.id"
                    class="expanded-row-item"
                  >
                    {{ child.sifra }}<span v-if="child.tip"> ({{ child.tip }})</span> -
                    {{ formatKomada(child.komada) }}
                  </div>
                </div>
                <div v-else class="expanded-row-empty">Nema podelemenata</div>
              </q-td>
            </q-tr>
          </template>
        </q-table>

        <q-table
          v-else
          class="products-table"
          :rows="salesHistory"
          :columns="salesColumns"
          row-key="id"
          flat
          bordered
          :loading="isSalesLoading"
          :pagination="{ rowsPerPage: 15 }"
          no-data-label="Nema prodatih proizvoda"
        >
          <template #body="props">
            <q-tr :props="props">
              <q-td v-for="col in props.cols" :key="col.name" :props="props">
                <template v-if="col.name === 'actions'">
                  <q-btn
                    size="sm"
                    color="secondary"
                    label="Vrati na stanje"
                    :disable="!isAdminAuthenticated || isSalesLoading"
                    @click.stop="returnSoldItem(props.row.id)"
                  />
                </template>
                <template v-else>
                  {{ col.value }}
                </template>
              </q-td>
            </q-tr>
          </template>
        </q-table>
      </q-card-section>
    </q-card>

    <q-dialog v-model="isImagePreviewOpen" maximized>
      <q-card class="image-preview-card bg-black text-white" @click="isImagePreviewOpen = false">
        <q-card-section class="row items-center justify-between q-py-sm">
          <div class="text-subtitle1 ellipsis">{{ imagePreviewAlt }}</div>
          <q-btn
            flat
            round
            dense
            icon="close"
            color="white"
            @click.stop="isImagePreviewOpen = false"
          />
        </q-card-section>
        <q-separator dark />
        <q-card-section class="image-preview-body">
          <img
            v-if="imagePreviewSrc"
            class="image-preview-full"
            :src="imagePreviewSrc"
            :alt="imagePreviewAlt"
          />
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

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
const activeViewMode = ref('stock')
const isImagePreviewOpen = ref(false)
const imagePreviewSrc = ref('')
const imagePreviewAlt = ref('Prikaz slike proizvoda')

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
  { name: 'sifra', label: 'Sifra', field: 'sifra', align: 'left', sortable: true },
  { name: 'tip', label: 'Tip', field: 'tip', align: 'left', sortable: true },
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
    format: (value) => {
      const parsed = Number(value)
      return Number.isFinite(parsed) ? Math.trunc(parsed) : ''
    },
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

const mainProductsInStock = computed(() =>
  products.value.filter((product) => product.parent_product_id === null && Number(product.komada) > 0),
)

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
  return products.value.filter(
    (product) => sameId(product.parent_product_id, parentId) && Number(product.komada) > 0,
  )
}

function hasChildProductsInStock(parentId) {
  return getChildProductsInStock(parentId).length > 0
}

function canMergeWithPreviousMain(product) {
  if (!product || product.parent_product_id !== null) {
    return false
  }

  if (!/^[0-9]+$/.test(String(product.sifra || '').trim())) {
    return false
  }

  return Number(product.can_merge_with_previous_main) === 1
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

function productImageSrc(relPath) {
  const name = String(relPath || '').trim()
  if (!name) {
    return ''
  }

  return '/uploads/product-images/' + encodeURIComponent(name)
}

function openImagePreview(relPath, sifra) {
  const src = productImageSrc(relPath)
  if (!src) {
    return
  }

  imagePreviewSrc.value = src
  imagePreviewAlt.value = 'Proizvod ' + String(sifra || '').trim()
  isImagePreviewOpen.value = true
}

async function onAdminProductImageSelected(productId, file) {
  if (!file || !isAdminAuthenticated.value) {
    return
  }

  importMessage.value = ''

  try {
    const buffer = await file.arrayBuffer()
    const response = await fetch(
      '/api/products/' + encodeURIComponent(productId) + '/image',
      {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          ...getAdminHeaders(),
        },
        body: buffer,
      },
    )
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data?.message || 'HTTP ' + response.status)
    }

    importMessage.value = 'Slika je sacuvana.'
    await loadProducts()
  } catch (error) {
    importMessage.value = 'Neuspesan upload slike: ' + error.message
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
    const response = await fetch('/api/products?limit=1000')
    if (!response.ok) {
      throw new Error('HTTP ' + response.status)
    }

    const data = await response.json()
    products.value = Array.isArray(data) ? data : []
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
    const response = await fetch('/api/products/' + encodeURIComponent(productId) + '/price', {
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
    const response = await fetch('/api/products/sales?limit=1', {
      headers: { 'x-admin-password': normalizedPassword },
    })

    if (!response.ok) {
      throw new Error('Pogresna sifra ili nema admin pristupa')
    }

    adminPassword.value = normalizedPassword
    isAdminAuthenticated.value = true
    adminPasswordInput.value = ''
    adminMessage.value = 'Admin prijava uspesna.'
    activeViewMode.value = 'stock'
  } catch (error) {
    isAdminAuthenticated.value = false
    adminPassword.value = ''
    adminMessage.value = error.message
  } finally {
    isAdminSigningIn.value = false
  }
}

function signOutAdmin() {
  isAdminAuthenticated.value = false
  adminPassword.value = ''
  adminPasswordInput.value = ''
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
    const response = await fetch('/api/web-id/import/' + encodeURIComponent(normalizedWebId), {
      method: 'POST',
        headers: getAdminHeaders(),
    })
    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data?.message || 'HTTP ' + response.status)
    }

    importMessage.value = 'Import uspeo. Batch: ' + data.importBatchId + ', stavki: ' + data.totalItems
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
    const response = await fetch('/api/products/' + encodeURIComponent(productId) + '/sell', {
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

async function mergeWithPreviousMain(productId) {
  if (!isAdminAuthenticated.value) {
    importMessage.value = 'Spajanje je dozvoljeno samo admin korisniku.'
    return
  }

  importMessage.value = ''

  try {
    const response = await fetch(
      '/api/products/' + encodeURIComponent(productId) + '/merge-with-previous-main',
      {
        method: 'POST',
        headers: getAdminHeaders(),
      },
    )

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data?.message || 'HTTP ' + response.status)
    }

    importMessage.value = 'Proizvod je uspesno spojen sa glavnim iznad.'
    await loadProducts()
  } catch (error) {
    importMessage.value = 'Neuspesno spajanje: ' + error.message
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
    const response = await fetch('/api/products/sales?limit=1000', {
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
    const response = await fetch('/api/products/sales/' + encodeURIComponent(saleId) + '/return', {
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

onMounted(loadProducts)
</script>

<style scoped>
.products-header {
  position: relative;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 16px;
  min-height: 52px;
}

.products-header__title {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  color: #203247;
  font-weight: 700;
  letter-spacing: 0.3px;
}

.products-header__search {
  width: min(320px, 100%);
}

.products-table {
  border-radius: 8px;
  overflow: hidden;
}

.products-table :deep(.q-table thead tr) {
  background: #2d4158;
  color: #ffffff;
}

.products-table :deep(.q-table tbody tr:nth-child(odd)) {
  background: #f7fafd;
}

.products-table :deep(.q-table tbody tr:nth-child(even)) {
  background: #d8e5f5;
}

.products-table :deep(.q-table tbody tr:hover) {
  background: #c6dbf1;
}

.products-table :deep(.expanded-row-cell) {
  background: #f4effd;
  border-top: 1px solid #d9c9f5;
  border-bottom: 1px solid #d9c9f5;
}

.expanded-row-content {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  padding: 8px 0;
}

.expanded-row-item {
  background: #e6d8fb;
  color: #3d1f67;
  border: 1px solid #c8acef;
  border-radius: 999px;
  padding: 6px 12px;
  font-weight: 600;
  text-align: center;
}

.expanded-row-empty {
  color: #5c2f8d;
  background: #efe2ff;
  border: 1px dashed #c8acef;
  border-radius: 8px;
  padding: 10px 12px;
  text-align: center;
  font-weight: 600;
}

.products-table :deep(.row-expandable) {
  cursor: pointer;
}

.product-image-cell {
  min-width: 120px;
  max-width: 200px;
}

.product-image-thumb {
  display: block;
  width: 100%;
  max-width: 180px;
  max-height: 120px;
  object-fit: contain;
  border-radius: 6px;
  border: 1px solid #c8acef;
  background: #ffffff;
  cursor: zoom-in;
}

.product-image-thumb:hover {
  border-color: #7b5bc7;
  box-shadow: 0 0 0 2px rgba(123, 91, 199, 0.15);
}

.image-preview-card {
  display: flex;
  flex-direction: column;
}

.image-preview-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.image-preview-full {
  max-width: 100%;
  max-height: calc(100vh - 120px);
  object-fit: contain;
}

.product-image-placeholder {
  padding: 8px 4px;
  text-align: center;
}

@media (max-width: 900px) {
  .products-header {
    flex-direction: column;
    align-items: stretch;
    min-height: 0;
  }

  .products-header__title {
    position: static;
    transform: none;
    text-align: center;
    margin-bottom: 6px;
  }
}
</style>
