<template>
  <section class="mis-solicitudes">
    <q-select v-model="tipo" outlined dense emit-value map-options label="Tipo de solicitud" :options="filtros" />
    <q-linear-progress v-if="cargando" indeterminate />
    <q-banner v-if="error" class="bg-red-1 text-negative">
      {{ error }}
      <template #action><q-btn flat label="Reintentar" @click="cargar" /></template>
    </q-banner>
    <p v-if="!cargando && !error && !visibles.length && !((tipo === 'todas' || tipo === 'prestamos') && propios.length)">No tienes registros de este tipo.</p>
    <template v-if="tipo === 'todas' || tipo === 'prestamos'">
      <article v-for="p in propios" :key="p.id" class="solicitud">
        <div><h2>{{ p.codigo }} · Préstamo</h2><span>{{ importePrestamo(p.total_pendiente) }} pendientes</span></div>
        <q-badge color="primary" :label="ESTADOS_PRESTAMO[p.estado]" />
        <q-btn flat no-caps color="primary" label="Ver préstamo" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'prestamos', prestamo: p.id } }" />
      </article>
      <q-pagination v-if="paginasPropios > 1" :model-value="paginaPropios" :max="paginasPropios" @update:model-value="cargarPropios" />
    </template>
    <article v-for="item in visibles" :key="`${item.tipo}-${item.id}`" class="solicitud">
      <div>
        <small>{{ etiquetasTipo[item.tipo] }} · {{ item.tipo === 'prestamos' ? `SP-${item.id}` : `#${item.id}` }}<template v-if="item.fecha"> · {{ fecha.format(new Date(item.fecha)) }}</template></small>
        <h2>{{ item.titulo }}</h2>
        <span v-if="item.importe"> {{ moneda.format(Number(item.importe)) }}</span>
      </div>
      <q-badge color="primary" :label="estado(item.estado)" />
      <q-btn flat no-caps color="primary" label="Ver detalle" @click="abrir(item)" />
    </article>
    <detalle-solicitud-personal
      v-if="detalle"
      :key="`${detalle.tipo}-${detalle.id}`"
      :id="detalle.id"
      :categoria="etiquetasTipo[detalle.tipo]"
      :titulo="detalle.tipo === 'prestamos' ? 'Solicitud de préstamo' : detalle.titulo"
      :estado="detalle.estado"
      :registro="detalle.registro"
      :conversacion="detalle.conversacion"
      @cerrar="cerrar"
      @actualizada="cargar"
    />
    <dialogo-detalle-solicitud v-if="idPrestamo" id-titulo="titulo-mi-prestamo" :titulo="`Préstamo PR-${idPrestamo}`" tamano="grande" @cerrar="cerrarPrestamo">
      <q-linear-progress v-if="cargandoPrestamo" indeterminate aria-label="Cargando préstamo" />
      <q-banner v-if="errorPrestamo" role="alert" class="text-negative">{{ errorPrestamo }}</q-banner>
      <template v-if="prestamo">
        <p><strong>{{ ESTADOS_PRESTAMO[prestamo.estado] }}</strong></p>
        <detalle-prestamo :prestamo="prestamo" />
        <q-banner v-if="prestamo.comunicado_en && !prestamo.aceptado_en && prestamo.estado === 'por_formalizar'" class="propuesta-prestamo">
          <strong>Propuesta pendiente de tu respuesta</strong>
          <p>Revisa el capital, interés, fechas y condiciones. Aceptarla todavía no registra la entrega de dinero.</p>
          <q-input v-if="respuestaPropuesta !== 'aceptar'" v-model="comentarioPropuesta" outlined type="textarea" autogrow maxlength="1500" label="Cambios solicitados o motivo" />
          <div class="acciones-propuesta">
            <q-btn unelevated no-caps color="primary" label="Aceptar propuesta" :loading="guardandoPropuesta" @click="responderPropuesta('aceptar')" />
            <q-btn outline no-caps color="primary" label="Solicitar cambios" :loading="guardandoPropuesta" @click="prepararRespuesta('solicitar_cambios')" />
            <q-btn flat no-caps color="negative" label="Rechazar" :loading="guardandoPropuesta" @click="prepararRespuesta('rechazar')" />
            <q-btn v-if="respuestaPropuesta !== 'aceptar'" unelevated no-caps color="primary" label="Enviar respuesta" :loading="guardandoPropuesta" @click="responderPropuesta(respuestaPropuesta)" />
          </div>
        </q-banner>
      </template>
      <template v-if="prestamo" #acciones>
        <q-btn flat no-caps icon="print" label="Imprimir resumen" @click="imprimirResumen" />
        <q-btn v-if="prestamo.solicitud_id" flat no-caps label="Ver solicitud" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'prestamos', solicitud: prestamo.solicitud_id } }" />
        <contacto-whatsapp institucional :referencia="prestamo.codigo" />
      </template>
    </dialogo-detalle-solicitud>
  </section>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DetalleSolicitudPersonal from './DetalleSolicitudPersonal.vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import type { Conversacion } from 'src/models/Conversacion';
