<template>
  <section class="administracion-prestamos">
    <div class="controles-prestamos superficie-gestion">
      <q-tabs v-model="vista" align="left" dense no-caps active-color="primary" outside-arrows mobile-arrows aria-label="Módulo de préstamos">
        <q-tab name="solicitudes" label="Solicitudes" />
        <q-tab name="activos" label="Préstamos activos" />
        <q-tab name="historial" label="Historial" />
      </q-tabs>
      <q-btn unelevated no-caps color="primary" icon="add" label="Nuevo préstamo" @click="registro = { solicitud: null }" />
    </div>
    <p v-if="habilitado === false">Puedes abrir el formulario de préstamo. El guardado de nuevos desembolsos está deshabilitado.</p>
    <q-btn-toggle v-if="vista === 'historial'" v-model="historicas" no-caps unelevated toggle-color="primary"
      :options="[{ label: 'Préstamos', value: false }, { label: 'Solicitudes', value: true }]" />
    <form class="rejilla-prestamos barra-filtros" @submit.prevent="cargar(1)">
      <q-input v-model="buscar" outlined dense maxlength="150" :label="muestraSolicitudes ? 'Nombre, código u objeto' : 'Nombre, código, cédula o teléfono'" />
      <q-select v-model="estado" outlined dense emit-value map-options clearable label="Estado" :options="estados" @update:model-value="cargar(1)" />
      <q-btn type="submit" unelevated color="primary" no-caps label="Buscar" :loading="cargando" />
    </form>
    <template v-if="vista === 'activos' && totales">
      <p>Totales de préstamos activos para estos filtros, incluidas todas las páginas.</p>
      <div class="rejilla-prestamos" aria-label="Totales de préstamos activos">
        <div v-for="indicador in indicadoresActivos" :key="indicador.clave" class="dato-financiero indicador" :class="`indicador--${indicador.clave}`">
          <span>{{ indicador.etiqueta }}</span><strong>{{ importePrestamo(totales[indicador.clave]) }}</strong>
        </div>
      </div>
    </template>
    <q-linear-progress v-if="cargando" indeterminate aria-label="Cargando registros" />
    <p v-if="!cargando && !error && !solicitudes.length && !prestamos.length">No hay registros para estos filtros.</p>
    <article v-for="s in solicitudes" :key="s.id" class="fila-solicitud">
      <imagen-privada v-if="s.imagenes_garantia[0]" class="foto-garantia" :src="s.imagenes_garantia[0]" alt="Garantía ofrecida" />
      <q-icon v-else name="inventory_2" size="26px" aria-hidden="true" />
      <div>
        <strong>{{ s.nombre }}</strong>
        <p>SP-{{ s.id }}<template v-if="s.created_at"> · {{ fechaVencimiento(s.created_at) }}</template></p>
        <p>{{ s.objeto_garantia }} · {{ bolivianosPrestamo.format(Number(s.monto_solicitado)) }}</p>
        <estado-solicitud :estado="estadoVisibleSolicitud(s.estado)" />
        <p v-if="s.estado === 'requiere_informacion' || s.estado === 'requiere_correcciones'">Información solicitada</p>
      </div>
      <div class="row items-center">
        <q-btn v-if="s.prestamo_id" flat no-caps color="primary" label="Ver préstamo" @click="abrirPrestamo(s.prestamo_id)" />
        <q-btn v-else-if="registrable(s.estado)" unelevated no-caps color="primary" label="Registrar préstamo" @click="desdeSolicitud(s.id)" />
        <q-btn flat no-caps color="primary" label="Ver información" @click="abrirSolicitud(s.id)" />
        <contacto-whatsapp :telefono="s.telefono" :destinatario="s.nombre" :referencia="`SP-${s.id}`" solo-icono
          :mensaje="s.estado === 'requiere_informacion' ? 'Hola, necesitamos completar la información de tu solicitud de préstamo.' : 'Hola, queremos coordinar contigo sobre tu solicitud de préstamo.'" />
        <q-btn flat round icon="more_vert" aria-label="Acciones de solicitud">
          <q-menu>
            <q-list>
              <q-item v-close-popup clickable @click="conversar(s.id)"><q-item-section>Abrir conversación</q-item-section></q-item>
              <template v-if="!s.prestamo_id && !['rechazada', 'cerrada'].includes(s.estado)">
                <q-item v-if="['pendiente', 'en_revision'].includes(s.estado)" v-close-popup clickable @click="revisar(s, 'aprobada')"><q-item-section>Aprobar</q-item-section></q-item>
                <q-item v-if="s.estado !== 'aprobada'" v-close-popup clickable @click="revisar(s, 'requiere_informacion')"><q-item-section>Solicitar información</q-item-section></q-item>
                <q-item v-if="s.estado !== 'aprobada'" v-close-popup clickable @click="revisar(s, 'requiere_correcciones')"><q-item-section>Solicitar correcciones</q-item-section></q-item>
                <q-item v-if="s.estado !== 'aprobada'" v-close-popup clickable @click="revisar(s, 'rechazada')"><q-item-section>Rechazar</q-item-section></q-item>
              </template>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </article>
    <article v-for="p in prestamos" :key="p.id" class="fila-prestamo superficie-gestion">
      <div class="identidad-prestamo"><strong>{{ p.solicitante }}</strong><p>{{ p.codigo }}</p><p>{{ p.garantia_acordada }}</p><p v-if="p.fecha && vista === 'historial'">{{ fechaVencimiento(p.fecha) }}</p></div>
      <dl class="importes-prestamo">
        <div class="tono-azul"><dt>Prestado</dt><dd>{{ importePrestamo(p.capital_entregado) }}</dd></div>
        <div class="tono-verde"><dt>Cobrado</dt><dd>{{ importePrestamo(p.capital_recuperado + p.interes_recibido) }}</dd></div>
        <div v-if="vista === 'activos'" class="tono-ambar"><dt>Por cobrar</dt><dd>{{ importePrestamo(p.total_pendiente) }}</dd></div>
      </dl>
      <div><q-badge class="etiqueta-estado" :class="p.vencido ? 'tono-rojo' : 'tono-azul'">{{ ESTADOS_PRESTAMO[p.estado] }}</q-badge><p>{{ ESTADOS_PRESTAMO[p.estado_garantia] }}</p>
        <p v-if="p.proximo_vencimiento">{{ p.vencido ? 'Vencida desde' : 'Vence' }} {{ fechaVencimiento(p.proximo_vencimiento) }}</p>
        <p v-if="p.vencido" class="importe-vencido">{{ importePrestamo(p.vencido) }} vencidos</p></div>
      <div class="acciones-prestamo">
        <q-btn v-if="p.estado === 'pagado'" unelevated no-caps color="primary" label="Registrar devolución de garantía" @click="abrirPrestamo(p.id, 'devolver_garantia')" />
        <q-btn v-else-if="['activo', 'vencido'].includes(p.estado) && p.total_pendiente > 0"
          unelevated no-caps color="primary" label="Registrar pago" @click="abrirPrestamo(p.id, 'pagar')" />
        <q-btn unelevated no-caps class="accion-consulta" label="Ver detalle" @click="abrirPrestamo(p.id)" />
        <contacto-whatsapp v-if="vista === 'activos'" :telefono="p.whatsapp" :destinatario="p.solicitante" :referencia="p.codigo" solo-icono :mensaje="mensajePrestamo(p)" />
      </div>
    </article>
    <q-pagination v-if="paginas > 1" :model-value="pagina" :max="paginas" direction-links @update:model-value="cargar" />
    <q-banner v-if="error" role="alert" class="text-negative">{{ error }}</q-banner>

    <dialogo-detalle-solicitud v-if="detalleSolicitud" id-titulo="titulo-solicitud-prestamo" :titulo="`Solicitud SP-${detalleSolicitud.solicitud.id}`" tamano="mediano" @cerrar="cerrar">
      <resumen-solicitud :estado="estadoVisibleSolicitud(detalleSolicitud.solicitud.estado)" :datos="[
        { etiqueta: 'Solicitante', valor: detalleSolicitud.solicitud.nombre },
        { etiqueta: 'Contacto autorizado', valor: detalleSolicitud.telefono_solicitante ?? '—' },
        { etiqueta: 'Monto solicitado', valor: bolivianosPrestamo.format(Number(detalleSolicitud.solicitud.monto_solicitado)), importe: true },
        { etiqueta: 'Fecha', valor: detalleSolicitud.solicitud.created_at ? fechaVencimiento(detalleSolicitud.solicitud.created_at) : '—' },
      ]" />
      <p><strong>{{ detalleSolicitud.solicitud.objeto_garantia }}</strong></p>
      <p>{{ detalleSolicitud.solicitud.descripcion_garantia }}</p>
      <galeria-solicitud :imagenes="detalleSolicitud.solicitud.imagenes_garantia" privada />
      <archivos-prestamo v-if="detalleSolicitud.solicitud.documentos?.length" :archivos="detalleSolicitud.solicitud.documentos" />
      <historial-solicitud :id="detalleSolicitud.solicitud.id" tipo="prestamos" :respuesta="detalleSolicitud.solicitud.respuesta"
        :aclaracion="detalleSolicitud.solicitud.aclaracion_usuario ?? null" :revision="detalleSolicitud.solicitud.updated_at ?? ''" />
    </dialogo-detalle-solicitud>

    <dialogo-detalle-solicitud v-if="detalle && !soloEvento" id-titulo="titulo-detalle-prestamo" :titulo="`${detalle.codigo} · ${detalle.solicitante}`" tamano="grande" @cerrar="cerrar">
      <panel-prestamo v-if="detalle.estado === 'por_formalizar' && detalle.solicitud_id" :id="detalle.solicitud_id" mostrar-prestamo @actualizada="actualizarDetalle" />
      <template v-else>
        <q-badge color="primary" :label="ESTADOS_PRESTAMO[detalle.estado]" />
        <detalle-prestamo :prestamo="detalle" />
      </template>
      <template v-if="detalle.estado !== 'por_formalizar'" #acciones>
        <q-btn v-if="detalle.estado === 'pagado'" unelevated no-caps color="primary" label="Registrar devolución de garantía" @click="evento = 'devolver_garantia'" />
        <q-btn v-else-if="['activo', 'vencido'].includes(detalle.estado)" unelevated no-caps color="primary" label="Registrar pago" @click="evento = 'pagar'" />
        <q-btn v-if="detalle.puede_ajustar && ['activo', 'vencido', 'pagado'].includes(detalle.estado)" flat round icon="more_vert" aria-label="Ajustes autorizados">
          <q-menu><q-list>
            <q-item v-if="hayPagoReversible" clickable v-close-popup @click="evento = 'revertir_pago'"><q-item-section>Revertir pago</q-item-section></q-item>
            <q-item v-if="detalle.estado !== 'pagado'" clickable v-close-popup @click="evento = 'reprogramar'"><q-item-section>Reprogramar cuota</q-item-section></q-item>
          </q-list></q-menu>
        </q-btn>
        <q-btn v-if="detalle.conversacion_id" flat no-caps label="Mensajes" :to="{ name: 'conversacion', params: { id: detalle.conversacion_id } }" />
        <contacto-whatsapp :telefono="detalle.whatsapp" :referencia="detalle.codigo" :mensaje="mensajePrestamo(detalle)" />
      </template>
    </dialogo-detalle-solicitud>

    <formulario-evento-prestamo v-if="detalle && evento && tituloEvento" :key="`${detalle.id}-${detalle.version}-${evento}`"
      :accion="evento" :titulo="tituloEvento" :prestamo="detalle" @cerrar="cerrarEvento" @guardado="guardarEvento" />
    <formulario-registro-prestamo v-if="registro" :solicitud="registro.solicitud" :habilitado="habilitado" @cerrar="registro = null" @guardado="registrado" />

    <dialogo-detalle-solicitud v-if="revision" id-titulo="titulo-revision-solicitud" :titulo="revision.titulo" tamano="pequeno" :ocupado="guardandoRevision" @cerrar="revision = null">
      <q-form id="revision-solicitud" class="administracion-prestamos" @submit="guardarRevision">
        <p v-if="revision.estado === 'aprobada'">Aprobar la solicitud no registra la entrega de dinero.</p>
        <q-select v-if="revision.estado === 'requiere_correcciones'" v-model="camposCorreccion" outlined multiple emit-value map-options
          label="Datos que debe corregir" :options="Object.entries(CAMPOS_CORRECCION).map(([value, label]) => ({ value, label }))" />
        <q-input v-model="respuesta" outlined type="textarea" autogrow maxlength="3000" :label="revision.estado === 'aprobada' ? 'Respuesta (opcional)' : 'Respuesta al solicitante'" />
        <q-banner v-if="errorRevision" role="alert" class="text-negative">{{ errorRevision }}</q-banner>
      </q-form>
      <template #acciones><q-btn type="submit" form="revision-solicitud" unelevated no-caps color="primary" label="Confirmar" :loading="guardandoRevision" /></template>
    </dialogo-detalle-solicitud>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import EstadoSolicitud from './EstadoSolicitud.vue';
