<template>
  <q-linear-progress v-if="cargando" indeterminate aria-label="Cargando préstamo" />
  <q-banner v-if="error" class="text-negative" role="alert">{{ error }} <q-btn flat no-caps label="Actualizar" @click="cargar" /></q-banner>
  <div v-if="contexto && solicitud" class="panel-prestamo">
    <template v-if="vistaSolicitud">
      <resumen-solicitud :estado="solicitud.estado" :datos="[
        { etiqueta: 'Solicitante', valor: solicitud.nombre },
        { etiqueta: 'Localidad', valor: solicitud.ciudad },
        { etiqueta: 'Monto solicitado', valor: bolivianosPrestamo.format(Number(solicitud.monto_solicitado)), importe: true },
        ...(solicitud.frecuencia_pago ? [{ etiqueta: 'Frecuencia preferida', valor: etiquetaFrecuencia(solicitud.frecuencia_pago) }] : []),
        ...(solicitud.forma_pago_capital ? [{ etiqueta: 'Forma de pago preferida', valor: etiquetaFormaPago(solicitud.forma_pago_capital) }] : []),
      ]" />
      <section v-if="!compacto">
        <h3>Garantía ofrecida</h3>
        <p><strong>{{ solicitud.objeto_garantia }}</strong></p>
        <p v-if="solicitud.descripcion_garantia">{{ solicitud.descripcion_garantia }}</p>
        <galeria-solicitud :imagenes="solicitud.imagenes_garantia" privada />
      </section>
      <q-expansion-item v-else label="Garantía ofrecida" icon="inventory_2">
        <p>{{ solicitud.objeto_garantia }} <span v-if="solicitud.descripcion_garantia">· {{ solicitud.descripcion_garantia }}</span></p>
        <galeria-solicitud :imagenes="solicitud.imagenes_garantia" privada />
      </q-expansion-item>
      <historial-solicitud v-if="!compacto" :id="id" tipo="prestamos" :respuesta="solicitud.respuesta" :aclaracion="solicitud.aclaracion_usuario ?? null" :revision="solicitud.updated_at ?? ''" />
      <p v-if="solicitud.campos_correccion?.length">Por corregir: {{ solicitud.campos_correccion.map(c => CAMPOS_CORRECCION[c]).join(', ') }}</p>
      <q-expansion-item v-if="solicitud.documentos?.length" label="Documentos de evaluación" icon="attach_file">
        <archivos-prestamo :archivos="solicitud.documentos" />
      </q-expansion-item>
    </template>
    <template v-else-if="prestamo">
      <template v-if="compacto">
        <p><strong>{{ prestamo.codigo }} · {{ ESTADOS_PRESTAMO[prestamo.estado] }}</strong></p>
        <p>Saldo pendiente: {{ importePrestamo(prestamo.total_pendiente) }}</p>
        <p>Próximo vencimiento: {{ prestamo.proximo_vencimiento ? fechaVencimiento(prestamo.proximo_vencimiento) : '—' }}</p>
        <p>{{ ESTADOS_PRESTAMO[prestamo.estado_garantia] }}</p>
        <q-expansion-item label="Detalles financieros" icon="summarize">
          <p>Capital entregado: {{ importePrestamo(prestamo.capital_entregado) }}</p>
          <p>Total acordado: {{ importePrestamo(prestamo.total) }}</p>
        </q-expansion-item>
      </template>
      <template v-else>
        <p><strong>{{ prestamo.solicitante }} · {{ ESTADOS_PRESTAMO[prestamo.estado] }}</strong></p>
        <detalle-prestamo :prestamo="prestamo" />
      </template>
    </template>
    <p v-if="!contexto.formalizacion_habilitada && solicitud.estado === 'aprobada' && (!prestamo || prestamo.estado === 'por_formalizar')">
      La formalización está deshabilitada. La aprobación no registra entrega de dinero.
    </p>
    <div class="acciones-prestamo">
      <contacto-whatsapp v-if="!compacto" :telefono="contexto.telefono_solicitante" :destinatario="solicitud.nombre"
        :referencia="`SP-${id}`" mensaje="Hola, somos el equipo de Comarapa Market. Queremos coordinar contigo la revisión de tu solicitud." />
      <q-btn v-if="acciones[0]" color="primary" unelevated no-caps :label="acciones[0].label" @click="seleccionar(acciones[0])" />
      <q-btn v-if="acciones.length > 1" flat round icon="more_vert" aria-label="Más acciones de préstamo">
        <q-menu><q-list><q-item v-for="opcion in acciones.slice(1)" :key="opcion.id" v-close-popup clickable @click="seleccionar(opcion)"><q-item-section>{{ opcion.label }}</q-item-section></q-item></q-list></q-menu>
      </q-btn>
       <q-btn v-if="prestamo && !compacto" flat no-caps :label="vistaSolicitud ? 'Ver préstamo' : 'Ver solicitud'" @click="verAcuerdo = !verAcuerdo" />
       <q-btn v-if="compacto && !prestamo && ['pendiente', 'en_revision', 'aprobada'].includes(solicitud.estado)"
         flat no-caps color="primary" label="Registrar préstamo" :to="{ path: '/administracion/servicios', query: { tab: 'prestamos', registrarSolicitud: id } }" />
    </div>
  </div>
  <formulario-evento-prestamo v-if="accion?.evento && solicitud" :key="accion.id" :accion="accion.id" :titulo="accion.label" :prestamo="prestamo" :solicitud="solicitud" @cerrar="accion = null" @guardado="actualizar" />
  <dialogo-detalle-solicitud v-else-if="accion && solicitud" id-titulo="titulo-revision-prestamo" :titulo="accion.label" tamano="pequeno" :ocupado="guardando" @cerrar="accion = null">
    <q-form id="form-revision-prestamo" class="panel-prestamo" @submit="guardarRevision">
      <p v-if="accion.id === 'aprobada'">La aprobación registra la decisión. Todavía no se entrega dinero ni se genera una obligación.</p>
      <q-select v-if="accion.id === 'requiere_correcciones'" v-model="campos" outlined multiple emit-value map-options use-chips label="Campos que puede corregir" :options="opcionesCorreccion" :rules="[v => v.length > 0 || 'Selecciona al menos un campo']" />
      <q-input v-model="respuesta" outlined autofocus type="textarea" autogrow maxlength="3000" label="Respuesta para el solicitante" :rules="[v => !respuestaObligatoria || !!v.trim() || 'Escribe una respuesta']" />
      <q-banner v-if="errorRevision" class="text-negative" role="alert">{{ errorRevision }}</q-banner>
    </q-form>
    <template #acciones><q-btn color="primary" unelevated no-caps label="Confirmar" type="submit" form="form-revision-prestamo" :loading="guardando" /></template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import FormularioEventoPrestamo from './FormularioEventoPrestamo.vue';
