<template>
  <q-page class="q-pa-md catalog-page">
    <q-card flat bordered>
      <q-card-section>
        <div class="products-header q-mb-md">
          <div class="text-h6 products-header__title">{{ tableTitle }}</div>
          <div class="products-header__search">
            <q-input v-model="filter" outlined dense clearable label="Pretrazi proizvod">
              <template #prepend>
                <q-icon name="search" />
              </template>
            </q-input>
          </div>
        </div>

        <q-banner v-if="errorMessage" inline-actions class="bg-red-1 text-red-9 q-mb-md">
          {{ errorMessage }}
        </q-banner>

        <q-table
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
            <q-tr :props="props">
              <q-td v-for="col in props.cols" :key="col.name" :props="props">
                <template v-if="col.name === 'slika'">
                  <div class="product-image-cell">
                    <img
                      v-if="props.row.slika_rel_path"
                      class="product-image-thumb"
                      :src="productImageSrc(props.row.slika_rel_path)"
                      :alt="'Proizvod ' + (props.row.sifra || '')"
                      loading="lazy"
                      @click="openProductImagePreview(props.row)"
                    />
                    <div v-if="props.row.slika_rel_path && productImagePathsFromRow(props.row).length > 1" class="text-caption text-grey-7 q-mt-xs">
                      +{{ productImagePathsFromRow(props.row).length - 1 }} slika
                    </div>
                    <div v-else-if="!props.row.slika_rel_path" class="product-image-placeholder text-grey-6 text-caption">
                      Nema slike
                    </div>
                  </div>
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

    <vue-easy-lightbox
      :visible="isImagePreviewOpen"
      :imgs="imagePreviewUrls"
      :index="imagePreviewIndex"
      :title="imagePreviewAlt"
      @hide="isImagePreviewOpen = false"
    />
  </q-page>
</template>

<script setup>
import { onMounted } from 'vue'
import VueEasyLightbox from 'vue-easy-lightbox'
import { useProductsCatalog } from 'src/composables/useProductsCatalog'

const {
  isLoading,
  errorMessage,
  filter,
  isImagePreviewOpen,
  imagePreviewUrls,
  imagePreviewIndex,
  imagePreviewAlt,
  stockColumns,
  tableTitle,
  mainProductsInStock,
  productImageSrc,
  productImagePathsFromRow,
  openProductImagePreview,
  loadProducts,
} = useProductsCatalog()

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
  overflow-x: auto;
  overflow-y: hidden;
}

.products-table :deep(.q-table) {
  min-width: 780px;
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

.product-image-placeholder {
  padding: 8px 4px;
  text-align: center;
}

@media (min-width: 1440px) {
  .catalog-page {
    max-width: 1400px;
    margin: 0 auto;
  }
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

  .products-table :deep(.q-table) {
    min-width: 700px;
  }
}

@media (max-width: 600px) {
  .products-table :deep(td),
  .products-table :deep(th) {
    font-size: 12px;
    line-height: 1.35;
    padding: 6px 8px;
  }
}
</style>