import ImagenPrivada from './ImagenPrivada.vue';
import PanelPrestamo from './PanelPrestamo.vue';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
import ResumenSolicitud from './ResumenSolicitud.vue';
import GaleriaSolicitud from './GaleriaSolicitud.vue';
import HistorialSolicitud from './HistorialSolicitud.vue';
import ArchivosPrestamo from './ArchivosPrestamo.vue';
import DetallePrestamo from './DetallePrestamo.vue';
import FormularioEventoPrestamo from './FormularioEventoPrestamo.vue';
import FormularioRegistroPrestamo from './FormularioRegistroPrestamo.vue';
import { etiquetaSolicitud } from 'src/utils/presentacionSolicitud';
import {
  bolivianosPrestamo, CAMPOS_CORRECCION, contextoPrestamo, conversarSolicitudPrestamo, ESTADOS_PRESTAMO, fechaVencimiento, importePrestamo,
  listarPrestamos, listarSolicitudesPrestamo, obtenerErrorPrestamo, verPrestamo, type ContextoPrestamo, type Prestamo, type ResumenPrestamo, type SolicitudAdministrativaPrestamo,
} from 'src/services/servicioPrestamos';
import { revisarPrestamo, type SolicitudPrestamo } from 'src/services/servicioServiciosEspeciales';