import { etiquetaSolicitud } from 'src/utils/presentacionSolicitud';
import { misSolicitudesProductos, misSolicitudesPrestamos, type SolicitudPrestamo, type SolicitudProductoEspecial } from 'src/services/servicioServiciosEspeciales';
import { listarConversaciones } from 'src/services/servicioMensajes';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { ESTADOS_PRESTAMO, fechaVencimiento, importePrestamo, listarPrestamosPropios, responderCondicionesPrestamo, verPrestamo, type Prestamo, type ResumenPrestamo } from 'src/services/servicioPrestamos';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
import { useQuasar } from 'quasar';

type Tipo = 'prestamos' | 'productos' | 'inmuebles';
interface Ficha {
  tipo: Tipo;
  id: number;
  titulo: string;
  estado: string;
  fecha?: string | undefined;
  importe?: number | null;
  registro?: SolicitudPrestamo | SolicitudProductoEspecial;
  conversacion?: Conversacion;
}
const ruta = useRoute();
const router = useRouter();
const q = useQuasar();
const etiquetasTipo = { prestamos: 'Préstamo', productos: 'Producto solicitado', inmuebles: 'Consulta inmobiliaria' };
const prestamosHabilitados = process.env.PRESTAMOS_HABILITADOS === 'true';
const DetallePrestamo = prestamosHabilitados
  ? defineAsyncComponent(() => import('./DetallePrestamo.vue'))
  : null;
