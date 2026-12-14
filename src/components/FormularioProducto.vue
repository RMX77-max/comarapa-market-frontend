<template>
  <q-form class="formulario-producto" @submit="guardar">
    <div class="datos-publicacion">
    <section class="seccion-publicacion superficie-gestion">
      <h2><q-icon name="photo_library" /> Fotografías</h2>
    <button
      v-if="vistasPrevias.length === 0"
      class="selector-imagen"
      type="button"
      :disabled="guardando"
      @click="entradaImagen?.click()"
    >
      <span class="selector-imagen__vacio">
        <q-icon name="camera_alt" size="38px" />
        <strong>Agregar fotos</strong>
        <small>De 1 a 8 imágenes · JPG, PNG o WEBP</small>
      </span>
    </button>
    <div v-else class="galeria-imagenes">
      <div
        v-for="(vista, indice) in vistasPrevias"
        :key="propiedades.producto ? `${vista}-${indice}` : vista"
        class="galeria-imagenes__foto"
        :class="{ 'galeria-imagenes__principal': indice === 0 }"
      >
        <q-img :src="vista" fit="cover" class="fit" />
        <q-btn
          v-if="!propiedades.producto"
          class="galeria-imagenes__quitar"
          type="button"
          round
          unelevated
          color="dark"
          text-color="white"
          icon="close"
          :aria-label="`Quitar foto ${indice + 1}`"
          :disable="guardando"
          @click="quitarImagen(indice)"
        />
      </div>
      <button
        v-if="propiedades.producto || imagenes.length < 8"
        class="galeria-imagenes__agregar"
        type="button"
        :disabled="guardando"
        @click="entradaImagen?.click()"
      >
        <q-icon name="add_a_photo" size="26px" />
        <span>{{ propiedades.producto ? 'Cambiar fotos' : 'Agregar fotos' }}</span>
      </button>
    </div>
    <input
      ref="entradaImagen"
      class="entrada-oculta"
      type="file"
      multiple
      accept="image/*"
      @change="seleccionarImagen"
    />
    <p v-if="errorImagen" class="error-imagen">{{ errorImagen }}</p>
    </section>

    <section class="seccion-publicacion superficie-gestion">
      <h2><q-icon name="inventory_2" /> Información del producto</h2>
    <q-input
      v-model="titulo"
      class="campo-formulario"
      label="Título"
      outlined
      maxlength="150"
      lazy-rules
      :rules="[(v) => Boolean(v.trim()) || 'El título es obligatorio.']"
    />
    <selector-categoria v-model="categoriaId" :opciones="categorias" />
    <q-select
      v-model="estadoProducto"
      class="campo-formulario"
      label="Estado actual del producto"
      outlined
      emit-value
      map-options
      :options="opcionesEstadoProducto"
      lazy-rules
      :rules="[(v) => Number(v) >= 1 || 'Selecciona el estado actual del producto.']"
    >
      <template #prepend><q-icon name="verified" /></template>
    </q-select>
    <q-input
      v-model="descripcion"
      class="campo-formulario"
      label="Descripción"
      type="textarea"
      autogrow
      outlined
      maxlength="5000"
      lazy-rules
      :rules="[(v) => Boolean(v.trim()) || 'La descripción es obligatoria.']"
    />
    </section>
    </div>
    <div class="datos-publicacion">
    <section class="seccion-publicacion superficie-gestion">
      <h2><q-icon name="sell" /> Información comercial</h2>
      <div class="fila-precios">
        <q-input v-model.number="precio" label="Precio publicado (Bs)" type="number" min="0.01" step="0.01" outlined lazy-rules
          :rules="[(v) => Number(v) > 0 || 'Ingresa un precio válido.']" />
        <q-input v-model.number="precioMinimo" label="Precio mínimo privado (Bs)" type="number" min="0.01" step="0.01" outlined lazy-rules
          :rules="[(v) => Number(v) > 0 || 'Ingresa un precio válido.', (v) => Number(v) <= Number(precio) || 'No puede superar el precio publicado.']" />
      </div>
    </section>
    <section class="seccion-publicacion superficie-gestion">
      <h2><q-icon name="place" /> Ubicación de recojo</h2>

    <q-input
      v-model="ubicacion"
      class="campo-formulario"
      label="Ciudad o localidad"
      outlined
      maxlength="150"
      lazy-rules
      :rules="[(v) => Boolean(v.trim()) || 'La ubicación es obligatoria.']"
    />
    <q-input
      v-model="direccionRecoleccion"
      class="campo-formulario"
      label="Referencias para el recojo"
      hint="Ej.: casa blanca con reja negra, frente a la plaza. Solo la verá nuestro equipo."
      type="textarea"
      autogrow
      outlined
      maxlength="255"
      lazy-rules
      :rules="[(v) => Boolean(v.trim()) || 'La dirección de recojo es obligatoria.']"
    />
    <div class="captura-ubicacion" :class="{ 'captura-ubicacion--lista': ubicacionRecoleccionUrl }">
      <div class="captura-ubicacion__informacion">
        <q-icon :name="ubicacionRecoleccionUrl ? 'location_on' : 'my_location'" />
        <div>
          <strong>Ubicación exacta del recojo</strong>
          <span>{{ textoUbicacion }}</span>
        </div>
      </div>
      <q-btn
        color="primary"
        unelevated
        no-caps
        :icon="ubicacionRecoleccionUrl ? 'refresh' : 'my_location'"
        :label="ubicacionRecoleccionUrl ? 'Actualizar' : 'Obtener mi ubicación'"
        :loading="obteniendoUbicacion"
        type="button"
        @click="obtenerUbicacion"
      />
      <selector-ubicacion-mapa v-if="ubicacionRecoleccionUrl" v-model="ubicacionRecoleccionUrl" />
      <p v-if="errorUbicacion" class="captura-ubicacion__error">{{ errorUbicacion }}</p>
    </div>
    </section>

    <section class="seccion-publicacion preferencia-pago superficie-gestion">
      <h2><q-icon name="payments" /> Preferencia de pago</h2>
      <div><strong>¿Cómo quieres recibir tu pago?</strong><span>Esta preferencia se reutilizará en tus próximas publicaciones.</span></div>
      <q-option-group v-model="metodoPago" inline color="primary" :options="opcionesPago" />
      <q-file
        v-if="metodoPago === 'qr'"
        v-model="qrPago"
        outlined
        clearable
        accept="image/jpeg,image/png,image/webp"
        :max-file-size="5 * 1024 * 1024"
        :label="tieneQrGuardado ? 'QR guardado · puedes reemplazarlo' : 'Carga tu QR de pago'"
        @update:model-value="errorPago = ''"
        @rejected="errorPago = 'El QR debe ser JPG, PNG o WEBP y pesar como máximo 5 MB.'"
      >
        <template #prepend><q-icon name="qr_code_2" /></template>
      </q-file>
      <p v-if="errorPago" class="preferencia-pago__error">{{ errorPago }}</p>
    </section>

    <q-btn
      class="boton-principal"
      color="primary"
      :label="etiquetaBoton"
      type="submit"
      unelevated
      :loading="guardando"
    />
    </div>
  </q-form>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import SelectorCategoria from './SelectorCategoria.vue';