const route = useRoute();
const router = useRouter();
const vista = ref('activos');
const historicas = ref(false);
const muestraSolicitudes = computed(() => vista.value === 'solicitudes' || (vista.value === 'historial' && historicas.value));
const buscar = ref('');
const estado = ref<string | null>(null);
const solicitudes = ref<SolicitudAdministrativaPrestamo[]>([]);
const prestamos = ref<ResumenPrestamo[]>([]);
const totales = ref<{ prestado: number; cobrado: number; pendiente: number }>();
const indicadoresActivos = [
  { clave: 'prestado', etiqueta: 'Capital prestado' },
  { clave: 'cobrado', etiqueta: 'Total cobrado' },
  { clave: 'pendiente', etiqueta: 'Por cobrar' },
] as const;
const habilitado = ref<boolean>();
const error = ref('');
const cargando = ref(false);
const pagina = ref(1);
const paginas = ref(1);
const detalle = ref<Prestamo | null>(null);
const detalleSolicitud = ref<ContextoPrestamo | null>(null);
const registro = ref<{ solicitud: SolicitudPrestamo | null } | null>(null);
const evento = ref('');
const soloEvento = ref(false);
const estados = computed(() => (muestraSolicitudes.value
  ? vista.value === 'historial' ? ['rechazada', 'cerrada', 'aprobada'] : ['pendiente', 'aprobada']
  : vista.value === 'activos' ? ['activo', 'vencido', 'pagado'] : ['finalizado', 'cancelado'])
  .map(value => ({ value, label: ESTADOS_PRESTAMO[value] ?? etiquetaSolicitud(value, true) })));
