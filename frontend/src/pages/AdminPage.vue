<template>
  <q-page class="q-pa-md catalog-page">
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
              @click="handleAdminSignIn"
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

    <q-card v-if="isAdminAuthenticated" flat bordered>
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

        <q-banner v-if="importMessage" inline-actions class="bg-green-1 text-green-9">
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
            <q-input v-model="filter" outlined dense clearable label="Pretrazi proizvod">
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
          wrap-cells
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
                'row-expandable': hasChildProductsInStock(props.row.id),
              }"
              @click="onMainProductRowClick(props.row.id)"
            >
              <q-td v-for="col in props.cols" :key="col.name" :props="props">
                <template v-if="col.name === 'actions' && isAdminAuthenticated">
                  <div class="row q-gutter-xs table-actions">
                    <q-btn
                      size="sm"
                      color="primary"
                      label="Prodaj 1"
                      :disable="isLoading"
                      @click.stop="sellOneItem(props.row.id)"
                    />
                  </div>
                </template>
                <template v-else-if="col.name === 'cena' && isAdminAuthenticated">
                  <div class="row q-gutter-xs items-center table-editor-actions" @click.stop>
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
                      @click="openProductImagePreview(props.row)"
                    />
                    <div v-if="props.row.slika_rel_path && productImagePathsFromRow(props.row).length > 1" class="text-caption text-grey-7 q-mt-xs">
                      +{{ productImagePathsFromRow(props.row).length - 1 }} slika
                    </div>
                    <div
                      v-if="isAdminAuthenticated && props.row.parent_product_id === null && productImagePathsFromRow(props.row).length"
                      class="q-mt-xs column q-gutter-xs"
                    >
                      <div
                        v-for="(imagePath, index) in productImagePathsFromRow(props.row)"
                        :key="imagePath"
                        class="row items-center justify-between image-row"
                      >
                        <span class="text-caption text-grey-8">Slika {{ index + 1 }}</span>
                        <q-btn
                          size="sm"
                          color="negative"
                          flat
                          dense
                          label="Obrisi"
                          :disable="isLoading"
                          @click.stop="deleteAdminSingleProductImage(props.row.id, imagePath)"
                        />
                      </div>
                    </div>
                    <div v-else-if="!props.row.slika_rel_path" class="product-image-placeholder text-grey-6 text-caption">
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
                      label="Dodaj sliku"
                      :model-value="null"
                      @update:model-value="(file) => onAdminProductImageSelected(props.row.id, file)"
                    />
                    <q-btn
                      v-if="isAdminAuthenticated && props.row.parent_product_id === null"
                      size="sm"
                      color="negative"
                      flat
                      class="q-mt-xs"
                      label="Obrisi slike"
                      :disable="isLoading || !props.row.slika_rel_path"
                      @click.stop="deleteAdminProductImages(props.row.id)"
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
                    :class="{ 'expanded-row-item--auto-main': isAutoMergedMainChild(child) }"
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
          wrap-cells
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
                  <div class="row q-gutter-xs table-actions">
                    <q-btn
                      size="sm"
                      color="secondary"
                      label="Vrati na stanje"
                      :disable="!isAdminAuthenticated || isSalesLoading"
                      @click.stop="returnSoldItem(props.row.id)"
                    />
                    <q-btn
                      v-if="isSuperAdmin"
                      size="sm"
                      color="negative"
                      flat
                      label="Obrisi"
                      :disable="!isAdminAuthenticated || isSalesLoading"
                      @click.stop="deleteSoldItemPermanently(props.row.id)"
                    />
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
import VueEasyLightbox from 'vue-easy-lightbox'
import { useProductsCatalog } from 'src/composables/useProductsCatalog'

const {
  isLoading,
  errorMessage,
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
  isAdminAuthenticated,
  isAdminSigningIn,
  adminMessage,
  isSuperAdmin,
  activeViewMode,
  isImagePreviewOpen,
  imagePreviewUrls,
  imagePreviewIndex,
  imagePreviewAlt,
  stockColumns,
  tableTitle,
  salesColumns,
  mainProductsInStock,
  formatKomada,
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
  signInAdmin,
  signOutAdmin,
  switchAdminView,
  importByWebId,
  sellOneItem,
  returnSoldItem,
  deleteSoldItemPermanently,
} = useProductsCatalog()

async function handleAdminSignIn() {
  await signInAdmin()
  if (isAdminAuthenticated.value) {
    await loadProducts()
  }
}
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
  min-width: 960px;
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

.products-table :deep(td),
.products-table :deep(th) {
  white-space: normal;
  overflow-wrap: anywhere;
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
  padding: 5px 10px;
  font-weight: 600;
  text-align: center;
  font-size: 12px;
}

.expanded-row-item--auto-main {
  background: #f7e9c5;
  border-color: #d8b56b;
  color: #5d3f0c;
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

.product-image-placeholder {
  padding: 8px 4px;
  text-align: center;
}

.image-row {
  border: 1px solid #d6d6d6;
  border-radius: 6px;
  padding: 2px 6px;
  background: #fafafa;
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
    min-width: 780px;
  }
}

@media (max-width: 600px) {
  .products-table :deep(.q-table) {
    min-width: 700px;
  }

  .products-table :deep(td),
  .products-table :deep(th) {
    font-size: 12px;
    line-height: 1.35;
    padding: 6px 8px;
  }

  .table-actions {
    flex-direction: column;
    align-items: stretch;
    width: 100%;
  }

  .table-actions :deep(.q-btn) {
    width: 100%;
  }

  .table-editor-actions {
    flex-direction: column;
    align-items: stretch;
    min-width: 170px;
  }

  .table-editor-actions :deep(.q-btn) {
    width: 100%;
  }
}
</style>
