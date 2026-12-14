<template>
  <q-page class="pagina-admin">
    <header class="cabecera-pagina cabecera-gestion">
      <div><span>LOGÍSTICA Y COBRANZA</span><h1>Entregas</h1><p>Asigna recorridos y controla el efectivo bajo responsabilidad del delivery.</p></div>
      <q-btn color="primary" unelevated no-caps icon="add_road" label="Asignar entrega" @click="abrirAsignacion" />
    </header>

    <div class="filtros barra-filtros">
      <q-input v-model="buscar" outlined dense clearable debounce="350" placeholder="Código, producto o delivery" @update:model-value="cargar" />
      <q-select v-model="estado" outlined dense emit-value map-options :options="estados" @update:model-value="cargar" />
    </div>
    <estado-contenido v-if="cargando" tipo="cargando" />
    <estado-contenido v-else-if="error" tipo="error" :mensaje="error" etiqueta-accion="Reintentar" @accion="cargar" />
    <section v-else-if="envios.length" class="lista-envios">
      <article v-for="envio in envios" :key="envio.id" class="tarjeta-envio superficie-gestion">
        <div class="tarjeta-envio__principal">
          <div><span class="codigo">{{ envio.codigo }}</span><h2>{{ envio.producto.titulo }}</h2></div>
          <q-badge :color="colorEstado(envio.estado)" :label="etiquetaEstado(envio.estado)" />
        </div>
        <div class="datos-grid">
          <div><small>Delivery</small><strong>{{ envio.delivery?.nombre || 'Sin asignar' }}</strong></div>
          <div><small>Método</small><strong>{{ envio.metodo_pago === 'efectivo' ? 'Efectivo' : 'QR' }}</strong></div>
          <div class="tono-azul"><small>Total al comprador</small><strong>Bs {{ dinero(envio.cobro.total) }}</strong></div>
          <div class="tono-ambar"><small>Efectivo en custodia</small><strong>{{ efectivoCustodia(envio) }}</strong></div>
        </div>
        <q-banner v-if="envio.incidencia" class="bg-red-1 text-negative q-mt-md" rounded>{{ envio.incidencia }}</q-banner>
        <div v-if="envio.cobro.rendicion_solicitada_en && !envio.cobro.rendicion_confirmada_en" class="rendicion">
          <div><strong>Rendición pendiente</strong><span>El delivery debe entregar Bs {{ dinero(envio.cobro.efectivo_cobrado || 0) }}.</span></div>
          <q-btn color="primary" unelevated no-caps icon="payments" label="Confirmar recepción" @click="confirmar(envio)" />
        </div>
      </article>
    </section>
    <estado-contenido v-else tipo="vacio" mensaje="No existen entregas para estos filtros." />

    <q-dialog v-model="dialogoAsignacion">
      <q-card class="dialogo-envio">
        <q-card-section><h2>Asignar entrega</h2><p>Selecciona una operación activa y el delivery responsable.</p></q-card-section>
        <q-card-section class="q-gutter-md">
          <q-select v-model="formulario.ordenId" outlined emit-value map-options use-input :options="opcionesOrdenes" label="Operación" />
          <q-select v-model="formulario.deliveryId" outlined emit-value map-options :options="opcionesDeliveries" label="Delivery" />
          <q-input v-model="formulario.observacion" outlined type="textarea" autogrow label="Indicaciones (opcional)" />
        </q-card-section>
        <q-card-actions align="right"><q-btn flat no-caps label="Cancelar" v-close-popup /><q-btn color="primary" unelevated no-caps label="Asignar" :loading="guardando" @click="asignar" /></q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import EstadoContenido from 'components/EstadoContenido.vue';
import type { Envio, EstadoEnvio } from 'src/models/Envio';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { listarOrdenesAdmin, type Orden } from 'src/services/servicioOperaciones';
import { asignarEnvio, confirmarRendicion, listarDeliveries, listarEnviosAdministracion } from 'src/services/servicioEnvios';

const q = useQuasar();
const envios = ref<Envio[]>([]), ordenes = ref<Orden[]>([]), deliveries = ref<Array<{ id: number; nombre: string }>>([]);
const cargando = ref(true), guardando = ref(false), error = ref(''), buscar = ref(''), estado = ref('');
const dialogoAsignacion = ref(false);
const formulario = ref({ ordenId: null as number | null, deliveryId: null as number | null, observacion: '' });
const estados = [{ label: 'Todos los estados', value: '' }, { label: 'Asignados', value: 'asignado' }, { label: 'En recojo', value: 'en_camino_recoleccion' }, { label: 'Recogidos', value: 'recogido' }, { label: 'En entrega', value: 'en_camino_entrega' }, { label: 'Entregados', value: 'entregado' }, { label: 'Con incidencia', value: 'entrega_fallida' }];
const opcionesOrdenes = computed(() => ordenes.value.filter(o => !['completada', 'cancelada', 'reembolsada', 'devuelta'].includes(o.estado)).map(o => ({ label: `${o.codigo} · ${o.producto?.titulo || 'Producto'} · Bs ${dinero(o.total_cobrado)}`, value: o.id })));
const opcionesDeliveries = computed(() => deliveries.value.map(d => ({ label: d.nombre, value: d.id })));

