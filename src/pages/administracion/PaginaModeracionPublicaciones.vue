<template>
  <q-page class="pagina-admin">
    <header class="cabecera-moderacion cabecera-gestion">
      <div>
        <p>Control de contenido</p>
        <h1>Publicaciones</h1>
        <span>Revisa lo que se muestra en Comarapa Market.</span>
      </div>
      <q-icon name="fact_check" />
    </header>

    <section class="filtros-moderacion barra-filtros">
      <q-btn
        v-if="idEnlace"
        flat
        no-caps
        icon="arrow_back"
        label="Ver todas las publicaciones"
        :to="{ name: 'administracion-publicaciones' }"
      />
      <q-input
        v-model="buscar"
        outlined
        dense
        clearable
        debounce="400"
        placeholder="Producto, vendedor o correo"
        @update:model-value="reiniciarYCargar"
      >
        <template #prepend><q-icon name="search" /></template>
      </q-input>
      <q-select
        v-model="estado"
        outlined
        dense
        emit-value
        map-options
        :options="opcionesEstado"
        label="Estado"
        @update:model-value="reiniciarYCargar"
      />
    </section>

    <estado-contenido v-if="cargando" tipo="cargando" />
    <estado-contenido
      v-else-if="error"
      tipo="error"
      :mensaje="error"
      etiqueta-accion="Reintentar"
      @accion="cargar"
    />
    <estado-contenido
      v-else-if="!productos.length"
      tipo="vacio"
      titulo="No hay publicaciones"
      mensaje="No existen publicaciones para este filtro."
    />

    <section v-else class="lista-moderacion">
      <article v-for="producto in productos" :key="producto.id" class="publicacion-moderacion superficie-gestion">
        <q-img
          class="publicacion-moderacion__imagen"
          :src="producto.url_imagen || ''"
          :ratio="4 / 3"
        />
        <div class="publicacion-moderacion__datos">
          <div class="publicacion-moderacion__encabezado">
            <div>
              <h2>{{ producto.titulo }}</h2>
              <strong>{{ formatearPrecio(producto.precio) }}</strong>
            </div>
            <q-badge
               class="etiqueta-estado"
               :class="
                 producto.actualizacion_pendiente
                   ? 'tono-ambar'
                   : colorEstado(producto.estado_moderacion)
              "
              :label="
                producto.actualizacion_pendiente
                  ? 'Actualización pendiente'
                  : etiquetaEstado(producto.estado_moderacion)
              "
            />
          </div>
          <p>{{ producto.descripcion }}</p>
          <div class="publicacion-moderacion__meta">
            <span><q-icon name="person" /> {{ producto.vendedor.nombre }}</span>
            <span><q-icon name="category" /> {{ producto.categoria.nombre }}</span>
            <span><q-icon name="place" /> {{ producto.ubicacion }}</span>
          </div>
          <q-banner v-if="producto.motivo_moderacion" dense class="motivo-actual">
            <b>Motivo actual:</b> {{ producto.motivo_moderacion }}
          </q-banner>
          <q-banner v-if="producto.actualizacion_pendiente" class="cambios-pendientes">
            <strong>Cambios que requieren revisión</strong>
            <ul>
              <li v-for="campo in producto.campos_actualizacion" :key="campo">
                <b>{{ etiquetaCampo(campo) }}:</b> {{ resumenCambio(producto, campo) }}
              </li>
            </ul>
            <small>La versión aprobada continúa visible hasta tomar una decisión.</small>
          </q-banner>
          <div class="acciones-moderacion">
            <q-btn
              unelevated
              no-caps
              class="accion-consulta"
              icon="visibility"
              label="Ver publicación"
              @click="publicacion = producto"
            />
            <q-btn
              unelevated
              no-caps
              class="accion-secundaria"
              icon="payments"
              label="Gestionar precios"
              @click="abrirPrecios(producto)"
            />
            <q-btn
              v-if="producto.estado_moderacion !== 'aprobada' || producto.actualizacion_pendiente"
              unelevated
              no-caps
              color="primary"
              icon="check_circle"
              :label="producto.actualizacion_pendiente ? 'Aprobar cambios' : 'Aprobar'"
              @click="confirmar(producto, 'aprobada')"
            />
            <q-btn
              unelevated
              no-caps
              class="accion-revision"
              icon="edit_note"
              label="Pedir cambios"
              @click="abrirMotivo(producto, 'correccion')"
            />
            <q-btn
              outline
              no-caps
              color="negative"
              icon="cancel"
              label="Rechazar"
              @click="abrirMotivo(producto, 'rechazada')"
            />
            <q-btn
              v-if="producto.estado_moderacion === 'aprobada'"
              flat
              no-caps
              color="negative"
              icon="visibility_off"
              label="Ocultar"
              @click="abrirMotivo(producto, 'oculta')"
            />
            <abrir-negociacion
              v-if="producto.estado_moderacion === 'aprobada' && producto.estado === 'activo'"
              :producto="producto.id"
              :titulo="producto.titulo"
            />
          </div>
        </div>
      </article>
    </section>

    <q-pagination
      v-if="paginacion.ultima_pagina > 1"
      v-model="pagina"
      class="paginacion"
      color="primary"
      :max="paginacion.ultima_pagina"
      @update:model-value="cargar"
    />

    <dialogo-detalle-solicitud
      v-if="publicacion"
      id-titulo="ver-publicacion-admin"
      :titulo="publicacion.titulo"
      :referencia="`Publicación #${publicacion.id}`"
      tamano="grande"
      @cerrar="publicacion = null"
    >
      <galeria-solicitud
        destacada
        :imagenes="[
          ...new Set(
            [publicacion.url_imagen, ...(publicacion.imagenes ?? [])].filter((url): url is string =>
              Boolean(url),
            ),
          ),
        ]"
      />
      <p class="descripcion-completa">{{ publicacion.descripcion }}</p>
      <resumen-solicitud
        :datos="[
          { etiqueta: 'Propietario', valor: publicacion.vendedor.nombre },
          { etiqueta: 'Categoría', valor: publicacion.categoria.nombre },
          { etiqueta: 'Localidad', valor: publicacion.ubicacion },
          {
            etiqueta: 'Condición',
            valor: formatearEstadoProducto(publicacion.estado_producto) || 'Sin indicar',
          },
          { etiqueta: 'Precio público', valor: formatearPrecio(publicacion.precio) },
          {
            etiqueta: 'Precio mínimo privado',
            valor:
              publicacion.precio_minimo != null
                ? formatearPrecio(publicacion.precio_minimo)
                : 'Sin configurar',
          },
          { etiqueta: 'Estado', valor: etiquetaEstado(publicacion.estado_moderacion) },
          {
            etiqueta: 'Referencia de recojo',
            valor: publicacion.direccion_recoleccion || 'Sin indicar',
          },
        ]"
      />
      <q-btn
        v-if="publicacion.ubicacion_recoleccion_url"
        flat
        no-caps
        icon="place"
        label="Ver ubicación de recojo"
        :href="publicacion.ubicacion_recoleccion_url"
        target="_blank"
        rel="noopener noreferrer"
      />
    </dialogo-detalle-solicitud>
    <dialogo-detalle-solicitud
      v-if="dialogoMotivo"
      id-titulo="decision-publicacion"
      :titulo="tituloDialogo"
      tamano="pequeno"
      :ocupado="guardando"
      @cerrar="dialogoMotivo = false"
    >
      <q-input v-model="motivo" outlined autogrow maxlength="1000" counter label="Motivo" />
      <template #acciones
        ><q-btn
          unelevated
          no-caps
          color="primary"
          label="Guardar decisión"
          :disable="!motivo.trim()"
          :loading="guardando"
          @click="guardarConMotivo"
      /></template>
    </dialogo-detalle-solicitud>
    <dialogo-detalle-solicitud
      v-if="dialogoPrecios"
      id-titulo="precios-publicacion"
      titulo="Rango de negociación"
      tamano="pequeno"
      :ocupado="guardando"
      @cerrar="dialogoPrecios = false"
    >
      <div class="q-gutter-y-sm">
        <p>El precio mínimo es privado.</p>
        <q-input
          v-model.number="precioPublico"
          outlined
          type="number"
          prefix="Bs"
          label="Precio publicado"
        />
        <q-input
          v-model.number="precioMinimo"
          outlined
          type="number"
          prefix="Bs"
          label="Precio mínimo"
        />
      </div>
      <template #acciones
        ><q-btn
          color="primary"
          no-caps
          label="Guardar"
          unelevated
          :loading="guardando"
          @click="guardarPrecios"
      /></template>
    </dialogo-detalle-solicitud>
  </q-page>
