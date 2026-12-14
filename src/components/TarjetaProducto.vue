<template>
  <q-card
    class="tarjeta-producto tarjeta-comercial"
    flat
    bordered
    role="link"
    tabindex="0"
    @click="$emit('abrir', producto)"
    @keydown.enter="$emit('abrir', producto)"
    @keydown.space.prevent="$emit('abrir', producto)"
  >
    <div class="tarjeta-producto__imagen tarjeta-comercial__imagen">
      <imagen-tarjeta-publicacion :src="producto.url_imagen">
        <imagen-producto-vacia />
      </imagen-tarjeta-publicacion>
      <q-badge v-if="mostrarTipo" class="tarjeta-producto__tipo" color="primary" rounded>Venta</q-badge>
      <span v-if="mostrarEstado && ['vendido', 'reservado'].includes(producto.estado)" class="tarjeta-producto__estado"
         >{{ producto.estado === 'reservado' ? 'Reservado' : 'Vendido' }}</span
      >
      <span
        v-else-if="mostrarEstado && producto.estado_moderacion !== 'aprobada'"
        class="tarjeta-producto__estado"
        :class="`tarjeta-producto__estado--${producto.estado_moderacion}`"
        >{{ etiquetaModeracion }}</span
      >
    </div>

    <q-card-section class="tarjeta-producto__contenido">
      <p>{{ formatearPrecio(producto.precio) }}</p>
      <h3 class="tarjeta-comercial__titulo">{{ producto.titulo }}</h3>
      <span v-if="producto.estado_producto" class="tarjeta-producto__condicion">
        <q-icon name="verified" /> {{ formatearEstadoProducto(producto.estado_producto) }}
      </span>
      <div class="tarjeta-producto__meta">
        <span><q-icon name="place" /> {{ producto.ubicacion }}</span>
        <span>· {{ formatearFechaCorta(producto.fecha_publicacion) }}</span>
      </div>
      <slot name="acciones" />
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ImagenProductoVacia from './ImagenProductoVacia.vue';
import ImagenTarjetaPublicacion from './ImagenTarjetaPublicacion.vue';
import type { Producto } from 'src/models/Producto';
import { formatearPrecio } from 'src/utils/formatearPrecio';
import { formatearFechaCorta } from 'src/utils/formatearFecha';
import { formatearEstadoProducto } from 'src/utils/estadoProducto';

const propiedades = withDefaults(
  defineProps<{ producto: Producto; mostrarEstado?: boolean; mostrarTipo?: boolean }>(),
  { mostrarEstado: false, mostrarTipo: true },
);
const etiquetaModeracion = computed(
  () =>
    ({
      pendiente: 'En revisión',
      rechazada: 'Rechazada',
      correccion: 'Requiere cambios',
      oculta: 'Oculta',
      aprobada: 'Aprobada',
    })[propiedades.producto.estado_moderacion],
);
defineEmits<{ abrir: [producto: Producto] }>();
</script>

<style scoped lang="scss">
.tarjeta-producto {
  position: relative;
  cursor: pointer;
  transition:
    transform 160ms ease,
    box-shadow 160ms ease;

  &:hover {
    box-shadow: var(--sombra-suave);
    transform: translateY(-2px);
  }

  &:focus-within {
    outline: 2px solid var(--coral);
    outline-offset: 2px;
  }

  &__imagen {
    position: relative;
  }

  &__estado {
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 4px 9px;
    border-radius: 999px;
    background: rgb(36 48 41 / 86%);
    color: white;
    font-size: 0.72rem;
  }
  &__tipo {
    position: absolute;
    top: 10px;
    left: 10px;
    padding: 5px 9px;
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
  }
  &__estado--pendiente {
    background: rgb(156 99 22 / 92%);
  }
  &__estado--rechazada,
  &__estado--oculta {
    background: rgb(166 45 45 / 92%);
  }
  &__estado--correccion {
    background: rgb(54 91 151 / 92%);
  }

  &__contenido {
    padding: 12px 14px 14px;

    h3 {
      display: -webkit-box;
      min-height: 40px;
      margin: 4px 0 2px;
      overflow: hidden;
      color: var(--azul-marino);
      font-family: var(--fuente-titulos);
      font-size: var(--tamano-tarjeta);
      font-weight: 600;
      line-height: 1.3;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }

    p {
      margin: 0;
      color: var(--verde-principal);
      font-family: var(--fuente-titulos);
      font-size: var(--tamano-precio);
      font-weight: 700;
    }
  }

  &__meta {
    display: flex;
    gap: 3px;
    margin-top: 5px;
    overflow: hidden;
    color: var(--texto-secundario);
    font-size: var(--tamano-meta);
    white-space: nowrap;

    span:first-child {
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  &__condicion {
    display: flex;
    gap: 4px;
    align-items: center;
    width: fit-content;
    margin-top: 5px;
    color: var(--primario);
    font-size: 0.72rem;
    font-weight: 700;
  }
}
</style>