const tituloEvento = computed(() => ({
  pagar: 'Registrar pago', devolver_garantia: 'Registrar devolución de garantía', revertir_pago: 'Revertir pago', reprogramar: 'Reprogramar cuota',
})[evento.value]);
const hayPagoReversible = computed(() => detalle.value?.eventos.some(e => e.tipo === 'pago_recibido' && !detalle.value?.eventos.some(r => r.revierte_id === e.id)));
const revision = ref<{ solicitud: SolicitudAdministrativaPrestamo; estado: string; titulo: string } | null>(null);
const respuesta = ref('');
const camposCorreccion = ref<string[]>([]);
const errorRevision = ref('');
const guardandoRevision = ref(false);

function estadoVisibleSolicitud(estado: string) {
  return ['en_revision', 'requiere_informacion', 'requiere_correcciones'].includes(estado) ? 'pendiente' : estado;
}
function registrable(estado: string) { return ['pendiente', 'en_revision', 'aprobada'].includes(estado); }
function mensajePrestamo(p: ResumenPrestamo) {
  if (p.estado === 'pagado') return 'Hola, queremos coordinar la devolución de tu garantía.';
  if (p.estado === 'vencido') return 'Hola, queremos coordinar una cuota vencida de tu préstamo.';
  return 'Hola, queremos coordinar contigo el próximo pago de tu préstamo.';
}