import ResumenSolicitud from './ResumenSolicitud.vue';
import HistorialSolicitud from './HistorialSolicitud.vue';
import GaleriaSolicitud from './GaleriaSolicitud.vue';
import DetallePrestamo from './DetallePrestamo.vue';
import ArchivosPrestamo from './ArchivosPrestamo.vue';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
import { bolivianosPrestamo, CAMPOS_CORRECCION, contextoPrestamo, ESTADOS_PRESTAMO, fechaVencimiento, importePrestamo, type ContextoPrestamo } from 'src/services/servicioPrestamos';
import { revisarPrestamo } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';

interface Accion { id: string; label: string; evento?: boolean }
const props = defineProps<{ id: number; compacto?: boolean; mostrarPrestamo?: boolean; abrirPago?: boolean }>();
const emit = defineEmits<{ actualizada: [] }>();
const contexto = ref<ContextoPrestamo | null>(null);
const cargando = ref(false);
const error = ref('');
const verAcuerdo = ref(props.mostrarPrestamo);
const solicitud = computed(() => contexto.value?.solicitud);
const prestamo = computed(() => contexto.value?.prestamo ?? null);
const vistaSolicitud = computed(() => !prestamo.value || (!verAcuerdo.value && !props.compacto));
const accion = ref<Accion | null>(null);
const respuesta = ref('');
const campos = ref<string[]>([]);
const guardando = ref(false);
const errorRevision = ref('');
function etiquetaFrecuencia(valor: string) {
  return ({ mensual: 'Mensual', trimestral: 'Trimestral', pago_unico: 'Un solo pago' } as Record<string, string>)[valor] ?? valor;
}
function etiquetaFormaPago(valor: string) {
  return ({ capital_e_interes: 'Capital e interés en cada pago', solo_interes_y_capital_final: 'Intereses y capital al final' } as Record<string, string>)[valor] ?? valor;
}
const opcionesCorreccion = Object.entries(CAMPOS_CORRECCION).map(([value, label]) => ({ value, label }));
const respuestaObligatoria = computed(() => ['responder', 'rechazada', 'requiere_informacion', 'requiere_correcciones'].includes(accion.value?.id ?? ''));
function comercial(id: string, label: string): Accion { return { id, label, evento: true }; }
const acciones = computed<Accion[]>(() => {
  if (!contexto.value || !solicitud.value) return [];
  const estado = solicitud.value.estado;
  const p = prestamo.value;
  const habilitado = contexto.value.formalizacion_habilitada;
  const ajustes = contexto.value.puede_ajustar;
  if (!p || vistaSolicitud.value) {
     if (estado === 'aprobada') return [];
    if (['rechazada', 'cerrada'].includes(estado)) return [];
    return [
      ...(estado !== 'en_revision' ? [{ id: 'en_revision', label: 'Marcar en revisión' }] : []),
      { id: 'responder', label: 'Responder' },
      { id: 'requiere_informacion', label: 'Pedir aclaración' },
      { id: 'requiere_correcciones', label: 'Solicitar correcciones' },
      { id: 'aprobada', label: 'Aprobar solicitud' },
      { id: 'rechazada', label: 'Rechazar solicitud' },
      { id: 'cerrada', label: 'Cerrar solicitud' },
    ];
  }
  if (['finalizado', 'cancelado'].includes(p.estado)) return [];
  if (p.estado === 'por_formalizar') {
    const siguiente = !p.comunicado_en ? [comercial('comunicar', 'Comunicar condiciones')]
      : !p.aceptado_en ? []
      : p.garantia ? [comercial('entregar', 'Registrar entrega de dinero')]
      : [comercial('formalizar', 'Formalizar préstamo'), comercial('recibir_garantia', 'Registrar recepción de garantía')];
    const revisar = ajustes || (!p.aceptado_en && !p.garantia) ? [comercial('condiciones', 'Revisar condiciones')] : [];
    const cancelacion = p.garantia
      ? (ajustes ? [comercial('resolver_sin_desembolso', 'Resolver custodia sin desembolso')] : [])
      : [comercial('cancelar', 'Cancelar acuerdo')];
    return [...(habilitado ? [...siguiente, ...revisar] : []), ...cancelacion];
  }
  const reversion = ajustes && p.eventos.some(e => e.tipo === 'pago_recibido' && !p.eventos.some(r => r.revierte_id === e.id))
    ? [comercial('revertir_pago', 'Revertir registro de pago')] : [];
  return p.estado === 'pagado' ? [comercial('devolver_garantia', 'Registrar devolución de garantía'), ...reversion]
    : [comercial('pagar', 'Registrar pago recibido'), ...reversion, ...(ajustes ? [comercial('reprogramar', 'Reprogramar cuota')] : [])];
});