import SelectorUbicacionMapa from './SelectorUbicacionMapa.vue';
import { opcionesEstadoProducto } from 'src/utils/estadoProducto';
import type { Categoria } from 'src/models/Categoria';
import type { Producto } from 'src/models/Producto';
import type { DatosFormularioProducto } from 'src/models/FormularioProducto';
import { obtenerCoordenadasDispositivo } from 'src/services/servicioGeolocalizacion';
import { obtenerPreferenciasVenta } from 'src/services/servicioPreferenciasVenta';

const propiedades = withDefaults(
  defineProps<{
    categorias: Categoria[];
    producto?: Producto | null;
    etiquetaBoton?: string;
    guardando?: boolean;
  }>(),
  {
    producto: null,
    etiquetaBoton: 'Publicar',
    guardando: false,
  },
);
const emitir = defineEmits<{ guardar: [datos: DatosFormularioProducto] }>();

const titulo = ref(propiedades.producto?.titulo ?? '');
const precio = ref<number | null>(propiedades.producto?.precio ?? null);
const precioMinimo = ref<number | null>(propiedades.producto?.precio_minimo ?? null);
const categoriaId = ref<number | null>(propiedades.producto?.categoria.id ?? null);
const descripcion = ref(propiedades.producto?.descripcion ?? '');
const estadoProducto = ref<number | null>(propiedades.producto?.estado_producto ?? null);
const ubicacion = ref(propiedades.producto?.ubicacion ?? 'Comarapa');
const direccionRecoleccion = ref(propiedades.producto?.direccion_recoleccion ?? '');
const ubicacionRecoleccionUrl = ref(propiedades.producto?.ubicacion_recoleccion_url ?? '');
const obteniendoUbicacion = ref(false);
const errorUbicacion = ref('');
const textoUbicacion = computed(() =>
  ubicacionRecoleccionUrl.value
    ? 'Ubicación guardada correctamente.'
    : 'Presiona el botón desde el lugar donde recogeremos el producto.',
);
const imagenes = ref<{ archivo: File; vista: string }[]>([]);
const vistasGuardadas = propiedades.producto?.imagenes?.length
  ? propiedades.producto.imagenes
  : propiedades.producto?.url_imagen
    ? [propiedades.producto.url_imagen]
    : [];