let versionCarga = 0;
async function cargar(page: number) {
  const version = ++versionCarga;
  cargando.value = true;
  error.value = '';
  try {
    const filtros = { page, buscar: buscar.value || undefined, estado: estado.value ?? undefined };
    if (muestraSolicitudes.value) {
      const lista = await listarSolicitudesPrestamo({ ...filtros, seccion: vista.value === 'historial' ? 'historicas' : 'actuales' });
      if (version !== versionCarga) return;
      solicitudes.value = lista.data;
      paginas.value = lista.last_page;
    } else {
      const datos = await listarPrestamos({ ...filtros, seccion: vista.value });
      if (version !== versionCarga) return;
      prestamos.value = datos.prestamos.data;
      paginas.value = datos.prestamos.last_page;
      habilitado.value = datos.formalizacion_habilitada;
      totales.value = datos.totales;
    }
    pagina.value = page;
  } catch (e) { if (version === versionCarga) error.value = obtenerErrorPrestamo(e); }
  finally { if (version === versionCarga) cargando.value = false; }
}
function abrirSolicitud(id: number) {
  void router.replace({ query: { ...route.query, solicitud: id, prestamo: undefined, pagoPrestamo: undefined } });
}
function abrirPrestamo(id: number, accion?: string) {
  void router.replace({ query: { ...route.query, solicitud: undefined, prestamo: id, pagoPrestamo: accion } });
}
function cerrar() {
  void router.replace({ query: { ...route.query, solicitud: undefined, prestamo: undefined, pagoPrestamo: undefined } });
}
function cerrarEvento() { if (soloEvento.value) cerrar(); else evento.value = ''; }
async function actualizarDetalle() {
  const id = detalle.value?.id;
  await cargar(pagina.value);
  if (!id || detalle.value?.id !== id) return;
  try {
    const p = await verPrestamo(id);
    if (detalle.value?.id === id) detalle.value = p;
  } catch (e) { error.value = obtenerErrorPrestamo(e); }
}
function guardarEvento() {
  if (soloEvento.value) { cerrar(); void cargar(1); }
  else { evento.value = ''; void actualizarDetalle(); }
}
async function desdeSolicitud(id: number) {
  try {
    const datos = await contextoPrestamo(id);
    habilitado.value = datos.formalizacion_habilitada;
    if (datos.prestamo) abrirPrestamo(datos.prestamo.id);
    else if (registrable(datos.solicitud.estado)) registro.value = { solicitud: datos.solicitud };
    else await cargar(pagina.value);
  } catch (e) { error.value = obtenerErrorPrestamo(e); }
}
function registrado(p: Prestamo) {
  registro.value = null;
  if (vista.value === 'activos') void cargar(1);
  else vista.value = 'activos';
  abrirPrestamo(p.id);
}
async function conversar(id: number) {
  try { await router.push({ name: 'conversacion', params: { id: await conversarSolicitudPrestamo(id) } }); }
  catch (e) { error.value = obtenerErrorPrestamo(e); }
}
function revisar(solicitud: SolicitudAdministrativaPrestamo, estado: string) {
  const titulos: Record<string, string> = { aprobada: 'Aprobar solicitud', rechazada: 'Rechazar solicitud', requiere_informacion: 'Solicitar información', requiere_correcciones: 'Solicitar correcciones' };
  revision.value = { solicitud, estado, titulo: titulos[estado] ?? estado };
  respuesta.value = '';
  camposCorreccion.value = [];
  errorRevision.value = '';
}
async function guardarRevision() {
  const r = revision.value;
  if (!r || guardandoRevision.value) return;
  guardandoRevision.value = true;
  errorRevision.value = '';
  try {
    await revisarPrestamo(r.solicitud.id, { estado: r.estado, respuesta: respuesta.value || null,
      version_revision: r.solicitud.version_revision, campos_correccion: r.estado === 'requiere_correcciones' ? camposCorreccion.value : undefined });
    revision.value = null;
    await cargar(pagina.value);
  } catch (e) { errorRevision.value = obtenerErrorPrestamo(e); }
  finally { guardandoRevision.value = false; }
}

