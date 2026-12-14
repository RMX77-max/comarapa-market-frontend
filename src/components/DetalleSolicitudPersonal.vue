<template>
  <dialogo-detalle-solicitud
    id-titulo="titulo-detalle-personal"
    :referencia="prestamo ? `Solicitud SP-${id}` : `${categoria} · Solicitud #${id}`"
    :titulo="titulo"
    @cerrar="emit('cerrar')"
  >
    <div class="contenido-personal">
      <resumen-solicitud :datos="resumen" :estado="estado" />
      <section v-if="registro || conversacion?.producto.descripcion" class="seccion-personal">
        <h3>{{ prestamo ? 'Garantía declarada' : 'Descripción' }}</h3>
        <p>{{ prestamo?.objeto_garantia ?? producto?.descripcion ?? conversacion?.producto.descripcion }}</p>
        <p v-if="prestamo?.descripcion_garantia">{{ prestamo.descripcion_garantia }}</p>
      </section>
      <section v-if="imagenes.length" class="seccion-personal">
        <h3>{{ prestamo ? 'Fotos de la garantía' : 'Fotografías de referencia' }}</h3>
        <galeria-solicitud :imagenes="imagenes" destacada :privada="Boolean(registro)" />
      </section>
      <section v-if="prestamo?.documentos?.length" class="seccion-personal">
        <h3>Documentos de evaluación</h3>
        <archivos-prestamo :archivos="prestamo.documentos" />
      </section>
      <historial-solicitud
        v-if="registro"
        :id="id"
        :tipo="prestamo ? 'prestamos' : 'productos'"
        :respuesta="registro.respuesta"
        :aclaracion="registro.aclaracion_usuario ?? null"
        :revision="registro.updated_at ?? ''"
      />
      <propuestas-solicitud-producto v-if="producto?.propuestas?.length" :solicitud="producto" @actualizada="emit('actualizada')" />
      <section v-if="conversacion" class="seccion-personal">
        <h3>Visita al inmueble</h3>
        <q-linear-progress v-if="cargandoCita" indeterminate aria-label="Cargando visita" />
        <template v-else-if="cita">
          <p><strong>{{ fechaCita.format(new Date(cita.inicio)) }}</strong></p>
          <p>{{ estadoCita[cita.estado] }}<template v-if="cita.lugar"> · {{ cita.lugar }}</template></p>
        </template>
        <p v-else>{{ errorCita || 'Todavía no hay visitas agendadas.' }}</p>
      </section>
      <respuesta-equipo-solicitud v-if="respuestaInmueble" :texto="respuestaInmueble.mensaje" :fecha="respuestaInmueble.fecha_envio" />
    </div>
     <template v-if="registro || conversacion" #acciones>
       <contacto-whatsapp v-if="registro" institucional :alternativa="producto ? { name: 'mensajes' } : undefined"
         :referencia="prestamo ? `SP-${id}` : `Solicitud #${id}`" />
      <q-btn v-if="prestamo?.prestamo_id" flat no-caps color="primary" label="Ver préstamo" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'prestamos', prestamo: prestamo.prestamo_id } }" />
      <correccion-solicitud-prestamo v-if="prestamo?.estado === 'requiere_correcciones'" :solicitud="prestamo" @actualizada="emit('actualizada')" />
      <respuesta-solicitud v-if="registro && requiereAclaracion" :tipo="prestamo ? 'prestamos' : 'productos'" :solicitud="registro" @actualizada="emit('actualizada')" />
      <q-btn v-else-if="producto?.orden" flat no-caps color="primary" label="Ver compra" :to="{ name: 'ordenes', query: { tab: 'compras', orden: producto.orden.id } }" />
      <q-btn v-else-if="conversacion" unelevated no-caps color="primary" icon="forum" :label="cita ? 'Ver visita en Mensajes' : 'Abrir conversación'" :to="{ name: 'conversacion', params: { id }, query: cita ? { cita: cita.id } : {} }" />
    </template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import type { Conversacion } from 'src/models/Conversacion';