</template>

<script setup lang="ts">
import AbrirNegociacion from 'components/AbrirNegociacion.vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import DialogoDetalleSolicitud from 'components/DialogoDetalleSolicitud.vue';
import GaleriaSolicitud from 'components/GaleriaSolicitud.vue';
import ResumenSolicitud from 'components/ResumenSolicitud.vue';
import { useQuasar } from 'quasar';
import EstadoContenido from 'components/EstadoContenido.vue';
import type { Paginacion } from 'src/models/Api';
import type { EstadoModeracion, Producto } from 'src/models/Producto';
import {
  actualizarPreciosPublicacion,
  listarPublicacionesModeracion,
  moderarPublicacion,
} from 'src/services/servicioAdministracion';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { formatearPrecio } from 'src/utils/formatearPrecio';
import { formatearEstadoProducto } from 'src/utils/estadoProducto';

type Decision = Exclude<EstadoModeracion, 'pendiente'>;
const q = useQuasar();
const ruta = useRoute();
const idEnlace = computed(() => Number(ruta.query.producto) || 0);
const publicacion = ref<Producto | null>(null);
const productos = ref<Producto[]>([]);
const cargando = ref(true);
const guardando = ref(false);
const error = ref('');
const buscar = ref('');
const estado = ref<EstadoModeracion | ''>('pendiente');
const pagina = ref(1);
const paginacion = ref<Paginacion>({
  pagina_actual: 1,
  ultima_pagina: 1,
  por_pagina: 12,
  total: 0,
});
const dialogoMotivo = ref(false);
const motivo = ref('');
const productoSeleccionado = ref<Producto | null>(null);
const decision = ref<Decision>('rechazada');
const dialogoPrecios = ref(false),
  precioPublico = ref<number | null>(null),
  precioMinimo = ref<number | null>(null);
