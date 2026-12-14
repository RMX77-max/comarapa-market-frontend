<template>
  <q-card
    tag="article"
    flat
    class="publicacion tarjeta-comercial"
    :class="[`publicacion--${publicacion.tipo}`, { 'publicacion--grupo': variante === 'grupo' }]"
    role="link"
    tabindex="0"
    @click="$emit('abrir', publicacion)"
    @keydown.enter.prevent="$emit('abrir', publicacion)"
    @keydown.space.prevent="$emit('abrir', publicacion)"
  >
    <div class="publicacion__imagen tarjeta-comercial__imagen">
      <imagen-tarjeta-publicacion :src="imagen">
        <div class="publicacion__placeholder" aria-hidden="true">
          <q-icon :name="iconoVacio" size="30px" />
        </div>
      </imagen-tarjeta-publicacion>

      <span
        v-if="etiquetaPrincipal"
        class="publicacion__etiqueta"
        :class="`publicacion__etiqueta--${publicacion.tipo}`"
        >{{ etiquetaPrincipal }}</span
      >
      <span v-if="etiquetaOperacion" class="publicacion__operacion">{{ etiquetaOperacion }}</span>
    </div>

    <div class="publicacion__cuerpo">
      <h3 class="publicacion__titulo tarjeta-comercial__titulo">{{ titulo }}</h3>
      <p v-if="precio !== null" class="publicacion__precio">{{ formatearPrecio(precio) }}</p>
      <p v-if="descripcion" class="publicacion__descripcion">{{ descripcion }}</p>
      <span v-if="condicion" class="publicacion__condicion">
        <q-icon name="verified" />{{ condicion }}
      </span>
      <span class="publicacion__meta"><q-icon name="place" />{{ localidad }}</span>
      <span v-if="publicacion.tipo === 'busqueda'" class="publicacion__accion">
        Tengo este producto <q-icon name="arrow_forward" />
      </span>
    </div>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { PublicacionInicio } from 'src/models/PublicacionInicio';
import { resolverUrlArchivo } from 'src/services/servicioApi';
import { formatearPrecio } from 'src/utils/formatearPrecio';
import { formatearEstadoProducto } from 'src/utils/estadoProducto';
import ImagenTarjetaPublicacion from './ImagenTarjetaPublicacion.vue';

const props = withDefaults(
  defineProps<{
    publicacion: PublicacionInicio;
    variante?: 'estandar' | 'grupo';
  }>(),
  { variante: 'estandar' },
);
defineEmits<{ abrir: [publicacion: PublicacionInicio] }>();

const publicacion = computed(() => props.publicacion);

const titulo = computed(() => {
  const item = props.publicacion;
  return item.tipo === 'busqueda' ? item.publicacion.nombre : item.publicacion.titulo;
});

const precio = computed<number | null>(() => {
  const item = props.publicacion;
  return item.tipo === 'busqueda' ? null : item.publicacion.precio;
});

const localidad = computed(() => {
  const item = props.publicacion;
  if (item.tipo === 'producto') return item.publicacion.ubicacion;
  if (item.tipo === 'busqueda') return item.publicacion.ciudad;
  return [item.publicacion.ciudad, item.publicacion.zona].filter(Boolean).join(', ');
});

const descripcion = computed(() => {
  const item = props.publicacion;
  return item.tipo === 'producto' ? '' : item.publicacion.descripcion;
});

const imagen = computed<string | null>(() => {
  const item = props.publicacion;
  if (item.tipo === 'producto') {
    return item.publicacion.url_imagen || item.publicacion.imagenes?.[0] || null;
  }
  if (item.tipo === 'inmueble') {
    return item.publicacion.url_imagen || item.publicacion.imagenes?.[0] || null;
  }
  const referencia = item.publicacion.imagenes_referencia?.[0];
  return referencia ? resolverUrlArchivo(referencia) : null;
});

const iconoVacio = computed(() => {
  const item = props.publicacion;
  if (item.tipo === 'busqueda') return 'campaign';
  if (item.tipo === 'inmueble') return 'holiday_village';
  return 'image';
});

