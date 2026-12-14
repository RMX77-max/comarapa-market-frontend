<template>
  <q-page class="contenedor-pagina pagina-buscar">
    <div class="filtros-busqueda barra-filtros" :class="{ 'filtros-busqueda--categorias': categorias.length }">
      <campo-busqueda
        v-model="busqueda"
        :categoria-id="categoriaId"
        :opciones-categoria="categorias"
        @update:categoria-id="categoriaId = $event"
      />
    </div>

    <div class="distribucion-busqueda" :class="{ 'distribucion-busqueda--categorias': categorias.length }">
      <aside v-if="categorias.length" class="categorias-busqueda superficie-gestion" aria-label="Filtrar por categoría">
        <h2>Categorías</h2>
        <q-btn flat no-caps align="left" label="Todas las categorías"
          :aria-pressed="categoriaId === null" @click="categoriaId = null" />
        <q-btn v-for="categoria in categorias" :key="categoria.id" flat no-caps align="left"
          :label="categoria.nombre" :aria-pressed="categoriaId === categoria.id" @click="categoriaId = categoria.id" />
      </aside>
      <section class="resultados-busqueda">
        <div class="encabezado-seccion">
          <h2>Resultados</h2>
          <span class="texto-secundario">{{ resultados.length }} productos</span>
        </div>

        <estado-contenido v-if="tienda.cargando" tipo="cargando" />
        <estado-contenido
          v-else-if="tienda.error"
          tipo="error"
          titulo="No pudimos buscar"
          :mensaje="tienda.error"
          etiqueta-accion="Reintentar"
          @accion="buscar"
        />
        <estado-contenido
          v-else-if="resultados.length === 0"
          titulo="No se encontraron productos"
          mensaje="Prueba con otra búsqueda o categoría."
          icono="search_off"
        />
        <div v-else class="cuadricula-productos">
          <tarjeta-producto
            v-for="producto in resultados"
            :key="producto.id"
            :producto="producto"
            @abrir="abrirProducto"
          />
        </div>
      </section>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CampoBusqueda from 'components/CampoBusqueda.vue';
import EstadoContenido from 'components/EstadoContenido.vue';
import TarjetaProducto from 'components/TarjetaProducto.vue';
import type { Producto } from 'src/models/Producto';
import { useTiendaProductos } from 'src/stores/tiendaProductos';

const ruta = useRoute();
const enrutador = useRouter();
const busqueda = ref(typeof ruta.query.buscar === 'string' ? ruta.query.buscar : '');
const categoriaInicial = Number(ruta.query.categoria);
const categoriaId = ref<number | null>(
  Number.isInteger(categoriaInicial) && categoriaInicial > 0 ? categoriaInicial : null,
);
const tienda = useTiendaProductos();
const categorias = computed(() => tienda.categorias);
const resultados = computed(() => tienda.productos);
let temporizador: ReturnType<typeof setTimeout> | undefined;

async function buscar(): Promise<void> {
  await tienda.cargarProductos({
    ...(busqueda.value ? { buscar: busqueda.value } : {}),
    ...(categoriaId.value ? { categoria: categoriaId.value } : {}),
  });
}

watch([busqueda, categoriaId], () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => void buscar(), 300);
});
onMounted(async () => {
  await tienda.cargarCategorias();
  await buscar();
});

function abrirProducto(producto: Producto): void {
  void enrutador.push({ name: 'detalle-producto', params: { id: producto.id } });
}
</script>

<style scoped lang="scss">
.pagina-buscar { width: 100%; max-width: 112rem; padding-inline: var(--espacio-pagina); }
.filtros-busqueda { margin-block-end: var(--espacio-panel); }
.filtros-busqueda :deep(.campo-busqueda__filtros) { min-width: var(--alto-tactil); min-height: var(--alto-tactil); }
.categorias-busqueda { display: none; }
.resultados-busqueda { min-width: 0; }
.resultados-busqueda .encabezado-seccion { flex-wrap: wrap; gap: .375rem .75rem; margin: 0 0 .75rem; }
.cuadricula-productos { gap: clamp(.5rem, 1vw, 1rem); }
@media (min-width: 64rem) {
  .distribucion-busqueda--categorias { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: var(--espacio-panel); }
  .filtros-busqueda--categorias :deep(.campo-busqueda__filtros) { display: none; }
  .categorias-busqueda { display: grid; gap: .25rem; align-self: start; padding: .75rem; }
  .categorias-busqueda h2 { margin: 0 .5rem .375rem; font-size: var(--tam-titulo-tarjeta); line-height: var(--interlinea-titulo); }
  .categorias-busqueda .q-btn { min-height: var(--alto-tactil); overflow-wrap: anywhere; }
  .categorias-busqueda [aria-pressed='true'] { background: var(--panel-verde); color: var(--texto-panel-verde); font-weight: 600; }
  .cuadricula-productos { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
@media (min-width: 83rem) { .cuadricula-productos { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
@media (min-width: 100rem) { .cuadricula-productos { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
</style>