const opcionesEstado = [
  { label: 'Todas', value: '' },
  { label: 'Pendientes', value: 'pendiente' },
  { label: 'Aprobadas', value: 'aprobada' },
  { label: 'Rechazadas', value: 'rechazada' },
  { label: 'Requieren cambios', value: 'correccion' },
  { label: 'Ocultas', value: 'oculta' },
];
let temporizador: ReturnType<typeof setInterval> | undefined;
const tituloDialogo = computed(
  () =>
    ({
      rechazada: 'Rechazar publicación',
      correccion: 'Solicitar cambios',
      oculta: 'Ocultar publicación',
      aprobada: 'Aprobar publicación',
    })[decision.value],
);

function etiquetaEstado(valor: EstadoModeracion): string {
  return opcionesEstado.find((item) => item.value === valor)?.label || valor;
}
function colorEstado(valor: EstadoModeracion): string {
  return {
    pendiente: 'tono-ambar',
    aprobada: 'tono-verde',
    rechazada: 'tono-rojo',
    correccion: 'tono-azul',
    oculta: '',
  }[valor];
}
function etiquetaCampo(campo: string): string {
  return (
    {
      titulo: 'Título',
      precio: 'Precio publicado',
      precio_minimo: 'Precio mínimo',
      categoria_id: 'Categoría',
      descripcion: 'Descripción',
      imagen: 'Imagen',
      imagenes: 'Galería',
    }[campo] || campo
  );
}
function resumenCambio(producto: Producto, campo: string): string {
  const valor = producto.valores_actualizacion?.[campo];
  if (campo === 'imagenes' && Array.isArray(valor)) return `${valor.length} imagen(es) nueva(s)`;
  if (campo === 'imagen') return 'Nueva imagen principal';
  if (campo === 'categoria_id')
    return `Categoría #${typeof valor === 'number' || typeof valor === 'string' ? valor : ''}`;
  if (campo === 'precio' || campo === 'precio_minimo') return formatearPrecio(Number(valor));
  if (typeof valor === 'string' || typeof valor === 'number' || typeof valor === 'boolean')
    return String(valor);
  return valor == null ? '' : JSON.stringify(valor);
}
async function cargar(): Promise<void> {
  cargando.value = true;
  error.value = '';
  try {
    const id = idEnlace.value;
    const resultado = await listarPublicacionesModeracion(
      id
        ? { producto: id }
        : {
            pagina: pagina.value,
            estado: estado.value,
            ...(buscar.value?.trim() && { buscar: buscar.value.trim() }),
          },
    );
    productos.value = resultado.productos;
    paginacion.value = resultado.paginacion;
  } catch (excepcion) {
    error.value = obtenerMensajeError(excepcion);
  } finally {
    cargando.value = false;
  }
}
function reiniciarYCargar(): void {
  pagina.value = 1;
  void cargar();
}
function abrirMotivo(producto: Producto, nuevaDecision: Decision): void {
  productoSeleccionado.value = producto;
  decision.value = nuevaDecision;
  motivo.value = '';
  dialogoMotivo.value = true;
}
function abrirPrecios(producto: Producto): void {
  productoSeleccionado.value = producto;
  precioPublico.value = producto.precio;
  precioMinimo.value = producto.precio_minimo ?? null;
  dialogoPrecios.value = true;
}
async function guardarPrecios(): Promise<void> {
  if (!productoSeleccionado.value || !precioPublico.value || !precioMinimo.value) return;
  guardando.value = true;
  try {
    await actualizarPreciosPublicacion(productoSeleccionado.value.id, {
      precio_publico: precioPublico.value,
      precio_minimo: precioMinimo.value,
    });
    dialogoPrecios.value = false;
    q.notify({ type: 'positive', message: 'Precios actualizados.' });
    await cargar();
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  } finally {
    guardando.value = false;
  }
}
async function confirmar(producto: Producto, nuevaDecision: Decision): Promise<void> {
  await ejecutarModeracion(producto, nuevaDecision);
}
async function guardarConMotivo(): Promise<void> {
  if (productoSeleccionado.value && motivo.value.trim())
    await ejecutarModeracion(productoSeleccionado.value, decision.value, motivo.value.trim());
}
async function ejecutarModeracion(
  producto: Producto,
  nuevaDecision: Decision,
  nuevoMotivo?: string,
): Promise<void> {
  if (guardando.value) return;
  guardando.value = true;
  try {
    await moderarPublicacion(producto.id, nuevaDecision, nuevoMotivo);
    dialogoMotivo.value = false;
    q.notify({ type: 'positive', message: 'Decisión guardada correctamente.' });
    await cargar();
  } catch (excepcion) {
    q.notify({ type: 'negative', message: obtenerMensajeError(excepcion) });
  } finally {
    guardando.value = false;
  }
}
onMounted(() => {
  void cargar();
  temporizador = setInterval(() => void cargar(), 20000);
});
onBeforeUnmount(() => {
  if (temporizador) clearInterval(temporizador);
});
watch(idEnlace, reiniciarYCargar);
</script>