const vistasPrevias = computed(() =>
  imagenes.value.length ? imagenes.value.map(({ vista }) => vista) : vistasGuardadas,
);
const entradaImagen = ref<HTMLInputElement | null>(null);
const errorImagen = ref('');
const metodoPago = ref<'efectivo' | 'qr'>('efectivo');
const qrPago = ref<File | null>(null);
const tieneQrGuardado = ref(false);
const errorPago = ref('');
const opcionesPago = [{label:'Efectivo',value:'efectivo'},{label:'QR',value:'qr'}];

onMounted(async () => {
  try {
    const preferencias = await obtenerPreferenciasVenta();
    metodoPago.value = preferencias.metodo_pago ?? 'efectivo';
    tieneQrGuardado.value = preferencias.tiene_qr;
    if (!propiedades.producto && preferencias.direccion_recoleccion) direccionRecoleccion.value = preferencias.direccion_recoleccion;
    if (!propiedades.producto && preferencias.ubicacion_recoleccion_url) ubicacionRecoleccionUrl.value = preferencias.ubicacion_recoleccion_url;
  } catch { /* El formulario sigue disponible con valores seguros. */ }
});

onBeforeUnmount(() => {
  imagenes.value.forEach(({ vista }) => URL.revokeObjectURL(vista));
});

async function obtenerUbicacion(): Promise<void> {
  errorUbicacion.value = '';
  obteniendoUbicacion.value = true;
  try {
    const coordenadas = await obtenerCoordenadasDispositivo();
    ubicacionRecoleccionUrl.value = `https://www.google.com/maps?q=${coordenadas.latitud.toFixed(7)},${coordenadas.longitud.toFixed(7)}`;
  } catch (error) {
    errorUbicacion.value =
      error instanceof Error ? error.message : 'No fue posible obtener tu ubicación.';
  } finally {
    obteniendoUbicacion.value = false;
  }
}

function seleccionarImagen(evento: Event): void {
  const entrada = evento.target as HTMLInputElement;
  const archivos = Array.from(entrada.files ?? []);
  entrada.value = '';
  if (archivos.length === 0 || propiedades.guardando) return;

  const cantidadActual = propiedades.producto ? 0 : imagenes.value.length;
  if (cantidadActual + archivos.length > 8) {
    errorImagen.value = 'Puedes agregar como máximo 8 imágenes.';
    return;
  }
  if (archivos.some((archivo) => archivo.size > 5 * 1024 * 1024)) {
    errorImagen.value = 'Cada imagen puede pesar como máximo 5 MB.';
    return;
  }

  const nuevasImagenes = archivos.map((archivo) => ({
    archivo,
    vista: URL.createObjectURL(archivo),
  }));

  if (propiedades.producto) {
    imagenes.value.forEach(({ vista }) => URL.revokeObjectURL(vista));
    imagenes.value = nuevasImagenes;
  } else {
    imagenes.value.push(...nuevasImagenes);
  }
  errorImagen.value = '';
}

function quitarImagen(indice: number): void {
  const [imagen] = imagenes.value.splice(indice, 1);
  if (imagen) URL.revokeObjectURL(imagen.vista);
  errorImagen.value = '';
}

