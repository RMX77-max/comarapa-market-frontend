<template>
  <component
    :is="integrada ? 'section' : QPage"
    ref="paginaElemento"
    class="pagina-conversacion"
    :class="{ 'pagina-conversacion--integrada': integrada }"
    :style="integrada ? undefined : { height: alturaDisponible }"
  >
    <estado-contenido v-if="tienda.cargando || iniciando" tipo="cargando" />
    <estado-contenido
      v-else-if="!conversacion"
      tipo="error"
      titulo="Conversación no encontrada"
      :mensaje="tienda.error || 'No tienes acceso a esta conversación.'"
      etiqueta-accion="Volver a mensajes"
      @accion="volver"
    />

    <div
      v-else
      class="contenido-conversacion"
      :class="{ 'contenido-conversacion--panel': panelLateral && (enAdministracion || conversacion.operacion) }"
    >
      <section class="columna-chat">
        <header class="cabecera-chat">
          <q-btn flat round icon="arrow_back" aria-label="Volver" @click="volver" />
          <avatar-usuario
            class="cabecera-chat__avatar"
            :nombre="conversacion.otra_persona.nombre"
            :url="conversacion.otra_persona.url_foto_perfil"
            tamano="42px"
          />
          <div class="cabecera-chat__identidad">
            <strong>{{ conversacion.otra_persona.nombre }}</strong
            ><span>{{ conversacion.producto.titulo }}</span>
            <span v-if="conversacion.administrador_asignado">A cargo: {{ conversacion.administrador_asignado.nombre }}</span>
          </div>
          <div class="cabecera-chat__acciones">
          <contacto-whatsapp v-if="!esConversacionInmueble" compacto
            :solo-icono="q.screen.lt.sm"
            :institucional="!enAdministracion" :telefono="conversacion.otra_persona.telefono"
            :destinatario="enAdministracion ? conversacion.otra_persona.nombre : undefined"
            :referencia="conversacion.operacion?.codigo" etiqueta="WhatsApp" />
          <citas-conversacion
            v-if="esConversacionInmueble"
            ref="dialogoCitas"
            :conversacion-id="conversacion.id"
            :administrador="enAdministracion"
            :disponible="(conversacion.inmueble?.estado ?? String(conversacion.producto.estado)) === 'aprobado'"
            :cita-en-ruta="typeof ruta.query.cita === 'string' ? ruta.query.cita : ''"
          />
          <q-btn
            v-if="!panelLateral && enAdministracion"
            class="cabecera-chat__operacion"
            color="primary"
            :round="q.screen.lt.sm"
            :label="q.screen.lt.sm ? undefined : 'Operación'"
            no-caps
            unelevated
            icon="receipt_long"
            :aria-label="conversacion.solicitud_prestamo_id ? 'Ver expediente de préstamo' : 'Ver producto y operación'"
            @click="mostrarPanelMovil = true"
          />
          <q-btn v-if="enAdministracion" flat round icon="more_vert" aria-label="Gestionar conversación" :loading="gestionando">
            <q-menu>
              <q-list>
                <q-item v-for="opcion in accionesAtencion" :key="opcion.accion" clickable v-close-popup @click="opcion.accion === 'asignar' ? elegirResponsable() : gestionar(opcion.accion)">
                  <q-item-section>{{ opcion.etiqueta }}</q-item-section>
                </q-item>
                <q-item v-if="conversacion.tipo_publicacion === 'inmueble' || conversacion.producto.estado === 'activo'" clickable v-close-popup
                  :to="{ name: esConversacionInmueble ? 'detalle-inmueble' : 'detalle-producto', params: { id: conversacion.producto.id } }">
                  <q-item-section>Abrir publicación</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
          </div>
        </header>

        <main ref="contenedorMensajes" class="mensajes-chat" aria-live="polite">
          <q-banner v-if="!enAdministracion && conversacion.mi_adquisicion" dense rounded class="q-mb-sm">
            {{ conversacion.mi_adquisicion.codigo }} · {{ importeSolicitud(conversacion.mi_adquisicion.costo) }}
            <div v-if="conversacion.mi_adquisicion.cancelado_en">Compra cancelada</div>
            <div v-else>{{ conversacion.mi_adquisicion.pagado_en ? 'Pago registrado' : 'Pago pendiente' }} · {{ conversacion.mi_adquisicion.recogido_en ? 'Producto recogido' : 'Recojo pendiente' }}</div>
            <q-btn v-if="conversacion.mi_adquisicion.comprobante_nombre" flat dense no-caps icon="download" label="Comprobante" @click="descargarPagoCompra" />
          </q-banner>
          <q-btn v-if="!enAdministracion && conversacion.mi_solicitud_id" flat no-caps color="primary" label="Ver mi solicitud y propuestas" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'productos', solicitud: conversacion.mi_solicitud_id } }" />
          <q-btn v-if="!enAdministracion && conversacion.solicitud_prestamo_id" flat no-caps color="primary" label="Ver mi solicitud de préstamo" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'prestamos', solicitud: conversacion.solicitud_prestamo_id } }" />
          <q-btn
            v-if="tienda.hayMensajesAnteriores"
            flat
            no-caps
            label="Ver mensajes anteriores"
            :loading="cargandoAnteriores"
            @click="cargarAnteriores"
          />
          <template v-for="(elemento, indice) in mensajes" :key="elemento.id">
            <div v-if="indice === 0 || fechaMensaje(elemento.fecha_envio) !== fechaMensaje(mensajes[indice - 1]?.fecha_envio ?? '')" class="separador-fecha">
              {{ fechaMensaje(elemento.fecha_envio) }}
            </div>
            <burbuja-mensaje :mensaje="elemento" :propio="elemento.remitente.id === usuario?.id" @ver-cita="verCita" />
          </template>
        </main>

        <panel-operacion-venta
          v-if="!enAdministracion && !panelLateral && conversacion.operacion"
          class="operacion-en-chat"
          :conversacion="conversacion"
          :es-administrador="false"
          compacta
          @actualizada="recargar"
        />

        <q-banner v-if="!conversacion.puede_responder" class="aviso-archivado"
          >Conversación archivada. El historial permanece disponible.</q-banner
        >
        <q-form v-else class="compositor-chat" @submit="enviarMensaje()">
          <div v-if="imagenAdjunta" class="compositor-chat__adjunto">
            <span>{{ imagenAdjunta.name }}</span>
            <q-btn flat round dense icon="close" aria-label="Quitar imagen adjunta" @click="imagenAdjunta = null" />
          </div>
          <q-btn flat round icon="attach_file" color="primary" aria-label="Adjuntar imagen" @click="entradaAdjunto?.click()" />
          <input ref="entradaAdjunto" hidden type="file" accept="image/jpeg,image/png,image/webp" @change="seleccionarAdjunto" />
          <q-btn
            flat
            round
            color="primary"
            icon="add_location_alt"
            aria-label="Compartir mi ubicación"
            :loading="compartiendoUbicacion"
            @pointerdown.prevent
            @click="compartirUbicacion"
          >
            <q-tooltip>Compartir mi ubicación</q-tooltip>
          </q-btn>
          <q-btn v-if="enAdministracion" flat round color="primary" icon="quickreply" aria-label="Respuestas rápidas">
            <q-menu>
              <q-list>
                <q-item v-for="respuesta in respuestasRapidas" :key="respuesta.titulo" clickable v-close-popup @click="usarRespuesta(respuesta.texto)">
                  <q-item-section>{{ respuesta.titulo }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
          <q-input
            v-model="mensaje"
            class="campo-formulario"
            placeholder="Escribe un mensaje"
            maxlength="2000"
            outlined
            dense
            hide-bottom-space
            aria-label="Escribe un mensaje"
          />
          <q-btn
            color="primary"
            icon="send"
            round
            unelevated
            type="submit"
            aria-label="Enviar mensaje"
            :disable="!mensaje.trim() && !imagenAdjunta"
            :loading="enviando"
            @pointerdown.prevent
          />
        </q-form>
      </section>
       <aside v-if="enAdministracion && conversacion.solicitud_prestamo_id && panelLateral" class="panel-prestamo-chat">
         <q-expansion-item default-opened label="Expediente de préstamo" icon="request_quote">
           <panel-prestamo :id="conversacion.solicitud_prestamo_id" compacto @actualizada="recargar" />
         </q-expansion-item>
       </aside>
       <panel-solicitud-comercial v-else-if="enAdministracion && conversacion.solicitud_id && panelLateral" :conversacion="conversacion" @actualizada="recargar" />
      <panel-gestion-inmueble
        v-else-if="enAdministracion && esConversacionInmueble && panelLateral"
        :conversacion="conversacion"
        :es-administrador="true"
        @actualizada="recargar"
      />
      <panel-operacion-venta
        v-else-if="panelLateral && (enAdministracion || conversacion.operacion)"
        :conversacion="conversacion"
        :es-administrador="enAdministracion"
        @actualizada="recargar"
      />

       <dialogo-detalle-solicitud v-if="enAdministracion && !panelLateral && mostrarPanelMovil"
        id-titulo="detalle-operacion-chat" :titulo="conversacion.solicitud_prestamo_id ? 'Expediente de préstamo' : conversacion.tipo === 'oferta_solicitud' ? 'Compra administrativa' : 'Operación'"
        tamano="grande" @cerrar="mostrarPanelMovil = false">
           <panel-prestamo v-if="conversacion.solicitud_prestamo_id" :id="conversacion.solicitud_prestamo_id" compacto @actualizada="recargar" />
           <panel-solicitud-comercial v-else-if="conversacion.solicitud_id" :conversacion="conversacion" @actualizada="recargar" />
          <panel-gestion-inmueble
            v-else-if="enAdministracion && esConversacionInmueble"
            :conversacion="conversacion"
            :es-administrador="true"
            @actualizada="recargar"
          />
          <panel-operacion-venta
            v-else
            :conversacion="conversacion"
            :es-administrador="enAdministracion"
            @actualizada="recargar"
          />
      </dialogo-detalle-solicitud>
    </div>
  </component>
</template>

<script setup lang="ts">
import ContactoWhatsapp from 'components/ContactoWhatsapp.vue';
import DialogoDetalleSolicitud from 'components/DialogoDetalleSolicitud.vue';
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AvatarUsuario from 'components/AvatarUsuario.vue';
import BurbujaMensaje from 'components/BurbujaMensaje.vue';
import EstadoContenido from 'components/EstadoContenido.vue';
import PanelOperacionVenta from 'components/PanelOperacionVenta.vue';
import PanelSolicitudComercial from 'components/PanelSolicitudComercial.vue';
const PanelPrestamo = process.env.PRESTAMOS_HABILITADOS === 'true'
  ? defineAsyncComponent(() => import('components/PanelPrestamo.vue'))
  : null;
import PanelGestionInmueble from 'components/PanelGestionInmueble.vue';
import CitasConversacion from 'components/CitasConversacion.vue';
import { useTiendaMensajes } from 'src/stores/tiendaMensajes';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { comprobanteAdquisicion } from 'src/services/servicioAdquisiciones';
import { importeSolicitud } from 'src/utils/presentacionSolicitud';
import { obtenerCoordenadasDispositivo } from 'src/services/servicioGeolocalizacion';
import { QPage, useQuasar } from 'quasar';
import type { AccionConversacion } from 'src/models/Conversacion';
import { gestionarConversacion, listarAdministradoresAsignables } from 'src/services/servicioMensajes';
import { operacionFinalizada } from 'src/utils/estadoOperacion';

const props = defineProps<{ integrada?: boolean }>();
const emitir = defineEmits<{ bandejaActualizada: [] }>();
const ruta = useRoute();
const dialogoCitas = ref<InstanceType<typeof CitasConversacion> | null>(null);
function verCita(id: number) {
  dialogoCitas.value?.abrir(id);
}
const enrutador = useRouter();
const conversacionId = Number(ruta.params.id);
const tienda = useTiendaMensajes();
const autenticacion = useTiendaAutenticacion();
const q = useQuasar();
const conversacion = computed(() => tienda.conversacionActual?.id === conversacionId ? tienda.conversacionActual : null);
async function descargarPagoCompra() {
  const compra = conversacion.value?.mi_adquisicion;
  if (!compra?.comprobante_nombre) return;
  try { await comprobanteAdquisicion(compra.id, compra.comprobante_nombre); }
  catch (error) { q.notify({ type: 'negative', message: obtenerMensajeError(error) }); }
}
const usuario = computed(() => autenticacion.usuario);
const mensajes = computed(() => tienda.mensajes);
const mensaje = ref('');
const entradaAdjunto = ref<HTMLInputElement>();
const imagenAdjunta = ref<File | null>(null);
const iniciando = ref(true);
const enviando = ref(false);
const gestionando = ref(false);
const compartiendoUbicacion = ref(false);
const cargandoAnteriores = ref(false);
const mostrarPanelMovil = ref(false);
const contenedorMensajes = ref<HTMLElement | null>(null);
const paginaElemento = ref<{ $el?: HTMLElement } | HTMLElement | null>(null);
const alturaDisponible = ref('calc(100dvh - 58px)');
const enAdministracion = computed(() => ruta.path.startsWith('/administracion/'));
const esConversacionInmueble = computed(() => conversacion.value?.tipo_publicacion === 'inmueble');
const panelLateral = ref(false);
let observador: ResizeObserver | undefined;
let ajustePanel = 0;
let desmontada = false;
let mantenerNoLeida = false;
let temporizadorMensajes: ReturnType<typeof setInterval> | undefined;
let actualizandoMensajes = false;

const accionesAtencion = computed<{ accion: AccionConversacion; etiqueta: string }[]>(() => {
  const chat = conversacion.value;
  if (!chat) return [];
  const opciones: { accion: AccionConversacion; etiqueta: string }[] = [
    chat.no_leida ? { accion: 'leer', etiqueta: 'Marcar como leída' } : { accion: 'no_leida', etiqueta: 'Marcar como no leída' },
  ];
  if (chat.estado_atencion === 'archivada') return [...opciones, { accion: 'restaurar', etiqueta: 'Restaurar conversación' }];
  if (chat.administrador_asignado?.id !== usuario.value?.id) opciones.push({ accion: 'asignarme', etiqueta: 'Asignarme conversación' });
  opciones.push({ accion: 'asignar', etiqueta: 'Asignar responsable…' });
  if (chat.estado_atencion !== 'pendiente') opciones.push({ accion: 'pendiente', etiqueta: 'Marcar pendiente' });
  if (chat.estado_atencion !== 'resuelta') opciones.push({ accion: 'resuelta', etiqueta: 'Marcar resuelta' });
  if ((!chat.operacion || (operacionFinalizada(chat.operacion) && !chat.operacion.pago_vendedor_reportado_en)) && chat.estado_atencion !== 'pendiente') {
    opciones.push({ accion: 'archivar', etiqueta: 'Archivar conversación' });
  }
  return opciones;
});
const formatoFecha = new Intl.DateTimeFormat('es-BO', { dateStyle: 'long' });
const respuestasRapidas = [
  { titulo: 'Consultar disponibilidad', texto: 'Hola, vamos a confirmar la disponibilidad del producto.' },
  { titulo: 'Solicitar ubicación', texto: '¿Puedes compartir la ubicación de entrega desde este chat?' },
  { titulo: 'Acordar precio', texto: '¿Me confirmas el precio que acordamos para el producto?' },
  { titulo: 'Coordinar entrega', texto: '¿En qué horario podemos coordinar la entrega?' },
  { titulo: 'Solicitar comprobante', texto: 'Cuando realices el pago, adjunta el comprobante en la sección de la operación.' },
];
function usarRespuesta(texto: string): void {
  mensaje.value = [mensaje.value.trim(), texto].filter(Boolean).join(' ').slice(0, 2000);
}
function fechaMensaje(fecha: string): string {
  return fecha ? formatoFecha.format(new Date(fecha)) : '';
}

async function elegirResponsable(): Promise<void> {
  try {
    const administradores = await listarAdministradoresAsignables();
    if (desmontada) return;
    q.dialog({
      title: 'Asignar responsable',
      options: {
        type: 'radio',
        model: String(conversacion.value?.administrador_asignado?.id ?? usuario.value?.id ?? ''),
        items: administradores.map(({ id, nombre }) => ({ label: nombre, value: String(id) })),
      },
      cancel: true,
    }).onOk((id: string) => void gestionar('asignar', Number(id)));
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  }
}

async function gestionar(accion: AccionConversacion, administradorId?: number): Promise<void> {
  if (gestionando.value) return;
  gestionando.value = true;
  try {
    await gestionarConversacion(conversacionId, accion, administradorId);
    if (accion === 'no_leida' || accion === 'leer') mantenerNoLeida = accion === 'no_leida';
    await recargar();
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    gestionando.value = false;
  }
}

function actualizarAlturaDisponible(): void {
  const referencia = paginaElemento.value;
  const elemento = referencia instanceof HTMLElement ? referencia : referencia?.$el;
  if (!elemento) return;
  const ventanaVisual = window.visualViewport;
  const limiteInferior = ventanaVisual
    ? ventanaVisual.height + ventanaVisual.offsetTop
    : window.innerHeight;
  alturaDisponible.value = `${Math.max(0, Math.floor(limiteInferior - elemento.getBoundingClientRect().top))}px`;
}

function volver(): void {
  void enrutador.replace({ name: enAdministracion.value ? 'administracion-mensajes' : 'mensajes' });
}

async function desplazarAlFinal(): Promise<void> {
  await nextTick();
  if (contenedorMensajes.value)
    contenedorMensajes.value.scrollTop = contenedorMensajes.value.scrollHeight;
}

function seleccionarAdjunto(evento: Event): void {
  const entrada = evento.target as HTMLInputElement;
  const imagen = entrada.files?.[0];
  entrada.value = '';
  if (!imagen) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(imagen.type) || imagen.size > 5 * 1024 * 1024) {
    q.notify({ type: 'warning', message: 'Selecciona una imagen JPG, PNG o WEBP de hasta 5 MB.' });
    return;
  }
  imagenAdjunta.value = imagen;
}