import type { Mensaje } from 'src/models/Mensaje';
import type { SolicitudPrestamo, SolicitudProductoEspecial } from 'src/services/servicioServiciosEspeciales';
import { listarCitas, type CitaInmobiliaria } from 'src/services/servicioCitasInmobiliarias';
import { obtenerConversacion } from 'src/services/servicioMensajes';
import { estadoCita, fechaCita } from 'src/utils/citasInmobiliarias';
import { fechaSolicitud, importeSolicitud } from 'src/utils/presentacionSolicitud';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import ResumenSolicitud from './ResumenSolicitud.vue';
import GaleriaSolicitud from './GaleriaSolicitud.vue';
import HistorialSolicitud from './HistorialSolicitud.vue';
import RespuestaSolicitud from './RespuestaSolicitud.vue';
import RespuestaEquipoSolicitud from './RespuestaEquipoSolicitud.vue';
import PropuestasSolicitudProducto from './PropuestasSolicitudProducto.vue';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
const prestamosHabilitados = process.env.PRESTAMOS_HABILITADOS === 'true';
const CorreccionSolicitudPrestamo = prestamosHabilitados
  ? defineAsyncComponent(() => import('./CorreccionSolicitudPrestamo.vue'))
  : null;
const ArchivosPrestamo = prestamosHabilitados
  ? defineAsyncComponent(() => import('./ArchivosPrestamo.vue'))
  : null;

const props = defineProps<{
  id: number;
  categoria: string;
  titulo: string;
  estado: string;
  registro?: SolicitudPrestamo | SolicitudProductoEspecial | undefined;
  conversacion?: Conversacion | undefined;
}>();
const emit = defineEmits<{ cerrar: []; actualizada: [] }>();
const auth = useTiendaAutenticacion();
const prestamo = computed(() => prestamosHabilitados && props.registro && 'monto_solicitado' in props.registro ? props.registro : null);
const producto = computed(() => props.registro && 'descripcion' in props.registro ? props.registro : null);
const resumen = computed(() => {
  const datos = [];
  const importe = prestamo.value?.monto_solicitado ?? producto.value?.presupuesto;
  if (importe != null) datos.push({ etiqueta: prestamo.value ? 'Monto solicitado' : 'Tu presupuesto', valor: importeSolicitud(importe), importe: true });
  const localidad = props.registro?.ciudad ?? props.conversacion?.inmueble?.ciudad;
  if (localidad) datos.push({ etiqueta: 'Localidad', valor: localidad, icono: 'place' });
  if (props.registro?.created_at) datos.push({ etiqueta: 'Fecha de solicitud', valor: fechaSolicitud.format(new Date(props.registro.created_at)), icono: 'event' });
  return datos;
});
const imagenes = computed(() => prestamo.value?.imagenes_garantia ?? producto.value?.imagenes_referencia ??
  (props.conversacion?.producto.url_imagen ? [props.conversacion.producto.url_imagen] : []));
const requiereAclaracion = computed(() => props.registro?.estado === 'requiere_informacion' && Boolean(props.registro.updated_at));
const cita = ref<CitaInmobiliaria | null>(null);
const cargandoCita = ref(Boolean(props.conversacion));
const errorCita = ref('');
const respuestaInmueble = ref<Mensaje | null>(null);
function respuestaDelEquipo(mensaje: Mensaje | null | undefined): mensaje is Mensaje {
  return Boolean(auth.usuario && mensaje?.mensaje && !mensaje.evento_comercial && mensaje.remitente.id !== auth.usuario.id);
}

onMounted(async () => {
  if (!props.conversacion) return;
  const ultimo = props.conversacion.ultimo_mensaje;
  if (respuestaDelEquipo(ultimo)) respuestaInmueble.value = ultimo;
  const [visitas, conversacion] = await Promise.allSettled([
    listarCitas(props.id),
    ultimo && !respuestaInmueble.value ? obtenerConversacion(props.id, undefined, true) : Promise.resolve(null),
  ]);
  if (visitas.status === 'fulfilled') {
    const citas = visitas.value;
    const futura = citas.filter(({ inicio, estado }) => Date.parse(inicio) >= Date.now() &&
      ['pendiente', 'confirmada', 'reprogramacion_solicitada'].includes(estado))
      .sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
    cita.value = futura ?? citas.sort((a, b) => b.inicio.localeCompare(a.inicio))[0] ?? null;
  } else {
    errorCita.value = 'Consulta las visitas desde la conversación.';
  }
  cargandoCita.value = false;
  if (conversacion.status === 'fulfilled' && conversacion.value) {
    respuestaInmueble.value = conversacion.value.mensajes.findLast(respuestaDelEquipo) ?? null;
  }
});
</script>

<style scoped>
.contenido-personal { display: grid; gap: 17px; }
.seccion-personal h3 { font-size: .95rem; line-height: 1.3; margin: 0 0 7px; color: var(--azul-marino); }
.seccion-personal p { white-space: pre-wrap; margin: 0; }
.seccion-personal p + p { margin-top: 4px; }
</style>
