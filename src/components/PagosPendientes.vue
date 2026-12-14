<template>
  <section aria-label="Pagos pendientes">
    <p class="referencia-pagos">Los pagos a proveedores de productos adquiridos se gestionan en
      <router-link :to="{ name: 'administracion-operaciones', query: { tab: 'compras', filtro: 'pago' } }">Compras administrativas</router-link>.
    </p>
    <div class="barra-filtros"><q-input v-model="buscar" outlined dense clearable debounce="300" maxlength="150" label="Vendedor, producto o referencia" /></div>
    <q-linear-progress v-if="cargando" indeterminate />
    <q-banner v-else-if="error" class="text-negative" role="alert">
      {{ error }} <template #action><q-btn flat no-caps label="Reintentar" @click="cargar" /></template>
    </q-banner>
    <p v-else-if="!ordenes.length" class="q-mt-md">No hay pagos a vendedores pendientes para este filtro.</p>
    <q-list v-else class="lista-gestion superficie-gestion q-mt-sm" separator>
      <q-item v-for="orden in ordenes" :key="orden.id" class="pago-pendiente">
        <div>
          <q-item-label class="text-weight-bold">{{ orden.vendedor?.nombre }}</q-item-label>
          <q-item-label>{{ orden.producto?.titulo }}</q-item-label>
          <q-item-label caption>{{ orden.codigo }}<template v-if="orden.producto_entregado_en"> · {{ horaSolicitud.format(new Date(orden.producto_entregado_en)) }}</template></q-item-label>
        </div>
        <div class="dato-financiero tono-ambar">
          <span>Pendiente de pago</span>
          <strong>{{ importeSolicitud(orden.pago_vendedor ?? 0) }}</strong>
        </div>
        <div class="acciones-pago">
          <q-btn no-caps color="primary" unelevated label="Registrar pago" @click="detalle = orden" />
          <contacto-whatsapp compacto :telefono="orden.vendedor?.telefono" :referencia="orden.codigo" etiqueta="WhatsApp vendedor"
            mensaje="Hola, somos Comarapa Market. Queremos coordinar el pago de tu venta." />
          <q-btn v-if="orden.conversacion_id" unelevated no-caps class="accion-consulta" icon="forum" label="Ver contexto de la venta"
            :to="{ name: 'administracion-mensajes-conversacion', params: { id: orden.conversacion_id }, query: { detalle: '1' } }" />
        </div>
      </q-item>
    </q-list>
    <q-pagination v-if="paginas > 1" v-model="pagina" :max="paginas" :max-pages="5" boundary-links />
    <pago-vendedor v-if="detalle" :orden="detalle" @cerrar="detalle = null" @guardado="pagoRegistrado" />
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { listarOrdenesAdminPaginadas, type Orden } from 'src/services/servicioOperaciones';
import { horaSolicitud, importeSolicitud } from 'src/utils/presentacionSolicitud';
import { useTiendaAtencion } from 'src/stores/tiendaAtencion';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
import PagoVendedor from './PagoVendedor.vue';

const ruta = useRoute();
const atencion = useTiendaAtencion();
const buscar = ref<string | null>(null);
const pagina = ref(1);
const paginas = ref(1);
const ordenes = ref<Orden[]>([]);
const detalle = ref<Orden | null>(null);
const cargando = ref(false);
const error = ref('');
let revision = 0;

watch(() => ruta.query.codigo, codigo => {
  buscar.value = typeof codigo === 'string' ? codigo : '';
}, { immediate: true });
watch(buscar, () => { pagina.value = 1; }, { flush: 'sync' });
watch([buscar, pagina], () => void cargar(), { immediate: true });

async function cargar() {
  const intento = ++revision;
  cargando.value = true;
  error.value = '';
  try {
    const resultado = await listarOrdenesAdminPaginadas({
      page: pagina.value, buscar: buscar.value?.trim() ?? '', fecha: '', filtro: 'vendedor',
    });
    if (intento !== revision) return;
    paginas.value = resultado.paginacion?.ultima_pagina ?? 1;
    if (pagina.value > paginas.value) pagina.value = paginas.value;
    ordenes.value = resultado.ordenes;
  } catch (causa) {
    if (intento === revision) error.value = obtenerMensajeError(causa);
  } finally {
    if (intento === revision) cargando.value = false;
  }
}

function pagoRegistrado() {
  detalle.value = null;
  void cargar();
  void atencion.actualizar();
}
</script>

<style scoped>
.referencia-pagos { padding: .75rem; border-inline-start: .25rem solid var(--marca-activa); background: var(--panel-verde); }
.referencia-pagos a { text-decoration: underline; }
.pago-pendiente.q-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(10rem, 26%);
  align-items: center;
  gap: .75rem;
  padding: var(--espacio-panel);
  overflow-wrap: anywhere;
}
.dato-financiero, .dato-financiero strong { display: block; }
.acciones-pago { display: flex; flex-wrap: wrap; gap: .5rem; grid-column: 1 / -1; }
@container pagina-admin (max-width: 35rem) { .pago-pendiente.q-item { grid-template-columns: minmax(0, 1fr); } }
</style>