async function enviarMensaje(contenido = mensaje.value.trim(), imagen = imagenAdjunta.value): Promise<void> {
  if (!usuario.value || (!contenido && !imagen) || enviando.value) return;
  const borrador = mensaje.value;
  enviando.value = true;
  try {
    await tienda.enviar(conversacionId, contenido, imagen ?? undefined);
    if (imagenAdjunta.value === imagen) imagenAdjunta.value = null;
    if (contenido === borrador.trim() && mensaje.value === borrador) mensaje.value = '';
    mantenerNoLeida = false;
    emitir('bandejaActualizada');
    await desplazarAlFinal();
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    enviando.value = false;
  }
}

async function compartirUbicacion(): Promise<void> {
  compartiendoUbicacion.value = true;
  try {
    const coordenadas = await obtenerCoordenadasDispositivo();
    const url = `https://www.google.com/maps?q=${coordenadas.latitud.toFixed(7)},${coordenadas.longitud.toFixed(7)}`;
    await enviarMensaje(`📍 Mi ubicación actual\n${url}`, null);
  } catch (error) {
    q.notify({
      type: 'negative',
      message: error instanceof Error ? error.message : 'No pudimos obtener tu ubicación.',
    });
  } finally {
    compartiendoUbicacion.value = false;
  }
}

