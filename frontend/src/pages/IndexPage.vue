<template>
  <q-page class="q-pa-md">
    <q-card flat bordered>
      <q-card-section>
        <div class="text-h6">Glavni proizvodi</div>
        <div class="text-subtitle2 text-grey-7">Prikaz proizvoda bez parent veze</div>
      </q-card-section>

      <q-separator />

      <q-card-section>
        <q-input
          v-model="filter"
          outlined
          dense
          clearable
          class="q-mb-md"
          label="Pretraga (sifra, sirina, visina)"
        />

        <q-banner v-if="errorMessage" inline-actions class="bg-red-1 text-red-9 q-mb-md">
          {{ errorMessage }}
        </q-banner>

        <q-table
          :rows="mainProducts"
          :columns="columns"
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
              :class="{ 'first-row-highlight': props.pageIndex === 0 }"
              class="cursor-pointer"
              @click="toggleExpandedRow(props.row.id)"
            >
              <q-td v-for="col in props.cols" :key="col.name" :props="props">
                {{ col.value }}
              </q-td>
            </q-tr>
            <q-tr v-if="sameId(expandedRowId, props.row.id)">
              <q-td :colspan="props.cols.length">
                <div v-if="getChildProducts(props.row.id).length">
                  <div
                    v-for="child in getChildProducts(props.row.id)"
                    :key="child.id"
                    class="q-py-xs"
                  >
                    {{ child.sifra }} - {{ formatKomada(child.komada) }}
                  </div>
                </div>
                <div v-else class="text-grey-7">Nema podelemenata</div>
              </q-td>
            </q-tr>
          </template>
        </q-table>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

const isLoading = ref(false)
const errorMessage = ref('')
const products = ref([])
const filter = ref('')
const expandedRowId = ref(null)

const columns = [
  {
    name: 'web_id',
    label: 'web-id',
    field: 'web_id',
    align: 'left',
    sortable: true,
  },
  { name: 'sifra', label: 'Sifra', field: 'sifra', align: 'left', sortable: true },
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
]

const mainProducts = computed(() =>
  products.value.filter((product) => product.parent_product_id === null),
)

function formatKomada(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.trunc(parsed) : ''
}

function normalizeId(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : value
}

function sameId(left, right) {
  return normalizeId(left) === normalizeId(right)
}

function getChildProducts(parentId) {
  return products.value.filter((product) => sameId(product.parent_product_id, parentId))
}

function toggleExpandedRow(rowId) {
  expandedRowId.value = sameId(expandedRowId.value, rowId) ? null : normalizeId(rowId)
}

async function loadProducts() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch('/api/products?limit=1000')
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const data = await response.json()
    products.value = Array.isArray(data) ? data : []
  } catch (error) {
    errorMessage.value = `Neuspesno ucitavanje proizvoda: ${error.message}`
  } finally {
    isLoading.value = false
  }
}

onMounted(loadProducts)
</script>

<style scoped>
.first-row-highlight {
  background: #f4f8ff;
}
</style>
