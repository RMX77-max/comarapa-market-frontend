<template>
  <q-page class="pagina-delivery">
    <header class="resumen-jornada cabecera-gestion">
      <div class="resumen-jornada__titulo">
        <span>PANEL DE DELIVERY</span>
        <h1>Mi jornada</h1>
        <p>Consulta tus rutas y confirma cada paso cuando realmente ocurra.</p>
      </div>
      <div class="metricas-jornada">
        <div><q-icon name="assignment" /><strong>{{ pendientes }}</strong><small>Pendientes</small></div>
        <div><q-icon name="local_shipping" /><strong>{{ enRuta }}</strong><small>En ruta</small></div>
        <div><q-icon name="payments" /><strong>Bs {{ dinero(efectivoCustodia) }}</strong><small>Por rendir</small></div>
      </div>
    </header>
    <q-tabs v-model="filtro" class="filtros-delivery" dense no-caps align="left" active-color="primary" indicator-color="primary">
      <q-tab name="activas" label="Activas" /><q-tab name="todas" label="Todas" /><q-tab name="finalizadas" label="Finalizadas" />
    </q-tabs>
    <estado-contenido v-if="cargando" tipo="cargando" />
    <estado-contenido v-else-if="error" tipo="error" :mensaje="error" etiqueta-accion="Reintentar" @accion="cargar" />
    <section v-else-if="enviosVisibles.length" class="envios">
      <article v-for="envio in enviosVisibles" :key="envio.id" class="envio superficie-gestion">
        <div class="envio__cabecera"><div><small>{{ envio.codigo }}</small><h2>{{ envio.producto.titulo }}</h2></div><q-badge :label="etiquetaEstado(envio.estado)" color="primary" /></div>
        <div v-if="envio.metodo_pago === 'efectivo'" class="cobro dato-financiero tono-ambar">
          <span>COBRAR AL COMPRADOR</span>
          <dl><div><dt>Producto</dt><dd>Bs {{ dinero(envio.cobro.producto) }}</dd></div><div><dt>Envío</dt><dd>Bs {{ dinero(envio.cobro.envio) }}</dd></div></dl>
          <strong>Bs {{ dinero(envio.cobro.total) }}</strong>
          <small v-if="envio.cobro.cobrado_en && !envio.cobro.rendicion_confirmada_en">Efectivo bajo tu responsabilidad hasta entregarlo a administración.</small>
          <small v-if="envio.cobro.rendicion_confirmada_en" class="rendido">Rendición confirmada por administración.</small>
        </div>
        <div class="contactos">
          <contacto-envio titulo="Recojo" icono="inventory_2" :contacto="envio.recojo" />
          <contacto-envio titulo="Entrega" icono="home_pin" :contacto="envio.entrega" />
        </div>
        <q-banner v-if="envio.incidencia" class="bg-red-1 text-negative q-mt-md" rounded>{{ envio.incidencia }}</q-banner>
        <div class="acciones">
          <q-btn v-if="envio.estado === 'asignado'" color="primary" unelevated no-caps icon="directions_car" label="Ir al recojo" @click="actuar(envio, 'iniciar_recojo')" />
          <q-btn v-if="envio.estado === 'en_camino_recoleccion'" color="primary" unelevated no-caps icon="inventory" label="Producto recogido" @click="actuar(envio, 'confirmar_recojo')" />
          <q-btn v-if="envio.estado === 'recogido'" color="primary" unelevated no-caps icon="local_shipping" label="Ir a entregar" @click="actuar(envio, 'iniciar_entrega')" />
          <q-btn v-if="envio.estado === 'en_camino_entrega' && envio.metodo_pago === 'efectivo' && !envio.cobro.cobrado_en" color="orange-9" unelevated no-caps icon="payments" :label="`Cobrar Bs ${dinero(envio.cobro.total)}`" @click="abrirCobro(envio)" />
          <q-btn v-if="envio.estado === 'en_camino_entrega' && (envio.metodo_pago !== 'efectivo' || envio.cobro.cobrado_en)" color="positive" unelevated no-caps icon="task_alt" label="Confirmar entrega" @click="actuar(envio, 'confirmar_entrega')" />
          <q-btn v-if="!finalizado(envio)" outline color="negative" no-caps icon="report_problem" label="Reportar problema" @click="reportar(envio)" />
        </div>
      </article>
    </section>
    <estado-contenido v-else tipo="vacio" :mensaje="envios.length ? 'No hay entregas en este filtro.' : 'No tienes entregas asignadas.'" />
  </q-page>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref } from 'vue';