async function recargar(): Promise<void> {
  await tienda.refrescarConversacion(conversacionId);
  emitir('bandejaActualizada');
}

async function cargarAnteriores(): Promise<void> {
  const contenedor = contenedorMensajes.value;
  if (!contenedor || cargandoAnteriores.value) return;
  const alturaAnterior = contenedor.scrollHeight;
  cargandoAnteriores.value = true;
  try {
    await tienda.cargarMensajesAnteriores(conversacionId);
    await nextTick();
    contenedor.scrollTop += contenedor.scrollHeight - alturaAnterior;
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    cargandoAnteriores.value = false;
  }
}

async function actualizarMensajesSilenciosamente(): Promise<void> {
  if (actualizandoMensajes || document.hidden || gestionando.value) return;
  actualizandoMensajes = true;
  try {
    const contenedor = contenedorMensajes.value;
    const cercaDelFinal = contenedor &&
      contenedor.scrollHeight - contenedor.clientHeight - contenedor.scrollTop < 80;
    const huboCambios = await tienda.refrescarConversacion(conversacionId);
    if (!desmontada && cercaDelFinal && !mantenerNoLeida && conversacion.value?.no_leida) {
      await tienda.refrescarConversacion(conversacionId, true);
      emitir('bandejaActualizada');
    }
    if (huboCambios && cercaDelFinal && !cargandoAnteriores.value) await desplazarAlFinal();
  } finally {
    actualizandoMensajes = false;
  }
}