const filtros = [
  { label: 'Todas', value: 'todas' },
  ...(prestamosHabilitados ? [{ label: 'Préstamos', value: 'prestamos' }] : []),
  { label: 'Productos', value: 'productos' },
  { label: 'Inmuebles', value: 'inmuebles' },
];
const tipo = ref('todas');
watch(() => ruta.query.tipo, (valor) => {
  tipo.value = filtros.some(({ value }) => value === valor) ? String(valor) : 'todas';
}, { immediate: true });
const fichas = ref<Ficha[]>([]);
const cargando = ref(false);
const error = ref('');
const propios = ref<ResumenPrestamo[]>([]);
const paginaPropios = ref(1);
const paginasPropios = ref(1);
async function cargarPropios(page: number) {
  if (!prestamosHabilitados) return;
  const datos = await listarPrestamosPropios(page).catch((e: unknown) => {
    error.value = obtenerMensajeError(e);
    return null;
  });
  if (!datos) return;
  propios.value = datos.data;
  paginaPropios.value = page;
  paginasPropios.value = datos.last_page;
}
const visibles = computed(() => fichas.value.filter((ficha) => tipo.value === 'todas' || ficha.tipo === tipo.value));
const detalle = computed(() => fichas.value.find((ficha) => ficha.tipo === ruta.query.tipo && String(ficha.id) === ruta.query.solicitud));
const fecha = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeZone: 'America/La_Paz' });
const moneda = new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' });
const estado = (valor: string) => etiquetaSolicitud(valor, true);
const idPrestamo = computed(() => prestamosHabilitados ? Number(ruta.query.prestamo) || 0 : 0);
const prestamo = ref<Prestamo | null>(null);
const cargandoPrestamo = ref(false);
const errorPrestamo = ref('');
const respuestaPropuesta = ref<'aceptar' | 'solicitar_cambios' | 'rechazar'>('aceptar');
const comentarioPropuesta = ref('');
const guardandoPropuesta = ref(false);
if (prestamosHabilitados) watch(idPrestamo, async (id, _anterior, limpiar) => {
  prestamo.value = null;
  errorPrestamo.value = '';
  cargandoPrestamo.value = Boolean(id);
  if (!id) return;
  let vigente = true;
  let consultando = false;
  async function refrescar() {
    if (consultando || document.visibilityState === 'hidden') return;
    consultando = true;
    try {
      const p = await verPrestamo(id);
      if (vigente) {
        prestamo.value = p;
        errorPrestamo.value = '';
      }
    } catch (e) {
      if (vigente) {
        prestamo.value = null;
        errorPrestamo.value = obtenerMensajeError(e);
      }
    } finally {
      consultando = false;
      if (vigente) cargandoPrestamo.value = false;
    }
  }
  const actualizarSiVisible = () => { void refrescar(); };
  const intervalo = window.setInterval(actualizarSiVisible, 30_000);
  document.addEventListener('visibilitychange', actualizarSiVisible);
  limpiar(() => {
    vigente = false;
    window.clearInterval(intervalo);
    document.removeEventListener('visibilitychange', actualizarSiVisible);
  });
  await refrescar();
}, { immediate: true });
function cerrarPrestamo() { void router.replace({ query: { ...ruta.query, prestamo: undefined } }); }
function prepararRespuesta(accion: 'solicitar_cambios' | 'rechazar') {
  respuestaPropuesta.value = accion;
  comentarioPropuesta.value = '';
}
async function responderPropuesta(accion: 'aceptar' | 'solicitar_cambios' | 'rechazar') {
  if (!prestamosHabilitados) return;
  const solicitudId = Number(prestamo.value?.solicitud_id);
  if (!prestamo.value || !solicitudId || guardandoPropuesta.value) return;
  if (accion !== 'aceptar' && !comentarioPropuesta.value.trim()) {
    q.notify({ type: 'warning', message: 'Explica qué deseas cambiar o por qué rechazas la propuesta.' });
    return;
  }
  guardandoPropuesta.value = true;
  try {
    prestamo.value = await responderCondicionesPrestamo(solicitudId, { accion, comentario: comentarioPropuesta.value.trim(), version: prestamo.value.version });
    q.notify({ type: 'positive', message: accion === 'aceptar' ? 'Propuesta aceptada.' : 'Respuesta enviada al equipo.' });
    await cargar();
  } catch (e) { q.notify({ type: 'negative', message: obtenerMensajeError(e) }); }
  finally { guardandoPropuesta.value = false; }
}
function escapar(valor: string | number | null | undefined): string {
  return String(valor ?? '').replace(/[&<>'"]/g, (caracter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[caracter] ?? caracter);
}
function imprimirResumen() {
  if (!prestamo.value) return;
  const p = prestamo.value;
  const ventana = window.open('', '_blank', 'width=900,height=760');
  if (!ventana) { q.notify({ type: 'warning', message: 'Permite ventanas emergentes para imprimir el resumen.' }); return; }
  const cuotas = p.cuotas.map((cuota, indice) => `<tr><td>${indice + 1}</td><td>${escapar(fechaVencimiento(cuota.vence_el))}</td><td>${escapar(importePrestamo(cuota.capital))}</td><td>${escapar(importePrestamo(cuota.interes))}</td><td>${escapar(importePrestamo(cuota.capital + cuota.interes))}</td></tr>`).join('');
  ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Resumen ${escapar(p.codigo)}</title><style>body{font:15px Arial,sans-serif;color:#17233a;margin:36px}h1{color:#005b35;margin-bottom:4px}.meta{color:#647268;margin-bottom:24px}.datos{display:grid;grid-template-columns:1fr 1fr;gap:10px 24px;padding:18px;border:1px solid #d9e2dc;border-radius:12px}.datos div{display:flex;justify-content:space-between;gap:14px}.condiciones{margin:22px 0;white-space:pre-wrap}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{padding:9px;border:1px solid #d9e2dc;text-align:right}th:first-child,td:first-child,th:nth-child(2),td:nth-child(2){text-align:left}.aviso{margin-top:26px;padding:12px;background:#f4f7f5;border-radius:8px;font-size:13px}@media print{body{margin:18mm}.no-print{display:none}}</style></head><body><h1>Comarapa Market</h1><div class="meta">Resumen de propuesta · ${escapar(p.codigo)}</div><section class="datos"><div><span>Solicitante</span><strong>${escapar(p.solicitante)}</strong></div><div><span>Estado</span><strong>${escapar(ESTADOS_PRESTAMO[p.estado])}</strong></div><div><span>Capital</span><strong>${escapar(importePrestamo(p.capital))}</strong></div><div><span>Interés</span><strong>${escapar(importePrestamo(p.interes))}</strong></div><div><span>Total</span><strong>${escapar(importePrestamo(p.total))}</strong></div><div><span>Garantía acordada</span><strong>${escapar(p.garantia_acordada)}</strong></div></section><section class="condiciones"><h2>Condiciones</h2>${escapar(p.condiciones)}</section><h2>Plan de pagos</h2><table><thead><tr><th>N.º</th><th>Vencimiento</th><th>Capital</th><th>Interés</th><th>Total</th></tr></thead><tbody>${cuotas}</tbody></table><p class="aviso">Este resumen permite revisar la propuesta. No acredita por sí solo la entrega de dinero ni sustituye el documento definitivo que se firma al formalizar el acuerdo.</p><button class="no-print" onclick="window.print()">Imprimir</button></body></html>`);
  ventana.document.close();
}

async function cargar() {
  if (cargando.value) return;
  cargando.value = true;
  error.value = '';
  const resultados = await Promise.allSettled([
    prestamosHabilitados ? misSolicitudesPrestamos() : Promise.resolve([]),
    misSolicitudesProductos(),
    listarConversaciones(),
    cargarPropios(paginaPropios.value),
  ] as const);
  const [prestamos, productos, chats] = resultados;
  fichas.value = [
    ...(prestamos.status === 'fulfilled' ? prestamos.value.map((s): Ficha => ({ tipo: 'prestamos', id: s.id, estado: s.estado, titulo: 'Solicitud de préstamo', fecha: s.created_at, importe: s.monto_solicitado, registro: s })) : fichas.value.filter((ficha) => ficha.tipo === 'prestamos')),
    ...(productos.status === 'fulfilled' ? productos.value.map((s): Ficha => ({ tipo: 'productos', id: s.id, estado: s.estado, titulo: s.nombre, fecha: s.created_at, importe: s.presupuesto, registro: s })) : fichas.value.filter((ficha) => ficha.tipo === 'productos')),
    ...(chats.status === 'fulfilled' ? chats.value.conversaciones.filter((c) => c.tipo_publicacion === 'inmueble').map((c): Ficha => ({ tipo: 'inmuebles', id: c.id, estado: c.inmueble?.estado === 'cerrado' ? 'Trato cerrado' : c.estado, titulo: c.producto.titulo, fecha: c.fecha_ultima_actividad, conversacion: c })) : fichas.value.filter((ficha) => ficha.tipo === 'inmuebles')),
  ].sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
  const fallo = resultados.find((r) => r.status === 'rejected');
  if (fallo?.status === 'rejected') error.value = obtenerMensajeError(fallo.reason);
  cargando.value = false;
}
function abrir(item: Ficha) {
  void router.replace({ query: { ...ruta.query, tipo: item.tipo, solicitud: item.id } });
}
function cerrar() {
  void router.replace({ query: { ...ruta.query, solicitud: undefined } });
}
onMounted(() => void cargar());
</script>

<style scoped>
.mis-solicitudes { display: grid; gap: 10px; margin-top: 16px; }
.solicitud { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px; align-items: center; padding: 12px; border: 1px solid var(--borde); border-radius: var(--radio-medio); background: var(--fondo); }
h2 { font-size: 1.05rem; line-height: 1.3; margin: 3px 0; }
.solicitud small { color: var(--texto-secundario); }
.solicitud h2 { overflow-wrap: anywhere; }
.solicitud .q-badge { white-space: normal; }
@media (max-width: 480px) { .solicitud { grid-template-columns: minmax(0,1fr) auto; } .solicitud > .q-btn { grid-column: 1 / -1; justify-self: start; } }
.propuesta-prestamo { border: 1px solid var(--borde); border-radius: var(--radio-medio); }
.propuesta-prestamo p { margin: 6px 0 12px; }
.acciones-propuesta { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
</style>