import { QBtn, QIcon, useQuasar } from 'quasar';
import EstadoContenido from 'components/EstadoContenido.vue';
import type { ContactoEnvio as DatosContactoEnvio, Envio, EstadoEnvio } from 'src/models/Envio';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { actualizarMiEnvio, listarMisEnvios } from 'src/services/servicioEnvios';

const q = useQuasar(), envios = ref<Envio[]>([]), cargando = ref(true), error = ref('');
const filtro = ref<'activas' | 'todas' | 'finalizadas'>('activas');
const enviosVisibles = computed(() => envios.value.filter((envio) => filtro.value === 'todas'
  || (filtro.value === 'finalizadas' ? finalizado(envio) : !finalizado(envio))));
const pendientes = computed(() => envios.value.filter((envio) => ['asignado', 'en_camino_recoleccion'].includes(envio.estado)).length);
const enRuta = computed(() => envios.value.filter((envio) => ['recogido', 'en_camino_entrega'].includes(envio.estado)).length);
const efectivoCustodia = computed(() => envios.value.reduce((total, envio) => total
  + (envio.cobro.cobrado_en && !envio.cobro.rendicion_confirmada_en ? Number(envio.cobro.efectivo_cobrado || 0) : 0), 0));
const ContactoEnvio = defineComponent({ props: { titulo: { type: String, required: true }, icono: { type: String, required: true }, contacto: { type: Object, required: true } }, setup(props) { return () => { const contacto = props.contacto as DatosContactoEnvio; return h('article', { class: 'contacto' }, [h('div', { class: 'contacto__titulo' }, [h(QIcon, { name: props.icono }), h('strong', props.titulo)]), h('span', contacto.nombre || 'Sin nombre'), h('small', contacto.direccion || 'Sin referencia'), h('div', { class: 'contacto__acciones' }, [contacto.telefono ? h(QBtn, { flat: true, dense: true, noCaps: true, icon: 'call', label: 'Llamar', href: `tel:${contacto.telefono}` }) : null, contacto.ubicacion_url ? h(QBtn, { flat: true, dense: true, noCaps: true, icon: 'map', label: 'Abrir mapa', href: contacto.ubicacion_url, target: '_blank' }) : null])]); }; } });