const etiquetaPrincipal = computed(() => {
  const item = props.publicacion;
  if (item.tipo === 'busqueda') return 'Se busca';
  if (item.tipo === 'inmueble') return 'Inmueble';
  return null;
});

const etiquetaOperacion = computed(() => {
  const item = props.publicacion;
  if (item.tipo !== 'inmueble') return '';
  return item.publicacion.tipo_operacion === 'alquiler' ? 'Alquiler' : 'Venta';
});

const condicion = computed(() => {
  const item = props.publicacion;
  if (item.tipo !== 'producto' || !item.publicacion.estado_producto) return '';
  return formatearEstadoProducto(item.publicacion.estado_producto);
});

</script>

<style scoped lang="scss">
.publicacion {
  display: flex;
  flex-direction: column;
  box-shadow: var(--sombra-panel);
  cursor: pointer;
  transition:
    transform 160ms ease,
    box-shadow 160ms ease;

  &:hover {
    box-shadow: 0 12px 28px rgb(0 70 40 / 12%);
    transform: translateY(-2px);
  }

  &:focus-visible {
    outline: 2px solid var(--primario);
    outline-offset: 2px;
  }

  &--busqueda {
    border-color: transparent;
    background: var(--panel-rojo);
  }

  &--grupo {
    border: 0;
    border-radius: 12px;
    background: var(--superficie-calida);
    box-shadow: var(--sombra-panel);
  }

  &__imagen {
    position: relative;
    overflow: hidden;
    background: var(--superficie-suave);

  }

  &__placeholder {
    display: grid;
    width: 100%;
    height: 100%;
    color: var(--texto-secundario);
    background: var(--superficie-suave);
    place-items: center;
  }

  &__etiqueta {
    position: absolute;
    top: 8px;
    left: 8px;
    padding: 3px 8px;
    border-radius: 999px;
    color: var(--sobre-marca);
    font-size: var(--tam-etiqueta);
    font-weight: 800;
    letter-spacing: 0.03em;
    line-height: 1.3;
    text-transform: uppercase;
  }

  &__etiqueta--busqueda {
    background: var(--peligro);
  }

  &__etiqueta--inmueble {
    background: var(--navegacion-admin);
  }

  &__operacion {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--fondo);
    color: var(--primario-oscuro);
    font-size: var(--tam-etiqueta);
    font-weight: 800;
    line-height: 1.3;
    text-transform: uppercase;
  }

  &__cuerpo {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 3px;
    padding: 9px 10px 11px;
  }

  &__precio {
    align-self: flex-start;
    max-width: 100%;
    margin: 0;
    padding: 2px 8px;
    overflow-wrap: anywhere;
    border-radius: 999px;
    background: var(--panel-verde-claro);
    color: var(--texto-panel-verde);
    font-family: var(--fuente-titulos);
    font-size: var(--tam-precio);
    font-variant-numeric: tabular-nums;
    font-weight: var(--peso-precio);
    line-height: var(--interlinea-precio);
  }

  &__titulo {
    display: -webkit-box;
    min-height: calc(2 * 1.35em);
    margin: 0;
    overflow: hidden;
    color: var(--azul-marino);
    font-family: var(--fuente-titulos);
    font-size: var(--tam-nombre-producto);
    font-weight: var(--peso-nombre);
    line-height: var(--interlinea-nombre);
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &--grupo &__titulo {
    font-size: var(--tam-nombre-grupo);
  }

  &--grupo &__cuerpo {
    gap: 4px;
    padding: 8px 9px 10px;
  }

  &__descripcion {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    color: var(--texto-secundario);
    font-size: var(--tam-texto-secundario);
    line-height: 1.4;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__condicion {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    overflow: hidden;
    color: var(--primario);
    font-size: var(--tam-etiqueta);
    font-weight: 700;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__meta {
    display: inline-flex;
    gap: 3px;
    align-items: baseline;
    margin-top: auto;
    color: var(--texto-secundario);
    font-size: var(--tam-texto-secundario);
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  &__accion {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    margin-top: 4px;
    color: var(--peligro);
    font-size: var(--tam-etiqueta);
    font-weight: 800;
  }
}
</style>