watch([vista, historicas], () => {
  estado.value = null;
  solicitudes.value = [];
  prestamos.value = [];
  totales.value = undefined;
  void cargar(1);
}, { immediate: true });
watch(() => [route.query.solicitud, route.query.prestamo, route.query.pagoPrestamo], async ([s, p, accion], _, limpiar) => {
  let vigente = true;
  limpiar(() => { vigente = false; });
  detalle.value = null;
  detalleSolicitud.value = null;
  evento.value = '';
  soloEvento.value = false;
  try {
    if (Number(p)) {
      const datos = await verPrestamo(Number(p));
      if (!vigente) return;
      detalle.value = datos;
      if ((accion === 'pagar' || accion === '1') && ['activo', 'vencido'].includes(datos.estado)) evento.value = 'pagar';
      if (accion === 'devolver_garantia' && datos.estado === 'pagado') evento.value = accion;
      soloEvento.value = Boolean(evento.value);
    } else if (Number(s)) {
      const datos = await contextoPrestamo(Number(s));
      if (vigente) detalleSolicitud.value = datos;
    }
  } catch (e) { if (vigente) error.value = obtenerErrorPrestamo(e); }
}, { immediate: true });
watch(() => route.query.registrarSolicitud, async (valor, _, limpiar) => {
  const id = Number(valor);
  if (!id) return;
  let vigente = true;
  limpiar(() => { vigente = false; });
  try {
    const datos = await contextoPrestamo(id);
    if (!vigente) return;
    await router.replace({ query: { ...route.query, registrarSolicitud: undefined } });
    habilitado.value = datos.formalizacion_habilitada;
    if (datos.prestamo) abrirPrestamo(datos.prestamo.id);
    else if (registrable(datos.solicitud.estado)) registro.value = { solicitud: datos.solicitud };
  } catch (e) { if (vigente) error.value = obtenerErrorPrestamo(e); }
}, { immediate: true });
</script>

<style scoped>
.administracion-prestamos, .rejilla-prestamos { display: grid; gap: 12px; min-width: 0; }
.administracion-prestamos { grid-template-columns: minmax(0, 1fr); }
.rejilla-prestamos { grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); }
.fila-solicitud, .fila-prestamo { display: grid; gap: 10px; align-items: start; padding: var(--espacio-panel); overflow-wrap: anywhere; }
.fila-solicitud { background: var(--fondo); border: 1px solid var(--borde); border-radius: var(--radio-panel); }
.fila-solicitud { grid-template-columns: 54px minmax(0, 1fr) minmax(0, auto); }
.fila-prestamo { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr); }
.fila-prestamo > * { min-width: 0; }
.controles-prestamos, .acciones-prestamo { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; }
.controles-prestamos { padding: .5rem; }
.acciones-prestamo { grid-column: 1 / -1; justify-content: flex-end; padding-top: .5rem; border-top: 1px solid var(--borde); }
.indicador { display: grid; gap: .375rem; }
.identidad-prestamo > strong { font-size: var(--tam-titulo-tarjeta); }
.importes-prestamo { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr)); gap: .375rem; margin: 0; }
.importes-prestamo > div { padding: .5rem; border-radius: .5rem; color: var(--tono-texto); background: var(--tono-fondo); }
.importes-prestamo dt { font-size: var(--tam-etiqueta); }
.importes-prestamo dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
.importe-vencido { color: var(--texto-panel-rojo); font-weight: 600; }
.foto-garantia { width: 54px; height: 54px; object-fit: cover; border-radius: var(--radio-pequeno); }
p { margin: 3px 0 0; }
.q-btn { min-height: 44px; }
.q-tabs { flex: 1 1 340px; min-width: 0; max-width: 100%; }

.indicador--prestado { background: var(--indicador-azul); color: white; }
.indicador--cobrado { background: var(--indicador-verde); color: white; }
.indicador--pendiente { background: var(--indicador-ambar); color: var(--indicador-texto-ambar); }
@container pagina-admin (max-width: 42rem) {
  .fila-solicitud { grid-template-columns: 54px minmax(0, 1fr); }
  .fila-solicitud > :last-child { grid-column: 1 / -1; }
  .fila-prestamo { grid-template-columns: 1fr; }
}
</style>
