<template>
  <section class="compras-administrativas" aria-label="Compras de Comarapa Market">
    <div class="barra-filtros"><q-select v-model="filtro" :options="filtros" emit-value map-options outlined dense label="Filtrar compras" /></div>
    <q-linear-progress v-if="cargando" indeterminate />
    <q-banner v-if="error" class="bg-red-1 text-negative" role="alert">
      {{ error }} <template #action><q-btn flat no-caps label="Reintentar" @click="cargar" /></template>
    </q-banner>
    <p v-else-if="!cargando && !compras.length">No hay compras para este filtro.</p>
    <article v-for="compra in compras" :key="compra.id" class="superficie-gestion">
      <div>
        <small>{{ compra.codigo }} · {{ fechaSolicitud.format(new Date(compra.created_at)) }}</small>
        <h2>{{ compra.producto.titulo }}</h2>
        <p>{{ compra.proveedor.name }}</p>
        <q-badge class="etiqueta-estado" :class="compra.cancelado_en ? 'tono-rojo' : compra.pagado_en && compra.recogido_en ? 'tono-verde' : 'tono-ambar'">{{ estado(compra) }}</q-badge>
      </div>
      <strong class="costo">{{ importeSolicitud(compra.costo) }}</strong>
      <q-btn unelevated no-caps class="accion-consulta" label="Ver compra" @click="detalle = compra" />
    </article>
    <q-pagination v-if="paginas > 1" v-model="pagina" :max="paginas" :max-pages="5" boundary-numbers />
    <dialogo-detalle-solicitud v-if="detalle" id-titulo="detalle-compra-administrativa" :referencia="detalle.codigo" :titulo="detalle.producto.titulo" @cerrar="detalle = null">
      <resumen-adquisicion :compra="detalle" />
      <div class="vinculos">
        <q-btn flat no-caps icon="assignment" label="Solicitud relacionada" :to="{ name: 'administracion-servicios', query: { tab: 'productos', solicitud: detalle.solicitud_producto_id } }" />
        <q-btn v-for="venta in detalle.ventas" :key="venta.id" flat no-caps :label="`Venta ${venta.codigo}`" :to="{ name: 'administracion-mensajes-conversacion', params: { id: venta.conversacion_id }, query: { gestion: 'venta', detalle: '1' } }" />
      </div>
      <template #acciones>
        <contacto-whatsapp compacto :telefono="detalle.proveedor.telefono" :destinatario="detalle.proveedor.name"
          :referencia="detalle.codigo" mensaje="Hola, somos Comarapa Market. Queremos coordinar contigo la compra acordada." />
        <q-btn unelevated no-caps color="primary" icon="forum" label="Gestionar en el chat" :to="{ name: 'administracion-mensajes-conversacion', params: { id: detalle.conversacion_id }, query: { detalle: '1', compra: detalle.id } }" />
      </template>
    </dialogo-detalle-solicitud>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { listarAdquisiciones, type Adquisicion } from 'src/services/servicioAdquisiciones';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { fechaSolicitud, importeSolicitud } from 'src/utils/presentacionSolicitud';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import ResumenAdquisicion from './ResumenAdquisicion.vue';
import ContactoWhatsapp from './ContactoWhatsapp.vue';

const filtros = [
  { value: 'todas', label: 'Todas' }, { value: 'pago', label: 'Pendientes de pago' },
  { value: 'recojo', label: 'Pendientes de recojo' }, { value: 'disponibles', label: 'Disponibles para venta' },
  { value: 'vendidas', label: 'Vendidas' }, { value: 'canceladas', label: 'Canceladas' },
];
const filtro = ref('todas');
const ruta = useRoute();
watch(() => ruta.query.filtro, valor => {
  if (typeof valor === 'string' && filtros.some(opcion => opcion.value === valor)) filtro.value = valor;
}, { immediate: true });
const pagina = ref(1);
const paginas = ref(1);
const compras = ref<Adquisicion[]>([]);
const detalle = ref<Adquisicion | null>(null);
const error = ref('');
const cargando = ref(false);
let peticion = 0;
function estado(compra: Adquisicion) {
  if (compra.cancelado_en) return 'Cancelada';
  const pendientes = [!compra.pagado_en ? 'Pago pendiente' : null, !compra.recogido_en ? 'Recojo pendiente' : null].filter(Boolean);
  return pendientes.join(' · ') || (compra.producto.estado === 'vendido' ? 'Vendida' : 'Compra completada');
}
async function cargar() {
  const version = ++peticion;
  cargando.value = true;
  error.value = '';
  try {
    const datos = await listarAdquisiciones(filtro.value, pagina.value);
    if (version !== peticion) return;
    compras.value = datos.data;
    paginas.value = datos.last_page;
  } catch (causa) {
    if (version === peticion) error.value = obtenerMensajeError(causa);
  } finally {
    if (version === peticion) cargando.value = false;
  }
}
watch(filtro, () => { pagina.value = 1; }, { flush: 'sync' });
watch([filtro, pagina], () => void cargar(), { immediate: true });
</script>

<style scoped>
.compras-administrativas { display: grid; gap: 10px; }
.barra-filtros .q-select { max-width: 28rem; }
.compras-administrativas article { display: grid; grid-template-columns: minmax(0, 1fr) minmax(7rem, 18%) auto; gap: 8px 12px; align-items: center; padding: var(--espacio-panel); overflow-wrap: anywhere; }
.costo { color: var(--texto-panel-azul); font-size: var(--tam-titulo-tarjeta); font-variant-numeric: tabular-nums; }
h2 { margin: 0; font-size: var(--tam-titulo-tarjeta); line-height: 1.25; }
p { margin: 2px 0; }
small { color: var(--texto-secundario); }
.vinculos { display: flex; flex-wrap: wrap; margin-top: 10px; }
@container pagina-admin (max-width: 35rem) { .compras-administrativas article { grid-template-columns: minmax(0, 1fr); } .compras-administrativas article .q-btn { justify-self: start; } }
</style>
