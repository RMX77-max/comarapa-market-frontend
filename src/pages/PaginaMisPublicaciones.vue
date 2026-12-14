<template>
  <q-page class="contenedor-pagina">
    <header class="cabecera-gestion"><h1>Mis publicaciones</h1><q-icon name="inventory_2" /></header>
    <estado-contenido v-if="tienda.cargando" tipo="cargando" />
    <estado-contenido
      v-else-if="tienda.error"
      tipo="error"
      :mensaje="tienda.error"
      etiqueta-accion="Reintentar"
      @accion="recargar"
    />
    <estado-contenido
      v-else-if="publicaciones.length === 0"
      titulo="Aún no tienes publicaciones"
      mensaje="Publica tu primer producto para comenzar."
      icono="inventory_2"
      etiqueta-accion="Nueva publicación"
      @accion="enrutador.push({ name: 'publicar' })"
    />
    <div v-else class="cuadricula-productos q-mt-lg">
      <tarjeta-producto
        v-for="producto in publicaciones"
        :key="producto.id"
        :producto="producto"
        mostrar-estado
        @abrir="abrirProducto"
      >
        <template #acciones>
          <div class="acciones-publicacion" @click.stop>
            <q-btn
              v-if="producto.estado === 'activo' && producto.estado_moderacion !== 'oculta'"
              class="accion-publicacion accion-publicacion--editar"
              unelevated
              no-caps
              dense
              icon="edit_note"
              label="Editar"
              color="primary"
              aria-label="Editar"
              :to="{ name: 'editar-publicacion', params: { id: producto.id } }"
            />
            <q-btn
              v-if="producto.estado === 'vendido' && !producto.tiene_republicacion"
              class="accion-publicacion accion-publicacion--republicar"
              unelevated no-caps icon="publish" label="Solicitar republicación" color="primary"
              :to="{ name: 'publicar', query: { republicar: producto.id } }"
              @keydown.stop
            />
            <p v-else-if="producto.estado === 'vendido' && producto.tiene_republicacion" class="republicacion-enviada">
              Republicación enviada
            </p>
            <q-btn
              class="accion-publicacion accion-publicacion--eliminar"
              unelevated
              no-caps
              dense
              icon="delete_outline"
              label="Eliminar"
              aria-label="Eliminar"
              @click="eliminar(producto.id)"
            />
          </div>
        </template>
      </tarjeta-producto>
    </div>
    <q-infinite-scroll
      v-if="!tienda.cargando && !tienda.error"
      :disable="!puedeCargarMas"
      :offset="500"
      @load="cargarSiguientePagina"
    >
      <template #loading>
        <div class="carga-adicional"><q-spinner color="primary" size="32px" /> Cargando publicaciones…</div>
      </template>
    </q-infinite-scroll>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import EstadoContenido from 'components/EstadoContenido.vue';
import TarjetaProducto from 'components/TarjetaProducto.vue';
import type { Producto } from 'src/models/Producto';
import { eliminarProducto } from 'src/services/servicioProductos';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { useTiendaProductos } from 'src/stores/tiendaProductos';
import { useQuasar } from 'quasar';

const enrutador = useRouter();
const tienda = useTiendaProductos();
const publicaciones = computed(() => tienda.misPublicaciones);
const puedeCargarMas = computed(() => Boolean(
  tienda.paginacion
  && tienda.paginacion.pagina_actual < tienda.paginacion.ultima_pagina,
));
const q = useQuasar();

async function recargar(pagina = 1): Promise<void> {
  await tienda.cargarMisPublicaciones(pagina);
}
async function cargarSiguientePagina(_indice: number, listo: () => void): Promise<void> {
  await tienda.cargarMasMisPublicaciones();
  if (tienda.errorCargaMas) {
    q.notify({ type: 'negative', message: tienda.errorCargaMas });
  }
  listo();
}
function abrirProducto(producto: Producto): void {
  if (producto.estado !== 'activo' || producto.estado_moderacion !== 'aprobada') {
    q.notify({
      message:
        producto.estado_moderacion === 'pendiente'
          ? 'La publicación todavía está siendo revisada.'
          : producto.motivo_moderacion || 'Esta publicación todavía no está visible públicamente.',
      icon: 'info',
      color: 'primary',
    });
    return;
  }
  void enrutador.push({ name: 'detalle-producto', params: { id: producto.id } });
}
async function eliminar(id: number): Promise<void> {
  if (!window.confirm('¿Quieres eliminar esta publicación?')) return;
  try {
    await eliminarProducto(id);
    await recargar();
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  }
}
onMounted(() => void recargar());
</script>

<style scoped lang="scss">
.acciones-publicacion {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  margin-top: 8px;
  border-top: 1px solid var(--borde);
  padding-top: 8px;
}

.accion-publicacion {
  min-width: 0;
  min-height: 32px;
  padding: 2px 6px;
  border-radius: 9px;
  font-size: clamp(.66rem, 2.7vw, .76rem);
  font-weight: 700;

  :deep(.q-btn__content) {
    flex-wrap: nowrap;
    gap: 3px;
  }

  :deep(.q-icon) {
    font-size: 17px;
  }

  &--editar {
    color: var(--azul-marino) !important;
    background: var(--azul-suave) !important;
  }

  &--republicar {
    grid-column: 1 / -1;
    min-height: 44px;
    :deep(.q-btn__content) { flex-wrap: wrap; }
  }

  &--eliminar {
    color: var(--peligro) !important;
    background: rgb(184 58 58 / 12%) !important;
  }
}
.republicacion-enviada { grid-column: 1 / -1; margin: 0; font-size: var(--tam-estado); }

.carga-adicional {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
  min-height: 72px;
  color: var(--texto-secundario);
  font-size: .875rem;
}

@media (max-width: 599px) {
  .acciones-publicacion {
    grid-template-columns: minmax(0, 1fr);
    gap: 5px;
  }

  .accion-publicacion {
    width: 100%;
    min-height: 34px;
    font-size: .7rem;

    &--republicar,
    &--eliminar,
    &--editar {
      grid-column: 1;
    }

    &--republicar {
      min-height: 38px;
    }
  }
}
</style>