let carga = 0;
async function cargar() {
  const vigente = ++carga;
  cargando.value = true;
  error.value = '';
  try {
    const resultado = await contextoPrestamo(props.id);
    if (vigente === carga) contexto.value = resultado;
  } catch (e) {
    if (vigente === carga) error.value = obtenerMensajeError(e);
  } finally {
    if (vigente === carga) cargando.value = false;
  }
}
function seleccionar(opcion: Accion) {
  respuesta.value = '';
  campos.value = [];
  errorRevision.value = '';
  accion.value = opcion;
}
async function actualizar() {
  const mostrarAcuerdo = accion.value?.id === 'condiciones';
  accion.value = null;
  await cargar();
  if (mostrarAcuerdo && prestamo.value) verAcuerdo.value = true;
  emit('actualizada');
}
async function guardarRevision() {
  const actual = solicitud.value;
  if (!accion.value || !actual || guardando.value) return;
  guardando.value = true;
  errorRevision.value = '';
  try {
    await revisarPrestamo(props.id, {
      estado: accion.value.id === 'responder' ? actual.estado : accion.value.id,
      respuesta: respuesta.value.trim(),
      ...(actual.version_revision !== undefined ? { version_revision: actual.version_revision } : {}),
      ...(accion.value.id === 'requiere_correcciones' ? { campos_correccion: campos.value } : {}),
    });
    await actualizar();
  } catch (e) {
    errorRevision.value = obtenerMensajeError(e);
  } finally {
    guardando.value = false;
  }
}
watch(() => props.id, () => { contexto.value = null; accion.value = null; verAcuerdo.value = props.mostrarPrestamo; void cargar(); }, { immediate: true });
watch([() => props.abrirPago, () => contexto.value?.prestamo?.id], ([solicitado, id]) => {
  if (!solicitado || !id) return;
  const pago = acciones.value.find(opcion => opcion.id === 'pagar');
  if (pago) seleccionar(pago);
});
</script>

<style scoped>
.panel-prestamo { display: grid; gap: 12px; min-width: 0; overflow-wrap: anywhere; padding: 8px 0; }
.panel-prestamo p { margin: 0; white-space: pre-wrap; }
.panel-prestamo h3 { font-size: var(--tam-titulo-seccion); line-height: 1.3; margin: 0 0 8px; color: var(--azul-marino); }
.acciones-prestamo { display: flex; flex-wrap: wrap; gap: 8px; }
.acciones-prestamo .q-btn { min-height: 44px; max-width: 100%; }
</style>