<style scoped lang="scss">
.cabecera-moderacion p {
  margin: 0;
  color: var(--texto-panel-verde);
  font-weight: 600;
}
.filtros-moderacion {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 12px;
  margin-bottom: 20px;
}
.lista-moderacion {
  display: grid;
  gap: 15px;
}
.publicacion-moderacion {
  display: grid;
  grid-template-columns: minmax(8rem, 13%) minmax(0, 1fr);
  align-items: start;
  overflow: hidden;
  padding: var(--espacio-panel);
  gap: var(--espacio-panel);
}
.publicacion-moderacion__imagen {
  border-radius: .5rem;
  background: var(--panel-neutro);
}
.publicacion-moderacion__datos {
  min-width: 0;
  overflow-wrap: anywhere;
}
.publicacion-moderacion__encabezado {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: start;
  justify-content: space-between;
}
.publicacion-moderacion h2 {
  margin: 0;
  font-size: var(--tam-titulo-tarjeta);
  line-height: var(--interlinea-titulo);
}
.publicacion-moderacion strong {
  color: var(--verde-principal);
}
.publicacion-moderacion__encabezado strong { font-size: var(--tam-precio); }
.publicacion-moderacion p {
  display: -webkit-box;
  margin: 10px 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.publicacion-moderacion__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  color: var(--texto-secundario);
  font-size: 0.8rem;
  padding: .5rem;
  background: var(--panel-neutro);
  border-radius: .5rem;
}
.motivo-actual {
  margin-top: 12px;
  border-radius: 10px;
  background: var(--coral-suave);
}
.cambios-pendientes {
  margin-top: 12px;
  border: 1px solid var(--borde);
  border-radius: 12px;
  background: var(--coral-suave);
}
.cambios-pendientes ul {
  margin: 8px 0;
  padding-left: 18px;
}
.cambios-pendientes li {
  margin: 3px 0;
  overflow-wrap: anywhere;
}
.acciones-moderacion {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
.paginacion {
  margin-top: 24px;
  justify-content: center;
}
.descripcion-completa {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
@container pagina-admin (max-width: 38rem) {
  .filtros-moderacion {
    grid-template-columns: 1fr;
  }
  .cabecera-moderacion > .q-icon {
    display: none;
  }
  .publicacion-moderacion {
    grid-template-columns: 1fr;
  }
  .publicacion-moderacion__imagen {
    width: 100%;
    height: auto;
    min-height: 0;
    max-width: 18rem;
  }
  .acciones-moderacion {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .acciones-moderacion .q-btn {
    width: 100%;
    font-size: var(--tam-boton-inicio);
  }
}
</style>
