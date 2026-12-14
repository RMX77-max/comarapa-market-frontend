<template>
  <q-page class="pagina-notificaciones">
    <header class="cabecera-gestion"><div><p>Actividad reciente</p><h1>Notificaciones</h1></div><q-btn v-if="noLeidas" unelevated no-caps class="accion-secundaria" label="Marcar todas como leídas" @click="leerTodas" /></header>
    <estado-contenido v-if="cargando" tipo="cargando" />
    <estado-contenido v-else-if="error" tipo="error" :mensaje="error" etiqueta-accion="Reintentar" @accion="cargar" />
    <estado-contenido v-else-if="!notificaciones.length" tipo="vacio" titulo="Sin notificaciones" mensaje="Aquí aparecerán las novedades importantes de tu cuenta." />
    <q-list v-else class="lista-notificaciones" separator>
      <template v-for="grupo in grupos" :key="grupo.titulo">
      <q-item-label v-if="grupo.items.length" header>{{ grupo.titulo }}</q-item-label>
      <q-item v-for="notificacion in grupo.items" :key="notificacion.id" clickable :class="{ 'notificacion--nueva': !notificacion.leida }" @click="abrir(notificacion)">
        <q-item-section avatar><q-avatar :color="notificacion.leida ? 'grey-3' : 'green-1'" :text-color="notificacion.leida ? 'grey-7' : 'primary'" icon="notifications" /></q-item-section>
        <q-item-section><q-item-label :class="{ 'text-weight-bold': !notificacion.leida }">{{ notificacion.titulo }}</q-item-label><q-item-label caption>{{ notificacion.mensaje }}</q-item-label><q-item-label caption :title="formatear(notificacion.fecha)">{{ relativa(notificacion.fecha) }}</q-item-label></q-item-section>
        <q-item-section side><q-icon v-if="notificacion.ruta" name="chevron_right" /></q-item-section>
      </q-item>
      </template>
    </q-list>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import EstadoContenido from 'components/EstadoContenido.vue';
import type { Notificacion } from 'src/models/Notificacion';
import { listarNotificaciones, marcarNotificacionLeida, marcarTodasLeidas } from 'src/services/servicioNotificaciones';
import { obtenerMensajeError } from 'src/services/servicioApi';
const enrutador = useRouter();
const notificaciones = ref<Notificacion[]>([]); const noLeidas = ref(0); const cargando = ref(true); const error = ref('');
const tiposAccion = new Set(['comprobante_pago', 'comprobante_rechazado', 'reclamo_pago_vendedor', 'pago_vendedor', 'publicacion_pendiente', 'mensaje_usuario']);
const requierenAccion = computed(() => notificaciones.value.filter((item) => !item.leida && tiposAccion.has(item.tipo)));
const grupos = computed(() => [
  { titulo: 'Requieren atención', items: requierenAccion.value },
  { titulo: 'Otras novedades', items: notificaciones.value.filter((item) => !requierenAccion.value.includes(item)) },
]);
let solicitud = 0;
let intervalo: ReturnType<typeof setInterval>;
async function cargar(silenciosa = false): Promise<void> {
  const actual = ++solicitud;
  if (!silenciosa) { cargando.value = true; error.value = ''; }
  try {
    const resultado = await listarNotificaciones();
    if (actual !== solicitud) return;
    notificaciones.value = resultado.notificaciones;
    noLeidas.value = resultado.no_leidas;
    error.value = '';
  } catch (e) {
    if (actual === solicitud && !silenciosa) error.value = obtenerMensajeError(e);
  } finally {
    if (actual === solicitud) cargando.value = false;
  }
}
async function abrir(item: Notificacion): Promise<void> {
  try {
    if (!item.leida) await marcarNotificacionLeida(item.id);
    if (item.ruta) await enrutador.push(item.ruta);
  } catch (causa) { error.value = obtenerMensajeError(causa); }
}
async function leerTodas(): Promise<void> {
  try { await marcarTodasLeidas(); } catch (causa) { error.value = obtenerMensajeError(causa); }
}
function formatear(fecha: string): string { return new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(fecha)); }
const formatoRelativo = new Intl.RelativeTimeFormat('es-BO', { numeric: 'auto' });
function relativa(fecha: string): string {
  const minutos = Math.round((new Date(fecha).getTime() - Date.now()) / 60000);
  if (Math.abs(minutos) < 60) return formatoRelativo.format(minutos, 'minute');
  if (Math.abs(minutos) < 1440) return formatoRelativo.format(Math.round(minutos / 60), 'hour');
  return formatoRelativo.format(Math.round(minutos / 1440), 'day');
}
function notificacionRecibida(): void { if (!document.hidden) void cargar(true); }
onMounted(() => {
  void cargar();
  window.addEventListener('comarapa-market:notificacion-recibida', notificacionRecibida);
  intervalo = setInterval(notificacionRecibida, 30000);
});
onBeforeUnmount(() => {
  window.removeEventListener('comarapa-market:notificacion-recibida', notificacionRecibida);
  clearInterval(intervalo);
});
</script>

<style scoped lang="scss">
.pagina-notificaciones { width: min(100%, 68rem); margin: 0 auto; padding: var(--espacio-pagina) var(--espacio-pagina) 6rem; }
.pagina-notificaciones header p { color: var(--verde-principal); font-weight: 600; }
.lista-notificaciones { overflow: hidden; border: 1px solid var(--borde); border-radius: var(--radio-panel); background: var(--fondo); }
.lista-notificaciones .q-item { min-height: 64px; overflow-wrap: anywhere; }
.notificacion--nueva { background: var(--panel-azul); box-shadow: inset 3px 0 var(--marca-activa); }
@media (max-width: 520px) { .pagina-notificaciones header { align-items: start; flex-direction: column; gap: 8px; } }
</style>