onMounted(async () => {
  await nextTick();
  if (desmontada) return;
  actualizarAlturaDisponible();
  if (!props.integrada) {
    window.addEventListener('resize', actualizarAlturaDisponible, { passive: true });
    window.visualViewport?.addEventListener('resize', actualizarAlturaDisponible, { passive: true });
    window.visualViewport?.addEventListener('scroll', actualizarAlturaDisponible, { passive: true });
  } else if (paginaElemento.value instanceof HTMLElement) {
    observador = new ResizeObserver(([medida]) => {
      const mostrarLateral = (medida?.contentRect.width ?? 0) >= 725;
      cancelAnimationFrame(ajustePanel);
      ajustePanel = requestAnimationFrame(() => {
        if (mostrarLateral === panelLateral.value) return;
        panelLateral.value = mostrarLateral;
        if (mostrarLateral) mostrarPanelMovil.value = false;
      });
    });
    observador.observe(paginaElemento.value);
  }
  await tienda.cargarConversacion(conversacionId);
  if (desmontada) return;
  if (enAdministracion.value && ruta.query.detalle === '1' && !panelLateral.value) mostrarPanelMovil.value = true;
  iniciando.value = false;
  emitir('bandejaActualizada');
  await desplazarAlFinal();
  if (desmontada) return;
  temporizadorMensajes = setInterval(() => void actualizarMensajesSilenciosamente(), 2000);
});
onBeforeUnmount(() => {
  desmontada = true;
  observador?.disconnect();
  cancelAnimationFrame(ajustePanel);
  if (temporizadorMensajes) clearInterval(temporizadorMensajes);
  window.removeEventListener('resize', actualizarAlturaDisponible);
  window.visualViewport?.removeEventListener('resize', actualizarAlturaDisponible);
  window.visualViewport?.removeEventListener('scroll', actualizarAlturaDisponible);
});
</script>