async function cargar() { cargando.value = true; error.value = ''; try { envios.value = await listarMisEnvios(); } catch (e) { error.value = obtenerMensajeError(e); } finally { cargando.value = false; } }
async function actuar(envio: Envio, accion: string, datos: { monto?: number; observacion?: string } = {}) { try { const actualizado = await actualizarMiEnvio(envio.id, accion, datos); const indice = envios.value.findIndex(e => e.id === envio.id); if (indice >= 0) envios.value[indice] = actualizado; q.notify({ type: 'positive', message: 'Estado actualizado.' }); } catch (e) { q.notify({ type: 'negative', message: obtenerMensajeError(e) }); } }
function abrirCobro(envio: Envio) { q.dialog({ title: 'Confirmar cobro en efectivo', message: `Debes recibir exactamente Bs ${dinero(envio.cobro.total)} antes de entregar el producto.`, prompt: { model: String(envio.cobro.total), type: 'number', label: 'Monto recibido' }, cancel: true, persistent: true }).onOk((monto: string) => { void actuar(envio, 'cobrar_efectivo', { monto: Number(monto) }); }); }
function reportar(envio: Envio) { q.dialog({ title: 'Reportar problema', prompt: { model: '', type: 'textarea', label: 'Describe lo ocurrido' }, cancel: true }).onOk((observacion: string) => { void actuar(envio, 'reportar_falla', { observacion }); }); }
function finalizado(envio: Envio) { return ['entregado', 'entrega_fallida', 'cancelado'].includes(envio.estado); }
function dinero(valor: number) { return Number(valor || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function etiquetaEstado(valor: EstadoEnvio) { return ({ pendiente_asignacion: 'Pendiente', asignado: 'Asignado', en_camino_recoleccion: 'En camino al recojo', recogido: 'Recogido', en_camino_entrega: 'En camino a entrega', entregado: 'Entregado', entrega_fallida: 'Entrega fallida', cancelado: 'Cancelado' } as Record<EstadoEnvio, string>)[valor]; }
onMounted(cargar);
</script>

<style scoped lang="scss">
.pagina-delivery { max-width: 82rem; margin: auto; padding: var(--espacio-pagina); padding-block-end: max(1rem, env(safe-area-inset-bottom)); }
.resumen-jornada { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.resumen-jornada__titulo > span { color: var(--texto-panel-verde); font-size: var(--tam-etiqueta); font-weight: 600; letter-spacing: .08em; }
.metricas-jornada { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem; }
.metricas-jornada > div { display: grid; padding: .625rem; border-radius: .5rem; background: var(--panel-azul); color: var(--texto-panel-azul); overflow-wrap: anywhere; }
.metricas-jornada > div:last-child { background: var(--indicador-ambar); color: var(--indicador-texto-ambar); }
.metricas-jornada .q-icon { font-size: 1.25rem; }
.metricas-jornada strong { font-size: var(--tam-titulo-tarjeta); font-variant-numeric: tabular-nums; }
.filtros-delivery { margin: 22px 0 4px; border-bottom: 1px solid var(--borde); color: var(--texto-secundario); }
.cobro > span { font-size: var(--tam-etiqueta); font-weight: 600; letter-spacing: .08em; }
.envios { display: grid; gap: 18px; margin-top: 24px; }
.envio { padding: var(--espacio-panel); overflow-wrap: anywhere; }
.envio__cabecera { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; align-items: start; margin-block-end: .75rem; }
.envio__cabecera h2 { margin: .25rem 0; font-size: var(--tam-titulo-tarjeta); line-height: var(--interlinea-titulo); }
.cobro { margin: .75rem 0; }
.cobro dl { display: flex; flex-wrap: wrap; gap: .5rem 1rem; margin: .5rem 0; }
.cobro dt { font-size: var(--tam-etiqueta); }
.cobro dd { margin: 0; font-weight: 600; }
.cobro > strong, .cobro > small { display: block; }
.cobro .rendido { font-weight: 600; }
.contactos { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
:deep(.contacto) { display: grid; gap: 5px; padding: .75rem; border-radius: var(--radio-panel); background: var(--panel-neutro); }
:deep(.contacto__titulo) { display: flex; gap: 7px; align-items: center; color: var(--texto-panel-verde); } :deep(.contacto small) { color: var(--texto-secundario); }
:deep(.contacto__acciones) { display: flex; flex-wrap: wrap; margin-top: 5px; }
:deep(.contacto__acciones .q-btn) { min-height: var(--alto-tactil); }
.acciones { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; } .acciones .q-btn { flex: 1 1 180px; min-height: 46px; }
@media (max-width: 720px) {
  .resumen-jornada { grid-template-columns: 1fr; }
  .contactos { grid-template-columns: 1fr; }
}
@media (max-width: 420px) { .metricas-jornada { grid-template-columns: 1fr 1fr; } .metricas-jornada > div:last-child { grid-column: 1 / -1; } }
</style>