function guardar(): void {
  errorPago.value = '';
  if (!precio.value || !precioMinimo.value || !categoriaId.value || !estadoProducto.value) return;
  if (!propiedades.producto && imagenes.value.length === 0) {
    errorImagen.value = 'Debes agregar al menos una imagen del producto.';
    return;
  }
  if (!ubicacionRecoleccionUrl.value) {
    errorUbicacion.value = 'Obtén la ubicación exacta del recojo antes de publicar.';
    return;
  }
  if (metodoPago.value === 'qr' && !tieneQrGuardado.value && !qrPago.value) {
    errorPago.value = 'Carga el QR donde quieres recibir el pago.';
    return;
  }

  emitir('guardar', {
    titulo: titulo.value.trim(),
    precio: precio.value,
    precio_minimo: precioMinimo.value,
    categoria_id: categoriaId.value,
    descripcion: descripcion.value.trim(),
    estado_producto: estadoProducto.value,
    ubicacion: ubicacion.value.trim(),
    direccion_recoleccion: direccionRecoleccion.value.trim(),
    ubicacion_recoleccion_url: ubicacionRecoleccionUrl.value.trim(),
    ...(imagenes.value.length ? { imagenes: imagenes.value.map(({ archivo }) => archivo) } : {}),
    metodo_pago_vendedor: metodoPago.value,
    ...(metodoPago.value === 'qr' && qrPago.value ? { qr_pago: qrPago.value } : {}),
  });
}
</script>

<style scoped lang="scss">
.formulario-producto, .datos-publicacion, .seccion-publicacion { display: grid; gap: .875rem; align-content: start; }
.datos-publicacion, .seccion-publicacion { min-width: 0; }
.seccion-publicacion { padding: var(--espacio-panel); }
.formulario-producto h2 { margin: 0; padding-bottom: .5rem; border-bottom: 1px solid var(--borde); font-size: var(--tam-titulo-seccion); line-height: var(--interlinea-titulo); }
.formulario-producto h2 .q-icon { color: var(--texto-panel-verde); }
.formulario-producto :deep(.q-field--outlined .q-field__control) {
  border-radius: .5rem;
  background: var(--fondo);
  box-shadow: none;
}
.formulario-producto .boton-principal { justify-self: end; width: min(100%, 20rem); }
@media (min-width: 54rem) {
  .formulario-producto { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
}

.fila-precios {
  display: grid;
  gap: .75rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
}
.preferencia-pago { background: var(--panel-verde); }
.preferencia-pago > div { display:grid; gap:3px; }
.preferencia-pago span { color:var(--texto-secundario); font-size:.8rem; }
.preferencia-pago__error { margin:0; color:var(--q-negative); font-size:.8rem; }

.galeria-imagenes {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;

  &__foto,
  &__agregar {
    height: 68px;
    border-radius: 12px;
  }
  &__foto {
    position: relative;
    overflow: hidden;
  }
  &__principal {
    grid-column: 1 / -1;
    height: 250px;
    border-radius: var(--radio-medio);
  }
  &__quitar {
    position: absolute;
    top: 4px;
    right: 4px;
    min-width: 44px;
    min-height: 44px;
  }
  &__agregar {
    display: grid;
    border: 1px dashed var(--verde-secundario);
    background: var(--verde-claro);
    color: var(--verde-principal);
    cursor: pointer;
    place-items: center;
    align-content: center;
    font-size: 0.7rem;
  }
}

.selector-imagen {
  width: 100%;
  min-height: clamp(9rem, 24vw, 15rem);
  overflow: hidden;
  border: 1px dashed var(--verde-secundario);
  border-radius: var(--radio-medio);
  background: var(--verde-claro);
  color: var(--verde-principal);
  cursor: pointer;

  &__foto {
    height: 240px;
  }

  &__vacio {
    display: grid;
    gap: 6px;
    place-items: center;

    small {
      color: var(--texto-secundario);
      font-weight: 400;
    }
  }
}

.entrada-oculta {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.error-imagen {
  margin: 0;
  color: var(--texto-panel-rojo);
  font-size: 0.75rem;
}

.captura-ubicacion {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--borde);
  border-radius: var(--radio-medio);
  background: var(--panel-neutro);

  &--lista {
    border-color: color-mix(in srgb, var(--primario) 55%, var(--borde));
    background: color-mix(in srgb, var(--primario) 6%, var(--fondo));
  }

  &__informacion {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  &__informacion > .q-icon {
    color: var(--primario);
    font-size: 30px;
  }

  &__informacion > div {
    display: grid;
    gap: 3px;
  }

  &__informacion strong {
    color: var(--texto-principal);
  }

  &__informacion span {
    color: var(--texto-secundario);
    font-size: 0.82rem;
    line-height: 1.35;
  }

  &__error {
    margin: 0;
    color: var(--peligro);
    font-size: 0.78rem;
  }
}
</style>