<style scoped lang="scss">
.pagina-conversacion {
  container: chat / inline-size;
  height: calc(100vh - 58px);
  height: calc(100dvh - 58px);
  min-height: 0 !important;
  max-width: 760px;
  margin: 0 auto;
  overflow-x: hidden;
  overflow: hidden;
  background: var(--fondo);
}
.pagina-conversacion--integrada {
  width: 100%;
  max-width: none;
  min-width: 0;
  height: 100%;
  margin: 0;
}
.contenido-conversacion {
  height: 100%;
  min-height: 0;
}
.contenido-conversacion--panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(17rem, 34%, 24rem);
  overflow: hidden;
}
.contenido-conversacion--panel > :nth-child(2) { border-inline-start: 1px solid var(--borde); background: var(--panel-neutro); }
.panel-prestamo-chat { min-width: 0; overflow: auto; padding: .75rem; }
.columna-chat {
  display: flex;
  height: 100%;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--fondo);
}
.cabecera-chat {
  display: flex;
  gap: .5rem;
  align-items: center;
  padding: .5rem .75rem;
  border-bottom: 1px solid var(--borde);
  background: var(--panel-verde);
}
.cabecera-chat strong,
.cabecera-chat__identidad span {
  display: block;
}
.cabecera-chat__avatar { flex: none; }
.cabecera-chat__identidad { flex: 1 1 8rem; min-width: 0; }
.cabecera-chat__acciones { display: flex; flex: none; align-items: center; gap: 4px; }
.cabecera-chat__acciones :deep(.q-btn), .cabecera-chat > .q-btn { min-width: var(--alto-tactil); min-height: var(--alto-tactil); }
.cabecera-chat strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cabecera-chat__operacion {
  flex: 0 0 auto;
}
.cabecera-chat__identidad span {
  overflow: hidden;
  color: var(--texto-secundario);
  font-size: var(--tam-texto-secundario);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mensajes-chat {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  align-content: start;
  overflow-y: auto;
  overscroll-behavior: auto;
  min-height: 0;
  padding: 18px 14px;
  background: var(--panel-base);
}
.operacion-en-chat {
  flex: 0 0 auto;
  height: auto;
  border-top: 1px solid var(--borde);
}
.compositor-chat {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
  gap: .375rem;
  align-items: center;
  padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--borde);
  background: var(--fondo);
}
.compositor-chat > .q-btn { min-width: var(--alto-tactil); min-height: var(--alto-tactil); }
.pagina-conversacion--integrada .compositor-chat:has(.q-btn[aria-label="Respuestas rápidas"]) {
  grid-template-columns: auto auto auto minmax(0, 1fr) auto;
}
.compositor-chat__adjunto { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; }
.compositor-chat__adjunto span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 480px) {
  .compositor-chat { gap: 2px; padding-inline: 4px; }
}
.separador-fecha {
  justify-self: center;
  padding: 3px 9px;
  border-radius: 10px;
  background: var(--fondo);
  color: var(--texto-secundario);
  font-size: var(--tam-texto-secundario);
}
.aviso-archivado {
  border-top: 1px solid var(--borde);
  background: var(--indicador-ambar);
  color: var(--indicador-texto-ambar);
  text-align: center;
}

@container chat (max-width: 25rem) {
  .cabecera-chat { display: grid; grid-template-columns: auto auto minmax(0, 1fr); gap: .25rem; padding-inline: .375rem; }
  .cabecera-chat__acciones { grid-column: 2 / -1; flex-wrap: wrap; justify-content: flex-end; }
  .cabecera-chat__acciones:empty { display: none; }
}

.modal-operacion-movil__cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--borde);
  background: var(--panel-neutro);
}
.modal-operacion-movil__cabecera div { display: grid; }
.modal-operacion-movil__cabecera small { color: var(--texto-secundario); font-size: .72rem; }
.modal-operacion-movil :deep(.panel-operacion) { height: calc(100% - 62px); }
</style>