async function cargar() { cargando.value = true; error.value = ''; try { const filtros: { estado?: string; buscar?: string } = {}; if (estado.value) filtros.estado = estado.value; if (buscar.value) filtros.buscar = buscar.value; envios.value = await listarEnviosAdministracion(filtros); } catch (e) { error.value = obtenerMensajeError(e); } finally { cargando.value = false; } }
async function abrirAsignacion() { dialogoAsignacion.value = true; try { [ordenes.value, deliveries.value] = await Promise.all([listarOrdenesAdmin(), listarDeliveries()]); } catch (e) { q.notify({ type: 'negative', message: obtenerMensajeError(e) }); } }
async function asignar() { if (!formulario.value.ordenId || !formulario.value.deliveryId) { q.notify({ type: 'warning', message: 'Selecciona la operación y el delivery.' }); return; } guardando.value = true; try { await asignarEnvio(formulario.value.ordenId, formulario.value.deliveryId, formulario.value.observacion || undefined); dialogoAsignacion.value = false; formulario.value = { ordenId: null, deliveryId: null, observacion: '' }; await cargar(); q.notify({ type: 'positive', message: 'Entrega asignada.' }); } catch (e) { q.notify({ type: 'negative', message: obtenerMensajeError(e) }); } finally { guardando.value = false; } }
function confirmar(envio: Envio) { q.dialog({ title: 'Confirmar rendición', message: `¿Recibiste Bs ${dinero(envio.cobro.efectivo_cobrado || 0)} en efectivo del delivery?`, cancel: true, persistent: true }).onOk(() => { void (async () => { try { await confirmarRendicion(envio.id, envio.cobro.efectivo_cobrado || 0); await cargar(); q.notify({ type: 'positive', message: 'Efectivo recibido y registrado en Caja.' }); } catch (e) { q.notify({ type: 'negative', message: obtenerMensajeError(e) }); } })(); }); }
function dinero(valor: number) { return Number(valor || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function efectivoCustodia(envio: Envio) { if (envio.metodo_pago !== 'efectivo' || !envio.cobro.cobrado_en) return 'No cobrado'; if (envio.cobro.rendicion_confirmada_en) return 'Rendido'; return `Bs ${dinero(envio.cobro.efectivo_cobrado || 0)}`; }
function etiquetaEstado(valor: EstadoEnvio) { return ({ pendiente_asignacion: 'Pendiente', asignado: 'Asignado', en_camino_recoleccion: 'En camino al recojo', recogido: 'Recogido', en_camino_entrega: 'En camino a entrega', entregado: 'Entregado', entrega_fallida: 'Entrega fallida', cancelado: 'Cancelado' } as Record<EstadoEnvio, string>)[valor]; }
function colorEstado(valor: EstadoEnvio) { return valor === 'entregado' ? 'positive' : valor === 'entrega_fallida' ? 'negative' : valor.includes('camino') ? 'orange' : 'primary'; }
onMounted(cargar);
</script>

<style scoped lang="scss">
.cabecera-pagina span { color: var(--texto-panel-verde); font-size: var(--tam-etiqueta); font-weight: 600; letter-spacing: .08em; }
.filtros { display: grid; grid-template-columns: minmax(0, 1fr) minmax(10rem, 15rem); gap: 12px; margin-bottom: 18px; }
.lista-envios { display: grid; gap: 14px; }
.tarjeta-envio { padding: var(--espacio-panel); overflow-wrap: anywhere; }
.tarjeta-envio__principal, .rendicion { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
.tarjeta-envio h2 { margin: 4px 0 0; font-size: var(--tam-titulo-tarjeta); line-height: var(--interlinea-titulo); }
.codigo { color: var(--texto-panel-verde); font-size: var(--tam-etiqueta); font-weight: 600; }
.datos-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem),1fr)); gap: .5rem; margin-top: .75rem; }
.datos-grid div { display: grid; gap: 3px; padding: .625rem; border-radius: .5rem; background: var(--tono-fondo, var(--panel-neutro)); color: var(--tono-texto, var(--texto-principal)); }
.rendicion { margin-top: 1rem; padding: var(--espacio-panel); border-radius: var(--radio-panel); background: var(--indicador-ambar); color: var(--indicador-texto-ambar); }
.rendicion div { display: grid; }
.dialogo-envio { width: min(560px, 94vw); border-radius: 22px; }
.dialogo-envio h2 { margin: 0; font-size: var(--tam-titulo-dialogo); line-height: var(--interlinea-titulo); }
@container pagina-admin (max-width: 36rem) { .filtros { grid-template-columns: minmax(0, 1fr); } }
</style>
